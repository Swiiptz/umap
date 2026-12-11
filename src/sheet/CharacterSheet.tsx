import { Link } from "react-router-dom";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useSession } from "../auth/SessionProvider";
import {
  ABILITY_GROUPS,
  AFFILIATIONS,
  ARCHETYPES,
  ATTRIBUTES,
  ATTRIBUTE_GROUPS,
  BACKGROUNDS,
  DAMAGE_MARK,
  ESSENCES,
  HEALTH_LEVELS,
  MAX,
  SECTS,
  SPHERES,
  WHEEL_SIZE,
  XP_SESSION,
  XP_STORY,
  addDamage,
  healDamage,
  isAvatar,
  rating,
  readHealth,
  woundPenalty,
  xpTotals,
  creationBudget,
  xpFloor,
  type Affiliation,
  type Character,
  type Damage,
  type Identity,
  type XpEntry,
} from "../rules/m20";
import { Rune, SPHERES as SPHERE_IDS } from "../ui/runes";
import { bonusesFor, type InventoryItem } from "../rules/inventory";
import { Inventory, InventoryContext, TraitBonus } from "./Inventory";
import { Dots } from "./Dots";
import { ruleFor } from "../rules/wiki";
import { RuleName, RuleProvider, useRule, type RuleTarget } from "./RulePanel";
import { SphereWheel, sphereId } from "./SphereWheel";
import { affinityChoices, blockOf, costOf, purchasePatch, refundPatch, traitPatch, useCharacter, type Trait } from "./useCharacter";
import "./sheet.css";

export function CharacterSheet({ uid }: { uid: string }) {
  return <RuleProvider key={uid}><SheetBody uid={uid} /></RuleProvider>;
}

