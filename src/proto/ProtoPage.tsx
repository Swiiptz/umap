import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { REALMS, isVisible, realmColor, type Realm, type Strate } from "../data/cosmology";
import { Rune, RUNES, SPHERE_LABEL, type RuneName } from "../ui/runes";
import type { Skin } from "./realmModels";
import "@fontsource/almendra/400.css";
import "@fontsource/almendra/700.css";
// polices de la Gravure céleste, chargées ici pour que l'essai ne dépende pas du thème du site
import "@fontsource/alegreya-sans/400.css";
import "@fontsource/alegreya-sans/500.css";
import "@fontsource/alegreya-sans/700.css";
import "@fontsource/im-fell-english/400.css";
import "@fontsource/im-fell-english/400-italic.css";
import "@fontsource/im-fell-english-sc/400.css";
import "./proto.css";

const Cosmos = lazy(() => import("./Cosmos"));

export const VARIANTS: { id: Skin; label: string; hint: string }[] = [
  { id: "planetarium", label: "Planétarium", hint: "Coupole projetée, royaumes en constellations" },
  { id: "rosace", label: "Rosace", hint: "Vitrail gothique, royaumes en verre allumé" },
  { id: "carte", label: "Carte peinte", hint: "Carte cosmique vert-de-gris, îles flottantes" },
  { id: "diagramme", label: "Diagramme", hint: "Géométrie sacrée à l'encre blanche" },
  { id: "gravure", label: "Gravure céleste", hint: "Le ciel du Planétarium, la géométrie du Diagramme, royaumes gravés" },
];

/** Ordre de révélation de la démo. */
const START = ["earth", "mercury", "moon", "ete", "erebus", "legendaire", "aetherial", "highUmbra"];
const DEMO_ORDER = [
  "nearDreaming", "farDreaming", "deepDreaming", "neptune", "saturn", "venus", "jupiter", "underworld",
  "tempest", "labyrinthe", "stygie", "jade", "obsidienne", "ivoire", "argile", "paradoxe",
  "uranus", "pluto", "mars", "pangaea", "wolfshome", "flux", "battleground", "abyss", "atrocity",
  "scar", "cyberrealm", "autochthonia", "horizon", "malfeas", "beastofwar", "defilerwyrm", "eaterofsouls",
];

/**
 * Essai comparatif de quatre directions pour l'Atlas : mêmes royaumes, même logique
 * que l'ancien site (déblocage, fiche au clic), quatre mondes visuels.
 * Démo locale : rien n'est écrit dans la base.
 */
export function ProtoPage({ variant }: { variant: Skin }) {
  const [unlocked, setUnlocked] = useState(() => new Set(START));
  const [reveal, setReveal] = useState<{ id: string; at: number } | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [focus, setFocus] = useState<Strate | null>(null);
  const overlay = useRef<HTMLDivElement>(null);

  const next = DEMO_ORDER.find((id) => !unlocked.has(id));
  const revealNext = useCallback(() => {
    if (!next) return;
    setUnlocked((u) => new Set([...u, next]));
    setReveal({ id: next, at: performance.now() });
    setSelected(null);
  }, [next]);
  const revealAll = () => {
    setUnlocked(new Set(REALMS.map((r) => r.id)));
    setReveal(null);
  };
  const reset = () => {
    setUnlocked(new Set(START));
    setReveal(null);
    setSelected(null);
  };

  const realm = useMemo(() => REALMS.find((r) => r.id === selected) ?? null, [selected]);
  const visibleCount = REALMS.filter((r) => isVisible(r, unlocked)).length;

  return (
    <div className={`proto proto-${variant}`}>
      <Suspense fallback={<div className="proto-loading">Ouverture de l'Umbra…</div>}>
        <Cosmos skin={variant} unlocked={unlocked} reveal={reveal} selected={selected} onSelect={setSelected} overlay={overlay} focus={focus} />
      </Suspense>
      <div ref={overlay} className="proto-overlay" />
      {(variant === "diagramme" || variant === "gravure") && <RuneFrieze />}

      <header className="proto-head">
        <h1 className="proto-brand">Atlas de l'Umbra</h1>
        <p className="proto-count">
          {visibleCount} royaumes révélés sur {REALMS.length}
        </p>
      </header>

      <nav className="proto-switch" aria-label="Versions à comparer">
        {VARIANTS.map((v, i) => (
          <Link key={v.id} to={`/essai/${v.id}`} aria-current={variant === v.id ? "page" : undefined} title={v.hint}>
            <span className="proto-switch-n">{i + 1}</span> {v.label}
          </Link>
        ))}
      </nav>

      <div className="proto-demo">
        <button type="button" className="proto-btn proto-btn-primary" onClick={revealNext} disabled={!next}>
          {next ? `Révéler : ${REALMS.find((r) => r.id === next)?.name.split(" —")[0]}` : "Tout est révélé"}
        </button>
        <button type="button" className="proto-btn" onClick={revealAll}>
          Tout révéler
        </button>
        <button type="button" className="proto-btn" onClick={reset}>
          Recommencer
        </button>
        <Link className="proto-btn" to="/">
          Quitter l'essai
        </Link>
      </div>

      {variant === "gravure" && (
        <p className="fly-hint">
          <kbd>Z</kbd>
          <kbd>Q</kbd>
          <kbd>S</kbd>
          <kbd>D</kbd> ou flèches pour se balader · <kbd>R</kbd>/<kbd>F</kbd> monter, descendre · clic droit pour glisser · molette pour zoomer
        </p>
      )}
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
          actions={
            <>
              <button type="button" className="proto-btn proto-btn-primary">
                Lire la fiche du royaume
              </button>
              <button type="button" className="proto-btn">
                Voir les cartes
              </button>
              <button type="button" className="proto-btn">
                Plonger dedans
              </button>
            </>
          }
        />
      )}
    </div>
  );
}

