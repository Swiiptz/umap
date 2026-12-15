import { useId } from "react";
import { DOC_TYPES, ficheTitle, kindOf, sortFiches, type Fiche, type FicheKind } from "../../data/chronique";
import { Rune } from "../../ui/runes";
import type { Index } from "./useChronique";

export const FIELDS = {
  seance: { title: "Titre de la séance", lead: "Résumé de la séance", hint: "Ce qu’il faudra retenir à la prochaine partie", body: "Journal de séance" },
  pnj: { title: "Nom du PNJ", lead: "Rôle ou occupation", hint: "Libraire, informatrice, mécène…", body: "Rencontres et relations" },
  faction: { title: "Nom de la faction", lead: "Objectif", hint: "Ce que cherche le groupe", body: "Histoire et alliances" },
  document: { title: "Titre du document", lead: "Provenance", hint: "Auteur, lieu de découverte ou source", body: "Transcription et annotations" },
  codex: { title: "Nom de l’entrée", lead: "Définition courte", hint: "Une phrase pour le retrouver dans le codex", body: "Connaissances" },
  evenement: { title: "Titre de l’événement", lead: "Fait marquant", hint: "Ce qui a changé dans le monde", body: "Déroulement et conséquences" },
} satisfies Record<FicheKind,{title:string;lead:string;hint:string;body:string}>;

export function FicheFields({ index, data, onChange, creating = false }: {
  index: Index;
  data: Fiche;
  onChange(patch: Partial<Fiche>): void;
  creating?: boolean;
}) {
  const id = useId();
  const kind = kindOf(data);
  const fields = FIELDS[kind];
  const options = (field: "category" | "season") => [...new Set(index.fiches.map(f => f.data[field]?.trim()).filter(Boolean))].sort();
  const connected = (type: FicheKind) => sortFiches(index.fiches.filter(f => kindOf(f.data) === type));
  const field = (k: "lead"|"title"|"when"|"date"|"number"|"category"|"season"|"image"|"place"|"relationship", label: string, hint = "", wide = false) => {
    const update = (v: string) => {
      if (k === "number" && v && (!Number.isInteger(+v) || +v < 1)) return;
      onChange({ [k]: k === "number" && v ? +v : v });
    };
    const list = k === "season" || k === "category";
    return <label key={k} className={`field${wide ? " chq-wide" : ""}`}>
      <span className="field-label">{label}</span>
      <input placeholder={hint} defaultValue={data[k] ?? ""} list={list ? id+k : undefined}
        required={k === "title"} autoFocus={k === "title"}
        type={k === "number" || k === "date" ? k : "text"} min={k === "number" ? 1 : undefined}
        onChange={e => { if (creating) update(e.target.value); }}
        onBlur={e => { if (!creating && e.target.value.trim() !== String(data[k] ?? "")) update(e.target.value.trim()); }} />
      {list && <datalist id={id+k}>{options(k).map(s => <option value={s} key={s}/>)}</datalist>}
    </label>;
  };
  return <div className="chq-settings-grid">
    {creating && field("title", fields.title, "", true)}
    {kind === "seance" && <>
      {field("number","Numéro")}
      {field("date","Date de la partie")}
    </>}
    {kind === "pnj" && <>
      <label className="field"><span className="field-label">Faction</span>
        <select value={data.faction || ""} onChange={e => onChange({ faction:e.target.value })}>
          <option value="">Sans faction</option>
          {connected("faction").map(f => <option key={f.id} value={f.id}>{ficheTitle(f.data)}</option>)}
        </select>
      </label>
      {field("relationship","Relation avec le groupe","Allié, rival, inconnu…")}
    </>}
    {kind === "document" && <label className="field"><span className="field-label">Nature</span>
      <select value={data.docType || "autre"} onChange={e => onChange({ docType:e.target.value as Fiche["docType"] })}>
        {DOC_TYPES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
      </select>
    </label>}
    {(kind === "evenement" || kind === "document") && <label className="field"><span className="field-label">{kind === "evenement" ? "Joué pendant" : "Obtenu pendant"}</span>
      <select value={data.seance || ""} onChange={e => onChange({ seance:e.target.value })}>
        <option value="">Aucune séance</option>
        {connected("seance").map(f => <option key={f.id} value={f.id}>{f.data.number ? `${f.data.number}. ` : ""}{ficheTitle(f.data)}</option>)}
      </select>
    </label>}
    {(kind === "seance" || kind === "evenement") && <>
      {!data.seance && field("season","Saison","Saison 1")}
      {field("when","Date dans le monde","31 octobre 1999")}
    </>}
    {kind === "codex" && field("category","Rubrique","Traditions, cosmologie…")}
    {(kind === "evenement" || kind === "faction") && field("place",kind === "faction" ? "Siège" : "Lieu","Édimbourg…")}
    {field("lead",fields.lead,fields.hint,true)}
    {(kind === "pnj" || kind === "faction" || kind === "document") && field("image",kind === "pnj" ? "Portrait" : kind === "faction" ? "Emblème" : "Image du document","https://… ou maps/…",true)}
    {kind === "seance" && index.pcs.length > 0 && <fieldset className="chq-visibility chq-wide">
      <legend className="field-label">Personnages présents</legend>
      <div className="chq-chiprow">{index.pcs.map(p => {
        const ids = data.present ?? [];
        const here = ids.includes(p.id);
        return <button type="button" className="chq-chip" key={p.id} aria-pressed={here} onClick={() => onChange({present:here ? ids.filter(x => x !== p.id) : [...ids,p.id]})}>{p.name}</button>;
      })}</div>
    </fieldset>}
    {index.isMj && <Visibility data={data} pcs={index.pcs} onChange={onChange}/>}
  </div>;
}

/** MJ : caché aux joueurs, visible de toute la table, ou réservé à certains personnages. */
function Visibility({ data, pcs, onChange }: { data: Fiche; pcs: Index["pcs"]; onChange(v: Partial<Fiche>): void }) {
  const only = data.only ?? [];
  const toggle = (uid: string) => {
    const base = data.hidden ? [] : only;
    const next = base.includes(uid) ? base.filter((x) => x !== uid) : [...base, uid];
    onChange({ hidden: !next.length, only: next });
  };
  return (
    <fieldset className="chq-visibility chq-wide">
      <legend className="field-label">Visible de</legend>
      <div className="chq-chiprow">
        <button type="button" className="chq-chip" aria-pressed={!!data.hidden} onClick={() => onChange({ hidden: true, only: [] })}>
          <Rune name="verrouille" size={14} />
          MJ uniquement
        </button>
        <button type="button" className="chq-chip" aria-pressed={!data.hidden && !only.length} onClick={() => onChange({ hidden: false, only: [] })}>
          Toute la table
        </button>
        {pcs.map((p) => (
          <button key={p.id} type="button" className="chq-chip" aria-pressed={!data.hidden && only.includes(p.id)} onClick={() => toggle(p.id)}>
            {p.name}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