function SheetBody({ uid }: { uid: string }) {
  const openRule = useRule();
  const { data, save } = useCharacter(uid);
  const session = useSession();
  const isMj = session.role === "mj";
  const editable = isMj || session.user.uid === uid;
  const [buying, setBuying] = useState<Trait | null>(null);

  if (data === undefined) return <p className="sheet-state">Ouverture de la fiche…</p>;
  if (data === null) return <p className="sheet-state">Cette fiche n'existe pas encore.</p>;
  const c = data;
  const creation = !!c.creationMode;

  /** Ce que peut faire l'utilisateur sur un trait, selon le mode. */
  const control = (t: Trait) => {
    const blocked = blockOf(c, t);
    // Un joueur ne redescend jamais sous ce qu'il a payé en XP, même si la création est rouverte.
    const floor = isMj ? t.base : Math.max(t.base, xpFloor(c, t.name));
    const set = (v: number) => {
      const capped = t.kind === "sphere" ? Math.min(v, c.arete ?? 1) : v;
      void save(traitPatch(c, t, Math.max(floor, Math.min(t.max, capped))));
    };
    return {
      free: editable && creation,
      blockedReason: blocked,
      canRaise: editable && !blocked,
      canLower: editable && t.current > floor && (creation || isMj),
      onRaise: () => (creation ? set(t.current + 1) : setBuying(t)),
      onLower: () => (creation ? set(t.current - 1) : void save(refundPatch(c, t))),
      onSet: set,
      rule: {
        name: t.name,
        value: t.current,
        max: t.max,
        nextCost: creation || t.current >= t.max ? null : costOf(c, t, t.current),
      } satisfies RuleTarget,
    };
  };

  const trait = (kind: Trait["kind"], name: string, current: number, extra: Partial<Trait> = {}): Trait => ({
    kind,
    name,
    current,
    base: kind === "attribute" || kind === "arete" || kind === "willpower" ? 1 : 0,
    max: MAX[kind],
    ...extra,
  });

  const id = c.identity ?? {};
  const totals = xpTotals(c);
  const affinity = (id.affinitySphere && SPHERE_IDS.find((x) => x === sphereId(id.affinitySphere!))) || "prime";

  return (
    <InventoryContext value={c.inventory ?? []}><article className="sheet-page">
      <header className="cs-head">
        <span className="cs-seal" style={{ ["--sphere" as string]: `var(--s-${affinity})` }} aria-hidden="true">
          <Rune name={affinity} size={30} />
        </span>
        <h1>{id.name || "Sans nom"}</h1>
        {id.concept && <p className="cs-concept">{id.concept}</p>}
        <ul className="cs-meta">
          {(
            [
              [id.faction ? "Secte" : "Affiliation", id.faction || id.affiliation],
              ["Essence", id.essence],
              ["Nature", id.nature],
              ["Attitude", id.demeanor],
            ] as const
          )
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <li key={k}>
                <span className="cs-meta-key">{k}</span>
                <RuleName target={{ name: v! }} />
              </li>
            ))}
        </ul>
        <XpGauge totals={totals} creation={creation} onToggle={isMj ? () => void save({ creationMode: !creation }) : undefined} />
      </header>

      {editable && creation && <CreationPanel c={c} />}

      {editable ? (
        <details className="cs-section cs-identity-box">
          <summary>
            <h2>Identité</h2>
          </summary>
          <IdentityFields c={c} editable={editable} isMj={isMj} save={save} />
        </details>
      ) : null}

      <nav className="cs-rules-links" aria-label="Aide de jeu">
        <RuleName target={{ name: "Système de Mage" }}>Comprendre le système de Mage</RuleName>
        <Link to="/regles">Toutes les règles</Link>
      </nav>

      <Section title="Attributs" rule>
        <div className="cs-cols">
          {ATTRIBUTE_GROUPS.map((g) => (
            <div key={g} className="cs-col">
              <h3>{g}</h3>
              <ul className="cs-traits">
                {ATTRIBUTES[g].map((a) => {
                  const t = trait("attribute", a, rating(c.attributes, a, 1));
                  return <TraitRow key={a} t={t} {...control(t)} />;
                })}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Capacités" rule>
        <div className="cs-cols">
          {ABILITY_GROUPS.map((g) => {
            const values = c[g.id] ?? {};
            const secondary = g.secondary.filter((n) => (values[n] ?? 0) > 0);
            const hidden = g.secondary.filter((n) => !(values[n] > 0));
            const row = (n: string) => {
              const t = trait("ability", n, values[n] ?? 0, { field: g.id });
              return <TraitRow key={n} t={t} secondary={g.secondary.includes(n)} {...control(t)} />;
            };
            return (
              <div key={g.id} className="cs-col">
                <h3>{g.label}</h3>
                <ul className="cs-traits">
                  {g.primary.map(row)}
                  {secondary.map(row)}
                </ul>
                {editable && hidden.length > 0 && (
                  <details className="cs-more">
                    <summary>Capacités secondaires</summary>
                    <ul className="cs-traits">{hidden.map(row)}</ul>
                  </details>
                )}
              </div>
            );
          })}
        </div>
      </Section>

      <div className="cs-arcana">
        <Section title="Sphères" rule className="cs-wheel-section">
          <SphereWheel
            spheres={c.spheres ?? {}}
            arete={c.arete ?? 1}
            affinity={id.affinitySphere}
            quintessence={c.quintessence ?? 0}
            paradox={c.paradox ?? 0}
            paradoxPermanent={c.paradoxPermanent ?? 0}
            actionFor={(s, n) => {
              const t = trait("sphere", s, rating(c.spheres, s));
              const k = control(t);
              const v = t.current;
              if (k.free) return n === v ? (k.canLower ? { kind: "lower", title: `Baisser ${s} à ${n - 1}` } : { kind: null }) : { kind: "set", title: `${s} : ${n}` };
              if (n === v + 1) return k.canRaise ? { kind: "raise", title: `Monter ${s} à ${n} (${costOf(c, t, v)} XP)` } : { kind: null, title: k.blockedReason ?? undefined };
              if (n === v && k.canLower) return { kind: "lower", title: `Baisser ${s} à ${n - 1}` };
              return { kind: null };
            }}
            onRule={(s) => openRule(control(trait("sphere", s, rating(c.spheres, s))).rule)}
            onAction={({ sphere, kind, value }) => {
              const t = trait("sphere", sphere, rating(c.spheres, sphere));
              const k = control(t);
              if (kind === "raise") k.onRaise();
              else if (kind === "lower") k.onLower();
              else k.onSet(value);
            }}
          />
          <ul className="cs-sphere-bonuses">
            {SPHERES.map(name => <SphereBonus key={name} name={name} items={c.inventory ?? []} />)}
          </ul>
          <ul className="cs-legend">
            <li className="is-q"><RuleName target={{ name: "Quintessence" }} /></li>
            <li className="is-p"><RuleName target={{ name: "Paradoxe" }} /></li>
            <li className="is-pp"><RuleName target={{ name: "Paradoxe permanent" }} /></li>
          </ul>
        </Section>

        <div className="cs-side">
          <Section title="Arété et Volonté">
            <ul className="cs-traits">
              {(() => {
                const t = trait("arete", "Arété", c.arete ?? 1);
                return <TraitRow t={t} {...control(t)} />;
              })()}
              {(() => {
                const t = trait("willpower", "Volonté", c.willpower ?? 5);
                return <TraitRow t={t} {...control(t)} />;
              })()}
            </ul>
            <Pool
              label="Volonté disponible"
              total={c.willpower ?? 5}
              used={c.willpowerSpent ?? 0}
              editable={editable}
              spendLabel="Dépenser"
              recoverLabel="Récupérer"
              onChange={(used) => void save({ willpowerSpent: used })}
            />
          </Section>

          <Section title="Quintessence et Paradoxe">
            <Wheel c={c} editable={editable} isMj={isMj} save={save} />
          </Section>

          <Section title="Santé" rule>
            <Health c={c} editable={editable} save={save} />
          </Section>
        </div>
      </div>

      <div className="cs-pair">
        <Section title="Historiques" rule>
          <Backgrounds c={c} editable={editable} canAdd={creation || isMj} control={control} trait={trait} save={save} />
        </Section>
        <Section title="Focus" rule>
          <FocusFields c={c} editable={editable} save={save} />
        </Section>
      </div>

      <Section title="Inventaire" rule>
        <Inventory c={c} editable={editable} save={save} />
      </Section>

      <Section title="Expérience" rule>
        <XpJournal c={c} isMj={isMj} save={save} />
      </Section>

      <Section title="Notes">
        <TextArea label="Notes du personnage" value={c.notes ?? ""} editable={editable} onSave={(notes) => void save({ notes })} rows={6} />
      </Section>

      {buying && (
        <PurchaseDialog
          c={c}
          t={buying}
          isMj={isMj}
          onCancel={() => setBuying(null)}
          onConfirm={(note, free) => {
            void save(purchasePatch(c, buying, note, free));
            setBuying(null);
          }}
        />
      )}
    </article></InventoryContext>
  );
}

function SphereBonus({ name, items }: { name: string; items: InventoryItem[] }) {
  const b = bonusesFor(items, name);
  return b.dice || b.difficulty ? <li><RuleName target={{ name }} /> <TraitBonus name={name} /></li> : null;
}

/** Chaque section porte une Sphère : sa rune et son filet de titre prennent sa couleur. */
const SECTION_SPHERE: Record<string, (typeof SPHERE_IDS)[number]> = {
  Attributs: "vie",
  Capacités: "psyche",
  Sphères: "prime",
  "Arété et Volonté": "esprit",
  "Quintessence et Paradoxe": "prime",
  Santé: "vie",
  Historiques: "correspondance",
  Focus: "esprit",
  Inventaire: "matiere",
  Expérience: "temps",
  Notes: "psyche",
};

function Section({ title, rule, className, children }: { title: string; rule?: boolean; className?: string; children: ReactNode }) {
  const h = useId();
  const sphere = SECTION_SPHERE[title];
  return (
    <section className={`cs-section${className ? ` ${className}` : ""}`} aria-labelledby={h} data-sphere={sphere}>
      <h2 id={h}>
        {sphere && <Rune name={sphere} size={22} className="cs-section-rune" aria-hidden="true" />}
        {rule ? <RuleName target={{ name: title }} /> : title}
      </h2>
      {children}
    </section>
  );
}

function TraitRow({ t, rule, secondary, ...k }: { t: Trait; rule?: RuleTarget; secondary?: boolean } & Omit<Parameters<typeof Dots>[0], "label" | "value" | "max" | "base">) {
  return (
    <li className={`cs-trait${t.current === 0 ? " is-zero" : ""}`}>
      <span className="cs-trait-label"><RuleName target={rule ?? { name: t.name, value: t.current, max: t.max }} />{secondary && <span className="cs-secondary" title="Capacité secondaire" aria-label="Capacité secondaire">S</span>}</span>
      <TraitBonus name={t.name} />
      <span className="cs-trait-value">
        <Dots label={t.name} value={t.current} max={t.max} base={t.base} {...k} />
        <span className="cs-trait-num num" aria-hidden="true">
          {t.current}
        </span>
      </span>
    </li>
  );
}

// ---------------------------------------------------------------- identité

function IdentityFields({ c, editable, isMj, save }: { c: Character; editable: boolean; isMj: boolean; save(p: Partial<Character>): Promise<void> }) {
  const id = c.identity ?? {};
  const put = (patch: Partial<Identity>) => void save({ identity: { ...id, ...patch } });
  const sects = Object.keys(SECTS[id.affiliation as Affiliation] ?? {});
  const affinities = affinityChoices(c);
  return (
    <div className="cs-fields cs-identity">
      <TextField label="Nom" value={id.name ?? ""} editable={editable} onSave={(name) => put({ name })} />
      <TextField label="Concept" value={id.concept ?? ""} editable={editable} onSave={(concept) => put({ concept })} />
      <TextField label="Joueur ou joueuse" value={id.player ?? ""} editable={editable} onSave={(player) => put({ player })} />
      <Select label="Affiliation" value={id.affiliation} options={[...AFFILIATIONS]} editable={editable} onChange={(affiliation) => put({ affiliation, faction: "", affinitySphere: "" })} />
      <Select label="Secte" value={id.faction} options={sects} editable={editable && sects.length > 0} onChange={(faction) => put({ faction, affinitySphere: "" })} />
      <Select
        label="Sphère d'affinité"
        value={id.affinitySphere}
        options={affinities.length ? affinities : id.affinitySphere ? [id.affinitySphere] : []}
        editable={editable && (affinities.length > 0 || isMj) && (!!c.creationMode || isMj)}
        onChange={(affinitySphere) => put({ affinitySphere })}
      />
      <Select label="Essence" value={id.essence} options={ESSENCES} editable={editable} onChange={(essence) => put({ essence })} />
      <Select label="Nature" value={id.nature} options={ARCHETYPES} editable={editable} onChange={(nature) => put({ nature })} />
      <Select label="Attitude" value={id.demeanor} options={ARCHETYPES} editable={editable} onChange={(demeanor) => put({ demeanor })} />
      <TextField label="Motivation" value={id.motivation ?? ""} editable={editable} onSave={(motivation) => put({ motivation })} wide />
    </div>
  );
}

function FieldLabel({ label, inputId }: { label: string; inputId: string }) {
  return <span className="field-label field-label-help">
    <label htmlFor={inputId}>{label}</label>
    {ruleFor(label) && <RuleName target={{ name: label }}><span aria-hidden="true">?</span><span className="visually-hidden">Règle : {label}</span></RuleName>}
  </span>;
}

function TextField({ label, value, editable, onSave, wide }: { label: string; value: string; editable: boolean; onSave(v: string): void; wide?: boolean }) {
  const inputId = useId();
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  return (
    <div className={`field${wide ? " is-wide" : ""}`}>
      <FieldLabel label={label} inputId={inputId} />
      <input
        id={inputId}
        value={draft}
        readOnly={!editable}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => draft !== value && onSave(draft.trim())}
        onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
      />
    </div>
  );
}

