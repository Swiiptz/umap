import { createContext, useContext, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { SPHERES } from "../rules/m20";
import { MAGIC_DIFFICULTY, MAGIC_SUCCESSES, botchParadox, ruleFor } from "../rules/wiki";
import { emphasisLabels, ruleTextParts, sectionEmphasis } from "../rules/wikiPresentation";
import { rulePath } from "../rules/wikiIndex";
import { WikiArrow } from "../ui/WikiArrow";

export interface RuleTarget {
  name: string;
  value?: number;
  max?: number;
  nextCost?: number | null;
}

const RuleContext = createContext<(target: RuleTarget) => void>(() => {});

export function RuleProvider({ children }: { children: ReactNode }) {
  const [target, setTarget] = useState<RuleTarget | null>(null);
  return (
    <RuleContext.Provider value={setTarget}>
      {children}
      {target && <QuickRule target={target} onClose={() => setTarget(null)} />}
    </RuleContext.Provider>
  );
}

export const useRule = () => useContext(RuleContext);

export function RuleName({ target, children }: { target: RuleTarget; children?: ReactNode }) {
  const open = useRule();
  const label = children ?? target.name;
  if (!ruleFor(target.name)) return <span className="rule-name">{label}</span>;
  return <button type="button" className="rule-name is-link" aria-haspopup="dialog" onClick={() => open(target)}>{label}</button>;
}

function QuickRule({ target, onClose }: { target: RuleTarget; onClose(): void }) {
  const { pathname, search } = useLocation();
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const entry = ruleFor(target.name);
  const to = rulePath(target.name);
  useLayoutEffect(() => {
    const element = dialog.current;
    if (element && !element.open) {
      element.showModal();
      closeButton.current?.focus();
    }
  }, []);
  if (!entry || !to) return null;

  const value = target.value;
  const levels = entry.original?.sphereRanks?.map(rank => rank.title) ?? entry.original?.ranks ?? entry.levels;
  const zeroRule = value === 0 ? entry.sections?.find(section => section.title === "Avec zéro point")?.text : undefined;
  const example = value !== 0 ? entry.sections?.find(section => section.title.startsWith("Exemple de jeu"))?.text : undefined;

  return (
    <dialog
      ref={dialog}
      className="rule-quick"
      aria-labelledby="rule-quick-title"
      onClose={onClose}
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}
    >
      <div className="rule-quick-body">
        <header className="rule-quick-head">
          <div>
            <h2 id="rule-quick-title">{target.name}</h2>
            <p className="rule-source">{entry.sourceNote ?? entry.kind + " · Aide rapide"}</p>
          </div>
          <button ref={closeButton} className="btn btn-small" type="button" onClick={() => dialog.current?.close()}>Fermer</button>
        </header>
        <p className="rule-panel-text">{entry.text}</p>
        {value !== undefined && (
          <section className="rule-quick-score" aria-label="Score sur la fiche">
            <h3>Score sur la fiche · {value}{target.max !== undefined && ` / ${target.max}`}</h3>
            {zeroRule && <p>{zeroRule}</p>}
            {target.nextCost != null && <p>Point suivant · {target.nextCost} XP</p>}
          </section>
        )}
        {levels && (
          <section className="rule-quick-ranks" aria-labelledby="rule-quick-ranks-title">
            <h3 id="rule-quick-ranks-title">{entry.archsphere ? "Rangs du livre de base" : "Tous les niveaux"}</h3>
            <RuleLevels levels={levels} value={value} />
          </section>
        )}
        {entry.archsphere && <details className="rule-quick-ranks">
          <summary>Masters of the Art · Rangs 6 à 9</summary>
          <RuleLevels levels={entry.archsphere.map(rank => rank.title)} start={6} value={value} />
          <p>M20 évoque aussi le rang 10. Le supplément ne lui attribue aucun pouvoir par Sphère.</p>
        </details>}
        {example && <p className="rule-quick-example"><strong>En jeu</strong> {example}</p>}
        <Link className="btn rule-quick-link" to={to} state={{ from: pathname + search, target }}>Voir tous les détails dans le wiki<WikiArrow /></Link>
      </div>
    </dialog>
  );
}

