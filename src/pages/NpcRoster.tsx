import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useBackend } from "../data/BackendProvider";
import { useCollection } from "../data/usePlaces";
import { newId } from "../data/places";
import { ficheTitle, fold, kindOf, sortFiches, type Fiche } from "../data/chronique";
import { type Character } from "../rules/m20";
import { MapGlyph } from "../ui/PinGlyph";
import { Rune } from "../ui/runes";
import { WikiArrow } from "../ui/WikiArrow";
import { characterPath, newNpc } from "../sheet/useCharacter";
import { NPC_TIERS, npcBudget, powerLabel, type NpcPower } from "../rules/npcPower";
import { NpcPowerFields } from "../sheet/NpcPower";
import { DeleteNpc } from "../sheet/DeleteNpc";

const displayName = (c: Character) => c.identity?.name?.trim() || "Sans nom";
const byName = (a: string,b: string) => a.localeCompare(b,"fr", { numeric:true });

/** Les données de jeu des PNJ restent privées, séparées des récits de la Chronique. */
export function NpcRoster() {
  const all = useCollection<Character>("npcs");
  const journal = useCollection<Fiche>("journal");
  const backend = useBackend();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [form, setForm] = useState<string | null>(null);
  const [group, setGroup] = useState("");
  const [power, setPower] = useState<NpcPower | null>(null);
  const [tier, setTier] = useState("");
  const [name, setName] = useState("");
  const [link, setLink] = useState("");
  const [archives, setArchives] = useState(false);
  const [pending, setPending] = useState(false);
  const [error,setError] = useState("");
  const names = [...new Set((all ?? []).map(f => f.data.npcGroup?.trim()).filter((v): v is string => !!v))].sort(byName);
  const profiles = sortFiches((journal ?? []).filter(f => kindOf(f.data) === "pnj"));
  const list = (all ?? []).filter(({data}) => !!data.archived === archives);
  const groups = new Map<string,typeof list>();
  for (const f of list) {
    const key = f.data.npcGroup?.trim() || "";
    if (tier && (f.data.npcPower?.tier ?? "free") !== tier) continue;
    if (!fold([displayName(f.data), f.data.identity?.concept, key, powerLabel(f.data.npcPower)].join(" ")).includes(fold(query.trim()))) continue;
    if (!groups.has(key)) groups.set(key,[]);
    groups.get(key)!.push(f);
  }
  const open = (id = "", c?: Character) => {
    setError("");
    setForm(id);
    setGroup(c?.npcGroup ?? "");
    setPower(c ? c.npcPower ?? null : { tier: NPC_TIERS[1].id, limit: NPC_TIERS[1].xp });
    setLink(c?.journalId ?? "");
    setName(c?.identity?.name ?? "");
  };
  async function save(archive?: boolean) {
    if (form === null || pending || (!form && !name.trim())) return;
    setPending(true);
    setError("");
    try {
      const id = form || newId();
      const path = characterPath(id, true);
      const npcGroup = names.find(g => fold(g) === fold(group.trim())) ?? group.trim();
      if (form) {
        await backend.modifyDoc<Character>(path, c => {
          if (!c) throw new Error();
          return archive === undefined ? { npcGroup, journalId: link, npcPower: power } : { archived: archive };
        });
      } else {
        await backend.setDoc<Character>(path, newNpc({ name: name.trim(), npcGroup, npcPower: power, journalId: link }));
        navigate(`/personnages/pnj/${id}?vue=identite`);
      }
      setForm(null);
    } catch { setError("Impossible d’enregistrer ce PNJ."); }
    finally { setPending(false); }
  }
  return <section className="npc-roster" aria-label="Personnages non joueurs">
    <div className="directory-tools">
      <h2><Rune name="visage" />PNJ <span>{list.length}</span></h2>
      <button type="button" className="btn btn-small" onClick={() => open()}>+ Nouveau PNJ</button>
      {all?.some(f => f.data.archived) && <button type="button" className="btn btn-small" aria-pressed={archives} onClick={() => {setArchives(!archives); setForm(null);}}>Archives</button>}
      <label className="field npc-filter"><select aria-label="Filtrer par classe de puissance" value={tier} onChange={e => setTier(e.target.value)}>
        <option value="">Toutes les classes</option>
        {NPC_TIERS.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
        <option value="free">Libre</option>
      </select></label>
      <label className="field"><input type="search" aria-label="Rechercher un PNJ" placeholder="Nom, concept ou groupe…" value={query} onChange={e => setQuery(e.target.value)}/></label>
    </div>
    {form !== null && <form className="panel npc-form" onSubmit={e => {e.preventDefault(); void save();}} onKeyDown={e => { if (e.key === "Escape") setForm(null); }}>
      {form ? <strong>{name || "Sans nom"}</strong> : <label className="field">Nom du PNJ<input required autoFocus value={name} onChange={e => setName(e.target.value)} /></label>}
      <label className="field">Groupe
        <input list="npc-groups" autoFocus={!!form} placeholder="Choisir ou créer un groupe" value={group} onChange={e => setGroup(e.target.value)} />
        <datalist id="npc-groups">{names.map(g => <option value={g} key={g}/>)}</datalist>
      </label>
      <NpcPowerFields value={power} change={setPower} />
      <label className="field">Lien avec la Chronique
        <select value={link} onChange={e => {
          setLink(e.target.value);
          const f = profiles.find(f => f.id === e.target.value);
          if (!form && !name && f) setName(ficheTitle(f.data));
        }}>
          <option value="">Aucun</option>
          {profiles.map(f => <option value={f.id} key={f.id}>{ficheTitle(f.data)}</option>)}
        </select>
      </label>
      <div className="npc-actions">
        <button type="submit" className="btn btn-small btn-primary" disabled={pending}>{form ? "Enregistrer" : "Créer la fiche"}</button>
        <button type="button" className="btn btn-small" onClick={() => setForm(null)}>Annuler</button>
        {form && <button type="button" className="btn btn-small" disabled={pending} onClick={() => void save(!archives)}>{archives ? "Restaurer" : "Archiver"}</button>}
      </div>
      {error && <span role="alert">{error}</span>}
    </form>}
    {!all ? <p role="status">Ouverture des PNJ…</p> : !groups.size && <p className="list-meta">{query || tier ? "Aucun PNJ trouvé." : "Aucune fiche dans cette liste."}</p>}
    {[...groups.keys()].sort((a,b) => !a ? 1 : !b ? -1 : byName(a,b)).map(key => {
      const people = groups.get(key)!;
      return <details key={key} className="npc-group" open>
        <summary>{key || "Sans groupe"} <span>{people.length}</span></summary>
        <ul>{people.sort((a,b) => byName(displayName(a.data),displayName(b.data))).map(({id,data:c}) =>
          <li key={id}>
            <Link to={`/personnages/pnj/${id}`}><span>{displayName(c)}
              <small>{c.identity?.concept || c.identity?.faction}</small>
              <PowerLine c={c} />
            </span><WikiArrow/></Link>
            <RowMenu label={`Actions · ${displayName(c)}`}>
              <button type="button" className="btn btn-small btn-quiet" onClick={e => {
                open(id,c);
                e.currentTarget.closest("section")?.scrollIntoView({block:"start"});
              }}>Classer</button>
              {c.journalId && journal?.some(f => f.id === c.journalId) && <Link className="btn btn-small btn-quiet" to={`/chronique/pnj/${c.journalId}`}>Lire son récit</Link>}
              <DeleteNpc uid={id} name={displayName(c)} onDeleted={() => {
                if (form === id) setForm(null);
                if (archives && list.length === 1) setArchives(false);
              }} />
            </RowMenu>
          </li>)}
        </ul>
      </details>;
    })}
    <Link to="/chronique/pnj">PNJ et factions de la Chronique <WikiArrow/></Link>
  </section>;
}

/** Actions rares ou définitives, à l'écart du lien principal. Reste ouvert tant qu'une confirmation est affichée. */
function RowMenu({ label, children }: { label: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => { if (!document.querySelector("dialog[open]") && !box.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.querySelector("dialog[open]")) return;
      setOpen(false);
      box.current?.querySelector("button")?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", key);
    };
  }, [open]);
  return <div className="row-menu" ref={box}>
    <button type="button" className="shell-action" aria-label={label} title="Actions" aria-expanded={open} onClick={() => setOpen(!open)}><MapGlyph name="options" size={20}/></button>
    {open && <div className="row-menu-list" onClick={e => { if (!(e.target as Element).closest(".npc-delete, dialog")) setOpen(false); }}>{children}</div>}
  </div>;
}

function PowerLine({ c }: { c: Character }) {
  const { spent, limit } = npcBudget(c);
  return <small className={limit !== null && spent > limit ? "npc-class is-over" : "npc-class"}>
    {powerLabel(c.npcPower)} · {spent}{limit !== null && ` / ${limit}`} XP
  </small>;
}
