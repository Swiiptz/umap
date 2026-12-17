import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useDoc } from "../data/BackendProvider";
import { isVisible, REALMS, realmById, type Discoveries } from "../data/cosmology";
import { paths, type Spotlight } from "../data/places";
import { useMaps } from "../data/usePlaces";
import { MapGlyph } from "../ui/PinGlyph";
import { Rune } from "../ui/runes";

type Invitation = { spot: Spotlight } | { realm: string };

/** Un seul signal à la fois. Ne jamais interrompre un jet ou une saisie. */
export function TableSpotlight() {
  const spot = useDoc<Spotlight>(paths.spotlight);
  const unlocked = useDoc<Discoveries>("shared/unlocked");
  const { maps, loaded } = useMaps();
  const { pathname } = useLocation();
  const seen = useRef<number | null>(null);
  const known = useRef<Set<string> | null>(null);
  const [invite, setInvite] = useState<Invitation | null>(null);

  useEffect(() => {
    if (unlocked === undefined) return;
    const ids = new Set(unlocked?.list ?? ["earth"]);
    const visible = REALMS.filter(r => isVisible(r,ids));
    const before = known.current;
    known.current = new Set(visible.map(r => r.id));
    if (!before || pathname === "/") return;
    const fresh = visible.find(r => !before.has(r.id));
    if (fresh) setInvite({ realm: fresh.id });
  }, [unlocked, pathname]);

  useEffect(() => {
    if (spot === undefined || !loaded) return;
    const last = seen.current;
    seen.current = Math.max(last ?? 0,spot?.at ?? 0);
    if (last === null || !spot || spot.at <= last) return;
    if (maps.some(m => m.key === spot.map)) setInvite({spot});
  }, [spot, loaded, maps]);

  useEffect(() => {
    if (!invite) return;
    const timer = setTimeout(() => setInvite(null), 30000);
    return () => clearTimeout(timer);
  }, [invite]);

  if (!invite) return null;
  const focus = "spot" in invite ? invite.spot : null;
  const map = focus && maps.find(m => m.key === focus.map);
  const realm = "realm" in invite ? realmById.get(invite.realm) : null;
  if (!map && (!realm || pathname === "/" || !isVisible(realm,new Set(unlocked?.list)))) return null;
  return <aside className="table-invite" aria-label="Invitation de la table">
    <Link to={map ? `/lieux/${map.key}` : "/"} state={map ? {focus} : {realm:realm?.id}}
      onClick={() => setInvite(null)} viewTransition>
      {realm ? <Rune name={realm.rune}/> : <MapGlyph name="montrer"/>}
      <span role="status">{map ? "Le MJ vous invite" : "Royaume révélé"}
        <strong>{map?.name ?? realm?.name}</strong>
      </span>
    </Link>
    <button className="shell-action" aria-label="Ignorer l’invitation" onClick={() => setInvite(null)}>
      <MapGlyph name="fermer"/>
    </button>
  </aside>;
}
