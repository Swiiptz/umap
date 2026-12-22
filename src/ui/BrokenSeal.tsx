import { useId, type CSSProperties } from "react";
import { RUNES, type RuneName } from "./runes";

const WAX = "M50 4C61 2 66 9 76 12 87 15 91 25 92 36 99 47 97 57 93 65 93 77 84 86 74 88 65 97 55 95 47 97 36 98 27 93 21 85 10 80 5 70 7 60 1 50 3 39 9 32 10 20 20 12 30 11 37 5 43 6 50 4Z";
const CRACK = "M52 0 46 18 55 31 44 46 56 58 47 72 54 84 48 100";
/** Éclats d'or, répartis autour de la cassure. */
const SPARKS = Array.from({ length: 16 }, (_, i) => {
  const a = (i / 16) * Math.PI * 2 + (i % 3) * 0.2, r = 70 + (i * 37) % 60;
  return { "--dx": `${Math.cos(a) * r}px`, "--dy": `${Math.sin(a) * r * 0.8}px` } as CSSProperties;
});

/** Le sceau d'une fiche révélée se brise la première fois qu'on l'ouvre. Purement décoratif. */
export function BrokenSeal({ rune }: { rune: RuneName }) {
  const id = useId();
  const half = (side: "left" | "right") => (
    <svg viewBox="0 0 100 100" className={`is-${side}`}>
      <clipPath id={id + side}><path d={`${CRACK}${side === "left" ? "H-10V0Z" : "H110V0Z"}`} /></clipPath>
      <g clipPath={`url(#${id}${side})`}>
        <path d={WAX} fill={`url(#${id}wax)`} />
        <circle cx="50" cy="50" r="34" fill="#0003" stroke="#0006" strokeWidth="2" />
        <circle cx="50" cy="51" r="34" fill="none" stroke="#fff5" strokeWidth=".8" />
        <g transform="translate(27.2 27.2) scale(1.9)" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={RUNES[rune]} stroke="#0008" strokeWidth="2" transform="translate(0 -.5)" />
          <path d={RUNES[rune]} stroke="var(--gold-bright)" strokeWidth="1.3" />
        </g>
      </g>
    </svg>
  );
  return <div className="broken-seal" aria-hidden="true">
    <svg viewBox="0 0 100 100" style={{ position: "absolute", width: 0, height: 0 }}>
      <radialGradient id={id + "wax"} cx=".35" cy=".28" r=".85">
        <stop style={{ stopColor: "color-mix(in oklch, var(--tone) 82%, white)" }} />
        <stop offset=".4" style={{ stopColor: "color-mix(in oklch, var(--tone) 62%, black)" }} />
        <stop offset="1" style={{ stopColor: "color-mix(in oklch, var(--tone) 28%, black)" }} />
      </radialGradient>
    </svg>
    {half("left")}
    {half("right")}
    <svg viewBox="0 0 100 100"><path className="seal-crack" d={CRACK} pathLength={1} fill="none" stroke="#fff3cf" strokeWidth="1.6" /></svg>
    {SPARKS.map((style, i) => <i key={i} style={style} />)}
  </div>;
}
