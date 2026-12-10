import type { SVGProps } from "react";

/**
 * Jeu de runes dessiné pour l'Atlas : glyphes inventés en trait gravé (grille 24, trait 1.5).
 * Chaque rune part d'une même famille : une hampe verticale et des marques qui disent la Sphère.
 * Volontairement éloignées des runes historiques détournées (aucune reprise du futhark).
 */
export const SPHERES = [
  "correspondance",
  "entropie",
  "esprit",
  "forces",
  "matiere",
  "prime",
  "psyche",
  "temps",
  "vie",
] as const;
export type SphereId = (typeof SPHERES)[number];

export const SPHERE_LABEL: Record<SphereId, string> = {
  correspondance: "Correspondance",
  entropie: "Entropie",
  esprit: "Esprit",
  forces: "Forces",
  matiere: "Matière",
  prime: "Prime",
  psyche: "Psyché",
  temps: "Temps",
  vie: "Vie",
};

export const RUNES = {
  // deux hampes reliées par des chevrons : le lien entre deux lieux
  correspondance: "M6 3v18M18 3v18M6 8l12 4-12 4",
  // hampe brisée, la fissure la traverse en biais
  entropie: "M12 3v6.5M12 14.5V21M7.5 9.5l9 5M15 5l2-2M7 19l2 2",
  // hampe qui s'ouvre en voile, un point au-dessus
  esprit: "M12 21V11M5.5 14.5a6.5 6.5 0 0 1 13 0M12 4.5v1",
  // hampe frappée de trois traits obliques alternés
  forces: "M12 3v18M12 7l5.5-3M12 12.5L6.5 9.5M12 18l5.5-3",
  // pierre taillée en losange, dressée sur sa hampe et son assise
  matiere: "M12 3l6 7-6 7-6-7zM12 17v4M5 21h14",
  // six rais brisés autour d'un cœur en losange : la Quintessence qui rayonne
  prime: "M12 3v5M12 16v5M4.2 7.5l4.6 2.7M15.2 13.8l4.6 2.7M19.8 7.5l-4.6 2.7M8.8 13.8l-4.6 2.7M12 9l2.5 3-2.5 3-2.5-3z",
  // hampe qui s'enroule sur elle-même en haut
  psyche: "M12 21V5.5c0-1.4 1.2-2.5 2.8-2.5 2 0 3.2 1.6 3.2 3.4 0 2.6-2.4 4.6-5 4.6-1.4 0-2.4-.9-2.4-2.1 0-1 .8-1.9 2-1.9",
  // sablier fermé par deux barres
  temps: "M5 3h14M5 21h14M7 3l10 18M17 3L7 21",
  // hampe d'où sortent deux feuilles courbes, décalées
  vie: "M12 21V4M12 11.5C8.5 11.5 6 9 6 6c3.5 0 6 2.5 6 5.5M12 17c3.5 0 6-2.5 6-5.5-3.5 0-6 2.5-6 5.5",

  // royaumes hors Sphères
  // la Terre : cercle partagé par une croix, le monde des Dormeurs
  terre: "M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16zM12 4v16M4 12h16",
  // Haut-Umbra : hampe qui monte en trois chevrons
  haut: "M12 21V4M7 9l5-5 5 5M7 14l5-5 5 5",
  // Oblivion : hampe qui descend dans un trait de fond
  oblivion: "M12 3v15M7 13l5 5 5-5M4 21h16M8 21l-2-2",
  // Horizon : la barrière, un arc posé sur la ligne d'horizon et son cœur
  horizon: "M3 15h18M5.5 15a6.5 6.5 0 0 1 13 0M12 4v2M12 11l1.5 2-1.5 2-1.5-2z",

  // sigils d'état
  verrouille: "M12 4.5a7.5 7.5 0 1 1 0 15 7.5 7.5 0 0 1 0-15zM4.5 12h15M12 12v4",
  decouvert: "M16.5 5.6A7.5 7.5 0 1 1 7.5 5.6M12 11.2v1.6",
  secret: "M3.5 12c4.5-5.5 12.5-5.5 17 0-4.5 5.5-12.5 5.5-17 0zM12 10.5v3M4 20L20 4",
  apport: "M19 3C11.5 5 7.5 10.5 6.5 18M6.5 18L4 21M10 11.5l5 .5M8.5 15l4 .3",
  sceau: "M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 7v10M7.7 9.5l8.6 5M16.3 9.5l-8.6 5",
} as const;

export type RuneName = keyof typeof RUNES;

interface RuneProps extends Omit<SVGProps<SVGSVGElement>, "name"> {
  name: RuneName;
  size?: number;
  /** Texte lu par les lecteurs d'écran ; sans lui la rune est décorative. */
  label?: string;
}

export function Rune({ name, size = 24, label, ...rest }: RuneProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="square"
      strokeLinejoin="miter"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      {...rest}
    >
      <path d={RUNES[name]} />
    </svg>
  );
}

/** Sceau de l'Atlas : un cercle gravé portant neuf encoches, une par Sphère. */
export function AtlasSeal({ size = 40 }: { size?: number }) {
  const ticks = SPHERES.map((s, i) => {
    const a = (i / SPHERES.length) * Math.PI * 2 - Math.PI / 2;
    return { s, x1: 20 + Math.cos(a) * 14.5, y1: 20 + Math.sin(a) * 14.5, x2: 20 + Math.cos(a) * 18, y2: 20 + Math.sin(a) * 18 };
  });
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true" focusable="false">
      <circle cx="20" cy="20" r="12" stroke="var(--text-muted)" strokeWidth="1" />
      {ticks.map((t) => (
        <line key={t.s} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} stroke={`var(--s-${t.s})`} strokeWidth="2" />
      ))}
      <path d="M20 13l3.5 7-3.5 7-3.5-7z" stroke="var(--s-prime)" strokeWidth="1.25" />
    </svg>
  );
}
