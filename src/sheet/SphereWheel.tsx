import { useId, useState, type KeyboardEvent } from "react";
import { RUNES, Rune, type SphereId } from "../ui/runes";
import { SPHERES, WHEEL_SIZE, type Sphere } from "../rules/m20";
import { ruleFor } from "../rules/wiki";
import "./wheel.css";

export const sphereId = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase() as SphereId;

const C = 270;
function polar(r: number, deg: number) {
  const a = (deg * Math.PI) / 180;
  return [C + Math.cos(a) * r, C + Math.sin(a) * r] as const;
}

function sector(inner: number, outer: number, start: number, end: number) {
  return `M${polar(outer, start)}A${outer} ${outer} 0 0 1 ${polar(outer, end)}L${polar(inner, end)}A${inner} ${inner} 0 0 0 ${polar(inner, start)}Z`;
}

const ticks = Array.from({ length: 180 }, (_, i) =>
  `M${polar(i % 5 === 0 ? 253 : 257, i * 2)}L${polar(261, i * 2)}`,
).join("");

function activate(e: KeyboardEvent, fn: () => void) {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    if (!e.repeat) fn();
  }
}

export interface WheelAction {
  sphere: Sphere;
  kind: "raise" | "lower" | "set";
  value: number;
}

interface WheelProps {
  spheres: Record<string, number>;
  arete: number;
  affinity?: string;
  quintessence: number;
  paradox: number;
  paradoxPermanent: number;
  actionFor(s: Sphere, n: number): { kind: WheelAction["kind"] | null; title?: string };
  onAction(a: WheelAction): void;
  onRule(s: Sphere): void;
}

function ReserveRing({ quintessence: q, paradox: p, paradoxPermanent: pp, arete }: WheelProps) {
  const pattern = useId();
  return <g role="img" aria-label={`Arété ${arete}. Quintessence ${q}, Paradoxe ${p} dont ${pp} permanent. ${WHEEL_SIZE - q - p} cases libres.`}>
    <defs>
      <pattern id={pattern} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(42)">
        <rect width="6" height="6" fill="#792334" /><rect width="2.6" height="6" fill="var(--paradox)" />
      </pattern>
    </defs>
    <circle cx={C} cy={C} r="141" fill="#060d20" stroke="var(--line-strong)" />
    <circle cx={C} cy={C} r="99" fill="none" stroke="var(--line-strong)" />
    <circle cx={C} cy={C} r="95" fill="none" stroke="var(--line)" strokeWidth="3" strokeDasharray="1 4"/>
    {Array.from({ length: WHEEL_SIZE }, (_, i) => {
      const start = -90 + i * 360 / WHEEL_SIZE;
      const end = WHEEL_SIZE - i;
      const state = i < q ? "q" : end <= pp ? "pp" : end <= p ? "p" : "empty";
      return <path key={i} className={`wheel-cell is-${state}`} d={sector(104,136,start+.95,start+17.05)}
        fill={state === "pp" ? `url(#${pattern})` : undefined} />;
    })}
    <path d="M270 124l4 9-4 9-4-9Z" fill="var(--gold-bright)" />
    <text className="wheel-arete-label" x={C} y="222">Arété</text>
    <text className="wheel-arete" x={C} y="275">{arete}</text>
    <path d="M195 286H345M270 296V337" stroke="var(--line-strong)" />
    <g className="wheel-balance">
      <text x="231" y="316" fill="var(--paradox)">{p}</text>
      <text x="309" y="316" fill="var(--quint)">{q}</text>
      <path d="M250 323q-17 -2 -32 -12m-1 6v-8l9 -2" transform="translate(-1 8)" stroke="var(--paradox)" fill="none" />
      <path d="M290 323q17 -2 32 -12m1 6v-8l-9 -2" transform="translate(1 8)" stroke="var(--quint)" fill="none" />
    </g>
  </g>;
}

/** L'éventail reprend le premier intitulé de chaque rang, comme le sommaire de l'article. */
function RankFan({ sphere, rank, hovered, onRule, onAction, actionFor, paradox, quintessence }: {
  sphere: Sphere;
  rank: number;
  hovered: number;
} & Pick<WheelProps, "onRule" | "onAction" | "actionFor" | "paradox" | "quintessence">) {
  const levels = ruleFor(sphere)?.original?.sphereRanks ?? [];
  const angle = SPHERES.indexOf(sphere) * 40 - 90;
  const [x,y] = polar(133, angle);
  return (
    <div className="rank-fan" data-sphere={sphereId(sphere)}
      style={{ transformOrigin: `${(x - C + 137) / 2.74}% ${(y - C + 137) / 2.74}%` }}>
      <div className="rank-title">
        <Rune name={sphereId(sphere)} size={19} />{sphere} <span>{rank}/5</span>
      </div>
      <ol>
        {levels.map(({ title }, i) => {
          const n = i + 1;
          const { kind, title: label } = actionFor(sphere, n);
          return <li key={n} className={`${rank >= n ? "known" : ""}${n === hovered ? " targeted" : ""}`} aria-current={rank === n || undefined}>
            <span className="rank-no">{n}</span>
            <span>{title.split("/")[0]}</span>
            {kind && <button className="rank-do" type="button" aria-label={label} onClick={() => onAction({ sphere, kind, value: n })}>
              {kind === "raise" ? "Monter" : kind === "lower" ? "Baisser" : "Choisir"}
            </button>}
          </li>;
        })}
      </ol>
      <div className="rank-pools" aria-hidden="true"><span>◆ {paradox}</span><span>◆ {quintessence}</span></div>
      <button className="rank-rule btn btn-small" type="button" onClick={() => onRule(sphere)}>Lire la règle</button>
    </div>
  );
}

