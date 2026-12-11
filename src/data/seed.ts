import { GM_UID } from "../config";

/**
 * Comptes et données de DÉMONSTRATION pour le faux Firebase local.
 * Tout ici est synthétique : aucun lien avec la vraie campagne.
 * Mot de passe commun aux comptes de démo : "atlas-demo".
 */
export const DEMO_PASSWORD = "atlas-demo";

export interface DemoAccount {
  uid: string;
  email: string;
  password: string;
  label: string;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  { uid: GM_UID, email: "mj@demo.local", password: DEMO_PASSWORD, label: "Meneur de Jeu" },
  { uid: "demo-pj-ailsa", email: "ailsa@demo.local", password: DEMO_PASSWORD, label: "Joueuse · Ailsa" },
  { uid: "demo-pj-callum", email: "callum@demo.local", password: DEMO_PASSWORD, label: "Joueur · Callum" },
];

const attributes = (values: number[]) => {
  const names = ["Force", "Dextérité", "Vigueur", "Charisme", "Manipulation", "Apparence", "Perception", "Intelligence", "Astuce"];
  return Object.fromEntries(names.map((n, i) => [n, values[i] ?? 1]));
};

/** Base Firestore de démo, indexée par chemin de document. */
export function createDemoDatabase(): Record<string, unknown> {
  return {
    "shared/unlocked": { list: ["earth"] },

    "characters/demo-pj-ailsa": {
      ownerEmail: "ailsa@demo.local",
      identity: {
        name: "Ailsa Rennie",
        player: "Ailsa (démo)",
        chronicle: "L'Odyssée de l'Umbra",
        concept: "Archiviste insomniaque",
        affiliation: "Traditions",
        faction: "Ordre d'Hermès",
        nature: "Visionnaire",
        demeanor: "Solitaire",
        essence: "Questive",
        affinitySphere: "Forces",
      },
      attributes: attributes([1, 2, 2, 2, 1, 2, 4, 4, 3]),
      talents: { Vigilance: 2, Intuition: 2, Expression: 1, "Rêve éveillé": 2 },
      skills: { Recherche: 3, Méditation: 2, Étiquette: 1 },
      knowledges: { Occultisme: 3, Érudition: 2, Énigmes: 2, Cosmologie: 1 },
      spheres: { Forces: 2, Correspondance: 1, Prime: 1 },
      arete: 2,
      willpower: 6,
      quintessence: 3,
      paradox: 1,
      backgrounds: [{ name: "Avatar", rating: 3 }, { name: "Bibliothèque", rating: 3 }, { name: "Mentor", rating: 1 }],
      xp: 4,
      xpLog: [{ delta: 4, note: "Séance 1 (démo)", at: 0 }],
      creationMode: false,
    },

    "characters/demo-pj-callum": {
      ownerEmail: "callum@demo.local",
      identity: {
        name: "Callum Baird",
        player: "Callum (démo)",
        chronicle: "L'Odyssée de l'Umbra",
        concept: "Mécanicien de nuit",
        affiliation: "Disparates",
        faction: "Orphelins",
        nature: "Survivant",
        demeanor: "Bouffon",
        essence: "Dynamique",
        affinitySphere: "Matière",
      },
      attributes: attributes([3, 3, 2, 2, 2, 1, 2, 2, 3]),
      talents: { Bagarre: 2, "Expérience de la rue": 3, Athlétisme: 2 },
      skills: { Technologie: 3, Conduite: 2, Artisanats: 2 },
      knowledges: { Informatique: 2, Sciences: 1 },
      spheres: { Matière: 1 },
      arete: 1,
      willpower: 5,
      quintessence: 1,
      paradox: 0,
      backgrounds: [{ name: "Avatar", rating: 1 }, { name: "Contacts", rating: 3 }],
      xp: 0,
      xpLog: [],
      creationMode: true,
    },

    "realms/edinburgh/pins/demo-greyfriars": {
      name: "Cimetière de Greyfriars",
      x: 0.46,
      y: 0.58,
      icon: "mort",
      color: "#a878d6",
      tags: ["séance 1", "brouillard"],
      notes: "Point de démo : là où les personnages de la chronique se sont rencontrés.",
      createdBy: "mj@demo.local",
    },
    "realms/edinburgh/pins/demo-taverne": {
      name: "The Last Drop",
      x: 0.41,
      y: 0.55,
      icon: "taverne",
      color: "#c9a227",
      tags: ["refuge"],
      notes: "Point de démo.",
      createdBy: "ailsa@demo.local",
    },
    "realms/edinburgh/pins/demo-secret": {
      name: "Chantry cachée",
      x: 0.6,
      y: 0.4,
      icon: "magie",
      color: "#5fd6c2",
      hidden: true,
      notes: "Point de démo visible du MJ seul.",
      createdBy: "mj@demo.local",
    },
    "realms/edinburgh/info/description": {
      text: "Capitale aux sept collines, où les ruelles de la Vieille Ville cachent plus de secrets que ses guides n'en racontent. (Texte de démo.)",
    },

    "journal/demo-seance-1": {
      title: "Séance 1 — Le brouillard de Greyfriars",
      date: "2026-11-21",
      content:
        "Texte de démonstration. Les personnages se croisent pour la première fois dans le cimetière de Greyfriars, une nuit où le brouillard refuse de se lever.",
    },
  };
}
