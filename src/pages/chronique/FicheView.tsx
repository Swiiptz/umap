import { BrokenSeal } from "../../ui/BrokenSeal";
import { FicheFields, FIELDS } from "./FicheFields";
import { timelineOrder } from "../../data/timeline";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useBackend, useDoc } from "../../data/BackendProvider";
import { collabPaths } from "../../data/collab";
import { additionalBacklinks, DOC_TYPES, assetUrl, chroniquePaths, ficheBody, ficheTitle, formatDate, kindOf, refsIn, sortFiches, type Fiche, type Ref } from "../../data/chronique";
import { useCollection } from "../../data/usePlaces";
import { knownAs, newId, paths, type Pion } from "../../data/places";
import type { Character } from "../../rules/m20";
import { characterPath, newNpc } from "../../sheet/useCharacter";
import { AutoText, EditToggle } from "../../ui/autosave";
import { Rune } from "../../ui/runes";
import { LiveEditor } from "./LiveEditor";
import { OnMap } from "./OnMap";
import { DOC_RUNES, KIND_LOOK, ficheLink, type FicheDoc, type Index } from "./useChronique";

const PLACEHOLDER: Record<string, string> = {
  seance: "Ce qui s'est passé…",
  pnj: "Qui est-ce, ce qu'on sait de lui…",
  faction: "Ce qu'elle veut, qui la sert…",
  document: "Le texte du document…",
  codex: "Ce que la chronique a appris…",
  evenement: "Ce qui est arrivé…",
};

/** Écrit des champs de la fiche ; un champ vidé devient `null` (Firestore refuse `undefined`). */
function usePatch(id: string) {
  const backend = useBackend();
  return (p: Partial<Record<keyof Fiche, unknown>>) =>
    backend.setDoc(chroniquePaths.fiche(id), { ...Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v === undefined || v === "" ? null : v])), updatedAt: Date.now() }, { merge: true });
}

/** Une mention en étiquette cliquable, rune et couleur de sa famille. */
export function RefChip({ r, index }: { r: Ref; index: Index }) {
  const x = index.resolve(r, "");
  if (!x.label) return null;
  return x.to ? (
    <Link to={x.to} className="mention" style={{ ["--tone" as string]: x.tone }}>
      <Rune name={x.rune} size={14} className="mention-rune" />
      {x.label}
    </Link>
  ) : (
    <span className="mention is-plain">{x.label}</span>
  );
}
export function FicheChip({ f }: { f: FicheDoc }) {
  const look = KIND_LOOK[kindOf(f.data)];
  return (
    <Link to={ficheLink(f)} className="mention" style={{ ["--tone" as string]: look.tone }}>
      <Rune name={look.rune} size={14} className="mention-rune" />
      {ficheTitle(f.data)}
    </Link>
  );
}

/** MJ : du récit d'un PNJ à sa fiche de jeu, ou de quoi la créer. */
function GameSheetLink({ id, name }: { id: string; name: string }) {
  const backend = useBackend();
  const navigate = useNavigate();
  const npcs = useCollection<Character>("npcs");
  const [state, setState] = useState<"" | "busy" | "failed">("");
  if (!npcs) return null;
  const sheet = npcs.find((n) => n.data.journalId === id);
  if (sheet) return <Link className="inquiry-entry" to={`/personnages/pnj/${sheet.id}`}><Rune name="psyche" size={16}/> Fiche de jeu</Link>;
  return <button type="button" className="rule-name is-link inquiry-entry" disabled={state === "busy"} onClick={async () => {
    const uid = newId();
    setState("busy");
    try {
      await backend.setDoc<Character>(characterPath(uid, true), newNpc({ name, journalId: id }));
      navigate(`/personnages/pnj/${uid}?vue=identite`);
    } catch { setState("failed"); }
  }}><Rune name="psyche" size={16}/> {state === "failed" ? "Création impossible. Réessayer" : "Créer sa fiche de jeu"}</button>;
}