export function SphereWheel(props: WheelProps) {
  const { spheres, affinity, onAction, onRule, actionFor } = props;
  const [active, setActive] = useState<Sphere | null>(null);
  const [hovered, setHovered] = useState(0);
  const [locked, setLocked] = useState<Sphere | null>(null);
  const current = active ?? locked;
  const canHover = () => window.matchMedia("(hover: hover) and (min-width: 601px)").matches;
  const id = useId();
  const preview = (s: Sphere | null, n = 0) => {
    setActive(s);
    setHovered(n);
  };
  return <div className="astrolabe" onKeyDown={e => {
    if (e.key === "Escape") { preview(null); setLocked(null); }
  }} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) preview(null); }}>
    <svg className={`wheel${props.paradox >= WHEEL_SIZE ? " is-critical" : ""}`} viewBox="0 0 540 540"
      role="group" aria-label="Roue des Sphères" onPointerLeave={() => preview(null)}>
      <defs>
        <radialGradient id={id}>
          <stop stopColor="#0d1730"/><stop offset=".53" stopColor="#0e1c35"/>
          <stop offset=".82" stopColor="#111c36"/><stop offset="1" stopColor="#060b19"/>
        </radialGradient>
      </defs>
      <g stroke="var(--line-strong)" aria-hidden="true">
        <circle cx={C} cy={C} r="265" fill={`url(#${id})`} />
        <path d={ticks} strokeWidth=".85" className="wheel-ticks"/>
        <circle cx={C} cy={C} r="250" fill="none" opacity=".58" />
      </g>
      <g onPointerEnter={() => preview(null)}><ReserveRing {...props} /></g>
      {SPHERES.map((s, i) => {
        const rune = sphereId(s);
        const deg = -90 + i * 40;
        const value = spheres[s] ?? 0;
        const [nx, ny] = polar(202, deg);
        const ly = i === 3 || i === 4 || i === 5 || i === 6 ? ny + 38 : ny - 30;
        const isAffinity = affinity === s;
        const show = () => {
          if (window.matchMedia("(hover: none), (max-width: 600px)").matches) {
            setLocked(locked === s ? null : s);
            preview(null);
          } else onRule(s);
        };
        return (
          <g key={s} data-sphere={rune} className={`wheel-sphere${current === s ? " active" : ""}`}
            onPointerEnter={e => { if (e.pointerType !== "touch" && canHover()) preview(s); }}>
            <g className="wheel-open" role="button" tabIndex={0} aria-label={`${s} · ${value} sur 5${isAffinity ? ", affinité" : ""}`}
              onClick={show} onFocus={e => { if (e.currentTarget.matches(":focus-visible")) preview(s); }} onKeyDown={e => activate(e, show)}
              onPointerEnter={e => { if (e.pointerType !== "touch" && canHover()) preview(s); }}>
              <path className="wheel-slice" d={sector(145,250,deg-20,deg+20)} />
              {Array.from({ length: 5 }, (_, k) => <path key={k} d={sector(247,250,deg-19+k*8,deg-13+k*8)}
                fill="var(--sphere)" opacity={k < value ? 1 : .22} />)}
              <path className="wheel-spoke" d={`M${polar(145,deg-20)}L${polar(250,deg-20)}`} />
              <circle cx={nx} cy={ny} r="20" className="wheel-node"/>
              {isAffinity && <g transform={`translate(${nx} ${ny})`} className="wheel-affinity">
                <circle r="26" fill="none" stroke="var(--sphere)" />
                <path d="M-32 0l6 -4 6 4-6 4ZM32 0l-6 -4-6 4 6 4Z" fill="var(--sphere)" />
              </g>}
              <path d={RUNES[rune]} transform={`translate(${nx} ${ny}) scale(1.25) translate(-12 -12)`} className="wheel-rune" />
              <text className="wheel-label" x={nx} y={ly}>
                {s}
              </text>
            </g>
            {Array.from({ length: 5 }, (_, k) => {
              const n = k + 1;
              const a = deg - 16 + k * 8;
              const [dx, dy] = polar(162, a);
              const { kind, title } = actionFor(s, n);
              const act = () => { if (kind) onAction({ sphere: s, kind, value: n }); };
              return <g key={n} className="wheel-hit" aria-label={title} role={kind ? "button" : undefined}
                tabIndex={kind ? 0 : undefined} onPointerEnter={e => { if (e.pointerType !== "touch" && canHover()) preview(s,n); }}
                onFocus={() => preview(s,n)} onClick={e => {
                  if (!canHover() || (typeof PointerEvent !== "undefined" && e.nativeEvent instanceof PointerEvent && e.nativeEvent.pointerType === "touch")) {
                    setLocked(s); preview(null);
                  } else act();
                }}
                onKeyDown={e => activate(e, act)}>
                <path d={sector(144,178,a-4,a+4)} fill="transparent" />
                <circle cx={dx} cy={dy} r="6.3" className={`wheel-dot${n <= value ? " is-on" : ""}${kind ? ` is-${kind}` : ""}`} />
              </g>;
            })}
          </g>
        );
      })}
    </svg>
    {current && <RankFan paradox={props.paradox} quintessence={props.quintessence} sphere={current} rank={spheres[current] ?? 0} hovered={hovered} {...{ onRule, onAction, actionFor }} />}
  </div>;
}
