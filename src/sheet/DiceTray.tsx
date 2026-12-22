import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useSession } from "../auth/SessionProvider";
import { useBackend } from "../data/BackendProvider";
import { ROLLS, shareRoll, type RollBook } from "../data/rolls";
import { useCollection } from "../data/usePlaces";
import { ABILITY_GROUPS, ATTRIBUTES, rating, type Character } from "../rules/m20";
import { ARETE, openFavorite, poolOf, rollLabel, sameFavorite, toFavorite, WILLPOWER, type RollSetup } from "../rules/rolls";
import { ruleFor } from "../rules/wiki";
import { RollList, rollOutcome } from "../ui/RollList";
import { Rune } from "../ui/runes";
import { RuleName } from "./RulePanel";

const loadScene = () => import("../ui/dice/DiceScene");
const DiceScene = lazy(loadScene);
/** Au-delà, les chiffres deviennent trop petits : les dés restent à plat. */
const MOST_3D = 20;
/** La 3D n'est qu'un spectacle : si elle échoue, le résultat s'affiche à plat. */
class Flat extends Component<{ fallback: ReactNode; onFail(): void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export function DiceTray({ c, save, onClose }: { c: Character; save(p:Partial<Character>):Promise<void>; onClose(): void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const backend = useBackend();
  const { user, role } = useSession();
  const books = useCollection<RollBook>(ROLLS);
  const [roll, setRoll] = useState<RollSetup>(() => ({ attribute: ARETE, ability: "", pool: poolOf(c, ARETE, "") ?? 1, diff: 6, specialty: false }));
  const { attribute, ability, pool, diff, specialty } = roll;
  const reserve = attribute === ARETE || attribute === WILLPOWER;
  const shareKey = "umbra-roll-share-" + role;
  const [shared, setShared] = useState(() => {
    try { return (localStorage.getItem(shareKey) ?? (role === "joueur" ? "table" : "private")) === "table"; }
    catch { return role === "joueur"; }
  });
  const [result, setResult] = useState<{ dice: number[]; difficulty: number; specialty: boolean; key: number }>();
  const [message, setMessage] = useState("");
  const [saving,setSaving]=useState(false);
  const [failed,setFailed]=useState(false);
  const favorites = c.favoriteRolls??[];
  const favorite = favorites.find(f => sameFavorite(f, roll));
  const cast = result && rollOutcome(result.dice, result.difficulty, result.specialty);
  useEffect(() => {
    const d = dialog.current!;
    d.showModal();
    return () => d.close();
  }, []);
  const [settled, setSettled] = useState(0);
  const [flat, setFlat] = useState(false);
  const landed = !!result && settled === result.key;
  const key = result?.key ?? 0;
  const settle = useCallback(() => setSettled(key), [key]);
  useEffect(() => {
    if (!key) return;
    dialog.current?.scrollTo({ top: 0 });
    // chargement trop long ou onglet en veille : le résultat paraît quand même
    const timer = setTimeout(() => setSettled(key), 5000);
    return () => clearTimeout(timer);
  }, [key]);
  useEffect(() => void loadScene().then(() => import("../ui/dice/engraving")).then((m) => m.engraving()).catch(() => {}), []);
  const change = (next: RollSetup) => { setRoll(next); setResult(undefined); setMessage(""); };
  const select = (attribute: string, ability: string) => change({ ...roll, attribute, ability, pool: poolOf(c, attribute, ability) ?? 0 });
  const share = (on: boolean) => {
    setShared(on);
    try { localStorage.setItem(shareKey, on ? "table" : "private"); } catch { /* Choix gardé pour ce jet seulement. */ }
  };
  const throwDice = async () => {
    const at = Date.now();
    const dice = Array.from({ length: pool }, () => Math.floor(Math.random() * 10) + 1);
    setResult({ dice, difficulty: diff, specialty, key: at });
    if (flat || pool > MOST_3D) setSettled(at);
    setMessage("");
    if (!shared) return;
    try { await shareRoll(backend, user.uid, { at, who: c.identity?.name?.trim() || "Sans nom", label: rollLabel(roll), dice, diff, specialty }); }
    catch { setMessage("Ce jet n’a pas pu être partagé. La table ne le voit pas."); }
  };
  const rules = [attribute, ability].filter(name => name && ruleFor(name));
  return <dialog className="buy dice" ref={dialog} onCancel={onClose} aria-labelledby="dice-title">
    <form onSubmit={e => { e.preventDefault(); void throwDice(); }}>
      <div className="dice-heading"><h2 id="dice-title">{rollLabel(roll) || "Lancer les dés"}</h2><button className="btn btn-small" type="button" onClick={onClose}>Fermer</button></div>
      {result && cast ? <>
        {(() => {
          const chips = <div className="dice-stage is-flat"><div className="dice-result">
            {result.dice.map((n,i) => <span key={i} className={n===1 ? "one" : n>=result.difficulty ? "hit" : ""}>{n}</span>)}
          </div></div>;
          return flat || result.dice.length > MOST_3D ? chips
            : <Flat fallback={chips} onFail={() => { setFlat(true); setSettled(result.key); }}>
              <div className="dice-stage"><Suspense fallback={null}><DiceScene roll={result} onSettled={settle}/></Suspense></div>
            </Flat>;
        })()}
        <div className="dice-verdict" aria-live="polite">
          {landed && <div>
            <strong className={cast.successes ? "is-hit" : cast.critical ? "is-botch" : ""}>{cast.text}</strong>
            <small className="num">{[...result.dice].sort((a,b) => b-a).join(" · ")}</small>
            <small>Difficulté {result.difficulty}{cast.ones > 0 && ` · ${cast.raw} − ${cast.ones}`}{shared && !message && " · montré à la table"}</small>
          </div>}
          {message && <p role="alert">{message}</p>}
        </div>
        <div className="dice-again">
          <button className="btn" type="button" onClick={() => change(roll)}>Changer le jet</button>
          <button className="btn btn-primary" type="submit">Relancer {pool}d10</button>
        </div>
      </> : <>
      <div className="dice-favorites">
        {favorites.map((f,i)=>{
          const set = openFavorite(c, f);
          return <button type="button" className="btn btn-small" key={i} aria-pressed={favorite===f} onClick={()=>change(set)}>
            {rollLabel(f) || `${set.pool}d10`} <small>{rollLabel(f) && `${set.pool}d · `}diff. {f.diff}{f.specialty?" · Spé":""}</small>
          </button>;
        })}
      </div>
      <div className="dice-options">
        <button className="btn btn-small" type="button" aria-pressed={attribute===ARETE} onClick={() => select(ARETE, "")}><Rune name="prime" size={18} />Arété</button>
        <button className="btn btn-small" type="button" aria-pressed={attribute===WILLPOWER} onClick={() => select(WILLPOWER, "")}><Rune name="esprit" size={18} />Volonté</button>
        <label className="field"><span className="field-label">Attribut</span><select value={reserve ? "" : attribute} onChange={e => select(e.target.value, ability)}>
          <option value="">Aucun</option>
          {Object.values(ATTRIBUTES).flat().map(a => <option key={a} value={a}>{a} · {rating(c.attributes, a, 1)}</option>)}
        </select></label>
        <label className="field"><span className="field-label">Capacité</span><select value={ability} onChange={e => select(reserve ? "" : attribute, e.target.value)}>
          <option value="">Aucune</option>
          {ABILITY_GROUPS.map(g => <optgroup key={g.id} label={g.label}>
            {[...g.primary, ...g.secondary].map(a => <option key={a} value={a}>{a} · {rating(c[g.id], a)}</option>)}
          </optgroup>)}
        </select></label>
        <label className="field"><span className="field-label">Nombre de d10</span>
          <input required type="number" min={1} max={50} value={pool || ""} onChange={e => change({ ...roll, pool: Number(e.target.value) })} /></label>
        <label className="field"><span className="field-label">Difficulté</span>
          <input required type="number" min={2} max={10} value={diff || ""} onChange={e => change({ ...roll, diff: Number(e.target.value) })} /></label>
      </div>
      <label className="check"><input type="checkbox" checked={specialty} onChange={e => change({ ...roll, specialty: e.target.checked })} />Spécialité applicable · les 10 comptent double</label>
      <div className="dice-links">
        <button type="button" className="rule-name is-link" disabled={saving || !Number.isInteger(pool) || !Number.isInteger(diff) || pool<1 || pool>50 || diff<2 || diff>10}
          onClick={async()=>{
            setSaving(true);setFailed(false);
            try {await save({favoriteRolls:favorite ? favorites.filter(f=>f!==favorite) : [...favorites,toFavorite(roll)]});}
            catch {setFailed(true);} finally {setSaving(false);}
          }}>{favorite?"Retirer des favoris":"Ajouter aux favoris"}</button>
        {rules.map(name => <RuleName key={name} target={{ name }}>Règle · {name}</RuleName>)}
      </div>
      {failed && <p role="alert">Impossible d’enregistrer le favori.</p>}
      <div className="dice-share" role="group" aria-label="Qui voit ce jet ?">
        <button type="button" aria-pressed={!shared} onClick={() => share(false)}>Pour moi</button>
        <button type="button" aria-pressed={shared} onClick={() => share(true)}>Montrer à la table</button>
      </div>
        <button className="btn btn-primary" type="submit" disabled={!pool}>Lancer {pool}d10</button>
        <small>Ajoute toi-même les bonus et malus de la scène.</small>
      </>}
      {!!books?.some(b => b.data.list?.length) && <details className="dice-table"><summary>Derniers jets de la table</summary><RollList books={books}/></details>}
    </form>
  </dialog>;
}