export function FicheView({ fiche, index, back }: { fiche: FicheDoc; index: Index; back: { to: string; label: string } }) {
  const { id, data } = fiche;
  const kind = kindOf(data);
  const look = KIND_LOOK[kind];
  const { isMj } = index;
  const backend = useBackend();
  const navigate = useNavigate();
  const fresh = !!(useLocation().state as { fresh?: boolean } | null)?.fresh;
  const [editing, setEditing] = useState(fresh);
  useEffect(() => {
    if (fresh) {
      setEditing(true);
      void navigate(".", { replace: true, state: null });
    }
  }, [fresh, navigate]);
  // lu avant que l'ouverture ne marque la fiche comme vue ; une séance s'ouvre toute seule, sans cérémonie
  const [sealed] = useState(() => kind !== "seance" && index.news.has(id));
  const patch = usePatch(id);
  const [confirm, setConfirm] = useState(false);
  const body = ficheBody(data);
  const refs = refsIn(body);
  const present: Ref[] = data.present ? data.present.map(id => ({ type: "pj", id })) : refs.filter(r => r.type === "pj");
  const docs = sortFiches(index.fiches.filter(f => kindOf(f.data) === "document" && f.data.seance === id));

  const seances = sortFiches(index.fiches.filter((f) => kindOf(f.data) === "seance"));
  const members = sortFiches(index.fiches.filter((f) => f.data.faction === id));
  const events = timelineOrder(index.fiches.filter((f) => kindOf(f.data) === "evenement" && f.data.seance === id));
  const citedBy = additionalBacklinks(index.citedBy({ type: "f", id }), refs, [...members, ...events, ...docs]);
  const pos = seances.findIndex((s) => s.id === id);
  const prev = kind === "seance" && pos > 0 ? seances[pos - 1] : undefined;
  const next = kind === "seance" && pos >= 0 ? seances[pos + 1] : undefined;
  const canDelete = isMj || data.createdBy === index.uid;

  /** Le pion d'un PNJ suit le nom de sa fiche, sauf s'il en porte volontairement un autre (incognito). */
  const rename = async (title: string) => {
    const before = ficheTitle(data);
    await patch({ title });
    if (kind !== "pnj") return;
    const pions = await backend.listCollection<Pion>(paths.pions);
    await Promise.all(pions.filter((p) => p.data.fiche === id && (isMj || p.data.by === index.uid) && knownAs(p.data, before))
      .map((p) => backend.setDoc(paths.pion(p.id), { name: title }, { merge: true })));
  };

  const remove = async () => {
    const updates = await backend.listCollection(collabPaths.updates(id));
    await Promise.all(updates.map((u) => backend.deleteDoc(collabPaths.update(id, u.id))));
    await backend.deleteDoc(chroniquePaths.fiche(id));
    navigate(back.to);
  };

  return (
    <article className={`chq-fiche is-${kind}${sealed ? " is-unsealing" : ""}`} style={{ ["--tone" as string]: look.tone }} aria-labelledby="chq-fiche-title">
      {sealed && <BrokenSeal rune={look.rune} />}
      <Link to={back.to} className="chq-back">
        <Rune name="annuler" size={16} className="chq-back-rune" />
        {back.label}
      </Link>

      <header className="chq-head">
        {(kind === "pnj" || kind === "faction") &&
          (data.image ? (
            <img className="chq-portrait" src={assetUrl(data.image)} alt="" />
          ) : (
            <span className="chq-portrait is-mono" aria-hidden="true">
              <Rune name={look.rune} size={40} />
            </span>
          ))}
        <div className="chq-head-text">
          {editing ? <TitleField value={ficheTitle(data)} autoFocus={false} onSave={rename} />
            : <h2 className="chq-table-title" id="chq-fiche-title">{ficheTitle(data)}</h2>}
          <p className="chq-meta">
            <span className="chq-kind">
              <Rune name={kind === "document" && data.docType ? DOC_RUNES[data.docType] : look.rune} size={16} />
              {kind === "document" ? (DOC_TYPES.find((t) => t.id === data.docType)?.label ?? look.hint) : look.hint}
            </span>
            {kind === "seance" && (
              <span className="num">
                {[data.number && `n° ${data.number}`, data.season, formatDate(data.date)].filter(Boolean).join(" · ")}
              </span>
            )}
            {kind === "evenement" && <span className="num">{[data.when, data.season].filter(Boolean).join(" · ")}</span>}
            {data.place && <span>{data.place}</span>}
            {data.relationship && <span>{data.relationship}</span>}
            {!editing && <Link className="inquiry-entry" to={`/chronique/enquete?centre=${encodeURIComponent("f:"+id)}`}>
              <Rune name="correspondance" size={16}/> Explorer les liens
            </Link>}
            {kind === "pnj" && isMj && !editing && <GameSheetLink id={id} name={ficheTitle(data)} />}
            {kind === "pnj" && !editing && <OnMap fiche={fiche} index={index} cited={refs.filter(r => r.type === "lieu").map(r => r.id)} />}
            {kind === "codex" && data.category && <span>{data.category}</span>}
            {kind === "pnj" && data.faction && index.byId.get(data.faction) && <FicheChip f={index.byId.get(data.faction)!} />}
            {(kind === "evenement" || kind === "document") && data.seance && index.byId.get(data.seance) && <FicheChip f={index.byId.get(data.seance)!} />}
            {isMj && (data.hidden || !!data.only?.length) && (
              <span className="chq-secret">
                <Rune name={data.hidden ? "verrouille" : "secret"} size={14} />
                {data.hidden ? "Cachée aux joueurs" : `Réservée à ${data.only!.map((u) => index.pcs.find((p) => p.id === u)?.name ?? "?").join(", ")}`}
              </span>
            )}
          </p>
        </div>
        <EditToggle editing={editing} onChange={v => { setEditing(v); setConfirm(false); }} />
      </header>

      {!editing && data.lead && <p className="chq-lead">{data.lead}</p>}
      {!editing && kind === "seance" && prev?.data.recap?.trim() && (
        <aside className="chq-previously" aria-label="Précédemment">
          <p className="chq-previously-head">
            Précédemment, dans <Link to={ficheLink(prev)}>{ficheTitle(prev.data)}</Link>
          </p>
          <p className="chq-previously-text">{prev.data.recap}</p>
        </aside>
      )}

      {!editing && kind === "seance" && (present.length > 0 || refs.some(r => r.type === "lieu")) && (
        <dl className="chq-facts">
          {present.length > 0 && (
            <div>
              <dt>Présents</dt>
              <dd>
                {present
                  .map((r) => (
                    <RefChip key={r.id} r={r} index={index} />
                  ))}
              </dd>
            </div>
          )}
          {refs.some((r) => r.type === "lieu") && (
            <div>
              <dt>Lieux</dt>
              <dd>
                {refs
                  .filter((r) => r.type === "lieu")
                  .map((r) => (
                    <RefChip key={r.id} r={r} index={index} />
                  ))}
              </dd>
            </div>
          )}
        </dl>
      )}

      {kind==="seance" && editing && isMj && <div><h3>Résumé pour la prochaine séance</h3><AutoText
        label="Résumé de fin de séance · affiché au début de la suivante"
        rows={4} maxLength={1200} value={data.recap??""} onSave={recap=>patch({recap})}
        placeholder="Découvertes, décisions et questions en suspens…"/></div>}
      {editing && <details className="chq-settings">
        <summary>{FIELDS[kind].title} · Informations et partage</summary>
        <FicheFields data={data} index={index} onChange={patch} />
      </details>}

      {kind === "document" && data.image && (
        <a className="chq-document" href={assetUrl(data.image)} target="_blank" rel="noreferrer">
          <img src={assetUrl(data.image)} alt={ficheTitle(data)} />
        </a>
      )}

      {editing && <div className="chq-writing"><h3>{FIELDS[kind].body}</h3><small>@ pour lier une fiche · Glisse les blocs pour les réordonner</small></div>}
      <LiveEditor
        editing={editing}
        docKey={id}
        legacy={body}
        me={index.me}
        candidates={index.candidates}
        resolve={index.resolve}
        colorOf={index.colorOf}
        nameOf={index.nameOf}
        placeholder={PLACEHOLDER[kind]}
        onText={(text) => text !== ficheBody(data) && patch({ body: text })}
      />

      {(members.length > 0 || events.length > 0 || docs.length > 0) && (
        <section className="chq-section">
          {members.length > 0 && (
            <div>
              <h3>Membres</h3>
              <p className="chq-chips">
                {members.map((f) => (
                  <FicheChip key={f.id} f={f} />
                ))}
              </p>
            </div>
          )}
          {docs.length > 0 && <div><h3>Documents obtenus</h3><p className="chq-chips">
            {docs.map(f => <FicheChip key={f.id} f={f}/>)}
          </p></div>}
          {events.length > 0 && (
            <div>
              <h3>Événements de la séance</h3>
              <p className="chq-chips">
                {events.map((f) => (
                  <FicheChip key={f.id} f={f} />
                ))}
              </p>
            </div>
          )}
        </section>
      )}

      {citedBy.length > 0 && (
        <section className="chq-section">
          <div>
            <h3>Cité dans</h3>
            <p className="chq-chips">
              {sortFiches(citedBy).map(f => <FicheChip key={f.id} f={f} />)}
            </p>
          </div>
        </section>
      )}

      <PrivateNote id={id} uid={index.uid} />

      {(prev || next) && (
        <nav className="chq-pager" aria-label="Séances voisines">
          {prev ? (
            <Link to={ficheLink(prev)} className="chq-pager-link">
              <span className="chq-pager-dir">Séance précédente</span>
              {ficheTitle(prev.data)}
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link to={ficheLink(next)} className="chq-pager-link is-next">
              <span className="chq-pager-dir">Séance suivante</span>
              {ficheTitle(next.data)}
            </Link>
          )}
        </nav>
      )}

      {editing && canDelete && (
        <div className="chq-danger">
          {confirm ? (
            <>
              <button type="button" className="btn is-danger" onClick={remove}>
                Supprimer « {ficheTitle(data)} »
              </button>
              <button type="button" className="btn" onClick={() => setConfirm(false)}>
                Garder
              </button>
            </>
          ) : (
            <button type="button" className="chq-link-btn" onClick={() => setConfirm(true)}>
              Supprimer la fiche
            </button>
          )}
        </div>
      )}
    </article>
  );
}

