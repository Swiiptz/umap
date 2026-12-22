import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { PLANES, COLOR_NAME, HIGHLIGHT_COLORS, PIN_COLORS, PIN_ICONS, PIN_ICON_LABEL, pinIcon, slugify, type Pin, type PinLink, type PlaceMap } from "../../data/places";
import { PinGlyph } from "../../ui/PinGlyph";
import { ChroniclePicker } from "../chronique/InChronicle";

/** Fenêtre modale à double filet, refermée par Échap ou Annuler. */
export function Dialog({ title, onCancel, onSubmit, children, actions }: { title: string; onCancel(): void; onSubmit(): void; children: ReactNode; actions: ReactNode }) {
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

export interface CharacterChoice {
  id: string;
  name: string;
}

/** MJ : à qui l'élément est révélé, toute la table ou certains personnages. */
function Audience({ characters, value, onChange }: { characters: CharacterChoice[]; value?: string[]; onChange(only: string[] | undefined): void }) {
  if (!characters.length) return null;
  const only = value ?? [];
  const toggle = (id: string) => {
    const next = only.includes(id) ? only.filter((x) => x !== id) : [...only, id];
    onChange(next.length ? next : undefined);
  };
  return (
    <fieldset className="pm-choices">
      <legend className="field-label">Visible de</legend>
      <button type="button" className="pm-chip" aria-pressed={!only.length} onClick={() => onChange(undefined)}>
        Toute la table
      </button>
      {characters.map((c) => (
        <button key={c.id} type="button" className="pm-chip" aria-pressed={only.includes(c.id)} onClick={() => toggle(c.id)}>
          {c.name}
        </button>
      ))}
    </fieldset>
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
  /** Rubrique de la liste (« Cartes · Terre », « Royaumes de l'Atlas »). */
  group: string;
  /** Image de la carte, pour y choisir le point d'arrivée. */
  image?: string;
}

/** Miniature de la carte d'arrivée : un clic (ou les flèches) place le point où l'on arrive. */
function ArrivalPicker({ image, name, value, onChange }: { image: string; name: string; value: { x: number; y: number }; onChange(p: { x: number; y: number }): void }) {
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  const pick = (e: ReactPointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    onChange({ x: clamp((e.clientX - r.left) / r.width), y: clamp((e.clientY - r.top) / r.height) });
  };
  const nudge = (e: ReactKeyboardEvent) => {
    const d = e.shiftKey ? 0.1 : 0.02;
    const move: Record<string, [number, number]> = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] };
    const m = move[e.key];
    if (!m) return;
    e.preventDefault();
    onChange({ x: clamp(value.x + m[0]), y: clamp(value.y + m[1]) });
  };
  return (
    <div className="field">
      <span className="field-label" id="pm-arrival-label">
        Arrivée sur {name}
      </span>
      <div
        className="pm-arrival"
        role="slider"
        tabIndex={0}
        aria-labelledby="pm-arrival-label"
        aria-valuetext={`${Math.round(value.x * 100)} % depuis la gauche, ${Math.round(value.y * 100)} % depuis le haut`}
        onPointerDown={pick}
        onKeyDown={nudge}
      >
        <img src={image} alt="" draggable={false} />
        <span className="pm-arrival-mark" style={{ left: `${value.x * 100}%`, top: `${value.y * 100}%` }} aria-hidden="true" />
      </div>
    </div>
  );
}

