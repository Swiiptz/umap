import { Link } from "react-router-dom";
import { useDoc } from "../../data/BackendProvider";
import { ficheTitle } from "../../data/chronique";
import { knownAs, paths, pionSeen, type Fog, type Pion, type PlaceMap } from "../../data/places";
import { useCollection, useMaps } from "../../data/usePlaces";
import { Rune } from "../../ui/runes";
import type { FicheDoc, Index } from "./useChronique";

/** Un pion de ce PNJ : le lien n'existe que pour qui peut voir le pion sur sa carte. */
function Placement({ id, pion, map, isMj }: { id: string; pion: Pion; map: PlaceMap; isMj: boolean }) {
  const fog = useDoc<Fog>(paths.fog(map.key));
  if (!pionSeen(pion, map, fog, isMj)) return null;
  return (
    <Link className="inquiry-entry" to={`/lieux/${map.key}`}
      state={{ focus: { map: map.key, x: pion.x, y: pion.y, zoom: 2.5, item: `pion:${id}`, at: Date.now() } }}>
      <Rune name="matiere" size={16} /> Sur la carte · {map.name}{isMj && pion.hidden ? " (pion caché)" : ""}
    </Link>
  );
}

/** Où se trouve ce PNJ : ses pions sur les cartes, ou de quoi le poser pour le MJ. */
export function OnMap({ fiche, index, cited }: { fiche: FicheDoc; index: Index; cited: string[] }) {
  const pions = useCollection<Pion>(paths.pions);
  const { maps } = useMaps();
  if (!pions) return null;
  const placed = pions.flatMap((p) => {
    const map = p.data.fiche === fiche.id && maps.find((m) => m.key === p.data.map);
    return map && (index.isMj || knownAs(p.data, ficheTitle(fiche.data))) ? [{ ...p, map }] : [];
  });
  if (placed.length) return placed.map((p) => <Placement key={p.id} id={p.id} pion={p.data} map={p.map} isMj={index.isMj} />);
  const target = maps.find((m) => cited.includes(m.key)) ?? maps[0];
  if (!index.isMj || !target) return null;
  return (
    <Link className="inquiry-entry" to={`/lieux/${target.key}`} state={{ place: fiche.id }}>
      <Rune name="matiere" size={16} /> Placer sur la carte
    </Link>
  );
}
