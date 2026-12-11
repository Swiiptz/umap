import { useState } from "react";
import { Link } from "react-router-dom";
import { useSession } from "../../auth/SessionProvider";
import { useBackend } from "../../data/BackendProvider";
import type { Realm } from "../../data/cosmology";
import { mapImage, paths } from "../../data/places";
import { useMaps } from "../../data/usePlaces";
import { MapGlyph } from "../../ui/PinGlyph";
import { AddMapForm } from "./MapForms";
import "../place-map.css";

/** Les cartes d'un royaume, en vignettes, dans sa fiche de l'Atlas. Le MJ peut en ajouter. */
export function RealmMaps({ realm }: { realm: Realm }) {
  const backend = useBackend();
  const { role } = useSession();
  const { maps, custom } = useMaps();
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  const isMj = role === "mj";
  const list = maps.filter((m) => m.realm === realm.id);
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
          onCancel={() => setAdding(false)}
          onSave={(m) => {
            setAdding(false);
            setError("");
            backend.setDoc(paths.customMaps, { list: [...(custom?.list ?? []), m] }).catch(() => setError("La carte n'a pas pu être ajoutée."));
          }}
        />
      )}
    </>
  );
}
