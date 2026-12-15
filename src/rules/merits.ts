/** Modèles du tableau M20 VF p. 647. Les effets sont des rappels modifiables à la table. */
export const MERIT_CATEGORIES = ["Physique", "Mental", "Social", "Surnaturel", "Génétique"] as const;
export type MeritField = "merits" | "flaws";
export interface MeritOrFlaw {
  id: string;
  name: string;
  category: (typeof MERIT_CATEGORIES)[number] | "";
  points: number;
  effect: string;
}

interface Template {
  name: string;
  category: MeritOrFlaw["category"];
  costs: number[];
  effect: string;
}

export const MERIT_TEMPLATES: Record<MeritField, Template[]> = {
  merits: [
    { name: "Affinité avec l’Umbra", category: "Surnaturel", costs: [4],
      effect: "Ignore les deux premiers paliers d’acclimatation. Réduis les suivants d’un degré. La désincarnation ne menace qu’après six cycles lunaires." },
    { name: "Berserker", category: "Mental", costs: [4],
      effect: "Sous forte pression, un échec en Volonté (difficulté 8) déclenche la frénésie. En frénésie, ajoute 2 dés en Force, 1 en Vigueur et 3 cases de Contusion. Ignore les malus de blessure. Plus de magie ni de distinction entre alliés et ennemis." },
    { name: "Gardien de la tempête / Voyageur quantique", category: "Surnaturel", costs: [3, 5],
      effect: "Tu traverses la Tempête d’Avatar sans danger. À 5 points, tu peux aussi protéger les êtres et objets que tu touches." },
    { name: "Langue", category: "Mental", costs: [1],
      effect: "Tu lis et parles une langue supplémentaire par point. Précise les langues apprises." },
    { name: "Relations", category: "Social", costs: [3],
      effect: "Choisis un milieu par tranche de 3 points. Réduis la difficulté de 2 pour une demande discrète ou de 1 pour un service important." },
    { name: "Sens aiguisés", category: "Physique", costs: [1, 3],
      effect: "Réduis de 2 la difficulté des jets de Perception qui mobilisent le sens choisi. À 3 points, cela vaut pour tous les sens." },
    { name: "Sombre triade", category: "Social", costs: [3],
      effect: "Ajoute 3 dés aux jets de Séduction, Manipulation, Commandement, Subterfuge ou Charisme. Ton ascendant masque le peu d’égards que tu as pour autrui." },
    { name: "Trop coriace pour mourir", category: "Physique", costs: [5],
      effect: "Tu peux absorber les dégâts létaux. Les dégâts aggravés restent soumis aux règles habituelles." },
    { name: "Vraie foi", category: "Surnaturel", costs: [7],
      effect: "Chaque niveau coûte 7 points à la création. Précise tes convictions et les manifestations de ta foi avec le MJ." },
  ],
  flaws: [
    { name: "Addiction", category: "Mental", costs: [1, 3],
      effect: "Une dépendance pèse sur tes choix. Décris ses déclencheurs et les risques qui justifient sa valeur." },
    { name: "Assemblage", category: "Social", costs: [2],
      effect: "Tes origines artificielles compliquent certaines interactions. Fixe avec le MJ les circonstances et les malus sociaux." },
    { name: "Dérangé", category: "Mental", costs: [3, 5],
      effect: "Précise avec le MJ comment ce trouble affecte ton personnage et quand un jet de Volonté permet d’en maîtriser les effets." },
    { name: "Échos", category: "Surnaturel", costs: [1, 2, 3, 4, 5],
      effect: "Des signes étranges trahissent ta présence. Décris ce que les témoins perçoivent et à quels moments." },
    { name: "Ennemi", category: "Social", costs: [1, 2, 3, 4, 5],
      effect: "Un adversaire cherche à te nuire. Précise son identité, ses moyens et ce qu’il te reproche." },
    { name: "Maudit", category: "Surnaturel", costs: [1, 2, 3, 4, 5],
      effect: "Une malédiction te poursuit. Précise ce qui la déclenche et ses conséquences en jeu." },
    { name: "Sensibilité au stress", category: "Mental", costs: [4],
      effect: "Sous forte pression, un échec en Volonté (difficulté 8) déclenche la frénésie de Berserker. Tu perds le contrôle et tes proches sont en danger." },
    { name: "SSPT", category: "Mental", costs: [2, 3, 4, 5],
      effect: "Certaines situations ravivent un traumatisme. Définis les déclencheurs et les réactions avec le MJ." },
  ],
};

export function costLabel(costs: number[]) {
  const label = costs.length > 2 ? `${costs[0]} à ${costs.at(-1)}` : costs.join(" ou ");
  return label + (label === "1" ? " pt" : " pts");
}
