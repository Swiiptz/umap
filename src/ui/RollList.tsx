import { latestRolls, type RollBook } from "../data/rolls";
import type { DocSnapshot } from "../data/backend";
import { resolveRoll } from "../rules/dice";
import "./rolls.css";

export function rollOutcome(dice: number[], diff: number, specialty: boolean) {
  const r = resolveRoll(dice, diff, specialty);
  return { ...r, text: r.successes ? `${r.successes} réussite${r.successes > 1 ? "s" : ""}` : r.critical ? "Échec critique" : "Échec" };
}

/** Derniers jets partagés : qui, quoi, le résultat, puis les dés. */
export function RollList({ books, max = 6 }: { books?: DocSnapshot<RollBook>[]; max?: number }) {
  const rolls = latestRolls(books, max);
  if (!rolls.length) return <p className="list-meta">Aucun jet partagé pour l’instant.</p>;
  return <ul className="roll-list">
    {rolls.map(r => {
      const o = rollOutcome(r.dice, r.diff, r.specialty);
      return <li key={r.key}>
        <span className="roll-who">{r.who}<small>{r.label || `${r.dice.length}d10`} · diff. {r.diff}</small></span>
        <span className={`roll-outcome${o.successes ? " is-hit" : o.critical ? " is-botch" : ""}`}>{o.text}
          <small className="num" aria-label={`Dés : ${r.dice.join(", ")}`}>{[...r.dice].sort((a,b) => b-a).join(" ")}</small></span>
        <time dateTime={new Date(r.at).toISOString()}>{new Date(r.at).toLocaleTimeString("fr-FR", { hour:"2-digit", minute:"2-digit" })}</time>
      </li>;
    })}
  </ul>;
}