/** Diagramme : frise de runes tout autour de l'écran, comme le cadre d'une planche. */
function RuneFrieze() {
  const names = Object.keys(RUNES) as RuneName[];
  const row = (n: number) => Array.from({ length: n }, (_, i) => names[i % names.length]);
  return (
    <div className="frieze" aria-hidden="true">
      {(["top", "bottom", "left", "right"] as const).map((side) => (
        <div key={side} className={`frieze-${side}`}>
          {row(side === "top" || side === "bottom" ? 48 : 30).map((n, i) => (
            <Rune key={i} name={n} size={14} />
          ))}
        </div>
      ))}
    </div>
  );
}

const NAV: { id: Strate | null; label: string }[] = [
  { id: null, label: "Vue d'ensemble" },
  { id: "centre", label: "Terre" },
  { id: "haut", label: "Haut-Umbra" },
  { id: "proche", label: "Umbra proche" },
  { id: "moyenne", label: "Umbra moyenne" },
  { id: "horizon", label: "Horizon" },
  { id: "lointaine", label: "Umbra lointaine" },
  { id: "sombre", label: "Underworld" },
];

/** Les strates de l'Umbra, de haut en bas : la légende sert aussi à naviguer. */
export function StrataNav({ focus, unlocked, onFocus, discoveredOnly = false }: { focus: Strate | null; unlocked: Set<string>; discoveredOnly?: boolean; onFocus(f: Strate | null): void }) {
  const count = (s: Strate) => {
    const all = REALMS.filter((r) => r.strate === s);
    return { seen: all.filter((r) => isVisible(r, unlocked)).length, total: all.length };
  };
  // en rangée défilante (petit écran), la strate choisie revient au centre
  const listRef = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const ol = listRef.current;
    const btn = ol?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!ol || !btn || ol.scrollWidth <= ol.clientWidth) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    ol.scrollTo({ left: btn.offsetLeft - (ol.clientWidth - btn.offsetWidth) / 2, behavior: reduce ? "auto" : "smooth" });
  }, [focus]);
  return (
    <nav className="strata-nav" aria-label="Strates de l'Umbra">
      <ol ref={listRef}>
        {NAV.map((n) => {
          const c = n.id ? count(n.id) : null;
          if (discoveredOnly && c && !c.seen) return null;
          return (
            <li key={n.id ?? "all"}>
              <button type="button" aria-current={focus === n.id ? "true" : undefined} onClick={() => onFocus(n.id)}>
                <span>{n.label}</span>
                {c && (
                  <span className="strata-count">
                    {discoveredOnly ? c.seen : `${c.seen}/${c.total}`}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Fiche du royaume : monte du bas de l'écran, centrée, jamais en panneau latéral. */
export function RealmSheet({ realm, onClose, actions }: { realm: Realm; onClose(): void; actions?: ReactNode }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
  }, [realm]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector("dialog[open]") && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [realm, onClose]);

  return (
    <section className="sheet" aria-labelledby="sheet-title" style={{ ["--realm" as string]: realmColor(realm) }}>
      <div className="sheet-rune">
        <Rune name={realm.rune} size={52} />
      </div>
      <div className="sheet-main">
        <h2 id="sheet-title" className="sheet-title">
          {realm.name}
        </h2>
        <p className="sheet-sub">{realm.subtitle}</p>
        <p className="sheet-meta">
          {realm.group}
          {realm.sphere && ` · Sphère : ${SPHERE_LABEL[realm.sphere]}`}
        </p>
        {actions && <div className="sheet-actions">{actions}</div>}
      </div>
      <button ref={closeRef} type="button" className="sheet-close" onClick={onClose} aria-label="Fermer la fiche">
        <svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5" fill="none" aria-hidden="true">
          <path d="M5 5l14 14M19 5L5 19" />
        </svg>
      </button>
    </section>
  );
}
