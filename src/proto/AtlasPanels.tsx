import { useEffect, useRef, type ReactNode } from "react";
import { REALMS, isVisible, realmColor, type Realm, type Strate } from "../data/cosmology";
import { Rune, SPHERE_LABEL } from "../ui/runes";
import "./proto.css";

export const STRATA: { id: Strate | null; label: string }[] = [
  { id: null, label: "Vue d'ensemble" },
  { id: "centre", label: "Terre" },
  { id: "haut", label: "Haut-Umbra" },
  { id: "songe", label: "Le Songe" },
  { id: "proche", label: "Umbra proche" },
  { id: "horizon", label: "Horizon" },
  { id: "lointaine", label: "Umbra lointaine" },
  { id: "sombre", label: "Monde des morts" },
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
        {STRATA.map((n) => {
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
