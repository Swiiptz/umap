import type { RuleEntry } from './wiki';
import { TRAIT_EXAMPLES, TRAIT_LEVELS } from './traitDetails';

type Section = { title: string; text: string; page: number };
const section = (title: string, text: string, page: number): Section => ({ title, text, page });

/** Compléments vérifiés sur le livre local, dans nos propres mots. */
export function enrichRules(rules: Record<string, RuleEntry>) {
  for (const [name, entry] of Object.entries(rules)) {
    if (TRAIT_LEVELS[name]) entry.levels = TRAIT_LEVELS[name];
    const ability = ['Talent', 'Compétence', 'Connaissance'].includes(entry.kind);
    if (ability || entry.kind === 'Attribut') {
      entry.sections = [
        section('Utiliser le score', 'Le score fournit autant de dés. Pour une action ordinaire, le conteur choisit généralement un attribut et une capacité adaptés : additionnez leurs scores et lancez ce nombre de d10. La difficulté et les réussites nécessaires dépendent de la tâche ; le rang ne garantit pas la réussite.', 385),
        ...(ability ? [section('Avec zéro point', entry.kind === 'Talent'
          ? 'On peut généralement essayer avec le seul attribut. Cela ne remplace ni les prérequis particuliers d’un talent ni les moyens nécessaires à l’action.'
          : entry.kind === 'Compétence'
            ? 'Une tentative sans cette compétence utilise le seul attribut avec une difficulté augmentée de 1. Les prérequis particuliers de l’action restent applicables.'
            : 'Sans la connaissance appropriée, on ne peut normalement pas tenter une action qui la réclame : aucun jet. Un bon attribut ne remplace pas l’étude requise.', entry.kind === 'Connaissance' ? 282 : entry.kind === 'Compétence' ? 279 : 385)] : []),
        section('Spécialité', 'À partir de 4 points, une spécialité adaptée permet de compter chaque 10 comme deux réussites lorsque cette spécialité s’applique. Un domaine peut être choisi plus tôt, voire être obligatoire pour certains traits, mais ce bonus attend le rang 4. Le conteur valide un champ suffisamment précis.', 274),
        ...(TRAIT_EXAMPLES[name] ? [section('Exemple de jeu — combinaison proposée', TRAIT_EXAMPLES[name], entry.page)] : []),
      ];
    }
    if (entry.kind === 'Historique') {
      entry.sections = [section('Interpréter les points', 'Les points mesurent l’avantage décrit, pas une réserve de dés universelle. Relations, équipement, statut et ressources doivent être précisés avec le conteur. Un historique n’accorde que les bénéfices de sa propre description ; son accès et sa progression dépendent aussi de l’histoire.', 301)];
    }
    if (entry.kind === 'Sphère') {
      entry.sections = [
        section('Lire les rangs', 'Les niveaux sont cumulatifs. Le rang indique les opérations accessibles ; les réussites déterminent ensuite l’ampleur, les cibles, la portée et la durée. Pour un effet combiné, il faut maîtriser chaque Sphère au rang requis. Posséder une Sphère n’accorde pas automatiquement tous les effets imaginables de son domaine.', 511),
        section('Score et réserve de dés', 'Le rang de Sphère ne donne pas les dés du sort : on lance l’Arété. Aucune Sphère ne dépasse l’Arété. Si la Volonté permanente devient inférieure à l’Arété, elle limite les dés de magie et les niveaux de Sphère utilisables. Une dépense de Volonté temporaire ne diminue pas ce plafond.', 329),
        section('Spécialité de Sphère', 'À partir du rang 4, une spécialité liée à l’usage de la Sphère compte les 10 comme deux réussites lorsqu’elle s’applique. Des spécialités supplémentaires coûtent 4 XP chacune si le conteur les autorise, avec entraînement en jeu.', 512),
      ];
    }
  }

  rules.Aplomb.text = 'L’art de donner à un phénomène magique une explication plausible : tournage, illusion de scène, démonstration technique. Il faut une couverture crédible et des éléments concrets pour soutenir cette explication. Ce talent ne rend pas automatiquement toute magie coïncidente.';
  rules.Picoler.text = 'Le talent de faire la fête, de partager des plaisirs et de faire tomber les inhibitions sociales. Il dépasse largement la consommation d’alcool : ce score ne constitue pas une résistance physiologique à l’intoxication.';
  rules.Vol.text = 'Le talent du vol aérien : décoller, atterrir, manœuvrer ou combattre dans les airs. Il exige déjà des ailes, un pouvoir de vol ou un support adapté tel qu’un balai ou un tapis. Les points ne donnent pas à eux seuls le pouvoir de voler ; un appareil propulsé relève plutôt de Réacteur dorsal.';
  rules.Fouilles.text = 'Chercher des objets, des personnes ou des indices dissimulés, retrouver ce qui est perdu et repérer les cachettes. Ce talent ne se limite pas à récupérer du matériel dans des déchets.';
  rules.Folklore.text = 'Folklore, ou Données DR chez les Technocrates, étudie les peuples surnaturels et leurs secrets. Chaque catégorie de créatures constitue une spécialité. Ce savoir reste incomplet et biaisé par les convictions du personnage ; il ne se confond pas avec les contes populaires en général.';
  rules.Ésotérisme.text = 'L’étude des disciplines et pratiques ésotériques, de leurs principes et de leurs applications : yoga, Kabbale, divination et autres domaines spécialisés. Cette connaissance ne remplace pas les Sphères et ne mesure pas à elle seule toute la théorie de la Vraie Magie.';
  // Ce libellé existe dans la fiche mais pas dans la liste des capacités M20 VF p. 298-300.
  rules['Cultures étrangères'] = {
    kind: 'Capacité maison', page: 300,
    text: 'Cette capacité figure dans l’application, mais aucune entrée autonome portant ce nom n’a été retrouvée dans la liste M20 VF des capacités secondaires. Il n’existe donc pas ici d’échelle officielle vérifiée à lui attribuer. Pour les croyances, voir Systèmes de pensée ; pour les usages sociaux, Étiquette. Le conteur peut définir une capacité maison.',
    sourceNote: 'Adaptation de la fiche — pas une capacité officielle vérifiée.',
  };

  rules.Arété.text = 'L’Arété (Illumination dans l’Union) mesure la compréhension et la capacité du mage à imposer sa volonté à la réalité. Chaque point donne un dé pour les effets magiques et fixe le maximum des Sphères. Elle commence à 1, avec un maximum de 3 à la création ; il n’existe pas de réserve temporaire d’Arété.';
  rules.Arété.sections = [
    section('Volonté permanente et magie', 'Si la Volonté permanente est inférieure à l’Arété, utilisez cette Volonté pour le nombre de dés des sorts et comme limite des niveaux de Sphère utilisables. Exemple : Arété 4, Volonté permanente 3 → 3 dés, effets limités au rang 3. La Volonté dépensée temporairement n’entre pas dans cette limite.', 329),
    section('Progresser', 'Une augmentation suppose une Quête réussie et l’achat du point. En campagne, le coût est le score actuel × 8 XP. Le nouveau rang rend un niveau de Sphère accessible, mais ne l’achète pas.', 329),
    section('Instruments et illumination', 'Les mystiques commencent à dépasser leurs instruments à Arété 3, puis en écartent un de plus par rang ; à 9, ils n’en ont plus besoin. Les technomanciens commencent à 6 avec un instrument, puis deux de plus par rang. Les Technocrates restent liés à leur focus par leur conditionnement : ces progressions ne doivent pas être confondues.', 329),
  ];
  rules.Volonté.text = 'La détermination et l’assurance du personnage se notent en score permanent et en réserve temporaire. Un mage commence à 5, jusqu’à 10. Les dépenses utilisent la réserve ; les jets de Volonté utilisent le score permanent. La réserve récupérée ne dépasse pas le score permanent.';
  rules.Volonté.levels = ['Détermination changeante.', 'Assurance timide.', 'Caractère craintif.', 'Confiance établie.', 'Certitude de ses choix.', 'Forte détermination.', 'Résolution solide.', 'Volonté affirmée.', 'Fermeté inébranlable.', 'Caractère indomptable.'];
  rules.Volonté.sections = [
    section('Dépenser', 'Un point donne une réussite automatique à une action, au maximum une fois par tour de cette manière. Un point peut aussi ignorer les malus de blessures pendant un tour, sauf l’Invalidité, ou aider à résister à une pulsion ou une contrainte.', 330),
    section('Échapper au désastre', 'Une fois par sort, dépenser un point permet d’éviter une catastrophe immédiate : l’action échoue et le contrecoup est reporté jusqu’à la fin de la scène. Le Paradoxe peut continuer à s’accumuler. Il n’est ni effacé ni définitivement annulé.', 330),
    section('Résister à Psyché', 'Un mage peut opposer gratuitement sa Volonté permanente à une attaque mentale, difficulté de base 6. Ses réussites diminuent celles de l’assaillant. Un échec critique peut coûter un point de Volonté permanente.', 330),
    section('Récupérer', 'Un scénario conclu favorablement restaure la réserve ; ce n’est pas chaque séance. Un exploit peut rendre 1 ou 2 points. La rubrique des archétypes permet au conteur de rendre 1 à 3 points de Volonté temporaire pour une action conforme à la Nature. La rubrique de récupération de la Volonté indique 1 ou 2 points pour cette même action en jeu. Le livre donne les deux barèmes. Convenez avec le conteur de celui que vous utilisez. Destinée peut intervenir. Un repos convenable peut rendre 1 point, une fois par jour, si les conditions précisées par le conteur s’y prêtent.', 331),
  ];
  rules['Volonté disponible'] = rules.Volonté;
  rules.Quintessence.sections = [
    section('Dépense et limite d’Avatar', 'Un point peut réduire la difficulté magique de 1, pour une réduction maximale de 3 par jet. Le rang d’Avatar limite également ce qui peut être absorbé ou dépensé dans un tour : Avatar 2 permet donc au plus 2 points sur ce tour, même si la réduction pourrait aller jusqu’à 3.', 332),
    section('Recharger', 'Méditer dans un node permet de recevoir l’énergie par l’Avatar. Prime 1 permet de dépasser ce stockage personnel ; Prime 3 permet de récolter le Tass. Prime 5 peut tirer de l’énergie n’importe où, par un effet vulgaire. La source et les réussites restent nécessaires.', 332),
    section('Roue commune', 'Les 20 cases sont partagées avec le Paradoxe. Si les deux énergies se rejoignent, le Paradoxe l’emporte et empêche l’absorption de Quintessence supplémentaire. La Quintessence ne chasse jamais le Paradoxe par simple remplissage.', 331),
  ];
  rules.Paradoxe.sections = [
    section('Accumuler', 'La magie vulgaire et les échecs critiques donnent du Paradoxe selon le tableau de magie. La réserve fournit les dés du contrecoup au conteur. Le rang de la Sphère la plus haute de l’effet intervient dans le gain sur échec critique.', 333),
    section('Contrecoup et dissipation', 'La décharge peut produire dégâts, handicaps, manifestations ou Quiétude selon son intensité. La dissipation au repos dépend des conditions de la règle : elle n’est pas une suppression libre de la réserve. À 20 points accumulés sans contrecoup, les conséquences peuvent devenir catastrophiques.', 333),
    section('Points permanents', 'Certaines modifications imposent du Paradoxe permanent. Ces points restent marqués sur la roue et ne disparaissent pas par la dissipation ordinaire.', 331),
  ];
  rules.Santé.sections = [
    section('Piste de santé', 'Contusion : 0 ; Blessure légère : −1 ; Blessure moyenne : −1 ; Blessure grave : −2 ; Handicap : −2 ; Infirmité : −5 ; Invalidité : plus d’action normale. Le malus du niveau atteint s’applique, sans additionner ceux des lignes précédentes.', 406),
    section('Nature des blessures', 'Contondant (/) : chocs et traumatismes ordinaires. Létal (X) : blessures menaçant directement la vie. Aggravé (*) : destructions particulièrement difficiles à réparer. Les dégâts les plus graves occupent le haut de la piste ; leurs règles d’absorption et de guérison diffèrent.', 406),
    section('Exceptions aux malus', 'Les pénalités de blessure ne diminuent pas les jets d’Arété, d’Avatar ou d’absorption. Un point de Volonté peut les faire ignorer pendant un tour, mais ne permet pas de dépasser l’Invalidité.', 406),
  ];
  for (const name of ['Contusion', 'Blessure légère', 'Blessure moyenne', 'Blessure grave', 'Handicap', 'Infirmité', 'Invalidité', 'Contondant', 'Létal', 'Aggravé']) rules[name] = rules.Santé;

  rules.Totem.levels = ['Lien onirique : +1 dé à une capacité appropriée.', 'Présages : +1 dé à une capacité et +1 en Cosmologie ou Folklore.', 'Manifestation visible de vous : +2 dés à une capacité et +1 en Cosmologie ou Folklore.', 'Manifestation tangible : +3 dés à une capacité et +2 en Cosmologie ou Folklore ; aide exceptionnelle contre service.', 'Présence familière : +3 dés à une capacité, +2 en Cosmologie et +2 en Folklore (Esprits), aide dans les situations désespérées.'];
  rules.Totem.page = 326;
  rules.Cryptographie.sections!.unshift(section('Condition du déchiffrement', 'Pour casser un code créé par ce trait, le groupement Intelligence + Cryptographie doit être strictement supérieur au rang de Cryptographie de son auteur. Il faut ensuite réussir le jet approprié. Des clefs ou éléments inconnus peuvent rendre le message indéchiffrable malgré le score.', 298));
  rules['Connaissance locale'].sections!.unshift(section('Zone choisie', 'Choisissez une zone précise, au maximum une ville. La maîtrise d’autres lieux demande d’y passer du temps : l’option d’achat accéléré de spécialités de L’Artisan chevronné ne s’applique pas.', 298));
}

