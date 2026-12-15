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

  // sigils de la Chronique : un trait par famille de fiche
  // carnet : hampe-reliure entre deux pages
  carnet: "M12 5v15M12 5C9.5 4 6.5 4 4 5v14c2.5-1 5.5-1 8 0M12 5c2.5-1 5.5-1 8 0v14c-2.5-1-5.5-1-8 0",
  // visage : un ovale sur sa hampe, deux points de regard
  visage: "M12 3.5c3 0 5 2.5 5 5.75S15 15 12 15s-5-2.5-5-5.75S9 3.5 12 3.5zM12 15v6M8 21h8M10 9v.5M14 9v.5",
  // bannière : hampe portant une flamme fourchue
  banniere: "M6 3v18M6 4.5h12l-3.5 4 3.5 4H6",
  // missive : pli fermé, cachet sous le rabat
  missive: "M3.5 6h17v12h-17zM3.5 6l8.5 6.5L20.5 6M12 12.5v3.5",
  // grimoire : volume fermé, nerf du dos, fermoir
  grimoire: "M6 3.5h12v17H6zM9 3.5v17M18 10.5h-3v3h3",
  // jalon : hampe du temps marquée de deux losanges et de leurs repères
  jalon: "M12 3v18M12 5.5l2 2-2 2-2-2zM12 14.5l2 2-2 2-2-2zM15 7.5h5M4 16.5h5",
  // assemblée : trois hampes sous un même toit
  assemblee: "M6 9v9M12 6v12M18 9v9M3.5 18h17M6 9l6-3 6 3",
  // cliché : cadre, soufflet et œil
  cliche: "M4 7h16v12H4zM9 7l1.5-2.5h3L15 7M12 10a3 3 0 1 1 0 6 3 3 0 0 1 0-6z",
  // gazette : colonnes et gros titre
  gazette: "M4 4.5h16v15H4zM7 8h10M7 11.5h4M7 14.5h4M7 17h4M13.5 11.5h3.5v5.5h-3.5z",
  // rapport : feuillet corné, lignes tapées
  rapport: "M6 3.5h9l3 3v14H6zM15 3.5v3h3M9 10.5h6M9 13.5h6M9 16.5h3",
  // pièce : objet quelconque, une marque en T
  piece: "M5 4.5h14v15H5zM9 9h6M12 9v6.5",
  // balance des atouts et handicaps
  balance: "M12 3v18M8 21h8M5 7l7-2 7 2M5 7l-3 7a4 4 0 0 0 6 0zM19 7l-3 7a4 4 0 0 0 6 0z",

  // outils d'écriture
  liste: "M9 6h11M9 12h11M9 18h11M4 6h1.5M4 12h1.5M4 18h1.5",
  numeros: "M10 6h10M10 12h10M10 18h10M4.5 4v4M3.5 10.5h2.5l-2.5 3.5h2.5M3.5 16.5h2.5v3.5h-2.5M4.5 18.25h1.5",
  citation: "M5 5v14M9 8h11M9 12h11M9 16h7",
  filet: "M3.5 12h17M9 8.5l3 3.5 3-3.5M9 15.5l3-3.5 3 3.5",
  annuler: "M8.5 5.5L4 10l4.5 4.5M4 10h10.5a4.5 4.5 0 0 1 0 9H11",
  refaire: "M15.5 5.5L20 10l-4.5 4.5M20 10H9.5a4.5 4.5 0 0 0 0 9H13",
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
