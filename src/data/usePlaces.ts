import { useEffect, useMemo, useState } from "react";
import { useSession } from "../auth/SessionProvider";
import type { DocSnapshot } from "./backend";
import { useBackend, useDoc } from "./BackendProvider";
import { REALMS, isVisible } from "./cosmology";
import { allMaps, isOpenTo, mapAncestors, paths, type CustomMaps, type MapAccess, type PlaceMap } from "./places";

/**
 * Les cartes de lieux (livrées et ajoutées par le MJ).
 * Pour un joueur, `maps` ne garde que celles où son personnage peut aller : royaume dévoilé dans l'Atlas,
 * carte ouverte à son personnage, et de même pour chaque carte qui la contient.
 * `all` : toutes les cartes, pour savoir qu'un lieu existe mais reste fermé.
 */
export function useMaps() {
  const { user, role } = useSession();
  const custom = useDoc<CustomMaps>(paths.customMaps);
  const access = useDoc<MapAccess>(paths.mapAccess);
  const unlocked = useDoc<{ list?: string[] }>("shared/unlocked");
  const all = useMemo(() => allMaps(custom), [custom]);
  const maps = useMemo(() => {
    if (role === "mj") return all;
    const realms = new Set(unlocked?.list ?? []);
    const open = (m: PlaceMap) => {
      const r = REALMS.find((x) => x.id === m.realm);
      return (!r || isVisible(r, realms)) && isOpenTo(access, m.key, user.uid);
    };
    return all.filter((m) => open(m) && mapAncestors(all, m).every(open));
  }, [all, role, unlocked, access, user.uid]);
  return { maps, all, custom: custom ?? null, access: access ?? null, loaded: custom !== undefined && access !== undefined && unlocked !== undefined };
}

/** Abonnement à une collection ; `undefined` pendant le chargement, ou si `path` est `null` (rien à écouter). */
export function useCollection<T>(path: string | null): DocSnapshot<T>[] | undefined {
  const backend = useBackend();
  const [docs, setDocs] = useState<{ path: string; docs: DocSnapshot<T>[] } | undefined>(undefined);
  useEffect(() => (path ? backend.subscribeCollection<T>(path, (d) => setDocs({ path, docs: d })) : undefined), [backend, path]);
  return docs?.path === path ? docs.docs : undefined;
}
