import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useDoc } from "../data/BackendProvider";
import { isVisible, REALMS, type Discoveries } from "../data/cosmology";
import { paths, type Spotlight } from "../data/places";
import { useMaps } from "../data/usePlaces";
import { useFresh } from "../pages/map/useTableMap";
import { MapGlyph } from "../ui/PinGlyph";
import { Rune } from "../ui/runes";

const LIFE = 7000;

/** Ce que le MJ montre ou révèle, chez les joueurs : un nom qui s'efface seul. Rien à accepter, personne n'est déplacé. */
export function TableSpotlight() {
  const spot = useFresh(useDoc<Spotlight>(paths.spotlight), LIFE);
  const unlocked = useDoc<Discoveries>("shared/unlocked");
  const { maps } = useMaps();
  const { pathname } = useLocation();
  const known = useRef<Set<string> | null>(null);
  const [realm, setRealm] = useState<(typeof REALMS)[number] | null>(null);

  useEffect(() => {
    if (unlocked === undefined) return;
    const ids = new Set(unlocked?.list ?? ["earth"]);
    const visible = REALMS.filter(r => isVisible(r, ids));
    const before = known.current;
    known.current = new Set(visible.map(r => r.id));
    setRealm(r => r && !known.current!.has(r.id) ? null : r);
    const fresh = before && visible.find(r => !before.has(r.id));
    if (fresh) setRealm(fresh);
  }, [unlocked]);
  useEffect(() => {
    if (!realm) return;
    const timer = setTimeout(() => setRealm(null), LIFE);
    return () => clearTimeout(timer);
  }, [realm]);

  // sur la carte montrée, un repère marque déjà l'endroit ; dans l'Atlas, le royaume apparaît sous les yeux
  const map = spot && pathname !== `/lieux/${spot.map}` ? maps.find(m => m.key === spot.map) : undefined;
  const shown = pathname === "/" ? null : realm;
  return <div className="table-notice" role="status">
    {(map || shown) && <p>
      {map ? <MapGlyph name="montrer"/> : <Rune name={shown!.rune}/>}
      <span>{map ? "Le MJ montre" : "Royaume révélé"}<strong>{map?.name ?? shown!.name}</strong></span>
    </p>}
  </div>;
}