export function RuleArticleContent({ target }: { target: RuleTarget }) {
  const entry = ruleFor(target.name);
  if (!entry) return null;
  const original = entry.original;
  const levels = original?.ranks ?? entry.levels;
  return (
    <div className="rule-panel-inner">
      {target.value !== undefined && (
        <p className="rule-panel-value">
          <span>Score sur la fiche</span>
          <strong className="num">{target.value}</strong>
          {target.max !== undefined && <span className="num"> / {target.max}</span>}
          {target.nextCost != null && (
            <span className="rule-panel-cost">
              Point suivant : <span className="num">{target.nextCost} XP</span>
            </span>
          )}
        </p>
      )}
      {entry.sourceNote && <p className="rule-source">{entry.sourceNote}</p>}
      {original && <section className="wiki-original" aria-label="Extraits du livre">
        <h2 id="wiki-original" tabIndex={-1}>Texte original · Mage 20e</h2>
        {original.paragraphs.map(text => <blockquote key={text}><RuleText text={text} /></blockquote>)}
        {original.sphereRanks?.map(({title,text}, i) => <section key={title}>
          <h3 id={"wiki-rank-" + i} tabIndex={-1}>Rang {i + 1} · {title}</h3><blockquote><RuleText text={text} /></blockquote>
        </section>)}
        {original.ranks && <><h3 id="wiki-scores" tabIndex={-1}>Les scores dans le livre</h3><RuleLevels levels={original.ranks} value={target.value} /></>}
        {(original.archmastery || original.sphereRanks) && <section><h3 id="wiki-archmastery" tabIndex={-1}>Rangs 6 à 10 · Archimages</h3><blockquote>{ruleFor("Sphères")?.original?.archmastery}</blockquote></section>}
      </section>}
      {(entry.archsphere || original?.archmastery) && <details key={target.name} className="wiki-original wiki-archspheres">
        <summary id="wiki-supplement">Masters of the Art · Règles des archimages</summary>
        <p>Extraits traduits pour le wiki avec la terminologie de Mage 20e. Le supplément détaille les rangs 6 à 9. M20 évoque aussi le rang 10, dont les pouvoirs restent indéfinis dans cette annexe.</p>
        <h3>Jet d’archimage dans le supplément</h3>
        <p>La difficulté plafonne à <strong>9</strong>. Chaque point qui la ferait monter davantage exige une réussite supplémentaire, retirée du résultat disponible pour l’effet. Pour une difficulté calculée de 10, il faut ainsi <strong>2 réussites à difficulté 9</strong> pour obtenir un effet de base. La plupart de ces effets se préparent par un rituel étendu avec de la Quintessence.</p>
        {entry.archsphere ? entry.archsphere.map(rank => <section key={rank.rank}>
          <h3 id={"wiki-arch-rank-" + rank.rank} tabIndex={-1}>Rang {rank.rank} · {rank.title}</h3>
          {rank.context?.map(part => <p key={part.english}><RuleText text={part.text} /></p>)}
          <blockquote><RuleText text={rank.text} /></blockquote>
        </section>) : <ul>{SPHERES.map(name => <li key={name}><Link to={rulePath(name)!}>{name}</Link></li>)}</ul>}
      </details>}
      <h2 id="wiki-clarifications" tabIndex={-1}>{original ? "Précisions pour jouer" : entry.sourceNote ? "Règle de la table" : "Aide-mémoire du joueur"}</h2>
      <p className="rule-panel-text wiki-lead"><RuleText text={entry.text} /></p>
      {levels && !original?.ranks && (
        <section className="wiki-ranks" aria-labelledby="rule-ranks-title">
          <h2 id="rule-ranks-title" tabIndex={-1}>Ce que représente chaque score</h2>
          <RuleLevels levels={levels} value={target.value} />
        </section>
      )}
      {entry.roll === "sphere" && <SphereRoll current={target.value ?? 0} />}
      {entry.roll === "magic" && <MagicRoll />}
      {entry.sections?.map((section, index) => {
        const emphasis = sectionEmphasis(section.title);
        return (
          <section className="rule-detail" data-emphasis={emphasis} key={section.title}>
            {emphasis && <p className="rule-detail-label">{emphasisLabels[emphasis]}</p>}
            <h2 id={`rule-section-${index}`} tabIndex={-1}>{section.title}</h2>
            {section.text.split("\n\n").map(paragraph => <p key={paragraph}><RuleText text={paragraph} /></p>)}

          </section>
        );
      })}
    </div>
  );
}

