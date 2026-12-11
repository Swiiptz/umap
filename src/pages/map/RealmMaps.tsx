import { useState } from "react";
import { Link } from "react-router-dom";
import { useSession } from "../../auth/SessionProvider";
import { useBackend } from "../../data/BackendProvider";
import type { Realm } from "../../data/cosmology";
import { descendantCount, mapImage, mapTree, paths, rootMaps } from "../../data/places";
import { useMaps } from "../../data/usePlaces";
import { MapGlyph } from "../../ui/PinGlyph";
import { AddMapForm } from "./MapForms";
import "../place-map.css";

/** Les cartes d'un royaume, en vignettes, dans sa fiche de l'Atlas. Le MJ peut en ajouter. */
export function RealmMaps({ realm }: { realm: Realm }) {
  const backend = useBackend();
  const { role } = useSession();
  const { maps, custom, access } = useMaps();
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  const isMj = role === "mj";
  // seules les cartes principales : les autres s'ouvrent depuis leur carte parente
  const list = rootMaps(maps, realm.id);
  if (!list.length && !isMj) return null;

  return (
    <>
      <ul className="realm-maps" aria-label={`Cartes · ${realm.name}`}>
        {list.map((m) => (
          <li key={m.key}>
            <Link to={`/lieux/${m.key}`} className="realm-map">
              <img src={mapImage(m)} alt="" width={160} height={100} loading="lazy" />
              <span className="realm-map-name">{m.name}</span>
              {m.subtitle && <span className="realm-map-sub">{m.subtitle}</span>}
              {descendantCount(maps, m.key) > 0 && (
                <span className="realm-map-count">
                  <MapGlyph name="carte" size={13} />
                  {descendantCount(maps, m.key)} {descendantCount(maps, m.key) > 1 ? "cartes intérieures" : "carte intérieure"}
                </span>
              )}
            </Link>
          </li>
        ))}
        {isMj && (
          <li>
            <button type="button" className="realm-map is-add" onClick={() => setAdding(true)}>
              <span className="realm-map-plus">
                <MapGlyph name="plus" size={22} />
              </span>
              <span className="realm-map-name">Ajouter une carte</span>
            </button>
          </li>
        )}
      </ul>
      {error && (
        <p className="pm-form-error" role="alert">
          {error}
        </p>
      )}
      {adding && (
        <AddMapForm
          realm={realm.id}
          realmName={realm.name}
          taken={maps.map((m) => m.key)}
          parents={mapTree(maps, realm.id).map(({ map, depth }) => ({ key: map.key, label: map.name, depth }))}
          onCancel={() => setAdding(false)}
          onSave={(m) => {
            setAdding(false);
            setError("");
            // comme depuis une carte : fermée aux joueurs tant que le MJ ne l'ouvre pas (d'abord fermée, puis ajoutée)
            backend
              .setDoc(paths.mapAccess, { ...(access ?? {}), open: { ...(access?.open ?? {}), [m.key]: [] } })
              .then(() => backend.setDoc(paths.customMaps, { list: [...(custom?.list ?? []), m] }))
              .catch(() => setError("La carte n'a pas pu être ajoutée."));
          }}
        />
      )}
    </>
  );
}
