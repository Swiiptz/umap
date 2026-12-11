import { RUNES, type SphereId } from "../ui/runes";
import { SPHERES, WHEEL_SIZE, type Sphere } from "../rules/m20";

/** « Matière » → « matiere » : nom de la rune et du jeton de couleur. */
export const sphereId = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase() as SphereId;

const C = 220;
const polar = (r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return [C + Math.cos(a) * r, C + Math.sin(a) * r] as const;
};
/** Secteur d'anneau entre deux angles, pour les cases de la roue Quintessence / Paradoxe. */
function arcCell(r0: number, r1: number, a0: number, a1: number) {
  const [x0, y0] = polar(r1, a0);
  const [x1, y1] = polar(r1, a1);
  const [x2, y2] = polar(r0, a1);
  const [x3, y3] = polar(r0, a0);
  return `M${x0} ${y0}A${r1} ${r1} 0 0 1 ${x1} ${y1}L${x2} ${y2}A${r0} ${r0} 0 0 0 ${x3} ${y3}Z`;
}

export interface WheelAction {
  sphere: Sphere;
  kind: "raise" | "lower" | "set";
  value: number;
}

/**
 * Roue des Sphères : les neuf Sphères en astrolabe autour de l'Arété.
 * Chaque Sphère porte sa rune et cinq points en arc ; au centre, la roue commune Quintessence / Paradoxe (20 cases).
 * Quintessence : sens horaire depuis le haut. Paradoxe : sens inverse. Paradoxe permanent : cases gravées.
 */
export function SphereWheel({
  spheres,
  arete,
  affinity,
  quintessence,
  paradox,
  paradoxPermanent,
  actionFor,
  onAction,
  onRule,
}: {
  spheres: Record<string, number>;
  arete: number;
  affinity?: string;
  quintessence: number;
  paradox: number;
  paradoxPermanent: number;
  /** Ce que permet le point `n` d'une Sphère (null = inerte), et la raison d'un blocage. */
  actionFor(s: Sphere, n: number): { kind: WheelAction["kind"] | null; title?: string };
  onAction(a: WheelAction): void;
  /** Ouvre la fiche de règle d'une Sphère. */
  onRule(s: Sphere): void;
}) {
  const step = 360 / WHEEL_SIZE;
  return (
    <svg className={`wheel${paradox >= WHEEL_SIZE ? " is-critical" : ""}`} viewBox="0 0 440 440" role="group" aria-label="Roue des Sphères">
      {/* astrolabe : double filet extérieur, cercle des runes, rayons */}
      <circle cx={C} cy={C} r={212} className="wheel-ring" />
      <circle cx={C} cy={C} r={208} className="wheel-ring" />
      <circle cx={C} cy={C} r={150} className="wheel-ring is-faint" />
      <circle cx={C} cy={C} r={96} className="wheel-ring is-faint" />
      <g className="wheel-decoration" aria-hidden="true">
        <circle cx={C} cy={C} r={204} className="wheel-ring is-faint" strokeDasharray="1 9" />
      {SPHERES.map((_, i) => {
        const deg = -90 + i * 40 + 20;
        const [x0, y0] = polar(96, deg);
        const [x1, y1] = polar(208, deg);
        return <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} className="wheel-spoke" />;
      })}

      </g>
      {/* roue Quintessence / Paradoxe */}
      <g aria-hidden="true">
        {Array.from({ length: WHEEL_SIZE }, (_, i) => {
          const a0 = -90 + i * step + 1.5;
          const a1 = -90 + (i + 1) * step - 1.5;
          const fromEnd = WHEEL_SIZE - 1 - i;
          const state = i < quintessence ? "q" : fromEnd < paradoxPermanent ? "pp" : fromEnd < paradox ? "p" : "";
          return <path key={i} d={arcCell(70, 86, a0, a1)} style={{ transitionDelay: `${(state === "q" ? i : fromEnd) * 25}ms` }} className={`wheel-cell${state ? ` is-${state}` : ""}`} />;
        })}
      </g>
      <text x={C} y={C + 8} className="wheel-arete" textAnchor="middle">
        {arete}
      </text>
      <text x={C} y={C + 30} className="wheel-arete-label" textAnchor="middle">
        Arété
      </text>

      {SPHERES.map((s, i) => {
        const id = sphereId(s);
        const deg = -90 + i * 40;
        const value = spheres[s] ?? 0;
        const [nx, ny] = polar(150, deg);
        // Étiquette au-dessus du nœud dans la moitié haute, en dessous ailleurs : jamais sur les anneaux.
        const ly = Math.sin((deg * Math.PI) / 180) < 0 ? ny - 29 : ny + 37;
        const isAffinity = affinity === s;
        return (
          <g key={s} className="wheel-sphere" style={{ ["--sphere" as string]: `var(--s-${id})` }}>
            <g
              className="wheel-open"
              role="button"
              aria-haspopup="dialog"
              tabIndex={0}
              aria-label={`${s} : ${value} sur 5`}
              onClick={() => onRule(s)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onRule(s);
                }
              }}
            >
              <circle cx={nx} cy={ny} r={21} className={`wheel-node${isAffinity ? " is-affinity" : ""}`} />
              {isAffinity && <circle cx={nx} cy={ny} r={25} className="wheel-node-ring" />}
              <path d={RUNES[id]} transform={`translate(${nx - 12} ${ny - 12})`} className="wheel-rune" />
              <text x={nx} y={ly} textAnchor="middle" className="wheel-label">
                {s}
                <tspan className="wheel-num" dx={5}>
                  {value}
                </tspan>
              </text>
            </g>
            {Array.from({ length: 5 }, (_, k) => {
              const n = k + 1;
              const [dx, dy] = polar(116, deg - 16 + k * 8);
              const on = n <= value;
              const { kind, title } = actionFor(s, n);
              const dot = <circle cx={dx} cy={dy} r={5} className={`wheel-dot${on ? " is-on" : ""}${kind ? ` is-${kind}` : ""}`} />;
              if (!kind)
                return (
                  <g key={n} aria-hidden="true">
                    {title && <title>{title}</title>}
                    {dot}
                  </g>
                );
              const act = () => onAction({ sphere: s, kind, value: n });
              return (
                <g
                  key={n}
                  role="button"
                  tabIndex={0}
                  aria-label={title}
                  className="wheel-hit"
                  onClick={act}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      act();
                    }
                  }}
                >
                  <title>{title}</title>
                  <circle cx={dx} cy={dy} r={10} className="wheel-hit-area" />
                  {dot}
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}
