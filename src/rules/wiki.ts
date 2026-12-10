/**
 * Wiki des règles affiché au clic sur un trait de la fiche.
 * Descriptions rédigées pour le projet (jamais recopiées du livre), avec renvoi de page
 * vers *Mage : l'Ascension, édition 20e anniversaire* (VF).
 */

export interface RuleEntry {
  /** Rubrique affichée sous le titre. */
  kind: string;
  page: number;
  text: string;
  /** Ce que représentent 1 à 5 points, quand c'est propre au trait. */
  levels?: string[];
}

export const ATTRIBUTE_LEVELS = ["Faible", "Moyen", "Bon", "Excellent", "Exceptionnel"];
export const ABILITY_LEVELS = ["Novice", "Pratiquant", "Compétent", "Expert", "Maître"];

const attr = (page: number, text: string): RuleEntry => ({ kind: "Attribut", page, text });
const tal = (page: number, text: string): RuleEntry => ({ kind: "Talent", page, text });
const comp = (page: number, text: string): RuleEntry => ({ kind: "Compétence", page, text });
const conn = (page: number, text: string): RuleEntry => ({ kind: "Connaissance", page, text });
const bg = (page: number, text: string): RuleEntry => ({ kind: "Historique", page, text });
const sph = (page: number, text: string, levels: string[]): RuleEntry => ({ kind: "Sphère", page, text, levels });