/** Point ou texte posé sur la carte. `scope` : partagé avec la table, ou visible de moi seul. */
export function PinForm({
  initial,
  isNew,
  isMj,
  isPrivate,
  links,
  characters = [],
  onSave,
  onCancel,
  onDelete,
}: {
  characters?: CharacterChoice[];
  initial: Pin;
  isNew: boolean;
  isMj: boolean;
  isPrivate: boolean;
  links: LinkTarget[];
  /** `arrival` : où poser le passage retour sur la carte d'arrivée, ou null pour ne pas en créer. */
  onSave(pin: Pin, isPrivate: boolean, arrival: { x: number; y: number } | null): void;
  onCancel(): void;
  onDelete?: () => void;
}) {
  const label = initial.kind === "label";
  const model = initial.kind === "model";
  const [back, setBack] = useState(true);
  const [arrival, setArrival] = useState({ x: 0.5, y: 0.5 });
  const [pin, setPin] = useState<Pin>({ ...initial, icon: label ? undefined : pinIcon(initial.icon) });
  const [tags, setTags] = useState((initial.tags ?? []).join(", "));
  const [priv, setPriv] = useState(isPrivate);
  const [hasMore] = useState(!!(initial.link || initial.tags?.length || initial.photos?.length || initial.ficheIds?.length || initial.glow || initial.planes?.some(p => p !== "Physique")));
  const link = pin.link?.map ? `map:${pin.link.map}` : pin.link?.realm ? `realm:${pin.link.realm}` : "";
  const setLink = (v: string) => {
    const [kind, id] = v.split(":");
    const next: PinLink | undefined = kind === "map" ? { map: id } : kind === "realm" ? { realm: id } : undefined;
    setPin({ ...pin, link: next });
    setArrival({ x: 0.5, y: 0.5 });
  };
  const title = label ? (isNew ? "Nouveau texte" : "Modifier le texte") : model ? "Modifier le lieu" : isNew ? "Nouveau point" : "Modifier le point";
  // un passage retour n'a de sens que vers une nouvelle carte, et pour un élément partagé
  const canReturn = !priv && !!pin.link?.map && pin.link.map !== initial.link?.map;
  const submit = () => {
    if (!pin.name.trim()) return;
    const clean: Pin = { ...pin, name: pin.name.trim(), tags: tags.split(",").map((t) => t.trim()).filter(Boolean) };
    if (!clean.link) delete clean.link;
    if (priv) delete clean.hidden;
    if (priv || clean.hidden || !clean.only?.length) delete clean.only;
    onSave(clean, priv, canReturn && back ? arrival : null);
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
      {!label && !model && (
        <fieldset className="pm-choices">
          <legend className="field-label">Pictogramme</legend>
          {PIN_ICONS.map((i) => (
            <button key={i} type="button" className="pm-choice" aria-pressed={pin.icon === i} aria-label={PIN_ICON_LABEL[i]} title={PIN_ICON_LABEL[i]} onClick={() => setPin({ ...pin, icon: i })}>
              <PinGlyph icon={i} size={20} />
            </button>
          ))}
        </fieldset>
      )}
      {!model && <Swatches colors={PIN_COLORS} value={pin.color} onChange={(c) => setPin({ ...pin, color: c })} />}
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
            <span className="field-label">Notes</span>
            <textarea rows={4} value={pin.notes ?? ""} onChange={(e) => setPin({ ...pin, notes: e.target.value })} />
          </label>
        </>
      )}
      <fieldset className="pm-choices pm-segmented">
        <legend className="field-label">Qui le voit ?</legend>
        <button type="button" className="pm-seg" aria-pressed={!priv && !pin.hidden} onClick={() => { setPriv(false); setPin({ ...pin, hidden: false }); }}>{isMj ? "La table" : "Toute la table"}</button>
        {isMj && <button type="button" className="pm-seg" aria-pressed={!priv && !!pin.hidden} onClick={() => { setPriv(false); setPin({ ...pin, hidden: true }); }} title="Les joueurs ne le voient pas">Caché</button>}
        <button type="button" className="pm-seg" aria-pressed={priv} onClick={() => setPriv(true)}>{isMj ? "Privé" : "Moi seul"}</button>
      </fieldset>
      {isMj && !priv && !pin.hidden && <Audience characters={characters} value={pin.only} onChange={(only) => setPin({ ...pin, only })} />}
      {!label && <details className="pm-more" open={hasMore}>
        <summary>Plus d’options<small>Étiquettes, passage, images, fiches liées</small></summary>
        <div>
          <fieldset className="field">
            <legend className="field-label">Plans de la carte</legend>
            <div className="pm-chips">{PLANES.map(plane=>{
              const active=pin.planes?.length ? pin.planes.includes(plane) : plane==="Physique";
              const planes=pin.planes?.length?pin.planes:["Physique" as const];
              return <button type="button" className="pm-chip" key={plane} aria-pressed={active}
                onClick={()=>setPin({...pin,planes:active?planes.filter(p=>p!==plane):[...planes,plane]})}>{plane}</button>;
            })}</div>
          </fieldset>
          <label className="field">
            <span className="field-label">Étiquettes</span>
            <input value={tags} placeholder="taverne, allié, danger" onChange={(e) => setTags(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">Galerie · une adresse HTTPS par ligne</span>
            <textarea rows={2} defaultValue={pin.photos?.join("\n")} onChange={e=>setPin({...pin,photos:e.target.value.split("\n").map(v=>v.trim()).filter(v=>/^https:\/\//i.test(v))})}/>
          </label>
          <ChroniclePicker ids={pin.ficheIds ?? []} change={ficheIds=>setPin({...pin,ficheIds})}/>
          <label className="check"><input type="checkbox" checked={!!pin.glow} onChange={e=>setPin({...pin,glow:e.target.checked})}/> Lumière autour du point</label>
          {links.length > 0 && (
            <label className="field">
              <span className="field-label">Mène vers</span>
              <select value={link} onChange={(e) => setLink(e.target.value)}>
                <option value="">Aucun lien</option>
                {[...new Set(links.map((l) => l.group))].map((g) => (
                  <optgroup key={g} label={g}>
                    {links
                      .filter((l) => l.group === g)
                      .map((l) => (
                        <option key={l.value} value={l.value}>
                          {l.label}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </label>
          )}
          {canReturn && (
            <label className="check">
              <input type="checkbox" checked={back} onChange={(e) => setBack(e.target.checked)} />
              Créer le passage retour sur la carte d'arrivée
            </label>
          )}
          {canReturn &&
            back &&
            (() => {
              const dest = links.find((l) => l.value === link);
              return dest?.image ? <ArrivalPicker image={dest.image} name={dest.label.trim()} value={arrival} onChange={setArrival} /> : null;
            })()}
        </div>
      </details>}
    </Dialog>
  );
}

export interface ZoneDraft {
  name: string;
  color: string;
  hidden?: boolean;
  only?: string[];
}

export function ZoneForm({
  initial,
  isNew,
  characters = [],
  onSave,
  onCancel,
  onDelete,
}: {
  initial: ZoneDraft;
  isNew: boolean;
  characters?: CharacterChoice[];
  onSave(z: ZoneDraft): void;
  onCancel(): void;
  onDelete?: () => void;
}) {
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
      {!zone.hidden && <Audience characters={characters} value={zone.only} onChange={(only) => setZone({ ...zone, only })} />}
    </Dialog>
  );
}

/** Ajout d'une carte par le MJ : l'image doit être servie par le site (maps/…) ou par une adresse publique. */
export interface ParentChoice {
  key: string;
  label: string;
  depth: number;
}

export function AddMapForm({
  realm,
  realmName,
  taken,
  parents = [],
  initialParent = "",
  initialName = "",
  onSave,
  onCancel,
}: {
  realm: string;
  realmName: string;
  taken: string[];
  /** Cartes du royaume où ranger la nouvelle, dans l'ordre de l'arbre. */
  parents?: ParentChoice[];
  initialParent?: string;
  initialName?: string;
  onSave(m: PlaceMap): void;
  onCancel(): void;
}) {
  const [name, setName] = useState(initialName);
  const [parent, setParent] = useState(initialParent);
  const [floor,setFloor]=useState("");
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
      const m: PlaceMap = { key, realm, name: name.trim(), subtitle: subtitle.trim(), image: image.trim().replace(/^\//, ""), width: img.naturalWidth, height: img.naturalHeight };
      if (parent) m.parent = parent;
      if (parent && floor.trim()) m.floor=floor.trim();
      onSave(m);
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
      {parents.length > 0 && <ParentSelect parents={parents} value={parent} onChange={setParent} />}
      {parent && <label className="field"><span className="field-label">Étage (facultatif)</span>
        <input placeholder="Rez-de-chaussée, 1er, sous-sol…" value={floor} maxLength={36} onChange={e=>setFloor(e.target.value)}/></label>}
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

/** « Se trouve dans » : la carte parente, indentée selon sa profondeur dans l'arbre. */
export function ParentSelect({ parents, value, onChange, label = "Se trouve dans" }: { parents: ParentChoice[]; value: string; onChange(key: string): void; label?: string }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Aucune, carte principale du royaume</option>
        {parents.map((p) => (
          <option key={p.key} value={p.key}>
            {"\u2003".repeat(p.depth)}
            {p.label}
          </option>
        ))}
      </select>
    </label>
  );
}
