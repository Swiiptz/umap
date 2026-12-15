import { createContext, useContext, useEffect, useRef, useState } from "react";
import { newId } from "../data/places";
import { Rune } from "../ui/runes";
import type { Character } from "../rules/m20";
import { ATTRIBUTES, ABILITY_GROUPS, SPHERES } from "../rules/m20";
import { bonusesFor, ITEM_TYPES, type InventoryItem } from "../rules/inventory";

export const InventoryContext = createContext<InventoryItem[]>([]);
export function TraitBonus({ name }: { name: string }) {
  const bonus = bonusesFor(useContext(InventoryContext), name);
  const signed = (n: number) => `${n > 0 ? "+" : ""}${n}`;
  return bonus.dice || bonus.difficulty ? <span className="trait-bonus">{bonus.dice !== 0 && `${signed(bonus.dice)} dé(s)`}{bonus.dice !== 0 && bonus.difficulty !== 0 && " · "}{bonus.difficulty !== 0 && `${signed(bonus.difficulty)} diff.`}</span> : null;
}

const TRAITS = [...Object.values(ATTRIBUTES).flat(), ...ABILITY_GROUPS.flatMap(g => [...g.primary, ...g.secondary]), ...SPHERES, "Arété", "Volonté"];

export function Inventory({ c, editable, save }: { c: Character; editable: boolean; save(p: Partial<Character>): Promise<void> }) {
  const [error, setError] = useState("");
  const items = c.inventory ?? [];
  const [fresh,setFresh] = useState("");
  const [confirm,setConfirm] = useState("");
  const latest = useRef(items);
  useEffect(() => { latest.current = items; }, [items]);
  const put = (inventory: InventoryItem[]) => {
    latest.current = inventory;
    setError("");
    void save({ inventory }).catch(() => setError("Enregistrement de l'inventaire impossible."));
  };
  const update = (id: string, patch: Partial<InventoryItem>) => put(latest.current.map(item => item.id === id ? { ...item, ...patch } : item));
  return <div className="inventory">
    {items.length === 0 && <div className="inventory-empty">
      <Rune name="piece" size={38}/>
      <div><h3>Inventaire vide</h3><p>Ajoute un objet, puis active-le pour afficher ses bonus sur les traits concernés.</p></div>
    </div>}
    {items.length > 0 && <div className="inventory-list">
      {items.map(item => <details key={item.id} className="inventory-item" open={fresh === item.id}>
        <summary>{item.name || "Objet"} · {item.type} · ×{item.quantity}{item.active ? " · Actif" : ""}</summary>
        <div className="cs-fields">
          <label className="field"><span className="field-label">Nom</span><input disabled={!editable} defaultValue={item.name} onBlur={e => { if (e.target.value !== item.name) update(item.id, { name: e.target.value }); }} /></label>
          <label className="field"><span className="field-label">Type</span><select disabled={!editable} value={item.type} onChange={e => update(item.id, { type: e.target.value as InventoryItem["type"] })}>{ITEM_TYPES.map(type => <option key={type}>{type}</option>)}</select></label>
          <label className="field is-wide"><span className="field-label">Description</span><textarea disabled={!editable} defaultValue={item.description} onBlur={e => { if (e.target.value !== item.description) update(item.id, { description: e.target.value }); }} /></label>
          <NumberField label="Quantité" min={0} value={item.quantity} disabled={!editable} onChange={quantity => update(item.id, { quantity })} />
          <label className="check"><input type="checkbox" disabled={!editable} checked={item.active} onChange={e => update(item.id, { active: e.target.checked })} />Actif</label>
          {["Prodige", "Fétiche", "Appareil", "Talisman"].includes(item.type) && <>
            <NumberField label="Arété de l'objet" min={0} max={10} value={item.arete ?? 0} disabled={!editable} onChange={arete => update(item.id, { arete })} />
            <NumberField label="Quintessence de l'objet" min={0} value={item.quintessence ?? 0} disabled={!editable} onChange={quintessence => update(item.id, { quintessence })} />
            <label className="field is-wide"><span className="field-label">Pouvoirs</span><textarea disabled={!editable} defaultValue={item.powers ?? ""} onBlur={e => { if (e.target.value !== (item.powers ?? "")) update(item.id, { powers: e.target.value }); }} /></label>
          </>}
        </div>
        <div className="inventory-bonuses">
          {item.bonuses.map((bonus, i) => {
            const change = (patch: Partial<typeof bonus>) => update(item.id, { bonuses: item.bonuses.map((b, j) => i === j ? { ...b, ...patch } : b) });
            return <div key={i} className="inventory-bonus">
              <label className="field"><span className="field-label">Trait</span><select disabled={!editable} value={bonus.trait} onChange={e => change({ trait: e.target.value })}>{TRAITS.map(trait => <option key={trait}>{trait}</option>)}</select></label>
              <NumberField label="Dés" value={bonus.dice} disabled={!editable} onChange={dice => change({ dice })} />
              <NumberField label="Difficulté" value={bonus.difficulty} disabled={!editable} onChange={difficulty => change({ difficulty })} />
              {editable && <button className="btn" type="button" onClick={() => update(item.id, { bonuses: item.bonuses.filter((_, j) => i !== j) })}>Retirer le bonus</button>}
            </div>;
          })}
          {editable && <button className="btn" type="button" onClick={() => update(item.id, { bonuses: [...item.bonuses, { trait: "Force", dice: 0, difficulty: 0 }] })}>Ajouter un bonus</button>}
        </div>
        {editable && (confirm === item.id ? <div className="inventory-confirm">
          <button type="button" className="btn btn-small" onClick={() => setConfirm("")}>Annuler</button>
          <button className="btn btn-small" type="button" onClick={() => { put(latest.current.filter(x => x.id !== item.id)); setConfirm(""); }}>Confirmer le retrait</button>
        </div> : <button className="btn btn-quiet" type="button" onClick={() => setConfirm(item.id)}>Retirer l’objet</button>)}
      </details>)}
    </div>}
    {editable && <button type="button" className="btn btn-primary" onClick={() => {
      const id = newId();
      setFresh(id);
      put([...latest.current, { id, name: "Objet", type: "équipement", description: "", quantity: 1, active: false, bonuses: [] }]); }}>Ajouter un objet</button>}
    {error && <p role="alert">{error}</p>}
  </div>;
}

function NumberField({ label, value, disabled, onChange, min = -99, max = 9999 }: { label: string; value: number; disabled: boolean; onChange(n: number): void; min?: number; max?: number }) {
  return <label className="field"><span className="field-label">{label}</span><input type="number" min={min} max={max} disabled={disabled} defaultValue={value} onBlur={e => { const n = e.target.valueAsNumber; const next = Number.isFinite(n) ? Math.min(max, Math.max(min, Math.trunc(n))) : value; e.target.value = String(next); if (next !== value) onChange(next); }} /></label>;
}
