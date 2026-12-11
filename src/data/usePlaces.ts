import { useEffect, useState } from "react";
import type { DocSnapshot } from "./backend";
import { useBackend, useDoc } from "./BackendProvider";
import { allMaps, paths, type CustomMaps } from "./places";

/** Toutes les cartes de lieux (livrées et ajoutées par le MJ). `loaded` reste faux tant que la liste du MJ n'est pas lue. */
export function useMaps() {
  const custom = useDoc<CustomMaps>(paths.customMaps);
  return { maps: allMaps(custom), custom: custom ?? null, loaded: custom !== undefined };
}

/** Abonnement à une collection ; `undefined` pendant le chargement. */
export function useCollection<T>(path: string): DocSnapshot<T>[] | undefined {
  const backend = useBackend();
  const [docs, setDocs] = useState<{ path: string; docs: DocSnapshot<T>[] } | undefined>(undefined);
  useEffect(() => backend.subscribeCollection<T>(path, (d) => setDocs({ path, docs: d })), [backend, path]);
  return docs?.path === path ? docs.docs : undefined;
}