export function enrichSheetRules(rules: Record<string, RuleEntry>) {
  const sphereLimits: Record<string, [number, string]> = {
    Correspondance: [513, 'Un effet combiné à distance est limité par le rang de Correspondance : Forces 3 avec Correspondance 2 ne permet pas de créer un feu au loin. Les Motifs sont déplacés entiers ; la Sphère seule ne téléporte pas une partie du corps. Le rang 2 peut ramener de petits objets avec Matière ou Vie ; le rang 3 permet le passage personnel, le rang 4 les charges importantes. L’ubiquité demande aussi Psyché 1 ; rendre les copies indépendantes demande Vie 2.'],
    Entropie: [514, 'Le rang 1 détecte les probabilités et si quelqu’un croit dire vrai : il ne révèle pas une vérité objective. Le rang 2 infléchit le hasard, sans encore décomposer directement un corps vivant. L’action directe sur la vitalité apparaît au rang 4. Au rang 5, les influences conceptuelles utilisent généralement la Volonté de la cible comme difficulté, avec un minimum de 4.'],
    Esprit: [515, 'Les effets liés au Goulet prennent généralement sa valeur comme difficulté ; le tableau magique générique ne remplace pas cette règle. Esprit 2 permet un bref contact, pas un voyage complet. Esprit 3 permet de se décaler seul ; passagers ou matériel encombrant demandent davantage. Au rang 4, les contraintes sur un esprit impliquent une opposition ; le rang ne garantit pas sa soumission.'],
    Forces: [516, 'Forces 2 redirige des énergies présentes, alors que Forces 3 transforme une énergie en une autre. Créer une énergie sans source exige aussi Prime 2. Les rangs 4 et 5 étendent fortement l’échelle, sans dispenser du nombre de réussites. Les attaques directes de Forces bénéficient de règles de dégâts particulières.'],
    Matière: [518, 'Matière 2 change une substance homogène sans changer sa forme générale, sa température ni son état. Matière 3 peut modifier forme et état temporairement ; rendre cette métamorphose permanente demande Matière 5. Les objets complexes demandent des rangs plus hauts et les capacités pour comprendre leur conception. Créer à partir de rien demande aussi Prime 2 ; le vivant relève de Vie.'],
    Prime: [519, 'Prime 1 dépasse la limite de stockage personnel liée à l’Avatar, sans supprimer sa limite de transfert par tour. Prime 2 fournit l’énergie aux créations, mais ne remplace pas la Sphère qui définit leur Motif. Prime 3 permet notamment de récolter le Tass et de fabriquer des Prodiges temporaires ; Prime 4 est nécessaire aux enchantements permanents. Annuler le Paradoxe avec Prime 5 suit les conditions du contrecoup : ce n’est pas une suppression gratuite.'],
    Psyché: [520, 'Psyché 1 sent les émotions et impulsions, sans lire les pensées précises ; leur lecture de surface commence au rang 2. Les effets offensifs utilisent généralement la Volonté de la cible comme difficulté, au minimum 4. Les contraintes extrêmes et certaines cibles surnaturelles ajoutent 3. La cible peut opposer sa Volonté. Le tableau générique de magie doit être adapté à ces exceptions.'],
    Temps: [521, 'Au rang 3, deux réussites donnent une action supplémentaire ; elles ne donnent pas un autre jet d’Arété : un seul par tour. Remonter le temps est toujours vulgaire, avec difficulté +3 et surcroît de Paradoxe. Le rang 2 observe d’abord le lieu où se trouve le mage ; d’autres Sphères ouvrent d’autres cibles. Le rang 5 ne garantit ni précision ni sécurité du voyage temporel.'],
    Vie: [522, 'Vie 2 permet de se soigner et de modifier légèrement son apparence ; Vie 3 permet de soigner autrui et d’ajouter des modifications personnelles importantes. Vie 4 permet de se métamorphoser dans une forme de taille et de masse comparables, sans en acquérir automatiquement les aptitudes. Vie 5 lève ces limites et peut rendre les modifications permanentes. Créer une vie demande Prime 2 ; une conscience demande Psyché 5.'],
  };
  for (const [name, [page, text]] of Object.entries(sphereLimits)) {
    rules[name].sections!.unshift(section('Possibilités, combinaisons et limites', text, page));
  }
  rules.Psyché.levels![0] = 'Sentir émotions et impulsions de surface, percevoir les auras ; protéger son esprit, améliorer sa concentration. Ne lit pas encore les pensées précises.';
  rules.Vie.levels![1] = 'Modifier, soigner ou détruire des organismes simples ; se guérir et apporter des modifications mineures à son propre corps.';
  rules.Vie.levels![4] = 'Transformer et créer les organismes complexes ; métamorphose sans les limites du rang 4, modifications permanentes. Prime 2 est nécessaire à la création à partir d’énergie.';
  rules.Correspondance.levels![3] = 'Ouvrir de grands portails, transporter des charges importantes, établir des protections. Ubiquité avec Psyché 1 ; un portail permanent demande au moins 10 réussites.';
  rules.Matière.levels![4] = 'Modifier les propriétés fondamentales, obtenir des substances inconnues ou radioactives, rendre permanents les changements d’état. Créer à partir de rien demande aussi Prime 2.';
  rules.Santé.text = 'Sept niveaux mesurent les blessures et leur pénalité actuelle. Chaque case distingue contondant (/), létal (X) ou aggravé (*). On range les blessures les plus graves en haut de la piste ; leur nature détermine comment les absorber et les guérir.';
  rules.Santé.sections!.push(
    section('Absorber et dépasser la piste', 'La Vigueur absorbe normalement le contondant, pas le létal ou l’aggravé sans protection ou règle spéciale. À Invalidité contondante, de nouveaux dégâts contondants convertissent les cases en létal depuis le haut. Une fois la piste remplie de létal, le dégât supplémentaire peut tuer : le bouton de soin ne représente pas une guérison instantanée.', 406),
    section('Temps de guérison', 'Avec repos et soins de base, les délais par niveau sont cumulatifs. Contondant : 1 heure pour chacun des quatre premiers niveaux, puis 3 heures (Handicap), 6 heures (Infirmité), 12 heures (Invalidité). Létal et aggravé : 1 jour, 3 jours, 1 semaine, 1 mois, 2 mois, 3 mois, 5 mois. Exemple : trois niveaux létaux demandent 11 jours.', 407),
    section('Soins médicaux et magie', 'Les blessures sérieuses nécessitent une prise en charge : le temps seul ne résout pas toutes les lésions. Vie 2 permet de se soigner ; Vie 3 permet de soigner autrui. Guérir l’aggravé demande en plus 1 point de Quintessence par niveau réparé. Des soins manifestement impossibles restent de la magie vulgaire.', 409),
  );
  rules['Paradoxe permanent'].sections = rules.Paradoxe.sections;

  Object.assign(rules, {
    Attributs: { kind: 'Règle de création', page: 252, text: 'Les neuf attributs mesurent les facultés physiques, sociales et mentales. Chacun commence à 1. Classez les trois groupes et ajoutez respectivement 7, 5 et 3 points. Un point supplémentaire coûte 5 points de bonus ; en campagne, score actuel × 4 XP.', sections: [section('Scores et spécialités', 'Les valeurs humaines usuelles vont de 1 à 5. Le rang 4 ouvre les bénéfices d’une spécialité applicable. Cliquer sur un attribut donne ses propres repères de niveau et des exemples de jets.', 273)] },
    Capacités: { kind: 'Règle de création', page: 252, text: 'Classez Talents, Compétences et Connaissances, puis répartissez 13, 9 et 5 points. Elles commencent à zéro, avec un maximum de 3 avant les points de bonus ; un point coûte ensuite 2 bonus. Les capacités secondaires utilisent ces mêmes budgets.', sections: [section('Progresser', 'Une nouvelle capacité coûte 3 XP, puis le score actuel × 2 XP pour augmenter d’un point. Il faut une justification et, selon la capacité, un apprentissage. Les règles à zéro point diffèrent entre talents, compétences et connaissances.', 336)] },
    Sphères: { kind: 'Règle de magie', page: 257, text: 'Répartissez 6 points de Sphères à la création. Le premier va dans une Sphère d’affinité autorisée par la secte. Aucun rang ne dépasse l’Arété. Chaque Sphère décrit ce qu’il est possible de faire, tandis que le jet de magie utilise l’Arété.', sections: [section('Achats', 'À la création, un point supplémentaire coûte 7 bonus. En campagne, une nouvelle Sphère coûte 10 XP, puis score actuel × 7 pour la Sphère d’affinité, × 8 pour les autres. Le conteur valide l’apprentissage.', 336)] },
    Historiques: { kind: 'Règle de création', page: 252, text: 'Les historiques représentent relations, ressources, lieux et avantages personnels. La création fournit 7 points ; Avatar doit avoir au moins 1 point. Améliorations, Sanctum/Laboratoire et Totem ont un coût doublé.', sections: [section('Évolution en campagne', 'L’achat par XP relève d’une règle optionnelle et de l’accord du conteur : score actuel × 3, doublé pour les historiques à coût double. L’évolution peut aussi découler directement du récit.', 336)] },
    Focus: { kind: 'Pratique magique', page: 566, text: 'Le focus réunit ce que croit le mage, la manière dont il pratique et les moyens qu’il emploie. Il associe un paradigme, une pratique et au moins sept instruments au départ. Ce cadre doit expliquer l’effet voulu, même lorsque les Sphères requises sont maîtrisées.', sections: [section('Paradigme', 'La conception du fonctionnement de la réalité : elle explique pourquoi la magie peut agir, et quelles explications sont cohérentes pour le personnage.', 568), section('Pratique', 'La méthode employée pour traduire la croyance en actes : cérémonies, science, art, discipline corporelle, etc. Elle n’est pas un simple nom à cocher.', 572), section('Instruments', 'Les gestes, objets et supports qui rendent cette méthode opérante. Leur dépassement dépend de l’Arété et du type de mage ; les conserver ou les perdre a des effets décrits dans les règles de focus.', 586)] },
    Expérience: { kind: 'Progression', page: 335, text: 'Les XP gagnés, dépensés et disponibles sont distincts. Le conteur attribue des gains de chapitre ou de scénario et valide la justification des améliorations. Un achat augmente un trait d’un seul point ; les acquisitions ne dispensent pas d’apprentissage ou de Quête.', sections: [section('Coûts de campagne', 'Attribut : actuel × 4. Nouvelle capacité : 3, puis actuel × 2. Nouvelle Sphère : 10, puis actuel × 7 en affinité ou × 8 sinon. Arété : actuel × 8. Volonté : actuel × 1. Historiques : règle optionnelle du conteur, actuel × 3 avec coût double pour les traits concernés.', 336)] },
    Essence: { kind: 'Identité', page: 250, text: 'L’Essence décrit l’orientation de l’Avatar, son impulsion profonde. Elle ne se confond pas avec la personnalité quotidienne. Cliquez sur l’Essence choisie pour sa description.' },
    Nature: { kind: 'Identité', page: 267, text: 'L’archétype qui exprime les motivations profondes du personnage. Agir réellement selon sa Nature peut rendre de la Volonté temporaire ; chaque archétype précise les circonstances. La rubrique des archétypes permet au conteur de rendre 1 à 3 points de Volonté temporaire pour une action conforme à la Nature. La rubrique de récupération de la Volonté indique 1 ou 2 points pour cette même action en jeu. Le livre donne les deux barèmes. Convenez avec le conteur de celui que vous utilisez.' },
    Attitude: { kind: 'Identité', page: 267, text: 'L’archétype qui décrit le visage présenté aux autres. Il peut correspondre à la Nature ou la masquer. La récupération de Volonté se fonde sur la Nature, pas simplement sur l’Attitude.' },
    Affiliation: { kind: 'Identité', page: 250, text: 'L’ensemble auquel le personnage se rattache : Traditions, Union Technocratique ou Disparates. La secte précise ensuite son groupe et les choix d’affinité autorisés.' },
    Secte: { kind: 'Identité', page: 251, text: 'Le groupe culturel et magique du personnage, par exemple une Tradition ou une Convention. Il influence sa formation, son focus et les Sphères d’affinité possibles.' },
    "Sphère d'affinité": { kind: 'Création et progression', page: 251, text: 'À cette table, sans secte, vous pouvez choisir votre affinité parmi les neuf Sphères. Si vous choisissez une secte, sa liste d’affinités s’applique. Le premier point de Sphère de création va dans votre affinité. En campagne, chaque nouveau rang coûte le score actuel × 7 XP au lieu de × 8 pour les autres Sphères. La première acquisition reste à 10 XP.' },
  } satisfies Record<string, RuleEntry>);
  for (const name of ['Paradigme', 'Pratique', 'Instruments']) rules[name] = rules.Focus;
}

