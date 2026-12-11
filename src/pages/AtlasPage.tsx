import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useDoc } from "../data/BackendProvider";
import { RealmMaps } from "./map/RealmMaps";
import { REALMS, type Strate } from "../data/cosmology";
import { RealmSheet, StrataNav } from "../proto/ProtoPage";
import "./atlas.css";

const Cosmos = lazy(() => import("../proto/Cosmos"));

interface Unlocked {
  list: string[];
}

/**
 * L'Atlas : la carte de l'Umbra en strates (« Gravure céleste »).
 * Les royaumes apparaissent quand le MJ les révèle (document partagé `shared/unlocked`) ;
 * un royaume révélé pendant qu'on regarde la carte surgit avec son éclat.
 */
export function AtlasPage() {
  const doc = useDoc<Unlocked>("shared/unlocked");
  const unlocked = useMemo(() => new Set(doc?.list ?? []), [doc]);
  const [reveal, setReveal] = useState<{ id: string; at: number } | null>(null);
  // retour d'une carte de lieu : la fiche du royaume se rouvre
  const back = (useLocation().state as { realm?: string } | null)?.realm ?? null;
  const [selected, setSelected] = useState<string | null>(back);
  const [focus, setFocus] = useState<Strate | null>(null);
  const overlay = useRef<HTMLDivElement>(null);

  // un déblocage reçu en direct : on joue la révélation du dernier royaume apparu
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (doc === undefined) return;
    const before = seen.current;
    seen.current = unlocked;
    if (!before) return;
    const fresh = [...unlocked].filter((id) => !before.has(id));
    if (fresh.length) setReveal({ id: fresh[fresh.length - 1], at: performance.now() });
  }, [doc, unlocked]);

  const realm = useMemo(() => REALMS.find((r) => r.id === selected) ?? null, [selected]);

  return (
    <div className="proto proto-gravure atlas">
      <h1 className="visually-hidden">Atlas de l'Umbra</h1>
      <Suspense fallback={<div className="proto-loading">Ouverture de l'Umbra…</div>}>
        <Cosmos skin="gravure" unlocked={unlocked} reveal={reveal} selected={selected} onSelect={setSelected} overlay={overlay} focus={focus} />
      </Suspense>
      <div ref={overlay} className="proto-overlay" />


      <p className="fly-hint atlas-hint">
        <kbd>Z</kbd>
        <kbd>Q</kbd>
        <kbd>S</kbd>
        <kbd>D</kbd> ou flèches pour se balader · <kbd>R</kbd>/<kbd>F</kbd> monter, descendre · molette pour zoomer
      </p>

      <StrataNav
        focus={focus}
        unlocked={unlocked}
        onFocus={(f) => {
          setSelected(null);
          setFocus(f);
        }}
      />
      {realm && (
        <RealmSheet
          realm={realm}
          onClose={() => setSelected(null)}
          actions={<RealmMaps realm={realm} />}
        />
      )}
    </div>
  );
}
