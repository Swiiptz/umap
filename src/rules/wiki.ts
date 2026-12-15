/**
 * Wiki des règles affiché au clic sur un trait de la fiche.
 * Descriptions rédigées pour le projet (jamais recopiées du livre), avec renvoi de page
 * vers *Mage : l'Ascension, édition 20e anniversaire* (VF).
 */

import archsphereExcerpts from "./archsphereExcerpts.json";
import originals from "./bookExcerpts.json";
import { ADVANCED_RULES } from "./advancedRules";
import { CAMPAIGN_BRIEF, SYSTEM_GUIDE } from "./systemGuide";
import { BACKGROUND_ALIASES } from "./m20";
import { MERIT_TEMPLATES, costLabel } from "./merits";
import { enrichRules, enrichSheetRules, enrichBackgroundRules } from "./wikiDetails";

export interface ArchsphereRank {
  rank: number;
  title: string;
  englishTitle: string;
  text: string;
  english: string;
  context?: { english: string; text: string }[];
}

export interface RuleEntry {
  archsphere?: ArchsphereRank[];
  /** Rubrique affichée sous le titre. */
  original?: { paragraphs: string[]; ranks?: string[]; sphereRanks?: { title: string; text: string }[]; archmastery?: string };
  kind: string;
  page: number;
  text: string;
  /** Ce que représentent 1 à 5 points, quand c'est propre au trait. */
  levels?: string[];
  /** Mécanique de jet à afficher : tableau par rang de Sphère, ou marche du jet de magie. */
  roll?: "sphere" | "magic";
  /** Compléments avec leur propre page imprimée M20 VF. */
  sections?: { title: string; text: string; page: number }[];
  sourceNote?: string;
}

/** Jet de magie : difficulté selon la Sphère la plus haute de l'effet. */
export const MAGIC_DIFFICULTY = [
  { label: "Coïncident", offset: 3 },
  { label: "Vulgaire sans témoins", offset: 4 },
  { label: "Vulgaire avec témoins", offset: 5 },
] as const;

/** Paradoxe gagné sur un échec critique, selon le rang de la Sphère la plus haute. */
export const botchParadox = (rank: number) => [rank, 1 + rank, 2 + 2 * rank];

export const MAGIC_SUCCESSES = [
  { n: "1", what: "Action simple : affiner ses sens, allumer une bougie." },
  { n: "2", what: "Action normale : se soigner, changer d'apparence, toucher l'humeur d'autrui." },
  { n: "3", what: "Action difficile : guérir l'aggravé, boule de feu, lire les pensées." },
  { n: "4", what: "Action impressionnante : régénérer un membre, transformer autrui, contrôler un esprit." },
  { n: "5–10", what: "Action puissante : créer une vie simple, abattre un mur, contrôler une foule." },
  { n: "10–20", what: "Action incroyable : créer une vie complexe, faire sauter un bâtiment." },
  { n: "20+", what: "Action quasi divine : changer son propre Motif pour de bon, raser une ville." },
];

export const ATTRIBUTE_LEVELS = ["Faible", "Moyen", "Bon", "Exceptionnel", "Hors du commun"];
export const ABILITY_LEVELS = ["Novice", "Entraîné", "Compétent", "Expert", "Maître"];

const attr = (page: number, text: string): RuleEntry => ({ kind: "Attribut", page, text });
const tal = (page: number, text: string): RuleEntry => ({ kind: "Talent", page, text });
const comp = (page: number, text: string): RuleEntry => ({ kind: "Compétence", page, text });
const conn = (page: number, text: string): RuleEntry => ({ kind: "Connaissance", page, text });
const bg = (page: number, text: string, levels?: string[]): RuleEntry => ({ kind: "Historique", page, text, levels });
const sph = (page: number, text: string, levels: string[]): RuleEntry => ({ kind: "Sphère", page, text, levels, roll: "sphere" });

/** Prodiges : p. 319 et 656, faits numériques vérifiés dans le livre local. */
export const WONDER_RULES = { fetishDifficulty: 7, quintessencePerAmuletDot: 5, amuletPrime: 2, minimumCreationQuintessencePerDot: 5 } as const;

