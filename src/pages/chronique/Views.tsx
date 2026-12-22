import { useBackend } from "../../data/BackendProvider";
import { moveEntry, timelineOrder } from "../../data/timeline";
import { MoveHandle } from "./MoveHandle";
import { useState } from "react";
import { Link } from "react-router-dom";
import { DOC_TYPES, NO_SEASON, assetUrl, excerpt, ficheBody, ficheTitle, fold, formatDate, kindOf, refsIn, seasonOf, seasonOrder, sortFiches, type Fiche } from "../../data/chronique";
import { pionInitials } from "../../data/places";
import { Rune } from "../../ui/runes";
import { RefChip } from "./FicheView";
import { DOC_RUNES, KIND_LOOK, ficheLink, type FicheDoc, type Index } from "./useChronique";

const of = (index: Index, kind: Fiche["kind"]) => index.fiches.filter((f) => kindOf(f.data) === kind);
/** Marques de la fiche : nouvelle pour ce lecteur, cachée ou réservée pour le MJ. */
const Lock = ({ f, index }: { f: FicheDoc; index: Index }) => index.news.has(f.id) ? <span className="chq-lock chq-new-mark">Nouveau</span> :
  index.isMj && (f.data.hidden || !!f.data.only?.length) ? <Rune name={f.data.hidden ? "verrouille" : "secret"} size={14} className="chq-lock" label={f.data.hidden ? "Cachée aux joueurs" : "Réservée"} /> : null;

/** Petite rotation stable par fiche : les pièces semblent posées à la main. */
const tilt = (id: string) => {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0;
  return ((Math.abs(h) % 25) - 12) / 10;
};

// ---------------------------------------------------------------- séances, par saison

