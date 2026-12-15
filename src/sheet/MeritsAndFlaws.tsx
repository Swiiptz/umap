import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useBackend } from "../data/BackendProvider";
import { changeMerit } from "../data/merits";
import { newId } from "../data/places";
import { CREATION, meritTotals, playerCanEditMerits, type Character } from "../rules/m20";
import { MERIT_CATEGORIES, MERIT_TEMPLATES, costLabel, type MeritField, type MeritOrFlaw } from "../rules/merits";
import { Rune } from "../ui/runes";
import "./merits.css";

const groups = [
  { field: "merits", title: "Atouts", label: "un atout", rune: "esprit" },
  { field: "flaws", title: "Handicaps", label: "un handicap", rune: "entropie" },
] as const;
const points = (n: number) => `${n} ${n > 1 ? "pts" : "pt"}`;
type Selection = { field: MeritField; item?: MeritOrFlaw };

function MeritLists({ c, edit, creation = false, compact = false }: {
  c: Character; edit?(selection: Selection): void; creation?: boolean; compact?: boolean;
}) {
  const { cost, flaws, credit } = meritTotals(c);
  return <div className="merit-lists">
    {groups.map(({ field, title, label, rune }) => {
      const list = c[field] ?? [];
      const total = field === "merits" ? cost : flaws;
      if (compact && !list.length) return null;
      return <div className="merit-group" key={field} data-sphere={rune}>
        <h3><Rune name={rune} size={20} />{title}
          {!compact && <span className="num">{creation && field === "flaws"
            ? `+${credit} / ${CREATION.flawsMax} pts de bonus` : points(total)}</span>}
        </h3>
        {list.length ? <ul>
          {list.map(item => <li key={item.id}>
            <div className="merit-heading">
              <strong>{item.name}</strong>
              <span className="num">{points(item.points)}</span>
              {edit && <button type="button" className="btn btn-small btn-quiet"
                aria-label={`Modifier ${item.name}`} onClick={() => edit({ field, item })}>Modifier</button>}
            </div>
            {!compact && item.category && <small>{item.category}</small>}
            {item.effect && <p>{item.effect}</p>}
          </li>)}
        </ul> : <p className="cs-empty">{field === "merits" ? "Aucun atout." : "Aucun handicap."}</p>}
        {creation && field === "flaws" && flaws > credit && <p className="merit-warning">
          Sur {points(flaws)} de handicaps, seuls {points(credit)} comptent à la création.
        </p>}
        {edit && <button type="button" className="btn merit-add" onClick={() => edit({ field })}>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h12M8 2v12" stroke="currentColor" strokeWidth="1.5" /></svg>
          Ajouter {label}
        </button>}
      </div>;
    })}
  </div>;
}

export function MeritSummary({ c }: { c: Character }) {
  return <details className="merit-summary">
    <summary>Atouts et handicaps · {(c.merits?.length ?? 0) + (c.flaws?.length ?? 0)}</summary>
    <MeritLists c={c} compact />
    <Link to="?vue=identite#atouts">Ouvrir dans Identité</Link>
  </details>;
}

export function MeritsAndFlaws({ c, path, isMj, npc, save }: {
  c: Character; path: string; isMj: boolean; npc: boolean; save(p: Partial<Character>): Promise<void>;
}) {
  const backend = useBackend();
  const [selection, setSelection] = useState<Selection>();
  const [error, setError] = useState("");
  const editable = isMj || (!npc && playerCanEditMerits(c));
  const creation = !!c.creationMode && !npc;
  return <>
    <MeritLists c={c} edit={editable ? setSelection : undefined} creation={creation} />
    <div className="merit-options">
      {creation && <p>Les atouts coûtent des points de bonus. Les handicaps peuvent en rapporter jusqu’à {CREATION.flawsMax}.</p>}
      {!editable && <p>Le MJ peut modifier ces traits ou t’autoriser à le faire.</p>}
      {isMj && !npc && <label className="field">
        <span className="field-label">Modification par le joueur</span>
        <select value={c.meritAccess ?? "creation"} onChange={event => {
          setError("");
          void save({ meritAccess: event.target.value as Character["meritAccess"] })
            .catch(() => setError("Impossible de modifier l’accès du joueur."));
        }}>
          <option value="creation">À la création uniquement</option>
          <option value="always">En création et en campagne</option>
          <option value="gm">Jamais · MJ uniquement</option>
        </select>
      </label>}
      {error && <p role="alert">{error}</p>}
    </div>
    {selection && <MeritDialog {...selection} close={() => setSelection(undefined)}
      submit={after => changeMerit(backend, path, isMj, selection.field, selection.item, after)} />}
  </>;
}

