import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { ABILITY_LEVELS, ATTRIBUTE_LEVELS, ruleFor } from "../rules/wiki";

/** Ce que le panneau sait du trait ouvert : sa valeur, et le coût du point suivant en campagne. */
export interface RuleTarget {
  name: string;
  value?: number;
  max?: number;
  nextCost?: number | null;
}

const RuleContext = createContext<(t: RuleTarget) => void>(() => {});

export function RuleProvider({ children }: { children: ReactNode }) {
  const [target, setTarget] = useState<RuleTarget | null>(null);
  return (
    <RuleContext.Provider value={setTarget}>
      {children}
      {target && <RulePanel target={target} onClose={() => setTarget(null)} />}
    </RuleContext.Provider>
  );
}

export const useRule = () => useContext(RuleContext);

/** Nom de trait cliquable qui ouvre sa fiche de règle ; texte simple s'il n'a pas d'entrée. */
export function RuleName({ target, children }: { target: RuleTarget; children?: ReactNode }) {
  const open = useRule();
  const label = children ?? target.name;
  if (!ruleFor(target.name)) return <span className="rule-name">{label}</span>;
  return (
    <button type="button" className="rule-name is-link" onClick={() => open(target)} aria-haspopup="dialog">
      {label}
    </button>
  );
}

function RulePanel({ target, onClose }: { target: RuleTarget; onClose(): void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const entry = ruleFor(target.name);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, [target]);
  if (!entry) return null;
  const levels = entry.levels ?? (entry.kind === "Attribut" ? ATTRIBUTE_LEVELS : ["Talent", "Compétence", "Connaissance"].includes(entry.kind) ? ABILITY_LEVELS : undefined);
  return (
    <dialog
      ref={ref}
      className="rule-panel"
      aria-labelledby="rule-panel-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) ref.current?.close();
      }}
    >
      <div className="rule-panel-inner">
        <header className="rule-panel-head">
          <div>
            <h2 id="rule-panel-title">{target.name}</h2>
            <p className="rule-panel-kind">
              {entry.kind} · <span className="num">p. {entry.page}</span>
            </p>
          </div>
          <button type="button" className="rule-close" aria-label="Fermer" onClick={() => ref.current?.close()}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
          </button>
        </header>
        {target.value !== undefined && (
          <p className="rule-panel-value">
            <strong className="num">{target.value}</strong>
            {target.max !== undefined && <span className="num"> / {target.max}</span>}
            {target.nextCost != null && (
              <span className="rule-panel-cost">
                Point suivant : <span className="num">{target.nextCost} XP</span>
              </span>
            )}
          </p>
        )}
        <p className="rule-panel-text">{entry.text}</p>
        {levels && (
          <ol className="rule-levels">
            {levels.map((l, i) => (
              <li key={i} className={target.value !== undefined && i + 1 <= target.value ? "is-on" : undefined} aria-current={target.value === i + 1 ? "true" : undefined}>
                <span className="rule-level-num num">{i + 1}</span>
                <span>{l}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </dialog>
  );
}
