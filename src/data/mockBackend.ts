import { AuthError, type Backend, type DocSnapshot, type SessionUser } from "./backend";
import { DEMO_ACCOUNTS, createDemoDatabase } from "./seed";

const DB_KEY = "atlas-umbra:mock-db:v1";
const SESSION_KEY = "atlas-umbra:mock-session";

type Docs = Record<string, unknown>;

function readStorage(key: string, storage: () => Storage): string | null {
  try {
    return storage().getItem(key);
  } catch {
    return null;
  }
}
function writeStorage(key: string, value: string | null, storage: () => Storage) {
  try {
    if (value === null) storage().removeItem(key);
    else storage().setItem(key, value);
  } catch {
    // stockage indisponible (navigation privée…) : la démo reste en mémoire
  }
}

const isDocPath = (path: string) => path.split("/").filter(Boolean).length % 2 === 0;

function assertDocPath(path: string) {
  if (!isDocPath(path)) throw new Error(`Chemin de document invalide : ${path}`);
}
function assertCollectionPath(path: string) {
  if (isDocPath(path)) throw new Error(`Chemin de collection invalide : ${path}`);
}
const clone = <T>(value: T): T => structuredClone(value);

/**
 * Faux Firebase en mémoire pour le développement : mêmes chemins que Firestore,
 * données de démo synthétiques, rien n'est jamais envoyé à la vraie base.
 * Les données survivent au rechargement via localStorage quand il est disponible.
 */
export function createMockBackend(isolated=false): Backend & { resetDemo(): void } {
  const stored = isolated ? null : readStorage(DB_KEY, () => localStorage);
  let docs: Docs = stored ? (JSON.parse(stored) as Docs) : createDemoDatabase();

  const docListeners = new Map<string, Set<(data: unknown) => void>>();
  const collectionListeners = new Map<string, Set<(docs: DocSnapshot<unknown>[]) => void>>();
  const authListeners = new Set<(user: SessionUser | null) => void>();

  const storedSession = isolated ? null : readStorage(SESSION_KEY, () => sessionStorage);
  let currentUser: SessionUser | null = storedSession ? JSON.parse(storedSession) : null;

  const persist = () => { if (!isolated) writeStorage(DB_KEY, JSON.stringify(docs), () => localStorage); };

  const collectionDocs = (path: string): DocSnapshot<unknown>[] => {
    const prefix = path.replace(/\/$/, "") + "/";
    return Object.entries(docs)
      .filter(([key]) => key.startsWith(prefix) && !key.slice(prefix.length).includes("/"))
      .map(([key, data]) => ({ id: key.slice(prefix.length), data: clone(data) }));
  };

  const notify = (path: string) => {
    docListeners.get(path)?.forEach((cb) => cb(path in docs ? clone(docs[path]) : null));
    const parent = path.slice(0, path.lastIndexOf("/"));
    collectionListeners.get(parent)?.forEach((cb) => cb(collectionDocs(parent)));
  };

  // un autre onglet de la démo a écrit : on reprend ses données et on prévient les abonnés concernés
  if (!isolated && typeof window !== "undefined")
    window.addEventListener("storage", (e) => {
      if (e.key !== DB_KEY || !e.newValue) return;
      const next = JSON.parse(e.newValue) as Docs;
      const changed = new Set([...Object.keys(docs), ...Object.keys(next)].filter((k) => JSON.stringify(docs[k]) !== JSON.stringify(next[k])));
      docs = next;
      changed.forEach(notify);
    });

  const setUser = (user: SessionUser | null) => {
    currentUser = user;
    if (!isolated) writeStorage(SESSION_KEY, user ? JSON.stringify(user) : null, () => sessionStorage);
    authListeners.forEach((cb) => cb(user));
  };

  return {
    kind: "mock",

    onAuthChange(callback) {
      authListeners.add(callback);
      queueMicrotask(() => callback(currentUser));
      return () => authListeners.delete(callback);
    },
    async signIn(email, password) {
      const account = DEMO_ACCOUNTS.find(
        (a) => a.email.toLowerCase() === email.trim().toLowerCase() && a.password === password,
      );
      if (!account) throw new AuthError("Connexion refusée : vérifie l'email et le mot de passe.");
      setUser({ uid: account.uid, email: account.email });
    },
    async signOut() {
      setUser(null);
    },

    async getDoc<T>(path: string) {
      assertDocPath(path);
      return path in docs ? (clone(docs[path]) as T) : null;
    },
    async setDoc(path, data, options) {
      assertDocPath(path);
      const previous = (docs[path] as object | undefined) ?? {};
      docs = { ...docs, [path]: clone(options?.merge ? { ...previous, ...data } : data) };
      persist();
      notify(path);
    },
    async modifyDoc<T extends object>(path: string | string[], patch: (data: T | null, path: string) => Partial<T>) {
      const paths = Array.isArray(path) ? path : [path];
      const next = { ...docs };
      for (const key of paths) {
        assertDocPath(key);
        const data = key in docs ? clone(docs[key]) as T : null;
        next[key] = clone({ ...data, ...patch(data, key) });
      }
      docs = next;
      persist();
      paths.forEach(notify);
    },
    async deleteDoc(path) {
      assertDocPath(path);
      const { [path]: _removed, ...rest } = docs;
      docs = rest;
      persist();
      notify(path);
    },
    async listCollection<T>(path: string) {
      assertCollectionPath(path);
      return collectionDocs(path) as DocSnapshot<T>[];
    },

    subscribeDoc<T>(path: string, callback: (data: T | null) => void) {
      assertDocPath(path);
      const cb = callback as (data: unknown) => void;
      if (!docListeners.has(path)) docListeners.set(path, new Set());
      docListeners.get(path)!.add(cb);
      queueMicrotask(() => cb(path in docs ? clone(docs[path]) : null));
      return () => docListeners.get(path)?.delete(cb);
    },
    subscribeCollection<T>(path: string, callback: (docs: DocSnapshot<T>[]) => void) {
      assertCollectionPath(path);
      const cb = callback as (docs: DocSnapshot<unknown>[]) => void;
      if (!collectionListeners.has(path)) collectionListeners.set(path, new Set());
      collectionListeners.get(path)!.add(cb);
      queueMicrotask(() => cb(collectionDocs(path)));
      return () => collectionListeners.get(path)?.delete(cb);
    },

    resetDemo() {
      const paths = new Set([...Object.keys(docs)]);
      docs = createDemoDatabase();
      Object.keys(docs).forEach((p) => paths.add(p));
      persist();
      paths.forEach(notify);
    },
  };
}
