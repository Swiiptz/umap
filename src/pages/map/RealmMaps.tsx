import { useState } from "react";
import { Link } from "react-router-dom";
import { useSession } from "../../auth/SessionProvider";
import { useBackend } from "../../data/BackendProvider";
import type { Realm } from "../../data/cosmology";
import { type CustomMaps, moveMap, orderedMaps, descendantCount, mapImage, mapTransition, mapTree, paths, rootMaps } from "../../data/places";
import { useMaps } from "../../data/usePlaces";
import { MapGlyph } from "../../ui/PinGlyph";
import { AddMapForm } from "./MapForms";
import "../place-map.css";
import "./chrome.css";

/** Les cartes d'un royaume, en vignettes, dans sa fiche de l'Atlas. Le MJ peut en ajouter. */
export function RealmMaps({ realm }: { realm: Realm }) {
  const backend = useBackend();
  const { role } = useSession();
  const { maps, custom, access } = useMaps();
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  const isMj = role === "mj";
  // seules les cartes principales : les autres s'ouvrent depuis leur carte parente
  const list = orderedMaps(rootMaps(maps, realm.id), custom?.order?.[realm.id]);
  const [dragged, setDragged] = useState<string | null>(null);
  const reorder = async (key: string, target: number) => {
    if (!isMj || !list.some(m => m.key === key)) return;
    setError("");
    try {
      await backend.modifyDoc<CustomMaps>(paths.customMaps, current => ({
        order: { ...current?.order, [realm.id]: moveMap(list.map(m => m.key),key,target) },
      }));
    } catch { setError("Impossible de sauvegarder l’ordre des cartes."); }
  };
  if (!list.length && !isMj) return null;

  return (
    <>
      {list.length > 0 && <ul className="realm-maps" aria-label={`Cartes · ${realm.name}`}>
        {list.map((m,i) => (
          <li key={m.key} draggable={isMj && list.length > 1}
            onDragStart={e => { if (isMj) { e.dataTransfer.setData("text/plain",m.key); setDragged(m.key); } }}
            onDragOver={e => { if (dragged) e.preventDefault(); }}
            onDragEnd={() => setDragged(null)}
            onDrop={e => { if (dragged) { e.preventDefault(); void reorder(dragged,i); setDragged(null); } }}>
            <Link viewTransition to={`/lieux/${m.key}`} className="realm-map">
              <img style={{viewTransitionName: mapTransition(m.key)}} src={mapImage(m)} alt="" width={160} height={100} loading="lazy" />
              <span className="realm-map-name">{m.name}</span>
              {m.subtitle && <span className="realm-map-sub">{m.subtitle}</span>}
              {descendantCount(maps, m.key) > 0 && (
                <span className="realm-map-count">
                  <MapGlyph name="carte" size={13} />
                  {descendantCount(maps, m.key)} {descendantCount(maps, m.key) > 1 ? "cartes intérieures" : "carte intérieure"}
                </span>
              )}
            </Link>
            {isMj && list.length > 1 && <div className="realm-order">
              <button type="button" className="btn btn-small" disabled={!i} aria-label={`Avancer ${m.name}`} onClick={() => void reorder(m.key,i-1)}><MapGlyph name="retour" /></button>
              <span>{i+1} / {list.length}</span>
              <button type="button" className="btn btn-small" disabled={i === list.length-1} aria-label={`Reculer ${m.name}`} onClick={() => void reorder(m.key,i+1)}><MapGlyph name="retour" /></button>
            </div>}
          </li>
        ))}
      </ul>}
      {isMj && (
        <button type="button" className="btn btn-small realm-add" onClick={() => setAdding(true)}>
          <MapGlyph name="plus" /> Ajouter une carte
        </button>
      )}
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
              .then(() => backend.modifyDoc<CustomMaps>(paths.customMaps, current => ({ list: [...(current?.list ?? []), m] })))
              .catch(() => setError("La carte n'a pas pu être ajoutée."));
          }}
        />
      )}
    </>
  );
}