export function enrichBackgroundRules(rules: Record<string, RuleEntry>) {
  const mechanics: Record<string, [number, string]> = {
    'Arcane/Artifice': [306, 'Ajoutez le rang aux jets reposant sur la Furtivité ; les adversaires retirent autant de dés à leurs groupements de Perception et d’Investigation pour vous pister tant que vous restez discret. Ce n’est pas de l’invisibilité : en combat on vous voit, et des traits physiques frappants restent remarquables.'],
    'Armes secrètes': [306, 'Réservé aux agents technocratiques. Avant la mission, le conteur peut lancer un attribut social + Armes secrètes selon la relation avec la Division Q. Le matériel est prêté, expérimental, et doit être rendu avec un rapport ; il ne devient pas votre propriété.'],
    'Avatar/Génie': [307, 'L’Avatar ne fournit pas les dés du jet de magie, qui utilise l’Arété. Il détermine la Quintessence initiale, le stockage personnel sans Prime et le maximum absorbé ou dépensé dans un tour. Sans point, il ne permet pas de soutenir les sorts avec de la Quintessence.'],
    Bibliothèque: [309, 'La recherche dans les documents appropriés peut utiliser un attribut mental + Bibliothèque et demande du temps. En mettant des collections en commun, prenez le plus haut rang et ajoutez 1 par contributeur supplémentaire, sans additionner tous les rangs. Le livre prévoit aussi des bibliothèques au-delà de 5, que cette fiche plafonnée à 5 ne représente pas encore.'],
    Contacts: [309, 'Chaque point représente un contact majeur. Une demande utilise généralement attribut social + Contacts ; difficulté selon la faveur ou l’information. Hors des domaines habituels, la difficulté augmente d’au moins 2. Un échec critique peut provoquer une trahison ou la perte temporaire d’un contact. Le livre prévoit des réseaux au-delà de 5.'],
    Culte: [310, 'Les dés indiqués s’ajoutent aux rituels lorsque les fidèles participent ensemble et croient à ce qu’ils font. Le bonus plafonne à +5 dés, même avec davantage de fidèles. Ceux-ci restent pour l’essentiel des Dormeurs ordinaires ; ils ne remplacent pas des Alliés ou des Renforts spécialisés.'],
    Destinée: [311, 'Une fois par séance, lorsque la réserve de Volonté est épuisée, lancez le rang de Destinée à difficulté 8 : chaque réussite rend immédiatement 1 point de Volonté. Ce n’est pas un bonus utilisable sur tous les jets. Lorsque la destinée s’accomplit, le conteur peut retirer ou remplacer l’historique.'],
    'Rêve/Hyperassimilation': [324, 'Après une méditation appropriée sans interruption, lancez Perception + Rêve à difficulté 6. En cas de réussite, le rang de Rêve remplace celui d’une capacité pour une tâche continue, même inconnue ; les deux valeurs ne s’ajoutent pas. Une utilisation par jour, capacité finalement déterminée par le conteur, sans apprentissage durable.'],
    'Sanctum/Laboratoire': [324, 'Le lieu fournit intimité et matériel selon son rang, avec les réductions de difficulté des rituels indiquées. Il ne supprime pas le Paradoxe et ne rend pas toute action automatiquement sûre. Un laboratoire technocratique demeure souvent la propriété de l’Union.'],
    Totem: [327, 'Le bonus concerne une capacité déjà possédée et conforme à la nature du totem. La relation implique services, interdits et entretien du lien : le totem conserve sa volonté propre. Les bénéfices ne suivent pas le simple barème +1 dé par rang. Cet historique coûte le double et exige un personnage compatible avec une relation chamanique.'],
    'Vies antérieures': [328, 'Une fois par séance, chaque point permet de lancer un dé à difficulté 8. Chaque réussite fournit un dé utilisable ensuite pour soutenir une capacité existante ou constituer temporairement un groupement dans un domaine absent. Un échec critique fait surgir un souvenir traumatique et gêne l’action présente.'],
  };
  for (const [name, [page, text]] of Object.entries(mechanics)) {
    rules[name].sections!.unshift(section('Fonctionnement en jeu', text, page));
  }
  rules.Totem.levels![1] = 'Présages et conseils occasionnels : +2 dés à une capacité liée au totem.';
  rules.Destinée.text = 'La conviction de devoir accomplir un destin exceptionnel peut restaurer la Volonté quand tout semble perdu. Le rang détermine les dés de cette récupération particulière, pas un bonus général de chance.';
}