/** Les séances par saison, dans l'ordre de jeu ; pour l'index du journal. */
export function SeanceIndex({ index, current }: { index: Index; current?: string }) {
  const seances = sortFiches(of(index, "seance"));
  const latest = seances.findLast(f => !f.data.hidden);
  const bySeason = new Map<string, FicheDoc[]>();
  for (const s of seances) {
    const k = s.data.season?.trim() || NO_SEASON;
    bySeason.set(k, [...(bySeason.get(k) ?? []), s]);
  }
  const order = seasonOrder(seances).filter((s) => bySeason.has(s));
  if (!seances.length) return <p className="chq-quiet">Aucune séance pour l'instant.</p>;
  return (
    <div className="chq-seasons">
      {order.map((season) => (
        <section key={season} aria-label={season}>
          <h3 className="chq-season-name">{season}</h3>
          <ul className="chq-list">
            {bySeason.get(season)!.map((f) => (
              <li key={f.id}>
                <Link to={ficheLink(f)} className="chq-row" aria-current={f.id === current ? "page" : undefined}>
                  <span className="chq-row-num num">{f.data.number ?? "·"}</span>
                  <span className="chq-row-text">
                    <span className="chq-row-title">{ficheTitle(f.data)}</span>
                    <span className="chq-row-sub">
                      {f.data.date && formatDate(f.data.date)}
                      {f.id === latest?.id && <span className="chq-latest">{f.data.date && " · "}Dernière séance</span>}
                    </span>
                  </span>
                  <Lock f={f} index={index} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- chronologie : la frise

export function Frieze({ index }: { index: Index }) {
  const seances = timelineOrder(of(index, "seance"));
  const events = timelineOrder(of(index, "evenement"));
  const backend = useBackend();
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const handle = (f: FicheDoc) => index.isMj && <MoveHandle disabled={busy} label={ficheTitle(f.data)}
    targets={btn => Array.from(btn.closest(".frise")!.querySelectorAll<HTMLElement>(
      kindOf(f.data) === "seance" ? ".is-seance, .frise-season-name" : "[data-entry]"
    ), el => ({ el, id:el.dataset.entry! }))}
    onMove={async ({id,after}) => {
      if (busy) return;
      setBusy(true);
      try {
        await moveEntry(backend,[...seances,...events], f.id, id, after);
        setMessage(`« ${ficheTitle(f.data)} » déplacé.`);
      } catch { setMessage("Déplacement impossible. Réessaie dans un instant."); }
      finally { setBusy(false); }
    }}
  />;
  const seanceSeason = new Map(seances.map((s) => [s.id, s.data.season?.trim() || NO_SEASON]));
  const order = seasonOrder([...seances, ...events]);
  if (!events.length && !seances.length) return <p className="chq-quiet">La frise est vide pour l'instant.</p>;

  return (
    <>
    {index.isMj && <p className="frise-help" role="status">{message || "Glisse un événement sur une séance pour l’y rattacher, ou sur une saison pour le détacher. Les poignées acceptent aussi les flèches ↑ et ↓."}</p>}
    <ol className="frise" data-move-area="">
      {order.map((season) => {
        const inSeason = seances.filter((s) => seanceSeason.get(s.id) === season);
        const loose = events.filter((e) => seasonOf(e, seanceSeason) === season && !(e.data.seance && inSeason.some((s) => s.id === e.data.seance)));
        return (
          <li key={season} className="frise-season">
            <h2 className="frise-season-name" data-entry={`season:${season}`}>
              <span>{season}</span>
            </h2>
            <ol className="frise-track">
              {loose.map((e) => (
                <EventItem key={e.id} f={e} index={index} handle={handle} />
              ))}
              {inSeason.map((s) => (
                <SeanceStep handle={handle} key={s.id} s={s} index={index} events={events.filter((e) => e.data.seance === s.id)} />
              ))}
            </ol>
          </li>
        );
      })}
    </ol>
    </>
  );
}

function SeanceStep({ s, index, events, handle }: { handle(f: FicheDoc): React.ReactNode; s: FicheDoc; index: Index; events: FicheDoc[] }) {
  return (
    <>
      <li className="frise-item is-seance" data-entry={s.id}>
        <span className="frise-when num">{s.data.when || formatDate(s.data.date)}</span>
        <span className="frise-node num" aria-label={`Séance ${s.data.number ?? ""}`}>
          {s.data.number ?? ""}
        </span>
        <Link to={ficheLink(s)} className="frise-card">
          <Rune name="carnet" size={16} className="frise-rune" />
          <span className="frise-title">{ficheTitle(s.data)}</span>
          <Lock f={s} index={index} />
        </Link>
        {handle(s)}
      </li>
      {events.map((e) => (
        <EventItem key={e.id} f={e} index={index} handle={handle} />
      ))}
    </>
  );
}

function EventItem({ f, index, handle }: { handle(f: FicheDoc): React.ReactNode; f: FicheDoc; index: Index }) {
  const text = f.data.lead || ficheBody(f.data);
  const refs = refsIn(ficheBody(f.data)).slice(0, 5);
  return (
    <li className="frise-item is-event" data-entry={f.id}>
      <span className="frise-when num">{f.data.when}</span>
      <span className="frise-node" aria-hidden="true" />
      <div className="frise-card">
        <Link to={ficheLink(f)} className="frise-title">
          {ficheTitle(f.data)}
        </Link>
        <Lock f={f} index={index} />
        {text && <p className="frise-text">{excerpt(text, 180)}</p>}
        {refs.length > 0 && (
          <p className="chq-chips is-small">
            {refs.map((r) => (
              <RefChip key={`${r.type}:${r.id}`} r={r} index={index} />
            ))}
          </p>
        )}
      </div>
      {handle(f)}
    </li>
  );
}

// ---------------------------------------------------------------- PNJ, par faction

function Face({ f, size }: { f: FicheDoc; size: number }) {
  return f.data.image ? (
    <img className="chq-face" src={assetUrl(f.data.image)} alt="" width={size} height={size} loading="lazy" />
  ) : (
    <span className="chq-face is-mono" style={{ width: size, height: size }} aria-hidden="true">
      {pionInitials(ficheTitle(f.data))}
    </span>
  );
}

export function PeopleGallery({ index }: { index: Index }) {
  const pnj = sortFiches(of(index, "pnj"));
  const factions = sortFiches(of(index, "faction"));
  const groups = [...factions.map((fa) => ({ key: fa.id, faction: fa as FicheDoc | null, people: pnj.filter((p) => p.data.faction === fa.id) })), { key: "", faction: null, people: pnj.filter((p) => !p.data.faction || !index.byId.has(p.data.faction)) }].filter(
    (g) => g.people.length,
  );
  if (!pnj.length) return <p className="chq-quiet">Aucun PNJ pour l'instant.</p>;
  return (
    <div className="chq-groups">
      {groups.map((g) => (
        <section key={g.key || "libres"} className="chq-group" aria-label={g.faction ? ficheTitle(g.faction.data) : "Sans faction"}>
          <h2 className="chq-group-name">
            <Rune name="banniere" size={18} />
            {g.faction ? <Link to={ficheLink(g.faction)}>{ficheTitle(g.faction.data)}</Link> : "Sans faction"}
          </h2>
          <ul className="chq-gallery">
            {g.people.map((p) => {
              const cited = index.citedBy({ type: "f", id: p.id }).length;
              return (
                <li key={p.id}>
                  <Link to={ficheLink(p)} className="chq-person">
                    <Face f={p} size={88} />
                    <span className="chq-person-name">{ficheTitle(p.data)}</span>
                    {(p.data.lead || ficheBody(p.data)) && <span className="chq-person-text">{excerpt(p.data.lead || ficheBody(p.data), 90)}</span>}
                    {cited > 0 && <span className="chq-person-meta num">Cité {cited} fois</span>}
                    <Lock f={p} index={index} />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function FactionGallery({ index }: { index: Index }) {
  const factions = sortFiches(of(index, "faction"));
  if (!factions.length) return <p className="chq-quiet">Aucune faction pour l'instant.</p>;
  return (
    <ul className="chq-banners">
      {factions.map((fa) => {
        const members = sortFiches(index.fiches.filter((p) => p.data.faction === fa.id));
        return (
          <li key={fa.id}>
            <Link to={ficheLink(fa)} className="chq-banner">
              {fa.data.image ? <img className="chq-banner-emblem" src={assetUrl(fa.data.image)} alt="" /> : <Rune name="banniere" size={36} className="chq-banner-emblem is-rune" />}
              <span className="chq-banner-name">{ficheTitle(fa.data)}</span>
              {(fa.data.lead || ficheBody(fa.data)) && <span className="chq-banner-text">{excerpt(fa.data.lead || ficheBody(fa.data), 140)}</span>}
              {members.length > 0 && (
                <span className="chq-faces" aria-label={`${members.length} membre${members.length > 1 ? "s" : ""}`}>
                  {members.slice(0, 6).map((m) => (
                    <Face key={m.id} f={m} size={32} />
                  ))}
                </span>
              )}
              <Lock f={fa} index={index} />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

// ---------------------------------------------------------------- documents : des pièces posées sur la table

export function DocumentWall({ index }: { index: Index }) {
  const docs = sortFiches(of(index, "document"));
  if (!docs.length) return <p className="chq-quiet">Aucun document pour l'instant.</p>;
  return (
    <ul className="chq-pieces">
      {docs.map((d) => {
        const type = d.data.docType ?? "autre";
        const text = d.data.lead || ficheBody(d.data);
        return (
          <li key={d.id}>
            <Link to={ficheLink(d)} className={`chq-piece is-${type}`} style={{ ["--tilt" as string]: `${tilt(d.id)}deg` }}>
              {type === "photo" && d.data.image ? (
                <img className="chq-piece-photo" src={assetUrl(d.data.image)} alt="" loading="lazy" />
              ) : d.data.image ? (
                <img className="chq-piece-thumb" src={assetUrl(d.data.image)} alt="" loading="lazy" />
              ) : null}
              <span className="chq-piece-type">
                <Rune name={DOC_RUNES[type]} size={16} />
                {DOC_TYPES.find((t) => t.id === type)?.label}
              </span>
              <span className="chq-piece-title">{ficheTitle(d.data)}</span>
              {text && type !== "photo" && <span className="chq-piece-text">{excerpt(text, 160)}</span>}
              <Lock f={d} index={index} />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

// ---------------------------------------------------------------- codex : l'encyclopédie

export function Codex({ index }: { index: Index }) {
  const [letter, setLetter] = useState<string | null>(null);
  const entries = sortFiches(of(index, "codex"));
  const all = [...entries.map((f) => ({ f, sealed: false })), ...index.sealed.map((f) => ({ f, sealed: true }))];
  const initial = (f: FicheDoc) => fold(ficheTitle(f.data)).charAt(0).toUpperCase();
  const letters = new Set(entries.map(initial));
  const shown = all.filter((e) => !letter || (!e.sealed && initial(e.f) === letter));
  const cats = [...new Set(shown.map((e) => e.f.data.category?.trim() || "Divers"))].sort((a, b) => (a === "Divers" ? 1 : b === "Divers" ? -1 : a.localeCompare(b, "fr")));
  if (!all.length) return <p className="chq-quiet">Le codex est vide pour l'instant.</p>;
  return (
    <div className="chq-codex">
      <nav className="chq-alpha" aria-label="Index alphabétique">
        <button type="button" className="chq-alpha-key is-all" aria-pressed={!letter} onClick={() => setLetter(null)}>
          Tout
        </button>
        {"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((l) => (
          <button key={l} type="button" className="chq-alpha-key" aria-pressed={letter === l} disabled={!letters.has(l)} onClick={() => setLetter(letter === l ? null : l)}>
            {l}
          </button>
        ))}
      </nav>
      {cats.map((cat) => (
        <section key={cat} className="chq-codex-cat" aria-label={cat}>
          <h2 className="chq-group-name">
            <Rune name="grimoire" size={18} />
            {cat}
          </h2>
          <dl className="chq-entries">
            {shown
              .filter((e) => (e.f.data.category?.trim() || "Divers") === cat)
              .sort((a, b) => Number(a.sealed) - Number(b.sealed))
              .map(({ f, sealed }) =>
                sealed ? (
                  <div key={f.id} className="chq-entry is-sealed">
                    <dt>
                      <Rune name="verrouille" size={16} />
                      Entrée scellée
                    </dt>
                    <dd aria-hidden="true">
                      <span className="chq-redacted" style={{ width: `${55 + (Math.abs(tilt(f.id)) * 30) / 1.2}%` }} />
                    </dd>
                  </div>
                ) : (
                  <div key={f.id} className="chq-entry">
                    <dt>
                      <Link to={ficheLink(f)}>{ficheTitle(f.data)}</Link>
                      <Lock f={f} index={index} />
                    </dt>
                    <dd>{excerpt(f.data.lead || ficheBody(f.data), 200) || "…"}</dd>
                  </div>
                ),
              )}
          </dl>
        </section>
      ))}
    </div>
  );
}

/** Résultats de recherche dans toute la chronique. */
export function SearchResults({ index, query }: { index: Index; query: string }) {
  const q = fold(query.trim());
  const searchable = (f: Fiche) => [f.lead, f.place, f.relationship, f.season, f.category, f.when, f.date, excerpt(ficheBody(f), 100000)].filter(Boolean).join(" · ");
  const found = sortFiches(index.fiches.filter(f => fold(ficheTitle(f.data)).includes(q) || fold(searchable(f.data)).includes(q)));
  if (!found.length) return <p className="chq-quiet">Rien ne correspond.</p>;
  return (
    <ul className="chq-results">
      {found.map((f) => {
        const k = kindOf(f.data);
        const text = searchable(f.data);
        const at = fold(text).indexOf(q);
        const snippet = at < 0 ? excerpt(text, 140) : `${at > 60 ? "…" : ""}${text.slice(Math.max(0, at - 60), at + 100)}…`;
        return (
          <li key={f.id}>
            <Link to={ficheLink(f)} className="chq-result" style={{ ["--tone" as string]: KIND_LOOK[k].tone }}>
              <Rune name={KIND_LOOK[k].rune} size={18} className="chq-row-rune" />
              <span className="chq-row-text">
                <span className="chq-row-title">{ficheTitle(f.data)}</span>
                <span className="chq-result-text">{snippet}</span>
              </span>
              <span className="chq-result-kind">{KIND_LOOK[k].hint}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
