import { useEffect, useRef, useState } from "react";
import { useSession } from "../auth/SessionProvider";
import { useBackend } from "../data/BackendProvider";
import type { Character } from "../rules/m20";
import { characterPath } from "./useCharacter";

/** Une fiche de jeu privée et son récit dans la Chronique ont des vies indépendantes. */
export function DeleteNpc({ uid, name, onDeleted, compact = false }: {
  uid: string; name: string; onDeleted(): void; compact?: boolean;
}) {
  const { role } = useSession();
  const backend = useBackend();
  const dialog = useRef<HTMLDialogElement>(null);
  const [opened, setOpened] = useState(false);
  useEffect(() => {
    if (opened) dialog.current?.showModal();
  }, [opened]);
  const [confirmation, setConfirmation] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  if (role !== "mj" || !uid || uid.includes("/")) return null;
  const matches = confirmation.trim() === name;
  async function remove() {
    if (pending || !matches) return;
    setPending(true);
    setError("");
    try {
      const path = characterPath(uid, true);
      const current = await backend.getDoc<Character>(path);
      if (!current || (current.identity?.name?.trim() || "Sans nom") !== name) {
        setError("Cette fiche a changé. Vérifie le nom du PNJ avant de réessayer.");
        return;
      }
      await backend.deleteDoc(path);
      dialog.current?.close();
      onDeleted();
    } catch {
      setError("Suppression impossible. Vérifie la connexion et les droits du MJ.");
    } finally { setPending(false); }
  }
  return <>
    <button type="button" className="btn btn-small btn-quiet npc-delete"
      aria-label={compact ? `Supprimer ${name}` : "Supprimer ce PNJ"} title={`Supprimer ${name}`}
      onClick={() => { setConfirmation(""); setError(""); setOpened(true); }}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" />
      </svg>
      {!compact && <span>Supprimer<span className="npc-delete-long"> ce PNJ</span></span>}
    </button>
    {opened && <dialog ref={dialog} className="buy npc-delete-dialog" aria-label="Supprimer le PNJ"
      onClose={() => setOpened(false)} onCancel={e => { if (pending) e.preventDefault(); }}>
      <form onSubmit={e => { e.preventDefault(); void remove(); }}>
        <h2>Supprimer « {name} » ?</h2>
        <p>La fiche de jeu, ses notes et son inventaire seront supprimés définitivement. Le récit de la Chronique sera conservé.</p>
        <label className="field">
          <span className="field-label">Recopie le nom du PNJ pour confirmer</span>
          <input required autoFocus autoComplete="off" disabled={pending} value={confirmation} onChange={e => setConfirmation(e.target.value)} />
        </label>
        {error && <p role="alert">{error}</p>}
        <div className="buy-actions">
          <button type="button" className="btn" disabled={pending} onClick={() => dialog.current?.close()}>Annuler</button>
          <button type="submit" className="btn npc-delete" disabled={!matches || pending}>Supprimer définitivement</button>
        </div>
      </form>
    </dialog>}
  </>;
}