export const RULES: Record<string, RuleEntry> = {
  // Attributs
  Force: attr(273, "La puissance musculaire brute : soulever, pousser, frapper. Elle s'ajoute aux dégâts au contact."),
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

  // Sphères
  Correspondance: sph(512, "L'espace et les liens entre les lieux et les choses. Pour cette Sphère, la distance n'existe pas vraiment.", [
    "Percevoir l'espace autour de soi avec une précision parfaite.",
    "Voir ou entendre un lieu éloigné ; déceler une magie spatiale.",
    "Se déplacer d'un point à l'autre, ou ouvrir un passage.",
    "Être présent en plusieurs endroits, ou plier l'espace autour de soi.",
    "Unir ou séparer des lieux entiers.",
  ]),
  Entropie: sph(514, "Le hasard, le déclin et la fin des choses : chance, usure, destin, mort.", [
    "Sentir les probabilités, la fragilité et ce qui touche à sa fin.",
    "Influer sur le hasard et sur ce qui relève du sort.",
    "Faire se dégrader la matière ou l'énergie.",
    "Altérer la pensée et le vivant par le déclin.",
    "Modifier le destin d'un être ou d'une idée.",
  ]),
  Esprit: sph(515, "L'Umbra et ses habitants. C'est la Sphère des voyages hors du monde matériel et des pactes avec les esprits.", [
    "Percevoir l'Umbra et les esprits proches.",
    "Toucher les esprits et agir sur le Goulet.",
    "Franchir le Goulet ; éveiller ou endormir un esprit.",
    "Lier ou bannir un esprit.",
    "Créer un royaume ou modeler l'Umbra elle-même.",
  ]),
  Forces: sph(516, "Les énergies du monde : lumière, chaleur, électricité, mouvement, gravité.", [
    "Percevoir les énergies et leurs flux.",
    "Contrôler de petites forces existantes.",
    "Transformer une énergie en une autre, ou en créer une petite.",
    "Contrôler de grandes forces.",
    "Déchaîner des forces colossales.",
  ]),
  Matière: sph(518, "Les substances inertes : métal, pierre, eau, plastique, et leurs propriétés.", [
    "Analyser la matière et ses propriétés.",
    "Altérer la forme d'une matière simple.",
    "Transformer une substance en une autre.",
    "Modifier en profondeur des matériaux complexes.",
    "Créer de la matière ou changer ses lois.",
  ]),
  Prime: sph(519, "La Quintessence, énergie brute de la création, qui alimente la magie et les Nodes.", [
    "Sentir la Quintessence et ses flux.",
    "Puiser la Quintessence d'un Node ou d'une Tass.",
    "Canaliser la Quintessence dans un effet ou un objet.",
    "Retirer ou modeler la Quintessence d'un être ou d'un lieu.",
    "Créer ou détruire la Quintessence elle-même.",
  ]),
  Psyché: sph(520, "L'esprit pensant : pensées, émotions, souvenirs et rêves.", [
    "Percevoir les émotions et l'état d'esprit des autres.",
    "Effleurer une pensée ; projeter une émotion simple.",
    "Lire et communiquer par la pensée.",
    "Contrôler un esprit ; modifier des souvenirs.",
    "Altérer en profondeur ou créer une conscience.",
  ]),
  Temps: sph(521, "L'écoulement du temps : percevoir le passé, entrevoir l'avenir, ralentir ou accélérer.", [
    "Avoir un sens parfait du temps qui passe.",
    "Voir le passé ou le futur d'un lieu.",
    "Ralentir ou accélérer le temps localement.",
    "Arrêter le temps ou déplacer un effet dans le temps.",
    "Voyager dans le temps ou bâtir une boucle temporelle.",
  ]),
  Vie: sph(522, "Le vivant : corps, guérison, croissance et métamorphose.", [
    "Analyser un organisme et sa santé.",
    "Altérer ou soigner un organisme simple ; se soigner soi-même.",
    "Soigner autrui ; transformer un organisme simple.",
    "Transformer un organisme complexe.",
    "Créer la vie.",
  ]),

  // Avantages et réserves
  Arété: {
    kind: "Avantage",
    page: 328,
    text: "La maîtrise de la magie et la compréhension que le mage a de la réalité. Aucune Sphère ne peut dépasser l'Arété : c'est le plafond de tout ce qu'il peut accomplir. On lance son Arété pour lancer un effet magique.",
  },
  Volonté: {
    kind: "Avantage",
    page: 330,
    text: "La force de caractère et la détermination. Dépenser un point de Volonté donne un succès automatique sur un jet ou permet de résister à une contrainte. La réserve se reconstitue en agissant selon sa Nature et en fin de scénario.",
  },
  Quintessence: {
    kind: "Réserve",
    page: 331,
    text: "L'énergie brute de la création, gardée par le mage. Chaque point dépensé réduit de 1 la difficulté d'un jet de magie, jusqu'à 3 points par jet. Quintessence et Paradoxe partagent la même roue de 20 cases.",
  },
  Paradoxe: {
    kind: "Réserve",
    page: 331,
    text: "Le contrecoup de la réalité lorsque la magie la contredit trop ouvertement. Le Paradoxe chasse la Quintessence de la roue et finit par se déchaîner en contrecoup ; le Paradoxe permanent, lui, ne s'efface pas.",
  },
  "Paradoxe permanent": {
    kind: "Réserve",
    page: 332,
    text: "Des cases de la roue que le Paradoxe a marquées définitivement. Elles réduisent pour toujours la place disponible pour la Quintessence.",
  },
  Santé: {
    kind: "État",
    page: 334,
    text: "Sept niveaux de blessure, de Contusion à Invalidité, avec un malus aux réserves de dés. Les dégâts contondants (/) guérissent vite, les létaux (X) lentement, les aggravés (*) très difficilement.",
  },

  // Historiques
  Accréditations: bg(307, "Un titre ou des papiers officiels qui ouvrent des portes dans le monde ordinaire."),
  Alliés: bg(304, "Des personnes qui aident le mage par amitié ou intérêt, sans lui être soumises."),
  Amélioration: bg(305, "Des modifications du corps, cybernétiques ou biologiques. Historique à coût double."),
  "Arcane/Voile": bg(306, "Une discrétion surnaturelle : le monde a tendance à oublier le mage et à perdre sa trace."),
  "Armes secrètes": bg(306, "Un accès à l'équipement expérimental de l'Union Technocratique. Réservé à la Technocratie."),
  "Avatar/Génie": bg(307, "La force de l'Avatar, l'étincelle éveillée du mage. Il détermine la Quintessence de départ. Au moins 1 point obligatoire."),
  Bénédiction: bg(307, "Une faveur venue d'une puissance supérieure, divine ou spirituelle."),
  Bibliothèque: bg(308, "Une collection de livres et de documents, souvent occultes, qui facilite les recherches."),
  Contacts: bg(309, "Des informateurs à qui demander un renseignement en échange d'un service."),
  Culte: bg(310, "Un groupe de fidèles qui partagent la foi ou le paradigme du mage et l'aident dans ses rituels."),
  Destinée: bg(311, "Un rôle à jouer dans le grand récit, qui protège parfois le mage lorsque tout semble perdu."),
  Espions: bg(311, "Un réseau d'agents qui observe et rapporte pour le compte du mage."),
  "Familier/Compagnon": bg(311, "Un esprit incarné, souvent sous forme animale, lié au mage par un pacte."),
  "Fausse identité": bg(313, "Une ou plusieurs identités de rechange, crédibles et documentées."),
  "Fondation/Canevas": bg(314, "Une organisation ou une institution sur laquelle le mage peut s'appuyer."),
  "Forteresse mentale": bg(315, "Des défenses psychiques contre les intrusions dans l'esprit."),
  Influence: bg(316, "Du poids dans la société ordinaire : politique, économie, médias."),
  Légende: bg(316, "Une incarnation passée célèbre, dont l'aura rejaillit sur le mage."),
  Mentor: bg(317, "Un maître qui conseille, enseigne et protège parfois son élève."),
  Merveille: bg(317, "Un objet magique ou technologique d'exception : talisman, artefact, appareil."),
  Node: bg(318, "Un lieu de pouvoir où la Quintessence jaillit, et l'accès que le mage y possède."),
  Parrain: bg(319, "Un protecteur haut placé qui couvre le mage, à charge de revanche."),
  Rang: bg(320, "Une position dans la hiérarchie d'une organisation, en particulier dans l'Union."),
  Renforts: bg(320, "Des agents que l'on peut appeler en soutien lors d'une mission."),
  Renommée: bg(321, "La célébrité dans le monde ordinaire, avec ses avantages et ses contraintes."),
  Réquisitions: bg(322, "Un accès au matériel standard de l'Union Technocratique. Réservé à la Technocratie."),
  Ressources: bg(322, "Argent, biens et revenus réguliers."),
  "Rêve/Hyperassimilation": bg(323, "Un accès aux connaissances de l'inconscient collectif pour emprunter une capacité au besoin."),
  "Sanctum/Laboratoire": bg(324, "Un lieu où la réalité obéit au paradigme du mage, ce qui facilite sa magie. Historique à coût double."),
  Servants: bg(325, "Des serviteurs fidèles : domestiques, assistants, créatures."),
  Statut: bg(325, "Le prestige au sein de la société des mages."),
  Totem: bg(326, "Un grand esprit patron lié au mage. Historique à coût double, réservé aux chamanes."),
  "Vies antérieures": bg(328, "Les souvenirs des incarnations précédentes de l'Avatar."),
};

export function ruleFor(name: string): RuleEntry | undefined {
  return RULES[name] ?? RULES[name.split("/")[0]];
}
