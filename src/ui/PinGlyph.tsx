import type { SVGProps } from "react";
import type { PinIcon } from "../data/places";

/** Pictogrammes des points de carte : trait de 1,6 sur une grille de 24, comme les runes. */
const PATHS: Record<PinIcon, string> = {
  lieu: "M4 20h16M6 20V10M10 20V10M14 20V10M18 20V10M3 10l9-6 9 6z",
  taverne: "M7 6h8v12a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2zM15 9h2a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-2M7 10h8",
  combat: "M5 19L17 7M17 7V4h3v3h-3M19 19L7 7M7 7V4H4v3h3M8 16l-2 2M16 16l2 2",
  savoir: "M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13c-3-.5-6 0-8 1.5zM12 6v13",
  rituel: "M9 21h6M10 21V11h4v10M12 11V9M12 3c1.5 2 1.5 3.5 0 5-1.5-1.5-1.5-3 0-5z",
  regard: "M2 12c3-5 7-7 10-7s7 2 10 7c-3 5-7 7-10 7s-7-2-10-7zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  etoile: "M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z",
  mort: "M12 3a7 7 0 0 0-7 7c0 2.5 1.2 4 3 5v3h8v-3c1.8-1 3-2.5 3-5a7 7 0 0 0-7-7zM9 10.5h.01M15 10.5h.01M10 18v3M14 18v3",
  magie: "M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z",
  maison: "M4 11l8-7 8 7M6 9.5V20h12V9.5M10 20v-6h4v6",
  soin: "M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z",
  nuit: "M15 3a8.5 8.5 0 1 0 6 13.5A7 7 0 0 1 15 3z",
};

export function PinGlyph({ icon, size = 18, ...rest }: { icon: PinIcon; size?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
      <path d={PATHS[icon]} />
    </svg>
  );
}

/** Petits pictogrammes d'interface de la carte. */
const UI = {
  explorer: "M5 3l14 8-6 2-2 6z",
  point: "M12 21s-6-5.5-6-11a6 6 0 1 1 12 0c0 5.5-6 11-6 11zM12 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
  surligner: "M4 20h7M15 4l5 5-9 9H6v-5z",
  plus: "M12 5v14M5 12h14",
  moins: "M5 12h14",
  recentrer: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
  favori: "M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z",
  retour: "M14 6l-6 6 6 6",
  fermer: "M6 6l12 12M18 6L6 18",
  chercher: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0zM15 15l6 6",
  masque: "M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A10 10 0 0 1 12 5c3 0 7 2 10 7a17 17 0 0 1-3.3 4M6.6 6.6A17 17 0 0 0 2 12c3 5 7 7 10 7a10 10 0 0 0 4-.8",
  texte: "M5 7V5h14v2M12 5v14M9 19h6",
  gomme: "M15 4l5 5-9.5 9.5H6L3.5 16a1.4 1.4 0 0 1 0-2zM9 10l5 5M11 18.5h9",
  modele: "M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9",
  zone: "M5 6l7-3 7 4-1 9-8 5-6-6zM5 6v0",
  brume: "M3 9h13M6 13h15M3 17h11M9 5h8",
  annuler: "M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3",
  lien: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  oeil: "M2 12c3-5 7-7 10-7s7 2 10 7c-3 5-7 7-10 7s-7-2-10-7zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  prive: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
  tourner: "M20 12a8 8 0 1 1-2.3-5.7M20 4v4h-4",
  carte: "M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14",
  carnet: "M3 4h6q3 0 3 3 0-3 3-3h6v15h-6q-3 0-3 2 0-2-3-2H3zM12 7v14",
  editer: "M4 16 16 4l4 4L8 20l-5 1zM13 7l4 4",
  deplacer: "M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3",
  mesure: "M3 16 16 3l5 5L8 21zM7 12l2 2M10 9l3 3M13 6l2 2",
  groupe: "M4 8V4h4M12 4h3M20 9V4h-1M4 12v3M4 19v1h4M12 13l8 3-3.5 1.5L15 21z",
  calques: "M12 4l9 4.5-9 4.5-9-4.5zM3 13l9 4.5 9-4.5",
  options: "M12 5.5v.01M12 12v.01M12 18.5v.01",
  projeter: "M3 5h18v11H3zM12 16v4M8 20h8",
  corbeille: "M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7",
  // arche ouverte sur un tourbillon
  // regard porté vers la table : un œil et ses rayons
  montrer: "M3 12c2.5-4 5.5-6 9-6s6.5 2 9 6c-2.5 4-5.5 6-9 6s-6.5-2-9-6zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12 2v2M4.5 4.5l1.4 1.4M19.5 4.5l-1.4 1.4",
  // pion de jeu : tête, col, socle
  pion: "M12 3.5a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM10 9.5L8.5 16h7L14 9.5M6 20.5h12l-1-4.5H7z",
  portail: "M5 21V10a7 7 0 0 1 14 0v11M3 21h18M12 9.5a2.5 2.5 0 1 1-2.5 2.5M12 9.5a4.5 4.5 0 0 1 4.5 4.5",
} as const;
export type UiGlyph = keyof typeof UI;

export function MapGlyph({ name, size = 18, filled = false }: { name: UiGlyph; size?: number; filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={UI[name]} />
    </svg>
  );
}
