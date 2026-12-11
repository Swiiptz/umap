import { useEffect, useRef, useState, type ReactNode } from "react";
import { COLOR_NAME, HIGHLIGHT_COLORS, PIN_COLORS, PIN_ICONS, PIN_ICON_LABEL, pinIcon, slugify, type Pin, type PinLink, type PlaceMap } from "../../data/places";
import { PinGlyph } from "../../ui/PinGlyph";

/** Fenêtre modale à double filet, refermée par Échap ou Annuler. */
function Dialog({ title, onCancel, onSubmit, children, actions }: { title: string; onCancel(): void; onSubmit(): void; children: ReactNode; actions: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (ref.current && !ref.current.open) ref.current.showModal();
  }, []);
  return (
    <dialog ref={ref} className="pm-dialog" aria-labelledby="pm-form-title" onCancel={(e) => (e.preventDefault(), onCancel())}>
      <form
        method="dialog"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
      >
        <h2 id="pm-form-title">{title}</h2>
        {children}
        <div className="pm-dialog-actions">{actions}</div>
      </form>
    </dialog>
  );
}

function Swatches({ colors, value, onChange, legend = "Couleur" }: { colors: string[]; value?: string; onChange(c: string): void; legend?: string }) {
  return (
    <fieldset className="pm-choices">
      <legend className="field-label">{legend}</legend>
      {colors.map((c) => (
        <button key={c} type="button" className="pm-swatch" style={{ background: c }} aria-pressed={value === c} aria-label={COLOR_NAME[c] ?? c} title={COLOR_NAME[c]} onClick={() => onChange(c)} />
      ))}
    </fieldset>
  );
}

function Actions({ onCancel, onDelete, deleteLabel, disabled }: { onCancel(): void; onDelete?: () => void; deleteLabel: string; disabled?: boolean }) {
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      {onDelete &&
        (confirm ? (
          <button type="button" className="btn is-danger" onClick={onDelete}>
            Supprimer « {deleteLabel} »
          </button>
        ) : (
          <button type="button" className="btn" onClick={() => setConfirm(true)}>
            Supprimer
          </button>
        ))}
      <span className="pm-grow" />
      <button type="button" className="btn" onClick={onCancel}>
        Annuler
      </button>
      <button type="submit" className="btn btn-primary" disabled={disabled}>
        Enregistrer
      </button>
    </>
  );
}

export interface LinkTarget {
  value: string;
  label: string;
}

/** Point ou texte posé sur la carte. `scope` : partagé avec la table, ou visible de moi seul. */
export function PinForm({
  initial,
  isNew,
  isMj,
  isPrivate,
  links,
  onSave,
  onCancel,
  onDelete,
}: {
  initial: Pin;
  isNew: boolean;
  isMj: boolean;
  isPrivate: boolean;
  links: LinkTarget[];
  onSave(pin: Pin, isPrivate: boolean): void;
  onCancel(): void;
  onDelete?: () => void;
}) {
  const label = initial.kind === "label";
  const [pin, setPin] = useState<Pin>({ ...initial, icon: label ? undefined : pinIcon(initial.icon) });
  const [tags, setTags] = useState((initial.tags ?? []).join(", "));
  const [priv, setPriv] = useState(isPrivate);
  const link = pin.link?.map ? `map:${pin.link.map}` : pin.link?.realm ? `realm:${pin.link.realm}` : "";
  const setLink = (v: string) => {
    const [kind, id] = v.split(":");
    const next: PinLink | undefined = kind === "map" ? { map: id } : kind === "realm" ? { realm: id } : undefined;
    setPin({ ...pin, link: next });
  };
  const title = label ? (isNew ? "Nouveau texte" : "Modifier le texte") : isNew ? "Nouveau point" : "Modifier le point";
  const submit = () => {
    if (!pin.name.trim()) return;
    const clean: Pin = { ...pin, name: pin.name.trim(), tags: tags.split(",").map((t) => t.trim()).filter(Boolean) };
    if (!clean.link) delete clean.link;
    if (priv) delete clean.hidden;
    onSave(clean, priv);
  };
  return (
    <Dialog
      title={title}
      onCancel={onCancel}
      onSubmit={submit}
      actions={<Actions onCancel={onCancel} onDelete={onDelete} deleteLabel={initial.name} disabled={!pin.name.trim()} />}
    >
      <label className="field">
        <span className="field-label">{label ? "Texte" : "Nom"}</span>
        <input required autoFocus value={pin.name} onChange={(e) => setPin({ ...pin, name: e.target.value })} />
      </label>
      {!label && (
        <fieldset className="pm-choices">
          <legend className="field-label">Pictogramme</legend>
          {PIN_ICONS.map((i) => (
            <button key={i} type="button" className="pm-choice" aria-pressed={pin.icon === i} aria-label={PIN_ICON_LABEL[i]} title={PIN_ICON_LABEL[i]} onClick={() => setPin({ ...pin, icon: i })}>
              <PinGlyph icon={i} size={20} />
            </button>
          ))}
        </fieldset>
      )}
      <Swatches colors={PIN_COLORS} value={pin.color} onChange={(c) => setPin({ ...pin, color: c })} />
      {label ? (
        <fieldset className="pm-choices pm-segmented">
          <legend className="field-label">Taille</legend>
          {(
            [
              [1, "Petit"],
              [1.6, "Moyen"],
              [2.4, "Grand"],
            ] as const
          ).map(([v, l]) => (
            <button key={v} type="button" className="pm-seg" aria-pressed={(pin.size ?? 1.6) === v} onClick={() => setPin({ ...pin, size: v })}>
              {l}
            </button>
          ))}
        </fieldset>
      ) : (
        <>
          <label className="field">
            <span className="field-label">Étiquettes</span>
            <input value={tags} placeholder="taverne, allié, danger" onChange={(e) => setTags(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">Notes</span>
            <textarea rows={4} value={pin.notes ?? ""} onChange={(e) => setPin({ ...pin, notes: e.target.value })} />
          </label>
          {links.length > 0 && (
            <label className="field">
              <span className="field-label">Mène vers</span>
              <select value={link} onChange={(e) => setLink(e.target.value)}>
                <option value="">Aucun lien</option>
                {links.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.label}
                  </option>
                ))}
              </select>
            </label>
          )}
        </>
      )}
      <div className="pm-checks">
        <label className="check">
          <input type="checkbox" checked={priv} onChange={(e) => setPriv(e.target.checked)} />
          Visible de moi seul
        </label>
        {isMj && !priv && (
          <label className="check">
            <input type="checkbox" checked={!!pin.hidden} onChange={(e) => setPin({ ...pin, hidden: e.target.checked })} />
            Caché aux joueurs
          </label>
        )}
      </div>
    </Dialog>
  );
}

