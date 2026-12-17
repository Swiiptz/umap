import { useEffect, useRef, useState } from "react";
import { resolveRoll } from "../rules/dice";
import { ABILITY_GROUPS, ATTRIBUTES, rating, type Character } from "../rules/m20";
import { Rune } from "../ui/runes";

export function DiceTray({ c, save, onClose }: { c: Character; save(p:Partial<Character>):Promise<void>; onClose(): void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pool, setPool] = useState(c.arete ?? 1);
  const [diff, setDiff] = useState(6);
  const [specialty, setSpecialty] = useState(false);
  const [result, setResult] = useState<{ dice: number[]; difficulty: number; specialty: boolean }>();
  const [attribute, setAttribute] = useState("");
  const [ability, setAbility] = useState("");
  const favorites = c.favoriteRolls??[];
  const favorite=favorites.find(f=>f.pool===pool && f.diff===diff && f.specialty===specialty);
  const [saving,setSaving]=useState(false);
  const [failed,setFailed]=useState(false);
  const cast = result && resolveRoll(result.dice, result.difficulty, result.specialty);
  useEffect(() => {
    const d = dialog.current!;
    d.showModal();
    return () => d.close();
  }, []);
  const select = (a: string, b: string) => {
    setAttribute(a);
    setAbility(b);
    const group = ABILITY_GROUPS.find(g => [...g.primary, ...g.secondary].includes(b));
    setPool((a ? rating(c.attributes, a, 1) : 0) + (group ? rating(c[group.id], b) : 0));
  };
  const manual = (v: number) => {
    setAttribute("");
    setAbility("");
    setPool(v);
  };
  return <dialog className="buy dice" ref={dialog} onCancel={onClose} aria-labelledby="dice-title">
    <form onSubmit={e => {
      e.preventDefault();
      setResult({ dice: Array.from({ length: pool }, () => Math.floor(Math.random() * 10) + 1), difficulty: diff, specialty });
    }}>
      <div className="dice-heading"><h2 id="dice-title">Lancer les dés</h2><button className="btn btn-small" type="button" onClick={onClose}>Fermer</button></div>
      <div className="dice-favorites">
        {favorites.map(f=><button type="button" className="btn btn-small" key={[f.pool,f.diff,f.specialty].join("-")}
          aria-pressed={favorite===f} onClick={()=>{manual(f.pool);setDiff(f.diff);setSpecialty(f.specialty);setResult(undefined);}}>
          {f.pool}d10 · diff. {f.diff}{f.specialty?" · Spé":""}
        </button>)}
      </div>
      <div className="dice-options">
        <button className="btn btn-small" type="button" onClick={() => manual(Math.min(c.arete ?? 1, c.willpower ?? 5))}><Rune name="prime" size={18} />Arété</button>
        <button className="btn btn-small" type="button" onClick={() => manual(c.willpower ?? 5)}><Rune name="esprit" size={18} />Volonté</button>
        <label className="field"><span className="field-label">Attribut</span><select value={attribute} onChange={e => select(e.target.value, ability)}>
          <option value="">Aucun</option>
          {Object.values(ATTRIBUTES).flat().map(a => <option key={a} value={a}>{a} · {rating(c.attributes, a, 1)}</option>)}
        </select></label>
        <label className="field"><span className="field-label">Capacité</span><select value={ability} onChange={e => select(attribute, e.target.value)}>
          <option value="">Aucune</option>
          {ABILITY_GROUPS.map(g => <optgroup key={g.id} label={g.label}>
            {[...g.primary, ...g.secondary].map(a => <option key={a} value={a}>{a} · {rating(c[g.id], a)}</option>)}
          </optgroup>)}
        </select></label>
        <label className="field"><span className="field-label">Nombre de d10</span>
          <input required type="number" min={1} max={50} value={pool || ""} onChange={e => manual(Number(e.target.value))} /></label>
        <label className="field"><span className="field-label">Difficulté</span>
          <input required type="number" min={2} max={10} value={diff || ""} onChange={e => setDiff(Number(e.target.value))} /></label>
      </div>
      <label className="check"><input type="checkbox" checked={specialty} onChange={e => setSpecialty(e.target.checked)} />Spécialité applicable · les 10 comptent double</label>
      <button type="button" className="btn btn-small" disabled={saving || !Number.isInteger(pool) || !Number.isInteger(diff) || pool<1 || pool>50 || diff<2 || diff>10}
        onClick={async()=>{
          setSaving(true);setFailed(false);
          try {await save({favoriteRolls:favorite ? favorites.filter(f=>f!==favorite) : [...favorites,{pool,diff,specialty}]});}
          catch {setFailed(true);} finally {setSaving(false);}
        }}>{favorite?"Retirer des favoris":"Ajouter ce jet aux favoris"}</button>
      {failed && <p role="alert">Impossible d’enregistrer le favori.</p>}
      <small>Jet local. Ajuste les dés et la difficulté pour les bonus et malus de la scène.</small>
      <button className="btn btn-primary" type="submit" disabled={!pool}>Lancer {pool}d10</button>
      <div aria-live="polite">
        {result && cast && <>
          <div className="dice-result" key={result.dice.join("-")}>
            {result.dice.map((n,i) => <span key={i} className={n===1 ? "one" : n>=result.difficulty ? "hit" : ""}>{n}</span>)}
          </div>
          <strong>{cast.successes ? `${cast.successes} réussite${cast.successes > 1 ? "s" : ""}` : cast.critical ? "Échec critique" : "Échec"}</strong>
          <small> · Difficulté {result.difficulty} · {cast.raw} − {cast.ones}</small>
        </>}
      </div>
    </form>
  </dialog>;
}