export const RULES: Record<string, RuleEntry> = {
  "Atouts et handicaps": {
    kind: "Règle de création", page: 646,
    text: "Avec l’accord du MJ, dépense des points de bonus pour tes atouts. Tes handicaps peuvent ajouter jusqu’à 7 points aux 15 de départ. Un handicap génétique lié à une Amélioration ne rapporte aucun point. En campagne, le MJ décide des changements et de leur coût éventuel en XP.",
    sections: [
      { title: "Exemple de jeu", page: 646, text: "Avec un Ennemi à 2 points, tu disposes de 17 points de bonus. Si tu prends Sens aiguisés à 1 point pour l’ouïe, il te reste 16 points à répartir." },
      { title: "Atouts", page: 647, text: MERIT_TEMPLATES.merits.map(t => `${t.name} · ${costLabel(t.costs)}\n${t.effect}`).join("\n\n") },
      { title: "Handicaps", page: 647, text: MERIT_TEMPLATES.flaws.map(t => `${t.name} · ${costLabel(t.costs)}\n${t.effect}`).join("\n\n") },
    ],
  },
  Inventaire: {
    kind: "Équipement", page: 655,
    text: "Un Prodige porte des pouvoirs définis avec le MJ. Les Appareils et Talismans disposent généralement de leur propre Arété pour leurs effets. Un Fétiche dépend de l'esprit qui l'habite : le MJ peut demander Volonté, difficulté 7, contre sa Gnose ; cette dernière fournit les dés de ses pouvoirs. Une Amulette ou Matrice conserve jusqu'à 5 points de Quintessence par point de Prodige ; Prime 2 et au moins un tour de concentration permettent les échanges d'énergie. La fabrication demande au minimum 5 points de Quintessence par point de Prodige. L'utilisation peut produire du Paradoxe pour le porteur.",
  },
  // Attributs
  Force: {
    ...attr(273, "La puissance musculaire brute : soulever, déplacer, frapper à mains nues. Elle compte dans les dégâts au contact."),
    levels: ["Faible : soulève 20 kg.", "Moyen : 50 kg.", "Bon : 100 kg.", "Exceptionnel : 200 kg.", "Hors du commun : 300 kg."],
  },
  Dextérité: attr(273, "Agilité, précision et réflexes. Elle sert à viser, esquiver, se faufiler ou manier un outil délicat."),
  Vigueur: attr(273, "Endurance et résistance du corps. On l'utilise pour encaisser les coups, tenir dans la durée et résister aux poisons."),
  Charisme: attr(274, "La capacité à attirer, convaincre et rallier les autres par sa présence."),
  Manipulation: attr(274, "L'art d'orienter les gens sans qu'ils le voient : mentir, flatter, pousser quelqu'un à agir."),
  Apparence: attr(274, "L'impression physique que l'on produit au premier regard, bonne ou mauvaise."),
  Perception: attr(274, "L'attention aux détails, aux sons, aux indices et aux ambiances. Elle sert aussi à sentir la magie à l'œuvre."),
  Intelligence: attr(274, "Mémoire, raisonnement et capacité à apprendre. C'est le socle de presque toutes les recherches."),
  Astuce: attr(275, "La vivacité d'esprit : réagir vite, improviser, ne pas se laisser surprendre. Elle compte pour l'initiative."),

  // Talents
  Art: tal(275, "Créer une œuvre qui touche : peinture, musique, danse, écriture. Utile aussi pour un instrument de magie expressif."),
  Athlétisme: tal(276, "Courir, sauter, grimper, nager, lancer. Tout effort physique coordonné qui ne relève pas du combat."),
  Bagarre: tal(277, "Se battre à mains nues, avec les poings, les pieds, les prises ou les coups bas."),
  Commandement: tal(277, "Diriger un groupe, donner des ordres qui sont suivis et maintenir le moral."),
  Empathie: tal(277, "Lire les émotions d'autrui, deviner un mensonge, comprendre ce que l'autre ressent."),
  "Expérience de la rue": tal(278, "Connaître les codes de la rue : trouver un receleur, éviter un mauvais quartier, entendre les rumeurs."),
  Expression: tal(278, "Formuler ses idées avec force, à l'oral comme à l'écrit : discours, plaidoirie, slogan."),
  Intimidation: tal(278, "Imposer sa volonté par la peur, la menace ouverte ou la simple présence."),
  Intuition: tal(279, "Sentir ce qui cloche avant de pouvoir l'expliquer ; pressentiments et instinct."),
  Subterfuge: tal(279, "Tromper, jouer un rôle, garder un secret et repérer les ruses des autres."),
  Vigilance: tal(279, "Rester sur ses gardes, remarquer une embuscade ou un détail qui change dans la pièce."),

  // Compétences
  "Armes à feu": comp(279, "Utiliser, entretenir et réparer pistolets, fusils et autres armes à projectiles modernes."),
  Artisanats: comp(279, "Fabriquer et réparer de ses mains : menuiserie, forge, couture, mécanique simple. On choisit une spécialité."),
  "Arts martiaux": comp(280, "Un style de combat codifié et discipliné, souvent lié à une pratique spirituelle ou à un instrument de magie."),
  Conduite: comp(280, "Piloter un véhicule terrestre en conditions difficiles : poursuite, route glissante, cascade."),
  Étiquette: comp(281, "Connaître et respecter les usages d'un milieu : gala, cour, conseil d'une Tradition, salle de réunion."),
  Furtivité: comp(281, "Se déplacer sans être vu ni entendu, se cacher, filer quelqu'un."),
  Méditation: comp(281, "Calmer l'esprit, se concentrer, entrer en transe. Elle aide souvent à pratiquer la magie."),
  Mêlée: comp(281, "Combattre avec une arme blanche : couteau, épée, bâton, objet improvisé."),
  Recherche: comp(281, "Trouver une information dans des archives, des bibliothèques ou des bases de données."),
  Survie: comp(282, "Vivre et s'orienter dans la nature : abri, eau, nourriture, pistes."),
  Technologie: comp(282, "Comprendre, utiliser et réparer les appareils électroniques et mécaniques modernes."),

  // Connaissances
  Cosmologie: conn(282, "Connaître la structure de l'Umbra, de ses royaumes et de ses habitants. Indispensable pour voyager au-delà du Goulet."),
  Droit: conn(285, "Lois, procédures et institutions judiciaires : éviter les ennuis ou les causer aux autres."),
  Énigmes: conn(283, "Résoudre problèmes, codes et mystères par la logique et le recoupement."),
  Érudition: conn(283, "Culture générale et savoirs académiques : histoire, langues, philosophie, lettres."),
  Ésotérisme: conn(283, "Le savoir propre aux mages : théorie de la magie, histoire des Traditions, paradigmes et rituels."),
  Informatique: conn(285, "Programmer, pirater, sécuriser un système ou récupérer des données."),
  Investigation: conn(285, "Mener une enquête : relever des indices, reconstituer une scène, suivre une piste."),
  Médecine: conn(286, "Soigner, diagnostiquer, opérer ; comprendre le corps humain et ses limites."),
  Occultisme: conn(286, "Le savoir sur le surnaturel au sens large : légendes, créatures, rituels du monde des Ténèbres."),
  Politique: conn(286, "Comprendre les jeux de pouvoir, les factions et les alliances, des mairies aux Conventions."),
  Sciences: conn(287, "Les sciences exactes et naturelles. On choisit un domaine : physique, chimie, biologie, etc."),

  // Talents secondaires
  Animaux: tal(289, "Comprendre les animaux, les apaiser, les dresser."),
  Aplomb: tal(289, "Garder son sang-froid et sa contenance face à la pression ou au danger."),
  Do: tal(291, "L'art martial ultime des Akashites, qui unit corps, esprit et magie."),
  Fouilles: tal(292, "Trouver ce qui est utile dans les rebuts, les décombres ou les poubelles."),
  "Haut rituel": tal(293, "Mener une cérémonie magique complexe à plusieurs, selon des formes très codifiées."),
  Picoler: tal(293, "Tenir l'alcool, et en tirer avantage en société."),
  "Rêve éveillé": tal(293, "Laisser vagabonder l'esprit pour trouver l'inspiration ou une solution inattendue."),
  Séduction: tal(294, "Plaire, charmer et mener une relation de séduction."),
  Vol: tal(294, "Voler à la tire, escamoter un objet, faire les poches."),

  // Compétences secondaires
  Acrobaties: comp(295, "Sauts, chutes contrôlées, équilibre et figures."),
  "Armes à énergie": comp(295, "Manier les armes à rayons et autres armes hypertechnologiques."),
  Biotechnologie: comp(295, "Travailler le vivant par la science : greffes, clonage, modifications."),
  Équitation: comp(296, "Monter à cheval ou sur une autre monture, au calme comme en combat."),
  Hypertechnologie: comp(296, "Comprendre et réparer les appareils de science étrange de l'Union ou des Fils de l'Éther."),
  "Réacteur dorsal": comp(296, "Piloter un réacteur dorsal ou tout autre moyen de vol personnel."),
  "Tir à l'arc": comp(296, "Tirer à l'arc ou à l'arbalète, et entretenir ces armes."),
  Torture: comp(297, "Infliger la douleur pour obtenir des informations ; à manier avec prudence en jeu."),

  // Connaissances secondaires
  "Connaissance locale": conn(298, "Tout savoir d'un lieu précis : rues, figures, secrets et lieux sûrs."),
  Cryptographie: conn(298, "Créer et casser des codes et des chiffrements."),
  "Cultures étrangères": conn(298, "Comprendre les coutumes et les usages d'autres cultures que la sienne."),
  Démolition: conn(298, "Utiliser et désamorcer des explosifs."),
  Finance: conn(298, "Gérer, investir et suivre l'argent."),
  Folklore: conn(299, "Contes, superstitions et savoirs populaires d'une région ou d'un peuple."),
  Médias: conn(299, "Fonctionnement de la presse, des réseaux et de l'opinion publique."),
  Pharmacopée: conn(299, "Drogues, remèdes et poisons : leurs effets et leur préparation."),
  "Systèmes de pensée": conn(300, "Philosophies, religions et grands courants intellectuels."),

  // Sphères : chaque niveau porte le nom de son rang dans le livre
  Correspondance: sph(512, "L'espace et les liens entre les lieux. Pour cette Sphère, la distance n'est qu'une convention.", [
    "Perceptions immédiates : sentir l'espace tout proche, les distances, l'orientation, même hors de portée des sens.",
    "S'affranchir : étendre ses sens vers un autre lieu et y percevoir ce qui s'y passe ; brouiller ses propres traces.",
    "Percer : ouvrir un petit passage dans l'espace pour se déplacer seul d'un lieu à un autre ; percevoir plusieurs lieux.",
    "Déchirer : ouvrir des portails durables, isoler un lieu, apparaître à plusieurs endroits à la fois (ubiquité).",
    "Mutation : plier les distances elles-mêmes, superposer les lieux, être partout à la fois.",
  ]),
  Entropie: sph(514, "Le hasard, l'usure et la fin des choses : chance, déclin, destin.", [
    "Percevoir la chance : voir les probabilités et les points faibles d'un Motif ; sentir si quelqu'un croit dire vrai.",
    "Contrôle des probabilités : orienter ce qui relève du hasard (dés, cartes, coups heureux).",
    "Influencer les Motifs prévisibles : accélérer ou freiner l'usure des objets et des machines.",
    "Influencer les êtres vivants : bénir, maudire, faire dépérir ou revigorer un corps vivant.",
    "Influencer les idées : renforcer ou défaire des concepts, créer des mèmes, sceller des serments.",
  ]),
  Esprit: sph(515, "L'Umbra, le Goulet et les esprits : voyages hors du monde matériel et rapports avec ses habitants.", [
    "Percevoir le monde des esprits, l'épaisseur du Goulet et les esprits proches.",
    "Toucher : communiquer et entrer brièvement en contact avec les esprits ; épaissir ou amincir le Goulet.",
    "Percer : franchir le Goulet en personne ; réveiller ou endormir un esprit.",
    "Déchirer : ouvrir ou sceller de larges brèches dans le Goulet ; asservir un esprit.",
    "Façonner l'évanescence : créer ou détruire la matière spirituelle, bâtir des Royaumes, percer la Carapace du Rêve.",
  ]),
  Forces: sph(516, "Les énergies du monde : lumière, son, chaleur, électricité, mouvement, gravité.", [
    "Percevoir les Forces : sentir les énergies, voir l'infrarouge, les ondes, dans le noir.",
    "Manipuler : modifier le flot d'énergies qui existent déjà (amplifier un son, rassembler les ombres).",
    "Transformer : changer une énergie en une autre ; en invoquer avec Prime 2 (feu, foudre, vent) ; télékinésie.",
    "Contrôler les forces majeures : agir sur une large zone (environ 1,5 km) : météo, températures, ténèbres.",
    "Forces fondamentales : déchaîner des énergies colossales sur de vastes étendues (tornades, déluge de feu).",
  ]),
  Matière: sph(518, "Les substances inertes : leur composition, leur forme et leurs propriétés.", [
    "Percevoir la Matière : connaître la composition d'un objet, sa structure, sa stabilité.",
    "Transmutation simple : changer une substance en une autre sans modifier sa forme, sa température ni son état.",
    "Altérer la forme : modeler les matériaux et changer temporairement leur état (acier en brume, eau en verre).",
    "Transmutation complexe : métamorphoses invraisemblables, surtout combinées à d'autres Sphères.",
    "Maîtrise : créer des matériaux inconnus et rendre une transformation permanente.",
  ]),
  Prime: sph(519, "La Quintessence, énergie brute de la création, qui alimente la magie, les Nodes et les Prodiges.", [
    "Percevoir la Quintessence (Nodes, Tass, Prodiges, effets magiques) et l'absorber.",
    "Nourrir : acheminer la Quintessence dans des Motifs existants ou nouveaux ; donner forme aux effets de création.",
    "Canaliser : puiser directement l'énergie des Nodes, des Jonctions et du Tass ; armes d'énergie ; Prodiges temporaires.",
    "Expulser : drainer la Quintessence des objets et des forces ; fabriquer du Tass et des Prodiges permanents.",
    "Maîtrise : puiser n'importe où, créer des Nodes, drainer un être vivant, annuler du Paradoxe.",
  ]),
  Psyché: sph(520, "L'esprit pensant : pensées, émotions, souvenirs, rêves et projection astrale.", [
    "Percevoir les émotions et les pensées de surface ; protéger son propre esprit.",
    "Lire : effleurer les pensées, lire les impressions laissées sur un lieu, projeter un mot ou une impulsion.",
    "Lien : télépathie, illusions mentales, voyage dans les rêves, assauts psychiques.",
    "Contrôler : diriger les actes et les pensées d'autrui, modifier ses souvenirs ; projection astrale.",
    "Maîtrise : remodeler durablement un esprit, sa personnalité ou sa Nature ; libérer la conscience du corps.",
  ]),
  Temps: sph(521, "L'écoulement du temps : voir le passé ou l'avenir, accélérer, ralentir, suspendre.", [
    "Percevoir le temps : horloge interne parfaite, sentir les perturbations temporelles.",
    "Vision : entrevoir le passé ou l'avenir d'un lieu, par impressions fugaces.",
    "Contraction : accélérer ou ralentir le temps (actions supplémentaires), revenir brièvement en arrière.",
    "Déterminisme : figer le temps dans une bulle, retarder un effet jusqu'à son déclencheur.",
    "Maîtrise : exister hors du temps, voyager dans le passé ou l'avenir.",
  ]),
  Vie: sph(522, "Le vivant : corps, santé, guérison, croissance et métamorphose.", [
    "Percevoir la Vie : présence, santé, âge et sexe des êtres vivants.",
    "Altérer les formes de vie simples (plantes, insectes) ; se guérir soi-même.",
    "Métamorphoser les formes de vie simples ; se modifier soi-même ; guérir autrui.",
    "Altérer les formes de vie complexes (humains, animaux) ; se métamorphoser.",
    "Parfaite métamorphose : transformer à volonté les êtres complexes et rendre les changements permanents.",
  ]),

  // Avantages et réserves
  Arété: {
    kind: "Avantage",
    page: 328,
    text: "La maîtrise de la magie et de la réalité. On lance son Arété pour réaliser un effet, et aucune Sphère ne peut la dépasser. Elle commence à 1, et 3 au plus à la création.",
    roll: "magic",
    levels: ["Initié", "Talentueux", "Instruit", "Discipliné", "Autorité", "Maître", "Clairvoyant", "Sage", "Illuminé", "Transcendant"],
  },
  Volonté: {
    kind: "Avantage",
    page: 330,
    text: "La force de caractère. Un point dépensé donne une réussite automatique sur une action (un par tour), annule un échec critique ou un contrecoup imminent une fois par sort, ou permet de résister à une contrainte. On regagne toute la Volonté dépensée à la fin d'un scénario réussi, et des points en agissant selon sa Nature.",
  },
  Quintessence: {
    kind: "Réserve",
    page: 331,
    text: "L'énergie de la création que retient l'Avatar. Chaque point dépensé réduit de 1 la difficulté d'un jet de magie, jusqu'à −3 ; on ne dépense ni n'absorbe en un tour plus de points que son Avatar. Elle avance dans le sens horaire sur la roue de 20 cases, que le Paradoxe lui dispute.",
  },
  Paradoxe: {
    kind: "Réserve",
    page: 331,
    text: "La résistance de la réalité consensuelle quand la magie la contredit. Il avance en sens inverse sur la même roue et chasse la Quintessence ; accumulé, il finit par se libérer en contrecoup.",
  },
  "Paradoxe permanent": {
    kind: "Réserve",
    page: 331,
    text: "Des cases de Paradoxe qui ne s'effacent jamais, par exemple à cause d'implants (historique Améliorations). Elles réduisent pour toujours la place de la Quintessence sur la roue.",
  },
  Santé: {
    kind: "État",
    page: 406,
    text: "Sept niveaux, de Contusion à Invalidité, chacun avec son malus aux réserves de dés. Les dégâts contondants (/) guérissent vite, les létaux (X) lentement, les aggravés (*) très difficilement, et ils s'ajoutent toujours dans cet ordre de gravité.",
  },

  // Historiques
  Accréditations: bg(307, "Des papiers officiels qui autorisent des activités réglementées.", [
    "Permis de chasse, passeport, immatriculation d'entreprise.",
    "Diplôme professionnel, permis poids lourd ou port d'arme.",
    "Port d'arme dissimulée, licence de détective privé, brevet de pilote.",
    "Arme de guerre, doctorat de médecine, agent du renseignement.",
    "Immunité diplomatique, permis de tuer.",
  ]),
  Alliés: bg(304, "Des gens qui aident le mage par amitié ou intérêt, sans lui obéir.", [
    "Un allié modéré ou deux acolytes.",
    "Deux alliés modérés, quatre acolytes ou un allié puissant.",
    "Trois alliés modérés, ou un mélange d'alliés plus ou moins puissants.",
    "Quatre alliés modérés, six acolytes, ou un mélange.",
    "Cinq alliés modérés, ou un mélange d'alliés puissants.",
  ]),
  Améliorations: bg(305, "Implants, biomodifications ou modifications génétiques. Coût double. Chaque point se paie en Paradoxe permanent ou en handicap génétique.", [
    "+1 point d'attribut ou 3 points d'Appareils ; 1 Paradoxe permanent ou un handicap.",
    "+2 points d'attribut ou 6 points d'Appareils ; 2 Paradoxe permanent ou deux handicaps.",
    "+3 points d'attribut ou 9 points d'Appareils ; 3 Paradoxe permanent ou trois handicaps.",
    "+4 points d'attribut ou 12 points d'Appareils ; 4 Paradoxe permanent ou quatre handicaps.",
    "+5 points d'attribut ou 15 points d'Appareils ; 5 Paradoxe permanent ou cinq handicaps.",
  ]),
  "Arcane/Artifice": bg(306, "Un talent pour qu'on perde votre trace : on vous oublie, les archives vous ignorent.", [
    "Vous vous fondez dans une foule.",
    "On a du mal à se souvenir de vous.",
    "On ne se souvient presque jamais de vous.",
    "Rares sont les traces écrites, photos ou témoignages à votre sujet.",
    "Un fantôme : seuls ceux que vous choisissez vous connaissent.",
  ]),
  "Armes secrètes": bg(306, "Des prototypes de la Division Q à tester sur le terrain. Réservé aux agents de la Technocratie.", [
    "Gadgets anodins.",
    "Petit matériel peu utile (détecteurs, batteries).",
    "Du bon matériel : petites armes, protections, matériel médical.",
    "Agent de confiance de la Division Q, premier servi en nouveautés.",
    "Matériel coûteux : armures, armes, véhicules dernier cri.",
  ]),
  "Avatar/Génie": bg(307, "La puissance de l'Avatar éveillé. Il fixe la Quintessence de départ et le nombre de points de Quintessence qu'on peut dépenser ou absorber en un tour. Au moins 1 point obligatoire.", [
    "Présence notable : 1 point de Quintessence par tour.",
    "Force dynamique : 2 points par tour.",
    "Entité remarquable : 3 points par tour.",
    "Esprit redoutable : 4 points par tour.",
    "Puissance d'Illumination : 5 points par tour.",
  ]),
  Bénédiction: bg(307, "Une faveur d'une puissance supérieure, aux effets narratifs (jamais en combat direct ni sur les jets de magie), assortie d'une excentricité.", [
    "Menues faveurs : vêtements toujours nets, billet trouvé dans la rue.",
    "La chance sourit souvent.",
    "Un don étrange et constant.",
    "Un talent franchement mystérieux.",
    "Vraiment béni des dieux.",
  ]),
  Bibliothèque: bg(308, "Une collection d'ouvrages et d'archives, surtout ésotériques, pour les recherches.", [
    "Quelques livres de poche New Age.",
    "Beaucoup de fiction, peu de fond.",
    "Quelques ouvrages intéressants, souvent consultés.",
    "Une collection mystique respectable.",
    "Une belle collection spécialisée en tout genre.",
  ]),
  Contacts: bg(309, "Des informateurs à qui demander un renseignement ou un petit service, contre retour.", ["Un contact.", "Deux contacts.", "Trois contacts.", "Quatre contacts.", "Cinq contacts."]),
  Culte: bg(310, "Des fidèles qui partagent votre paradigme et soutiennent vos rituels quand tous sont réunis.", [
    "3 à 7 membres : +1 dé aux rituels.",
    "8 à 12 membres : +2 dés.",
    "13 à 17 membres : +3 dés.",
    "18 à 22 membres : +4 dés.",
    "23 à 30 membres : +5 dés.",
  ]),
  Destinée: bg(311, "Un rôle à jouer dans le grand récit. On lance autant de dés que l'historique quand le destin peut intervenir.", [
    "Destinée mineure : 1 dé.",
    "Remarquable : 2 dés.",
    "Important : 3 dés.",
    "Promis à de grandes choses : 4 dés.",
    "Future légende : 5 dés.",
  ]),
  Espions: bg(311, "Un réseau d'informateurs placés là où ça compte.", [
    "Un ou deux espions dans un milieu intéressant.",
    "Quatre à six informateurs.",
    "Une poignée d'espions, dont quelques-uns dans des lieux bien gardés.",
    "Toute une sphère d'influence infiltrée.",
    "Des yeux partout chez les Dormeurs, ou dans le surnaturel.",
  ]),
  "Familier/Compagnon": bg(311, "Une créature liée au mage : conseils, lien empathique, et capacité à absorber le Paradoxe. Elle se nourrit de Quintessence chaque semaine.", [
    "Quelques informations utiles : 1 Quintessence par semaine, absorbe 5 Paradoxe.",
    "Plutôt doué : 2 Quintessence par semaine, absorbe 10 Paradoxe.",
    "Loyal et de bon conseil : 3 par semaine, absorbe 15 Paradoxe.",
    "Rusé et merveilleux : 4 par semaine, absorbe 20 Paradoxe.",
    "En sait plus que vous, et exigeant : 5 par semaine, absorbe 25 Paradoxe.",
  ]),
  "Fausse identité": bg(313, "Des identités de rechange, plus ou moins solides.", [
    "Un faux permis de conduire.",
    "Une carte d'identité médiocre et quelques pièces.",
    "Des papiers qui passent un contrôle rapide.",
    "Une fausse identité bien établie.",
    "Une vie entière inventée et étayée.",
  ]),
  "Fondation/Canevas": bg(314, "La part du mage dans un lieu de pouvoir partagé, ou des points dans sa réserve commune.", [
    "1 point dans la réserve, ou membre d'un Squat.",
    "2 points, ou membre d'un petit sanctuaire.",
    "3 points, ou membre d'une Fondation ordinaire.",
    "4 points, ou membre d'une Forteresse.",
    "5 points, ou membre d'un Centre de pouvoir.",
  ]),
  "Forteresse mentale": bg(315, "Un royaume intérieur, dans l'esprit ou les rêves, qu'on visite et qu'on gouverne.", [
    "Visites occasionnelles ; on en connaît les grandes lignes.",
    "Visiteur régulier qui l'a parcouru en tous sens.",
    "On connaît très bien ce monde.",
    "On y fait figure d'autorité.",
    "On en est le souverain.",
  ]),
  Influence: bg(316, "Du poids dans la société des Dormeurs.", [
    "Connu dans votre profession.",
    "Des associés et un peu d'influence.",
    "Respecté dans votre milieu.",
    "Une influence qui grandit.",
    "Une force avec laquelle il faut compter.",
  ]),
  Légende: bg(316, "Une incarnation passée qui fut une figure de légende, dont l'aura rejaillit sur vous.", [
    "Légende obscure ou figure mineure de la culture populaire.",
    "Légende mineure ou figure populaire importante.",
    "Légende connue ou icône populaire.",
    "Légende majeure.",
    "Légende universelle.",
  ]),
  Mentor: bg(317, "Un maître qui conseille et enseigne.", [
    "Inexpérimenté ou peu fiable.",
    "Utile mais excentrique.",
    "Un professeur sérieux et important.",
    "Un ancien sage, respecté et serviable.",
    "Un mentor puissant qui fait tout pour votre réussite.",
  ]),
  Node: bg(318, "Un accès à un lieu de pouvoir où jaillit la Quintessence.", [
    "Un site minuscule.",
    "Un mince filet d'énergie.",
    "Un flot régulier de Quintessence.",
    "Une pulsation d'énergie et du Tass en quantité.",
    "Une fontaine d'énergie puissante.",
  ]),
  Parrain: bg(319, "Un protecteur qui tire les ficelles en votre faveur, pour des raisons à lui.", [
    "Un mystérieux personnage intervient parfois.",
    "Un bienfaiteur anonyme et serviable.",
    "Un supérieur vous aide sans que vous sachiez pourquoi.",
    "Un parti puissant vous favorise.",
    "Un mage ou un Technocrate de haut rang veille sur vous.",
  ]),
  Prodige: bg(319, "Un objet magique ou hypertechnologique d'exception (Fétiche, Appareil, talisman).", [
    "Un pouvoir mineur (1 à 3 points).",
    "Un ou deux pouvoirs, souvent avec Quintessence et Arété (4 à 6 points).",
    "Plusieurs pouvoirs intéressants ou un pouvoir majeur (7 à 9 points).",
    "Plusieurs pouvoirs impressionnants ou un effet puissant (10 à 12 points).",
    "Des pouvoirs spectaculaires ou un effet dévastateur (13 à 15 points).",
  ]),
  Rang: bg(320, "Une position dans la hiérarchie d'une organisation (armée, Église, entreprise, Convention).", [
    "Rang mineur (sergent, diacre, cadre débutant).",
    "Rang inférieur (officier subalterne, prieur, cadre moyen).",
    "Rang moyen (capitaine, abbé, maire).",
    "Rang élevé (commandant, évêque, vice-président).",
    "Commandement (général, archevêque, sénateur).",
  ]),
  Renforts: bg(320, "Des agents ou assistants à appeler en soutien, selon votre milieu.", [
    "Deux agents.",
    "Quatre agents ou deux assistants compétents.",
    "Six agents.",
    "Huit agents ou quatre assistants compétents.",
    "Dix agents.",
  ]),
  Renommée: bg(321, "La célébrité dans le monde des Dormeurs.", [
    "Connu dans un domaine précis.",
    "Célébrité locale.",
    "Reconnu par beaucoup de monde.",
    "Figure nationale ou internationale.",
    "Célèbre partout.",
  ]),
  Réquisitions: bg(322, "Un accès au matériel standard de l'Union. Réservé à la Technocratie : on lance autant de dés que l'historique pour obtenir l'équipement demandé.", [
    "1 dé : on ne vous prend pas au sérieux.",
    "2 dés.",
    "3 dés : vous avez leur confiance.",
    "4 dés : la Division Q vous apprécie.",
    "5 dés : agent fiable et de valeur.",
  ]),
  Ressources: bg(322, "Argent, biens et revenus.", [
    "Petit appartement, revenu moyen.",
    "Classe moyenne, quelques économies.",
    "Propriétaire, véhicules, épargne.",
    "Aisé : résidence secondaire, placements.",
    "Multimillionnaire.",
  ]),
  "Rêve/Hyperassimilation": bg(323, "Puiser dans l'inconscient collectif pour emprunter un savoir le temps d'une tâche.", [
    "Informations confuses : 1 dé.",
    "Intuitions utiles : 2 dés.",
    "Résultats sérieux : 3 dés.",
    "Connaissances impressionnantes : 4 dés.",
    "Lien direct avec la conscience collective : 5 dés.",
  ]),
  "Sanctum/Laboratoire": bg(324, "Un lieu où la réalité suit votre paradigme : vos effets y sont coïncidents, ceux des rivaux vulgaires. Coût double.", [
    "Matériel minimal ; magie coïncidente ; 1 point d'Arcane.",
    "Difficulté des rituels −1 ; 2 points d'Arcane.",
    "Difficulté des rituels −1 ; 3 points d'Arcane.",
    "Difficulté des rituels −2 ; 4 points d'Arcane.",
    "Difficulté des rituels −2 ; 5 points d'Arcane.",
  ]),
  Servants: bg(325, "Des serviteurs fidèles.", ["Un servant.", "Deux servants.", "Trois servants.", "Quatre servants.", "Cinq servants."]),
  Statut: bg(325, "Le prestige au sein de sa société de mages.", ["Connu.", "Réputé.", "Respecté.", "Admiré.", "Vénéré, un parangon du groupe."]),
  Totem: bg(326, "Un grand esprit patron qui guide le chamane et lui prête sa qualité. Coût double, réservé aux chamanes.", [
    "Apparaît en rêve ; +1 dé à une capacité liée à sa nature.",
    "Parle par présages ; +2 dés.",
    "Visible de vous seul même éveillé ; +3 dés.",
    "Se manifeste sous forme tangible ; +4 dés.",
    "Vous adore et vous accompagne souvent ; +5 dés.",
  ]),
  "Vies antérieures": bg(328, "Les souvenirs des incarnations passées de l'Avatar.", [
    "Quelques traces.",
    "Beaucoup d'impressions de déjà-vu.",
    "Souvenirs précis de vies passées.",
    "Mémoire limpide des incarnations précédentes.",
    "On ne sait plus dans quelle vie on est.",
  ]),
};

