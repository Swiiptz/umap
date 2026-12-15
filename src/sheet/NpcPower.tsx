import { useState } from "react";
import { NPC_TIERS, npcBudget, powerLabel, type NpcPower } from "../rules/npcPower";
import type { Character } from "../rules/m20";

export function NpcPowerFields({ value, change }: { value: NpcPower | null; change(value: NpcPower | null): void }) {
  return <>
    <label className="field">
      <span className="field-label">Classe de puissance</span>
      <select value={value?.tier ?? ""} onChange={event => {
        const tier = NPC_TIERS.find(t => t.id === event.target.value);
        change(tier ? { tier: tier.id, limit: tier.xp } : null);
      }}>
        <option value="">Libre · sans limite</option>
        {NPC_TIERS.map(t => <option key={t.id} value={t.id}>{t.label} · {t.xp} XP</option>)}
      </select>
    </label>
    {value && <label className="field">
      <span className="field-label">Budget d’XP</span>
      <input type="number" inputMode="numeric" min={0} step={1} required max={Number.MAX_SAFE_INTEGER}
        value={Number.isFinite(value.limit) ? value.limit : ""}
        onChange={event => change({ ...value, limit: event.target.valueAsNumber })} />
    </label>}
  </>;
}

export function NpcBudget({ c, save, warning, clear }: {
  c: Character; save(p: Partial<Character>): Promise<void>; warning: string; clear(): void;
}) {
  const { lines, spent, remaining, limit } = npcBudget(c);
  const [draft, setDraft] = useState<NpcPower | null>();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const over = remaining !== null && remaining < 0;
  return <div className="npc-budget">
    <details>
      <summary>
        <span>Puissance · {powerLabel(c.npcPower)}</span>
        <span className="num">{spent}{limit !== null && ` / ${limit}`} XP dépensés</span>
        {remaining !== null && <strong className={over ? "is-over" : ""}>
          {over ? `Dépassement de ${-remaining} XP` : `${remaining} XP à dépenser`}
        </strong>}
      </summary>
      <div className="npc-budget-body">
        <form onSubmit={async e => {
          e.preventDefault();
          if (draft === undefined || pending) return;
          setPending(true);
          setError("");
          try { await save({ npcPower: draft }); setDraft(undefined); clear(); }
          catch { setError("Impossible d’enregistrer le budget."); }
          finally { setPending(false); }
        }}>
          <NpcPowerFields value={draft === undefined ? c.npcPower ?? null : draft} change={setDraft} />
          {draft !== undefined && <>
            <button type="submit" className="btn btn-primary" disabled={pending}>Enregistrer</button>
            <button type="button" className="btn" disabled={pending} onClick={() => setDraft(undefined)}>Annuler</button>
          </>}
        </form>
        {error && <p role="alert">{error}</p>}
        <dl>{lines.map(line => <div key={line.label}><dt>{line.label}</dt><dd>{line.value} XP</dd></div>)}</dl>
        <p>Les classes sont des repères ajustables pour la table. Le budget part de 1 en attributs et en Arété, de 5 en Volonté et de 0 ailleurs. Chaque rang suit le barème d’XP. Le premier point d’historique coûte 3 XP, ou 6 à coût double.</p>
        <p>Baisser un rang rend les XP. Les atouts, handicaps et réserves restent hors budget.</p>
      </div>
    </details>
    {over && <p role="alert">Les traits sont conservés. Baisse un rang ou augmente le budget pour continuer.</p>}
    {warning && <p role="alert">{warning} <button type="button" className="rule-name is-link" onClick={clear}>Fermer</button></p>}
  </div>;
}