export interface ZoneDraft {
  name: string;
  color: string;
  hidden?: boolean;
}

export function ZoneForm({ initial, isNew, onSave, onCancel, onDelete }: { initial: ZoneDraft; isNew: boolean; onSave(z: ZoneDraft): void; onCancel(): void; onDelete?: () => void }) {
  const [zone, setZone] = useState(initial);
  return (
    <Dialog
      title={isNew ? "Nouvelle zone" : "Modifier la zone"}
      onCancel={onCancel}
      onSubmit={() => zone.name.trim() && onSave({ ...zone, name: zone.name.trim() })}
      actions={<Actions onCancel={onCancel} onDelete={onDelete} deleteLabel={initial.name} disabled={!zone.name.trim()} />}
    >
      <label className="field">
        <span className="field-label">Nom</span>
        <input required autoFocus value={zone.name} placeholder="Domaine de la Fraternité Céleste" onChange={(e) => setZone({ ...zone, name: e.target.value })} />
      </label>
      <Swatches colors={[...PIN_COLORS, ...HIGHLIGHT_COLORS]} value={zone.color} onChange={(c) => setZone({ ...zone, color: c })} />
      <label className="check">
        <input type="checkbox" checked={!!zone.hidden} onChange={(e) => setZone({ ...zone, hidden: e.target.checked })} />
        Cachée aux joueurs
      </label>
    </Dialog>
  );
}

/** Ajout d'une carte par le MJ : l'image doit être servie par le site (maps/…) ou par une adresse publique. */
export function AddMapForm({ realm, realmName, taken, onSave, onCancel }: { realm: string; realmName: string; taken: string[]; onSave(m: PlaceMap): void; onCancel(): void }) {
  const [name, setName] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [image, setImage] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const src = /^https?:/.test(image) ? image : `${import.meta.env.BASE_URL}${image.replace(/^\//, "")}`;
  const submit = () => {
    if (!name.trim() || !image.trim()) return;
    setState("loading");
    const img = new Image();
    img.onload = () => {
      let key = slugify(name);
      for (let i = 2; taken.includes(key); i++) key = `${slugify(name)}-${i}`;
      onSave({ key, realm, name: name.trim(), subtitle: subtitle.trim(), image: image.trim().replace(/^\//, ""), width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => setState("error");
    img.src = src;
  };
  return (
    <Dialog
      title={`Nouvelle carte · ${realmName}`}
      onCancel={onCancel}
      onSubmit={submit}
      actions={
        <>
          <span className="pm-grow" />
          <button type="button" className="btn" onClick={onCancel}>
            Annuler
          </button>
          <button type="submit" className="btn btn-primary" disabled={!name.trim() || !image.trim() || state === "loading"}>
            {state === "loading" ? "Lecture de l'image…" : "Ajouter la carte"}
          </button>
        </>
      }
    >
      <label className="field">
        <span className="field-label">Nom</span>
        <input required autoFocus value={name} placeholder="Holyrood" onChange={(e) => setName(e.target.value)} />
      </label>
      <label className="field">
        <span className="field-label">Sous-titre</span>
        <input value={subtitle} placeholder="Le palais et son parc" onChange={(e) => setSubtitle(e.target.value)} />
      </label>
      <label className="field">
        <span className="field-label">Image</span>
        <input required value={image} placeholder="maps/holyrood.png ou https://…" onChange={(e) => (setImage(e.target.value), setState("idle"))} />
      </label>
      {image.trim() && state !== "error" && <img className="pm-map-preview" src={src} alt="" onError={() => setState("error")} />}
      {state === "error" && (
        <p className="pm-form-error" role="alert">
          Cette image ne s'ouvre pas. Vérifie le chemin (dossier public/maps du site) ou l'adresse.
        </p>
      )}
    </Dialog>
  );
}