const ess = (text: string): RuleEntry => ({ kind: "Essence", page: 250, text });
const arch = (page: number, text: string): RuleEntry => ({ kind: "Archétype", page, text });
const trad = (page: number, text: string): RuleEntry => ({ kind: "Tradition", page, text });
const conv = (page: number, text: string): RuleEntry => ({ kind: "Convention", page, text });
const disp = (page: number, text: string): RuleEntry => ({ kind: "Disparates", page, text });

/** Identité : Essences, archétypes, affiliations et sectes. */
Object.assign(RULES, {
  Dynamique: ess("Une force passionnée de progrès et de changement, qui pousse le mage à agir et à bousculer l'ordre établi."),
  Motivale: ess("Un fervent partisan de la stabilité et de la sécurité, qui pousse le mage à préserver et à protéger."),
  Primordiale: ess("Une présence insaisissable, liée aux mystères premiers et aux forces primitives de l'existence."),
  Questive: ess("Un rêveur en quête d'horizons nouveaux, qui pousse le mage vers l'inconnu et la découverte."),

  Activiste: arch(268, "Veut redresser un monde qui marche sur la tête en exposant les puissants. Regagne de la Volonté en dénonçant un abus, en réparant un tort ou en déjouant une conspiration découverte."),
  Bienfaiteur: arch(268, "Veut adoucir un monde cruel. Regagne de la Volonté en aidant quelqu'un qui en a désespérément besoin."),
  Bouffon: arch(268, "Le monde est son terrain de jeu et les gens ses jouets. Regagne de la Volonté quand ses combines rapportent gros à son camp, ou ruinent ses adversaires."),
  Gamin: arch(268, "Jeune de corps ou d'esprit, il éveille chez les autres l'envie de le protéger. Regagne de la Volonté quand il touche quelqu'un qui d'habitude ne se soucie de personne."),
  Hacker: arch(269, "Voit chaque système comme un coffre dont il a la clé. Regagne de la Volonté en trouvant la faille d'une structure, d'un appareil ou d'un système important, ou en améliorant un procédé censé être parfait."),
  Hédoniste: arch(269, "Vit pour les sensations fortes. Regagne de la Volonté en vivant une expérience sensuelle intense et nouvelle, mieux encore partagée ; la répétition n'apporte rien."),
  Idéaliste: arch(270, "Croit dur comme fer que tout ira mieux une fois son idéal atteint. Regagne de la Volonté quand ses convictions sont durement éprouvées et tiennent bon."),
  Individualiste: arch(270, "Fait de la rébellion un art et défie les conventions. Regagne de la Volonté en remportant une victoire contre l'autorité oppressive."),
  Innovateur: arch(270, "Cherche toujours une meilleure façon de faire. Regagne de la Volonté quand son inspiration produit une avancée réelle et utile."),
  Machine: arch(270, "Implacable, il ignore les faiblesses de la chair. Regagne de la Volonté en dépassant les limites du corps ou de la machine pour accomplir un exploit inédit."),
  Martyr: arch(270, "Se sacrifie pour le bien de tous. Regagne de la Volonté en améliorant nettement le sort de quelqu'un au prix d'un lourd effort personnel."),
  Monstre: arch(271, "Incarne la méchanceté et révèle les vérités que la société préfère taire. Regagne de la Volonté par des actes de destruction spectaculaires et cruels."),
  Pernicieux: arch(271, "L'avocat du diable, qui renverse chaque certitude pour atteindre une compréhension plus haute. Regagne de la Volonté quand son raisonnement fait prendre conscience aux autres de leur erreur."),
  Prophète: arch(272, "Porte une Vérité sacrée à un monde blessé. Regagne de la Volonté en disant la vérité au pouvoir et en inspirant un changement majeur."),
  "Redresseur de torts": arch(272, "Le héros dont les gens ont besoin, au service d'un idéal choisi une fois pour toutes. Regagne de la Volonté en accomplissant un exploit au nom de cet idéal."),
  "Savant fou": arch(272, "Le génie scientifique sans limite ni peur. Regagne de la Volonté en contournant les règles de sa secte lors d'une expérience, sans déclencher de Paradoxe."),
  Solitaire: arch(272, "Ne compte que sur lui-même. Regagne de la Volonté en atteignant seul un objectif important, surtout s'il profite aussi aux autres."),
  Survivant: arch(272, "Rien ne l'arrête. Regagne de la Volonté en se tirant d'une situation périlleuse par la ruse, la ténacité et le refus d'abandonner."),
  Traditionaliste: arch(272, "Gardien d'une sagesse ancienne. Regagne de la Volonté quand ses efforts prouvent la valeur des méthodes d'autrefois."),
  Visionnaire: arch(273, "Voit ce qui existe au-delà des apparences. Regagne de la Volonté en convainquant d'autres de se vouer à sa vision, ou quand ses actes la rendent réelle."),

  Traditions: { kind: "Affiliation", page: 136, text: "Le Conseil des Neuf Traditions mystiques : des mages qui défendent la diversité des croyances et la liberté de la réalité face à la Technocratie." },
  "Union Technocratique": { kind: "Affiliation", page: 166, text: "La Technocratie : des mages qui imposent une réalité rationnelle et sûre au nom du progrès et de la protection de l'humanité." },
  Disparates: { kind: "Affiliation", page: 196, text: "Les mages indépendants qui n'ont rejoint ni les Traditions ni l'Union : sectes anciennes, cultures à part et orphelins éveillés seuls." },

  "Adeptes du Virtuel": trad(148, "Hackers de la réalité, pour qui le monde est un code que l'on peut lire et réécrire. Ils militent pour la liberté de l'information."),
  "Chœur Céleste": trad(150, "Mages de la foi qui chantent l'unité du divin à travers toutes les religions."),
  "Culte de l'Extase": trad(152, "Chercheurs d'illumination par l'excès des sens : musique, transe, plaisir et rupture des limites, avec un lien intime au temps."),
  Euthanatos: trad(154, "Gardiens du cycle de la mort et de la renaissance, qui donnent la mort quand elle est juste et soignent la roue du destin."),
  "Fils de l'Éther": trad(156, "Savants de la science étrange et de l'hypertechnologie, héritiers des inventeurs excentriques que la Technocratie a reniés."),
  "Fraternité Akashite": trad(158, "Moines-guerriers de la discipline du corps et de l'esprit, qui cherchent l'harmonie par les arts martiaux et la méditation."),
  "Ordre d'Hermès": trad(160, "Mages savants de la haute magie rituelle, organisés en maisons et en chapitres, fiers de leur rigueur et de leur histoire."),
  Parlesonges: trad(162, "Chamanes et médiateurs du monde des esprits, porte-voix des peuples et des savoirs que l'histoire a voulu faire taire."),
  Verbenae: trad(164, "Mages du sang, de la nature et des vieilles fois, pour qui la vie et ses cycles sont la source de toute magie."),

  "Ingénieurs du Vide": conv(186, "Explorateurs des frontières de la réalité : l'espace, l'Umbra profonde et les autres dimensions, d'où viennent les menaces."),
  "Itération X": conv(188, "Ingénieurs de la machine parfaite, qui améliorent l'humain par la cybernétique et l'automatisation."),
  "Nouvel Ordre Mondial": conv(190, "Maîtres de l'information et de l'opinion, qui façonnent ce que l'humanité croit être réel."),
  Progéniteurs: conv(192, "Biologistes de l'Union : génétique, médecine et clonage au service d'une humanité améliorée."),
  Syndicat: conv(194, "Maîtres de l'argent et de l'économie, qui tiennent le monde par les flux financiers et les réseaux d'influence."),

  "Ahl-i-Batin": disp(202, "Mystiques discrets de l'Unité, qui tissent des liens invisibles entre les êtres et les lieux."),
  "Bata'a": disp(204, "Héritiers des traditions vaudoues, en relation étroite avec les esprits et les loas."),
  "Enfants du Savoir": disp(206, "Alchimistes qui cherchent la perfection par la transformation de la matière et de soi."),
  Excavés: disp(208, "Mages issus de traditions oubliées ou perdues, revenus d'un passé que l'histoire avait enterré."),
  "Kopa Loei": disp(210, "Gardiens des traditions et des esprits de la Polynésie, protecteurs de leurs îles et de leurs dieux."),
  Ngoma: disp(212, "Héritiers des grandes traditions magiques d'Afrique, fiers et exigeants envers eux-mêmes."),
  Orphelins: disp(214, "Mages éveillés seuls, sans maître ni secte, qui inventent leur propre pratique."),
  "Sœurs d'Hippolyte": disp(216, "Une sororité ancienne qui honore la force féminine et les mystères de la vie."),
  Taftâni: disp(218, "Mages des traditions persanes et arabes, maîtres des djinns et de la magie spectaculaire."),
  Templiers: disp(220, "Chevaliers mystiques de la foi chrétienne, héritiers de l'ordre du Temple."),
  "Wu Lung": disp(222, "Mages de la tradition impériale chinoise, gardiens de l'ordre céleste et des dragons."),
} satisfies Record<string, RuleEntry>);

enrichRules(RULES);
enrichSheetRules(RULES);
enrichBackgroundRules(RULES);
Object.assign(RULES, { "Campagne de Mage en bref": CAMPAIGN_BRIEF, "Système de Mage": SYSTEM_GUIDE, ...ADVANCED_RULES });

for (const [name, ranks] of Object.entries(archsphereExcerpts)) RULES[name].archsphere = ranks;
for (const [name, original] of Object.entries(originals)) RULES[name].original = original;

export function ruleFor(name: string): RuleEntry | undefined {
  const n = BACKGROUND_ALIASES[name] ?? name;
  const key = Object.hasOwn(RULES, n) ? n : n.split("/")[0];
  return Object.hasOwn(RULES, key) ? RULES[key] : undefined;
}