function TextArea({ label, value, editable, onSave, rows }: { label: string; value: string; editable: boolean; onSave(v: string): void; rows: number }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  return (
    <label className="field is-wide">
      <span className="visually-hidden">{label}</span>
      <textarea rows={rows} value={draft} readOnly={!editable} onChange={(e) => setDraft(e.target.value)} onBlur={() => draft !== value && onSave(draft)} />
    </label>
  );
}

function Select({ label, value, options, editable, onChange }: { label: string; value?: string; options: string[]; editable: boolean; onChange(v: string): void }) {
  const inputId = useId();
  const list = value && !options.includes(value) ? [value, ...options] : options;
  return (
    <div className="field">
      <FieldLabel label={label} inputId={inputId} />
      <select id={inputId} value={value ?? ""} disabled={!editable} onChange={(e) => onChange(e.target.value)}>
        <option value="">—</option>
        {list.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </div>
  );
}

// ---------------------------------------------------------------- réserves

/** Réserve temporaire (Volonté) : cases pleines = points disponibles. */
function Pool({
  label,
  total,
  used,
  editable,
  spendLabel,
  recoverLabel,
  onChange,
}: {
  label: string;
  total: number;
  used: number;
  editable: boolean;
  spendLabel: string;
  recoverLabel: string;
  onChange(used: number): void;
}) {
  const left = Math.max(0, total - used);
  return (
    <div className="pool">
      <span className="pool-label">
        {label} <strong className="num">{left}</strong>/<span className="num">{total}</span>
      </span>
      <span className="pool-boxes" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={`box${i < left ? " is-on" : ""}`} />
        ))}
      </span>
      {editable && (
        <span className="pool-actions">
          <button type="button" className="btn btn-small" disabled={left === 0} onClick={() => onChange(used + 1)}>
            {spendLabel}
          </button>
          <button type="button" className="btn btn-small" disabled={used === 0} onClick={() => onChange(used - 1)}>
            {recoverLabel}
          </button>
        </span>
      )}
    </div>
  );
}

