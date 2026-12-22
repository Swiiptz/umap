import { useState } from "react";
import { ficheTitle, type Fiche } from "../../data/chronique";
import { MapGlyph } from "../../ui/PinGlyph";
import { searchPoints } from "./pointSearch";

export interface NpcChoice { id: string; data: Fiche; faction?: string; where?: string }
const SHOWN = 6;

/** Choisir un PNJ de la Chronique : les derniers modifiés d'abord, puis par nom, faction ou lieu. */
export function NpcPicker({ fiches, value, onChoose }: { fiches: NpcChoice[]; value?: string; onChoose(id: string): void }) {
  const [query, setQuery] = useState("");
  const rows = fiches.map((f) => ({ ...f, title: ficheTitle(f.data) }));
  const found = query.trim()
    ? searchPoints(rows.map((r) => ({ row: r, data: { name: r.title, tags: [r.faction, r.where].filter((t): t is string => !!t) } })), query).map((x) => x.row)
    : rows.sort((a, b) => Number(b.id === value) - Number(a.id === value) || (b.data.updatedAt ?? b.data.createdAt ?? 0) - (a.data.updatedAt ?? a.data.createdAt ?? 0));
  const more = found.length - SHOWN;
  return (
    <div className="pm-npc" role="group" aria-label="PNJ de la Chronique">
      {fiches.length > SHOWN && <input type="search" className="pm-npc-search" value={query} aria-label="Chercher un PNJ" placeholder={`Chercher parmi ${fiches.length} PNJ…`}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing && found[0]) { e.preventDefault(); onChoose(found[0].id); } }} />}
      <div className="pm-npc-list">
        {found.slice(0, SHOWN).map((f) => (
          <button key={f.id} type="button" aria-pressed={f.id === value} onClick={() => onChoose(f.id)}>
            <span className="pm-npc-name">{f.title}</span>
            {(f.faction || f.where) && <small>{[f.faction, f.where].filter(Boolean).join(" · ")}</small>}
            {(f.data.hidden || !!f.data.only?.length) && <MapGlyph name="masque" size={14} />}
          </button>
        ))}
      </div>
      {!found.length && <p role="status">Aucun PNJ de ce nom.</p>}
      {more > 0 && <p>{more} autre{more > 1 ? "s" : ""} · précise ta recherche</p>}
    </div>
  );
}
