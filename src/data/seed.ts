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

    "npcs/demo-gideon": {
      identity: { name: "Gideon Hale", concept: "Libraire de la Vieille Ville" },
      npcPower: { tier: "initie", limit: 100 },
      npcGroup: "La Loge du Chardon", journalId: "demo-pnj-gideon", willpower: 6, arete: 2, spheres: { Temps: 2 },
    },
    "npcs/demo-maeve": {
      identity: { name: "Maeve Reid", concept: "Gardienne des archives" },
      npcPower: { tier: "figurant", limit: 40 },
      npcGroup: "La Loge du Chardon", willpower: 5, arete: 1,
    },
    "npcs/demo-iona": {
      identity: { name: "Iona Kerr", concept: "Guide de Greyfriars" },
      npcGroup: "Contacts", willpower: 4, arete: 1,
    },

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
      kind: "seance",
      number: 1,
      title: "Le brouillard de Greyfriars",
      season: "Saison 1 · Édimbourg",
      when: "31 octobre 1999",
      date: "2026-11-21",
      body: "Texte de démonstration. Les personnages se croisent pour la première fois à @[Édimbourg](lieu:edinburgh), dans le cimetière de Greyfriars, une nuit où le brouillard refuse de se lever.\n\n@[Ailsa](pj:demo-pj-ailsa) reconnaît la marque gravée sur une tombe : celle de @[La Loge du Chardon](f:demo-faction-chardon). @[Callum](pj:demo-pj-callum) ramasse une @[Lettre non signée](f:demo-doc-lettre) prise dans le givre.",
      createdAt: 1763700000000,
    },
    "journal/demo-seance-2": {
      kind: "seance",
      number: 2,
      title: "Le Pendu ne parle qu'aux morts",
      season: "Saison 1 · Édimbourg",
      when: "2 novembre 1999",
      date: "2026-12-05",
      body: "Texte de démonstration. La piste de la lettre mène à @[Gideon Hale](f:demo-pnj-gideon), qui jure ne rien savoir de @[La Loge du Chardon](f:demo-faction-chardon).",
      createdAt: 1764900000000,
    },
    "journal/demo-pnj-gideon": {
      kind: "pnj",
      title: "Gideon Hale",
      faction: "demo-faction-chardon",
      body: "Texte de démonstration. Libraire de la Vieille Ville à @[Édimbourg](lieu:edinburgh), affable, trop bien informé. Rencontré pendant @[Le Pendu ne parle qu'aux morts](f:demo-seance-2).",
      createdAt: 1764900000000,
    },
    "journal/demo-faction-chardon": {
      kind: "faction",
      title: "La Loge du Chardon",
      body: "Texte de démonstration. Une société d'érudits qui se réunit sous la ville depuis le XVIIIe siècle. Son sceau : un chardon gravé dans un cercle.",
      createdAt: 1763700000000,
    },
    "journal/demo-doc-lettre": {
      kind: "document",
      docType: "lettre",
      title: "Lettre non signée",
      body: "Texte de démonstration.\n\n« Le chardon fleurit sous la pierre. Venez seuls, à l'heure où la ville dort. »",
      createdAt: 1763700000000,
    },
    "journal/demo-codex-voile": {
      kind: "codex",
      title: "Le Voile d'Édimbourg",
      category: "Phénomènes",
      hidden: true,
      body: "Texte de démonstration, caché aux joueurs. Le brouillard de Greyfriars n'est pas naturel : il marque un point où le Goulet s'amincit.",
      createdAt: 1763700000000,
    },
    "journal/demo-codex-goulet": {
      kind: "codex",
      title: "Le Goulet",
      category: "Cosmologie",
      body: "Texte de démonstration. La barrière entre le monde des Dormeurs et l'Umbra. Plus épaisse là où la Croyance commune pèse, plus mince dans les lieux oubliés.",
      createdAt: 1763700000000,
    },
    "journal/demo-evt-lettre": {
      kind: "evenement",
      title: "La lettre sous le givre",
      when: "31 octobre 1999",
      seance: "demo-seance-1",
      body: "Texte de démonstration. @[Callum](pj:demo-pj-callum) trouve une @[Lettre non signée](f:demo-doc-lettre) prise dans le givre d'une tombe.",
      createdAt: 1763700000000,
    },
    "journal/demo-evt-fondation": {
      kind: "evenement",
      title: "Fondation de la Loge",
      when: "1767",
      season: "Avant la chronique",
      body: "Texte de démonstration. @[La Loge du Chardon](f:demo-faction-chardon) se réunit pour la première fois sous la Vieille Ville.",
      createdAt: 1763700000000,
    },
  };
}