function RuleLevels({ levels, value, start = 1 }: { levels: string[]; value?: number; start?: number }) {
  return (
    <ol className="rule-levels" start={start}>
      {levels.map((level, index) => {
        const score = index + start;
        const current = value === score;
        return (
          <li key={score} className={value !== undefined && score <= value ? "is-on" : undefined} aria-current={current ? "true" : undefined}>
            <span className="rule-level-num num">{score}</span>
            <span>
              <RuleText text={level} />
              {current && <small className="rule-current-label">Score actuel</small>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function RuleText({ text }: { text: string }) {
  return ruleTextParts(text).map((part, index) =>
    part.important ? <strong className="rule-inline-value" key={index}>{part.text}</strong> : part.text);
}

/** Difficulté du jet d'Arété et Paradoxe d'échec critique, pour chaque rang de la Sphère (p. 501). */
function SphereRoll({ current }: { current: number }) {
  return (
    <section className="rule-roll" aria-labelledby="rule-roll-title">
      <h2 id="rule-roll-title" tabIndex={-1}>Jet de magie</h2>
      <p className="rule-roll-lead">
        Lancez <strong>l’Arété</strong>. La difficulté de base prend le <strong>rang le plus élevé utilisé par l’effet</strong>.
        Les exceptions propres à la Sphère figurent dans « Possibilités, combinaisons et limites ».
      </p>
      <p className="wiki-roll-legend"><strong>Difficulté</strong> <span>Paradoxe sur échec critique</span></p>
      <table className="rule-table" aria-label="Difficulté et Paradoxe selon le rang et les témoins">
        <thead>
          <tr>
            <th scope="col">Rang</th>
            {MAGIC_DIFFICULTY.map((d) => (
              <th key={d.label} scope="col">
                {d.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[1, 2, 3, 4, 5].map((r) => {
            const botch = botchParadox(r);
            return (
              <tr key={r} className={r === current ? "is-current" : undefined}>
                <th scope="row" className="num">
                  {r}
                </th>
                {MAGIC_DIFFICULTY.map((d, i) => (
                  <td key={d.label}>
                    <span className="num rule-diff"><span className="visually-hidden">Difficulté </span>{r + d.offset}</span>
                    <span className="num rule-botch" title="Paradoxe sur échec critique">
                      <span className="visually-hidden">Paradoxe sur échec critique </span>{botch[i]} P
                    </span>
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="rule-roll-note">
        Les valeurs du tableau sont celles de base. Le modificateur net est limité à ±3, avec une difficulté minimale de 3. Un effet vulgaire réussi donne 1 point de Paradoxe.
      </p>
    </section>
  );
}

/** Marche du jet de magie et réussites à viser (p. 501-502). */
function MagicRoll() {
  return (
    <section className="rule-roll" aria-labelledby="rule-magic-title">
      <h2 id="rule-magic-title" tabIndex={-1}>Jet de magie</h2>
      <ol className="rule-steps">
        <li>Lancer <strong>un d10 par point d’Arété</strong>, dans la limite de la Volonté permanente.</li>
        <li>
          Prendre le <strong>rang le plus élevé utilisé par l’effet</strong> et ajouter le modificateur de la colonne correspondante.
        </li>
        <li>Modificateurs de ±3 au plus ; Quintessence : −1 par point, −3 au plus.</li>
        <li>Volonté possible pour une réussite automatique.</li>
      </ol>
      <dl className="wiki-roll-modes">
        {MAGIC_DIFFICULTY.map(({ label, offset }) => (
          <div key={label}><dt>{label}</dt><dd className="num">+{offset}</dd></div>
        ))}
      </dl>
      <h3>Réussites à viser</h3>
      <ul className="rule-successes">
        {MAGIC_SUCCESSES.map((s) => (
          <li key={s.n}>
            <span className="num">{s.n}</span>
            <span>{s.what}</span>
          </li>
        ))}
      </ul>
      <p className="rule-roll-note">
        Les réussites fixent les dégâts ou la durée, pas les deux.
      </p>
    </section>
  );
}
