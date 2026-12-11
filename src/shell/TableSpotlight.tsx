import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useSession } from "../auth/SessionProvider";
import { useDoc } from "../data/BackendProvider";
import { paths, type Spotlight } from "../data/places";
import { useMaps } from "../data/usePlaces";

/**
 * Chez un joueur connecté : quand le MJ montre un lieu à la table, la carte s'ouvre sur ce point.
 * Seuls les signaux envoyés après l'ouverture de l'application comptent, et seulement vers une carte ouverte au personnage.
 */
export function TableSpotlight() {
  const { role } = useSession();
  const spot = useDoc<Spotlight>(role === "mj" ? null : paths.spotlight);
  const { maps, loaded } = useMaps();
  const navigate = useNavigate();
  const seen = useRef<number | null>(null);

  useEffect(() => {
    if (spot === undefined || !loaded) return;
    if (seen.current === null) {
      seen.current = spot?.at ?? 0;
      return;
    }
    if (!spot || spot.at <= seen.current) return;
    seen.current = spot.at;
    if (maps.some((m) => m.key === spot.map)) navigate(`/lieux/${spot.map}`, { state: { focus: spot } });
  }, [spot, loaded, maps, navigate]);

  return null;
}