function MeritDialog({ field, item, close, submit }: Selection & {
  close(): void; submit(after: MeritOrFlaw | null): Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState(item?.name ?? "");
  const [category, setCategory] = useState<MeritOrFlaw["category"]>(item?.category ?? "");
  const [value, setValue] = useState(String(item?.points || 1));
  const [effect, setEffect] = useState(item?.effect ?? "");
  const [removing, setRemoving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isFlaw = field === "flaws";
  const genetic = isFlaw && category === "Génétique";
  const templates = MERIT_TEMPLATES[field];
  const title = item ? (isFlaw ? "Modifier le handicap" : "Modifier l’atout") : (isFlaw ? "Ajouter un handicap" : "Ajouter un atout");

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  async function commit(after: MeritOrFlaw | null) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await submit(after);
      close();
    } catch (reason) {
      setError(reason instanceof Error && !("code" in reason) ? reason.message : "Enregistrement impossible. Réessaie.");
      setBusy(false);
    }
  }

  return <dialog ref={dialog} className="buy merit-dialog" aria-labelledby="merit-title" onCancel={event => {
    event.preventDefault();
    if (!busy) close();
  }}>
    <form onSubmit={event => {
      event.preventDefault();
      if (!removing && name.trim()) void commit({
        id: item?.id ?? newId(), name: name.trim(), category, points: genetic ? 0 : Number(value), effect: effect.trim(),
      });
    }}>
      <h2 id="merit-title">{title}</h2>
      {!item && <label className="field">
        <span className="field-label">Modèle M20</span>
        <select defaultValue="" onChange={event => {
          const template = templates.find(t => t.name === event.target.value);
          setName(template?.name ?? "");
          setCategory(template?.category ?? "");
          setValue(String(template?.costs[0] ?? 1));
          setEffect(template?.effect ?? "");
        }}>
          <option value="">Saisie libre</option>
          {templates.map(t => <option key={t.name} value={t.name}>{t.name} · {costLabel(t.costs)}</option>)}
        </select>
      </label>}
      <label className="field">
        <span className="field-label">Nom</span>
        <input required value={name} onChange={e => setName(e.target.value)} />
      </label>
      <div className="merit-values">
        <label className="field">
          <span className="field-label">Catégorie</span>
          <select value={category} onChange={e => setCategory(e.target.value as MeritOrFlaw["category"])}>
            <option value="">Au choix</option>
            {MERIT_CATEGORIES.filter(k => isFlaw || k !== "Génétique").map(k => <option key={k}>{k}</option>)}
          </select>
        </label>
        <label className="field">
          <span className="field-label">Points</span>
          <input required type="number" inputMode="numeric" min={genetic ? 0 : 1} step={1} disabled={genetic}
            value={genetic ? "0" : value} onChange={e => setValue(e.target.value)} />
        </label>
      </div>
      {genetic && <p>Un handicap génétique lié à une Amélioration ne rapporte aucun point de bonus.</p>}
      <label className="field">
        <span className="field-label">Effet en jeu</span>
        <textarea value={effect} rows={4} onChange={e => setEffect(e.target.value)} placeholder="Quand intervient ce trait et que change-t-il pour ton personnage ?" />
      </label>
      {error && <p role="alert">{error}</p>}
      {removing && <p role="alert">Retirer « {item?.name} » de la fiche ?</p>}
      <div className="buy-actions">
        {item && !removing && <button type="button" className="btn btn-quiet merit-remove" disabled={busy}
          onClick={() => setRemoving(true)}>Retirer</button>}
        <button type="button" className="btn" disabled={busy} onClick={() => removing ? setRemoving(false) : close()}>Annuler</button>
        {removing ? <button type="button" className="btn merit-remove" disabled={busy} onClick={() => void commit(null)}>
          Confirmer le retrait
        </button> : <button type="submit" className="btn btn-primary" disabled={busy || !name.trim()}>
          {item ? "Enregistrer" : "Ajouter"}
        </button>}
      </div>
    </form>
  </dialog>;
}