function Stepper({ label, value, min, max, editable, onChange, hint }: { label: string; value: number; min: number; max: number; editable: boolean; onChange(v: number): void; hint?: string }) {
  return (
    <div className="stepper">
      <span className="stepper-label">
        <RuleName target={{ name: label, value }} />
      </span>
      {editable && (
        <button type="button" className="step" aria-label={`Retirer un point de ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3 8h10" />
          </svg>
        </button>
      )}
      <output className="num stepper-value">{value}</output>
      {editable && (
        <button type="button" className="step" aria-label={`Ajouter un point de ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3 8h10M8 3v10" />
          </svg>
        </button>
      )}
      {hint && <span className="stepper-hint">{hint}</span>}
    </div>
  );
}

function Wheel({ c, editable, isMj, save }: { c: Character; editable: boolean; isMj: boolean; save(p: Partial<Character>): Promise<void> }) {
  const q = c.quintessence ?? 0;
  const p = c.paradox ?? 0;
  const pp = c.paradoxPermanent ?? 0;
  const room = WHEEL_SIZE - q - p;
  return (
    <div className="cs-wheel-controls">
      <Stepper label="Quintessence" value={q} min={0} max={q + Math.max(0, room)} editable={editable} onChange={(v) => void save({ quintessence: v })} />
      <Stepper label="Paradoxe" value={p} min={pp} max={p + Math.max(0, room)} editable={editable} onChange={(v) => void save({ paradox: v })} hint={p >= WHEEL_SIZE ? "Contrecoup imminent" : undefined} />
      <Stepper
        label="Paradoxe permanent"
        value={pp}
        min={0}
        max={p + Math.max(0, room)}
        editable={isMj}
        onChange={(v) => void save({ paradoxPermanent: v, paradox: Math.max(p, v) })}
      />
    </div>
  );
}

function Health({ c, editable, save }: { c: Character; editable: boolean; save(p: Partial<Character>): Promise<void> }) {
  const h = readHealth(c.health);
  const penalty = woundPenalty(h);
  const put = (next: Damage[]) => void save({ health: next });
  const LABEL: Record<Exclude<Damage, "">, string> = { contondant: "contondant", letal: "létal", aggrave: "aggravé" };
  return (
    <div className="health">
      <ol className="health-track">
        {HEALTH_LEVELS.map((lvl, i) => (
          <li key={lvl.label} className={h[i] ? "is-hit" : undefined}>
            <span className="health-name"><RuleName target={{ name: lvl.label }} /></span>
            <span className="num health-penalty">{lvl.penalty === null ? "—" : lvl.penalty === 0 ? "0" : lvl.penalty}</span>
            <span className={`health-box${h[i] ? ` is-${h[i]}` : ""}`} aria-label={h[i] ? `Dégât ${LABEL[h[i] as Exclude<Damage, "">]}` : "Indemne"}>
              {h[i] ? DAMAGE_MARK[h[i] as Exclude<Damage, "">] : ""}
            </span>
          </li>
        ))}
      </ol>
      <p className="health-now">
        Malus aux dés : <strong className="num">{penalty === null ? "hors de combat" : penalty === 0 ? "aucun" : penalty}</strong>
      </p>
      {editable && (
        <div className="health-actions">
          <button type="button" className="btn btn-small" onClick={() => put(addDamage(h, "contondant"))}>
            Contondant /
          </button>
          <button type="button" className="btn btn-small" onClick={() => put(addDamage(h, "letal"))}>
            Létal X
          </button>
          <button type="button" className="btn btn-small" onClick={() => put(addDamage(h, "aggrave"))}>
            Aggravé *
          </button>
          <button type="button" className="btn btn-small" disabled={!h.some(Boolean)} onClick={() => put(healDamage(h))}>
            Soigner
          </button>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- historiques et focus

function Backgrounds({
  c,
  editable,
  canAdd,
  control,
  trait,
  save,
}: {
  c: Character;
  editable: boolean;
  canAdd: boolean;
  control(t: Trait): Omit<Parameters<typeof Dots>[0], "label" | "value" | "max" | "base">;
  trait(kind: Trait["kind"], name: string, current: number, extra?: Partial<Trait>): Trait;
  save(p: Partial<Character>): Promise<void>;
}) {
  const list = c.backgrounds ?? [];
  const taken = new Set(list.map((b) => b.name));
  const free = BACKGROUNDS.filter((b) => !taken.has(b.name) && !(b.name.startsWith("Avatar") && list.some((x) => isAvatar(x.name))));
  return (
    <>
      {list.length === 0 ? (
        <p className="cs-empty">Aucun historique.</p>
      ) : (
        <ul className="cs-traits">
          {list.map((b, index) => {
            const t = trait("background", b.name, b.rating ?? 0, { index });
            return <TraitRow key={b.name} t={t} {...control(t)} />;
          })}
        </ul>
      )}
      {editable && canAdd && free.length > 0 && (
        <label className="field cs-add">
          <span className="field-label">Ajouter un historique</span>
          <select
            value=""
            onChange={(e) => e.target.value && void save({ backgrounds: [...list, { name: e.target.value, rating: c.creationMode ? 1 : 0 }] })}
          >
            <option value="">—</option>
            {free.map((b) => (
              <option key={b.name} value={b.name}>
                {b.name}
                {b.double ? " (coût double)" : ""}
                {b.only ? ` (${b.only})` : ""}
              </option>
            ))}
          </select>
        </label>
      )}
    </>
  );
}

function FocusFields({ c, editable, save }: { c: Character; editable: boolean; save(p: Partial<Character>): Promise<void> }) {
  const f = c.focus ?? {};
  const put = (patch: Partial<NonNullable<Character["focus"]>>) => void save({ focus: { ...f, ...patch } });
  const instruments = f.instruments ?? [];
  const [draft, setDraft] = useState("");
  const add = () => {
    const v = draft.trim();
    if (!v || instruments.includes(v)) return;
    put({ instruments: [...instruments, v] });
    setDraft("");
  };
  return (
    <div className="cs-fields is-stack">
      <TextField label="Paradigme" value={f.paradigm ?? ""} editable={editable} onSave={(paradigm) => put({ paradigm })} wide />
      <TextField label="Pratique" value={f.practice ?? ""} editable={editable} onSave={(practice) => put({ practice })} wide />
      <div className="field is-wide">
        <span className="field-label">
          <RuleName target={{ name: "Instruments" }} /> <span className={`num${instruments.length < 7 ? " is-short" : ""}`}>{instruments.length}/7</span>
        </span>
        {instruments.length > 0 && (
          <ul className="chips">
            {instruments.map((i) => (
              <li key={i} className="chip">
                {i}
                {editable && (
                  <button type="button" aria-label={`Retirer ${i}`} onClick={() => put({ instruments: instruments.filter((x) => x !== i) })}>
                    <svg viewBox="0 0 16 16" aria-hidden="true">
                      <path d="M4 4l8 8M12 4l-8 8" />
                    </svg>
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        {editable && (
          <span className="chip-add">
            <input
              aria-label="Nouvel instrument"
              placeholder="Grimoire, ordinateur, tarot…"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add())}
            />
            <button type="button" className="btn btn-small" onClick={add} disabled={!draft.trim()}>
              Ajouter
            </button>
          </span>
        )}
      </div>
      {c.foci && !f.paradigm && <p className="cs-legacy">Ancien focus : {c.foci}</p>}
    </div>
  );
}

// ---------------------------------------------------------------- expérience

function XpGauge({ totals, creation, onToggle }: { totals: ReturnType<typeof xpTotals>; creation: boolean; onToggle?: () => void }) {
  const { earned, spent, available } = totals;
  const pct = earned > 0 ? (available / earned) * 100 : 0;
  return (
    <div className="xp-gauge">
      <dl className="xp-figures">
        <div>
          <dt>{pl(earned, "Gagné")}</dt>
          <dd className="num">{earned}</dd>
        </div>
        <div className="is-main">
          <dt>XP {pl(available, "disponible")}</dt>
          <dd className="num">{available}</dd>
        </div>
        <div>
          <dt>{pl(spent, "Dépensé")}</dt>
          <dd className="num">{spent}</dd>
        </div>
      </dl>
      <div className="xp-bar" role="img" aria-label={`${available} XP sur ${earned} restent à dépenser`}>
        <span style={{ width: "100%", ["--xp-fill" as string]: pct / 100, transform: `scaleX(${pct / 100})` }} />
      </div>
      <span className="xp-mode">
        {creation ? "En création" : "En campagne"}
        {onToggle && (
          <button type="button" className="xp-mode-switch" onClick={onToggle}>
            {creation ? "Passer en campagne" : "Rouvrir la création"}
          </button>
        )}
      </span>
    </div>
  );
}

function XpJournal({ c, isMj, save }: { c: Character; isMj: boolean; save(p: Partial<Character>): Promise<void> }) {
  const log = [...(c.xpLog ?? [])].reverse();
  return (
    <div className="xp">
      {isMj && (
        <details className="xp-grant-box">
          <summary>Accorder de l'expérience</summary>
          <XpGrant c={c} save={save} />
        </details>
      )}
      {log.length === 0 ? (
        <p className="cs-empty">Aucun mouvement d'expérience.</p>
      ) : (
        <ol className="xp-log">
          {log.slice(0, 12).map((e, i) => (
            <li key={`${e.at}-${i}`}>
              <span className={`num xp-delta${e.delta < 0 ? " is-spent" : ""}`}>
                {e.delta > 0 ? `+${e.delta}` : e.delta}
              </span>
              <span className="xp-what">
                {e.trait ?? e.category ?? "Expérience"}
                <span className="xp-note">{e.note}</span>
              </span>
              {e.at > 0 && <time className="num xp-when">{new Date(e.at).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</time>}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** Le MJ accorde l'XP par catégories (p. 335-336), plus un montant libre avec motif. */
function XpGrant({ c, save }: { c: Character; save(p: Partial<Character>): Promise<void> }) {
  const [picked, setPicked] = useState<string[]>([]);
  const [extra, setExtra] = useState(0);
  const [reason, setReason] = useState("");
  const total = picked.length + extra;
  const grant = () => {
    const at = Date.now();
    const entries: XpEntry[] = picked.map((category) => ({ delta: 1, note: category, category, at }));
    if (extra > 0) entries.push({ delta: extra, note: reason.trim() || "Montant libre", category: "Libre", at });
    void save({ xpLog: [...(c.xpLog ?? []), ...entries], xp: xpTotals(c).available + total });
    setPicked([]);
    setExtra(0);
    setReason("");
  };
  const toggle = (k: string) => setPicked((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]));
  const group = (title: string, list: string[]) => (
    <fieldset className="xp-cats">
      <legend>{title}</legend>
      {list.map((k) => (
        <label key={k} className="check">
          <input type="checkbox" checked={picked.includes(k)} onChange={() => toggle(k)} />
          {k}
        </label>
      ))}
    </fieldset>
  );
  return (
    <div className="xp-grant">
      {group("Fin de séance", XP_SESSION)}
      {group("Fin de scénario", XP_STORY)}
      <div className="xp-free">
        <Stepper label="En plus" value={extra} min={0} max={20} editable onChange={setExtra} />
        <label className="field">
          <span className="field-label">Motif</span>
          <input value={reason} onChange={(e) => setReason(e.target.value)} />
        </label>
        <button type="button" className="btn btn-primary" disabled={total === 0} onClick={grant}>
          Accorder {total} XP
        </button>
      </div>
    </div>
  );
}

function PurchaseDialog({ c, t, isMj, onCancel, onConfirm }: { c: Character; t: Trait; isMj: boolean; onCancel(): void; onConfirm(note: string, free: boolean): void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [note, setNote] = useState("");
  const [free, setFree] = useState(false);
  const cost = costOf(c, t, t.current);
  const { available } = xpTotals(c);
  const short = !free && cost > available;
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => d?.close();
  }, []);
  return (
    <dialog ref={ref} className="buy" onCancel={onCancel} aria-labelledby="buy-title">
      <form
        method="dialog"
        onSubmit={(e) => {
          e.preventDefault();
          if (!short) onConfirm(note, free);
        }}
      >
        <h2 id="buy-title">
          {t.name} : {t.current} → {t.current + 1}
        </h2>
        <p className="buy-cost">
          <strong className="num">{cost} XP</strong> sur <span className="num">{available}</span> {pl(available, "disponible")}
          {short && <span className="buy-short"> · il manque {cost - available} XP</span>}
        </p>
        <label className="field is-wide">
          <span className="field-label">Ce qui le justifie en jeu</span>
          <input value={note} onChange={(e) => setNote(e.target.value)} required={!free} autoFocus />
        </label>
        {isMj && (
          <label className="check">
            <input type="checkbox" checked={free} onChange={(e) => setFree(e.target.checked)} />
            Ajustement MJ, sans dépenser d'XP
          </label>
        )}
        <div className="buy-actions">
          <button type="button" className="btn" onClick={onCancel}>
            Annuler
          </button>
          <button type="submit" className="btn btn-primary" disabled={short}>
            {free ? "Ajuster" : `Dépenser ${cost} XP`}
          </button>
        </div>
      </form>
    </dialog>
  );
}


/** Accord français : singulier pour 0 et 1. */
function pl(n: number, word: string) {
  return Math.abs(n) > 1 ? `${word}s` : word;
}

/** Budgets de création (p. 252-253) : points gratuits, points de bonus et règles à respecter. */
function CreationPanel({ c }: { c: Character }) {
  const b = creationBudget(c);
  const groups = [
    { title: "Attributs", lines: b.lines.filter((l) => l.key.startsWith("attr-")) },
    { title: "Capacités", lines: b.lines.filter((l) => l.key.startsWith("abil-") && l.budget) },
    { title: "Avantages", lines: b.lines.filter((l) => l.key === "bg" || l.key === "sph") },
  ];
  const extras = b.lines.filter((l) => l.bonus > 0);
  const over = b.bonusUsed > b.bonusBudget;
  const h = useId();
  return (
    <section className="cs-section cs-creation" aria-labelledby={h} data-sphere="prime">
      <h2 id={h}>
        <Rune name="prime" size={22} className="cs-section-rune" />
        Création
      </h2>
      <div className="cs-creation-grid">
        {groups.map((g) => (
          <div key={g.title} className="cs-creation-group">
            <h3>{g.title}</h3>
            <ul>
              {g.lines.map((l) => (
                <li key={l.key} className={l.used < l.budget ? "is-left" : l.bonus ? "is-over" : "is-full"}>
                  <span>{l.label}</span>
                  <span className="num">
                    {l.used}/{l.budget}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div className="cs-creation-group cs-creation-bonus">
          <h3>Points de bonus</h3>
          <p className={`cs-creation-total num${over ? " is-over" : ""}`}>
            <strong>{b.bonusUsed}</strong>/{b.bonusBudget}
          </p>
          <div className="xp-bar" role="img" aria-label={`${b.bonusUsed} points de bonus sur ${b.bonusBudget}`}>
            <span style={{ width: "100%", transform: `scaleX(${Math.min(1, b.bonusUsed / b.bonusBudget)})` }} />
          </div>
          {extras.length > 0 && (
            <ul>
              {extras.map((l) => (
                <li key={l.key}>
                  <span>{l.label}</span>
                  <span className="num">{l.bonus}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      {b.issues.length > 0 && (
        <ul className="cs-creation-issues" aria-label="À corriger">
          {b.issues.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
