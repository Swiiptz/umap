import * as Y from "yjs";
import { Awareness, applyAwarenessUpdate, encodeAwarenessUpdate, removeAwarenessStates } from "y-protocols/awareness";
import type { Backend, DocSnapshot, Unsubscribe } from "./backend";

/**
 * Co-écriture en direct par Firestore, sans serveur : chaque modification Yjs est un petit document
 * dans `collab/{clé}/updates`, que tous les lecteurs appliquent (l'ordre n'importe pas, Yjs fusionne).
 * Quand la pile grossit, un client la remplace par un seul instantané.
 * La présence (qui est là, où est son curseur) vit dans `collab/{clé}/presence/{client}`.
 */

export const collabPaths = {
  updates: (key: string) => `collab/${key}/updates`,
  update: (key: string, id: string) => `collab/${key}/updates/${id}`,
  presence: (key: string) => `collab/${key}/presence`,
  presenceDoc: (key: string, client: number | string) => `collab/${key}/presence/${client}`,
};

interface UpdateDoc {
  u: string;
  at: number;
  by: string;
}
interface PresenceDoc {
  a: string;
  at: number;
}

export const toBase64 = (u: Uint8Array) => {
  let s = "";
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s);
};
export const fromBase64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/** Au-delà, un client compacte la pile en un instantané. */
const COMPACT_AT = 60;
/** Une présence plus vieille est ignorée (onglet fermé sans au revoir). */
const PRESENCE_TTL = 45_000;

export class FirestoreProvider {
  readonly doc = new Y.Doc();
  readonly awareness = new Awareness(this.doc);
  /** Vrai dès que l'état enregistré a été lu une première fois. */
  synced = false;
  /** Nombre de documents de modification lus au dernier passage (0 = fiche jamais écrite en direct). */
  stored = 0;

  private seen = new Set<string>();
  private pending: Uint8Array[] = [];
  private timer: ReturnType<typeof setTimeout> | undefined;
  private presenceTimer: ReturnType<typeof setTimeout> | undefined;
  private remoteClients = new Map<string, number>();
  private unsubs: Unsubscribe[] = [];
  private seq = 0;
  private compacting = false;
  private destroyed = false;
  private listeners = new Set<() => void>();

  constructor(
    private backend: Backend,
    readonly key: string,
    private uid: string,
  ) {
    this.doc.on("update", (update: Uint8Array, origin: unknown) => {
      if (origin === this) return;
      this.pending.push(update);
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.flush(), 250);
    });
    this.unsubs.push(backend.subscribeCollection<UpdateDoc>(collabPaths.updates(key), (docs) => this.receive(docs)));

    this.awareness.on("update", ({ added, updated, removed }: { added: number[]; updated: number[]; removed: number[] }, origin: unknown) => {
      if (origin === "remote") return;
      if ([...added, ...updated, ...removed].includes(this.doc.clientID)) this.schedulePresence();
    });
    this.unsubs.push(backend.subscribeCollection<PresenceDoc>(collabPaths.presence(key), (docs) => this.receivePresence(docs)));

    globalThis.addEventListener?.("pagehide", this.leave);
  }

  /** Prévient quand le premier état est arrivé. */
  onSynced(fn: () => void) {
    if (this.synced) fn();
    else this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  /** Écrit un état construit ailleurs (amorce depuis l'ancien texte) sous un identifiant fixe. */
  seed(id: string, update: Uint8Array) {
    this.seen.add(id);
    Y.applyUpdate(this.doc, update, this);
    return this.backend.setDoc(collabPaths.update(this.key, id), { u: toBase64(update), at: Date.now(), by: this.uid } satisfies UpdateDoc);
  }

  private receive(docs: DocSnapshot<UpdateDoc>[]) {
    if (this.destroyed) return;
    const fresh = docs.filter((d) => !this.seen.has(d.id)).sort((a, b) => a.data.at - b.data.at);
    if (fresh.length) {
      this.doc.transact(() => {
        for (const d of fresh) {
          this.seen.add(d.id);
          try {
            Y.applyUpdate(this.doc, fromBase64(d.data.u), this);
          } catch {
            // un document abîmé ne doit pas bloquer les autres
          }
        }
      }, this);
    }
    this.stored = docs.length;
    if (!this.synced) {
      this.synced = true;
      this.listeners.forEach((fn) => fn());
      this.listeners.clear();
    }
    if (docs.length > COMPACT_AT) this.compact(docs.map((d) => d.id));
  }

  private flush() {
    clearTimeout(this.timer);
    if (!this.pending.length) return;
    const update = Y.mergeUpdates(this.pending);
    this.pending = [];
    const id = `${Date.now().toString(36)}-${this.doc.clientID.toString(36)}-${(this.seq++).toString(36)}`;
    this.seen.add(id);
    this.backend.setDoc(collabPaths.update(this.key, id), { u: toBase64(update), at: Date.now(), by: this.uid } satisfies UpdateDoc).catch(() => {
      // rendu à la pile : la prochaine écriture le renverra
      this.seen.delete(id);
      this.pending.unshift(update);
    });
  }

  /** Remplace les modifications lues par un instantané qui les contient toutes. */
  private async compact(ids: string[]) {
    if (this.compacting) return;
    this.compacting = true;
    try {
      const id = `${Date.now().toString(36)}-${this.doc.clientID.toString(36)}-snap`;
      this.seen.add(id);
      await this.backend.setDoc(collabPaths.update(this.key, id), { u: toBase64(Y.encodeStateAsUpdate(this.doc)), at: Date.now(), by: this.uid } satisfies UpdateDoc);
      await Promise.all(ids.map((old) => this.backend.deleteDoc(collabPaths.update(this.key, old))));
    } finally {
      this.compacting = false;
    }
  }

  private schedulePresence() {
    if (this.presenceTimer) return;
    this.presenceTimer = setTimeout(() => {
      this.presenceTimer = undefined;
      if (this.destroyed) return;
      const a = encodeAwarenessUpdate(this.awareness, [this.doc.clientID]);
      this.backend.setDoc(collabPaths.presenceDoc(this.key, this.doc.clientID), { a: toBase64(a), at: Date.now() } satisfies PresenceDoc).catch(() => {});
    }, 200);
  }

  private receivePresence(docs: DocSnapshot<PresenceDoc>[]) {
    if (this.destroyed) return;
    const now = Date.now();
    const alive = new Set<string>();
    for (const d of docs) {
      if (d.id === String(this.doc.clientID)) continue;
      if (now - d.data.at > PRESENCE_TTL) continue;
      alive.add(d.id);
      this.remoteClients.set(d.id, Number(d.id));
      try {
        applyAwarenessUpdate(this.awareness, fromBase64(d.data.a), "remote");
      } catch {
        // présence illisible : ignorée
      }
    }
    const gone = [...this.remoteClients].filter(([id]) => !alive.has(id));
    gone.forEach(([id]) => this.remoteClients.delete(id));
    if (gone.length) removeAwarenessStates(this.awareness, gone.map(([, c]) => c), "remote");
  }

  private leave = () => {
    this.flush();
    this.backend.deleteDoc(collabPaths.presenceDoc(this.key, this.doc.clientID)).catch(() => {});
  };

  destroy() {
    if (this.destroyed) return;
    this.leave();
    this.destroyed = true;
    clearTimeout(this.presenceTimer);
    globalThis.removeEventListener?.("pagehide", this.leave);
    this.unsubs.forEach((u) => u());
    this.awareness.destroy();
    this.doc.destroy();
  }
}
