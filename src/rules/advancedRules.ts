import type { RuleEntry } from "./wiki";

/** Synthèses du livre de base M20 VF. Les pages sont celles imprimées. */
export const ADVANCED_RULES = {
  Combat: {
    kind: "Système de jeu",
    page: 399,
    text: "Un tour de combat représente environ trois secondes. Déterminez l’ordre d’action, résolvez les actions, puis appliquez leurs conséquences avant le tour suivant.",
    sections: [
      { title: "Initiative", page: 399, text: "Lancez 1d10 et ajoutez Dextérité + Astuce. Le total le plus élevé agit en premier. Le livre propose de relancer à chaque tour ou de conserver l’ordre pour toute la scène." },
      { title: "Attaque et défense", page: 412, text: "Faites le jet indiqué par la manœuvre. Une attaque de mêlée utilise généralement Dextérité + Mêlée. Une défense peut annuler les réussites de l’attaque. Une attaque qui passe mène à la résolution de ses dégâts. La manœuvre et la situation précisent les valeurs à employer." },
      { title: "Absorption et blessures", page: 413, text: "Pour un humain ordinaire, la Vigueur absorbe normalement les dégâts contondants. Le jet d’absorption se fait à difficulté 6 et chaque réussite retire un niveau de dégâts. L’armure et les règles surnaturelles peuvent changer ce qui est absorbable. Inscrivez les dégâts restants sur la piste de Santé." },
    ],
  },
  Rituels: {
    kind: "Règle de magie",
    page: 538,
    text: "Un rituel est une action magique étendue. Plusieurs jets d’Arété permettent d’accumuler les réussites nécessaires à un seul effet. Les Sphères, le focus et le caractère coïncident ou vulgaire continuent de s’appliquer.",
    sections: [
      { title: "Limite de jets", page: 540, text: "Le nombre maximum de jets est égal à Volonté permanente + Arété. La durée de chaque jet et la fatigue se traitent séparément. Exemple de calcul avec Volonté 5 et Arété 3, soit un maximum de huit jets." },
      { title: "Échecs et interruptions", page: 540, text: "Chaque jet raté augmente de 1 la difficulté des suivants. À difficulté 9, les pénalités supplémentaires augmentent le nombre de réussites nécessaires. Une fois par rituel, un tour, un point de Volonté temporaire et une réussite déjà acquise permettent de retenir un échec critique. Si le mage poursuit, la difficulté augmente de 1. Une interruption peut demander un jet de Volonté à difficulté 8." },
      { title: "Paradoxe pendant le rituel", page: 540, text: "Chaque jet au-delà du premier accumule un point de Paradoxe propre au rituel. Ces points disparaissent si le rituel réussit. En cas d’échec critique, ils comptent pour le contrecoup. Les assistants, le Culte et les capacités ordinaires ont des règles distinctes." },
    ],
  },
  Contremagie: {
    kind: "Règle de magie",
    page: 545,
    text: "La contremagie permet à un Éveillé de réduire un effet magique qui le vise. Une esquive ou une résistance peut aussi s’appliquer selon le sort, avec ses propres conditions.",
    sections: [
      { title: "Technique de base", page: 546, text: "Il faut au moins un point dans l’une des Sphères employées contre vous. La contremagie prend une action et utilise l’Arété. Le livre recommande une difficulté de 7. Chaque réussite retire une réussite à l’adversaire et peut réduire l’effet ou l’annuler si son minimum n’est plus atteint." },
      { title: "Protéger quelqu’un d’autre", page: 546, text: "Cette variante est optionnelle. Elle demande une action complète, au moins un point dans l’une des Sphères adverses, Prime 1 et la dépense d’un point de Quintessence. Les autres variantes, dont la dissipation d’un effet déjà en place, sont détaillées dans les pages suivantes." },
    ],
  },
  Contrecoups: {
    kind: "Règle de magie",
    page: 549,
    text: "Le conteur choisit quand la réserve de Paradoxe se décharge. Un gain de cinq points ou plus en une fois est un déclencheur courant. Le jet se fait à difficulté 6, avec un dé par point de la réserve.",
    sections: [
      { title: "Résoudre la décharge", page: 549, text: "Chaque réussite libère un point de Paradoxe. Les points non libérés restent sur la roue, tout comme les points permanents. Le tableau des contrecoups relie la sévérité aux réussites, des dégâts contondants et petits handicaps jusqu’à la Quiétude et aux Royaumes du Paradoxe." },
      { title: "Reporter un contrecoup", page: 549, text: "Un point de Volonté temporaire peut repousser la décharge à la fin de la scène. L’effet magique échoue et les nouveaux points de Paradoxe aggravent la décharge à venir." },
      { title: "Dissipation naturelle et Prime", page: 550, text: "Sous cinq points, le Paradoxe se dissipe normalement à raison d’un point par semaine si le mage évite de modifier la réalité de façon manifeste. Le livre propose une option de repos complet avec l’accord du conteur. Avec un effet de Prime 5, chaque point de Quintessence préparé peut contrer un point de Paradoxe dans les conditions de la règle." },
    ],
  },
} satisfies Record<string, RuleEntry>;
