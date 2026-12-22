import { memo, useId } from "react";
import { RUNES, SPHERES, type RuneName } from "./runes";

/** Rose des vents du personnage et des en-têtes. */
export function Sigil({ rune }: { rune: RuneName }) {
  return (
    <svg viewBox="-50 -50 100 100" className="sigil" fill="none" stroke="currentColor" aria-hidden="true">
      <g className="sigil-ring">
        <circle r="39" strokeOpacity=".55" />
        <circle r="36" strokeWidth="2" strokeDasharray=".75 3.02" />
        <path d="M0 -43 43 0 0 43 -43 0Z M-30 -30H30V30H-30Z" strokeOpacity=".5" strokeWidth=".8" />
      </g>
      <circle r="29" fill="var(--ink-1)" />
      {[0, 90, 180, 270].map(a => <path key={a} transform={`rotate(${a})`} fill="currentColor" d="M0 -48 3 -39 0 -33 -3 -39Z" />)}
      <path className="sigil-rune" pathLength={1} d={RUNES[rune]} transform="scale(1.95) translate(-12 -12)" strokeWidth="1.25" />
    </svg>
  );
}

/** Astrolabe du frontispice. Des rotations indépendantes conservent les repères de la rose fixes. */
export const Frontispiece = memo(function Frontispiece() {
  const id = useId();
  return <svg className="frontispiece" viewBox="-260 -260 520 520" fill="none" stroke="currentColor" aria-hidden="true">
    <defs>
      <radialGradient id={id + "disc"}>
        <stop stopColor="#0d1931" />
        <stop offset=".68" stopColor="#14284b" stopOpacity=".9"/>
        <stop offset="1" stopColor="#050919" stopOpacity=".5"/>
      </radialGradient>
      <radialGradient id={id + "star"}>
        <stop stopColor="#fff5c3"/>
        <stop offset=".2" stopColor="#ffdc8d" stopOpacity=".65"/>
        <stop offset="1" stopColor="#ffa544" stopOpacity="0"/>
      </radialGradient>
      <path id={id + "ray"} d="M0 -75 3 -31 0 -16 -3 -31Z" />
    </defs>
    <circle r="216" strokeOpacity=".36" fill={`url(#${id}disc)`}/>
    <circle r="210" strokeOpacity=".64" strokeDasharray="1 3.583" strokeWidth="6"/>
    {[199, 164, 159, 130, 105, 78, 71].map((r,i) => <circle key={r} r={r} strokeOpacity={i%2 ? .32 : .73} strokeWidth=".85"/>)}
    <circle r="229" strokeOpacity=".32" strokeDasharray="2 8"/>
    {Array.from({ length: 12 }, (_, i) =>
      <g key={i} transform={`rotate(${i*30})`}>
        <path d="M0 -210V-198 M0 -163V-78 M4 -163L0 -156 -4 -163" strokeOpacity=".56" />
        <path d="M0 -159Q34 -76 138 -79Q55 -87 0 -159Z" strokeWidth=".72" opacity=".58"/>
        <circle cy="-131" r="3" fill="var(--ink-0)"/>
        <circle cy="-103" r="1.5" fill="currentColor"/>
        <path d="M0 -237 2 -228 0 -220 -2 -228Z" fill="currentColor" />
      </g>
    )}
    <g className="celestial-turn">
      {SPHERES.map((s, i) => <g key={s} transform={`rotate(${i*40}) translate(0 -181)`}>
        <path d={RUNES[s]} transform="translate(-12 -12)" stroke={`var(--s-${s})`} strokeWidth="1.45" />
        <path d="M61 4l3 5-3 5-3-5Z" fill="currentColor" />
      </g>)}
    </g>
    {[0, 90, 180, 270].map(a => <g key={a} transform={`rotate(${a})`}>
      <path d="M0 -256 9 -216 0 -201 -9 -216Z" fill="var(--ink-0)" />
      <path d="M0 -253V-202L-6 -216Z" fill="currentColor"/>
      <path d="M-65 -205Q-12 -182 -4 -233M65 -205Q12 -182 4 -233" strokeOpacity=".5"/>
    </g>)}
    <g className="celestial-orbit">
      {[-55, 5, 65].map((a,i) => <g key={a} transform={`rotate(${a})`}>
        <ellipse rx="146" ry="55" stroke="#90dced" strokeOpacity=".75" strokeWidth=".8"/>
        <circle cx="146" r="19" fill={`url(#${id}star)`} stroke="none"/>
        <circle cx="146" r={i*1.6+3} fill="#fae8ba" />
      </g>)}
    </g>
    <g strokeWidth=".8">
      {Array.from({length: 16}, (_,i) => <use key={i} href={`#${id}ray`} transform={`rotate(${22.5*i}) scale(${i%2 ? .73 : 1})`} fill={i%4 ? "var(--ink-2)" : "currentColor"}/>)}
    </g>
    <circle r="49" stroke="none" fill={`url(#${id}star)`}/>
    <circle r="15" fill="var(--ink-0)"/>
    <path d="M0 -12 6 0 0 12 -6 0Z" fill="#ffe4a3"/>
  </svg>;
});