function TitleField({ value, autoFocus, onSave }: { value: string; autoFocus: boolean; onSave(title: string): void }) {
  const [text, setText] = useState(value);
  const ref = useRef<HTMLTextAreaElement>(null);
  const editing = useRef(false);
  useEffect(() => {
    if (!editing.current) setText(value);
  }, [value]);
  useEffect(() => {
    if (autoFocus) ref.current?.select();
  }, [autoFocus]);
  return (
    <textarea
      ref={ref}
      rows={1}
      id="chq-fiche-title"
      className="chq-title-input"
      value={text}
      aria-label="Titre de la fiche"
      onFocus={() => (editing.current = true)}
      onChange={(e) => setText(e.target.value.replace(/\n/g, " "))}
      onBlur={() => {
        editing.current = false;
        if (text.trim() && text.trim() !== value) onSave(text.trim());
        else setText(value);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          e.currentTarget.blur();
        }
      }}
    />
  );
}

function PrivateNote({ id, uid }: { id: string; uid: string }) {
  const backend = useBackend();
  const note = useDoc<{ text?: string }>(chroniquePaths.myNote(uid, id));
  if (note === undefined) return null;
  return (
    <section className="chq-section chq-private">
      <h3><Rune name="secret" size={18}/>Mes notes privées</h3>
      <AutoText readFirst label="Mes notes sur cette fiche" value={note?.text ?? ""} rows={4} placeholder="Visibles de toi seul." onSave={(text) => backend.setDoc(chroniquePaths.myNote(uid, id), { text, updatedAt: Date.now() })} />
    </section>
  );
}
