import type { RuleEntry } from './wiki';

/** Synthèse du système de base, vérifiée dans M20 VF p. 384-393 et 501-504. */
export const SYSTEM_GUIDE: RuleEntry = {
  kind: 'Système de jeu',
  page: 384,
  text: 'Dans Mage, vous décrivez ce que votre personnage veut obtenir et comment il s’y prend. Le conteur détermine si un jet est nécessaire, quels traits employer, la difficulté et les conséquences. Les capacités résolvent les actions ordinaires ; la magie utilise les Sphères pour définir le possible et l’Arété pour lancer les dés.',
  sections: [
    {
      title: '1. Décrire l’action avant de choisir les dés', page: 388,
      text: 'Dites votre objectif et votre méthode : convaincre, menacer ou tromper une personne ne mobilise pas forcément les mêmes traits. Le conteur choisit le groupement adapté à cette action précise. C’est pourquoi les exemples de jets des aides sont illustratifs : le livre emploie lui aussi des combinaisons selon le contexte. Ce choix fait partie de la règle officielle. Une action courante sans enjeu ne demande pas systématiquement de jet.',
    },
    {
      title: '2. Constituer le groupement de d10', page: 385,
      text: 'Chaque point donne un dé à dix faces. Pour une action ordinaire, additionnez généralement un attribut et une capacité. Dextérité 3 et Furtivité 2 donnent ainsi 5d10 pour se déplacer discrètement. Certains jets emploient un seul trait, comme la Volonté, ou une autre combinaison précisée par leur règle. Le score indique le nombre de dés, pas le résultat à atteindre.',
    },
    {
      title: '3. Difficulté et nombre de réussites : deux notions distinctes', page: 386,
      text: 'La difficulté est le chiffre que chaque dé doit atteindre ou dépasser. La valeur ordinaire par défaut est 6, sauf règle ou décision du conteur. À difficulté 7, les 7, 8, 9 et 10 réussissent. Le nombre de réussites mesure ensuite la qualité ou l’ampleur du résultat. Une action simple demande normalement une réussite ; un ouvrage complexe peut en demander plusieurs. Les circonstances peuvent modifier la difficulté ou retirer des dés : ces deux opérations ne sont pas interchangeables.',
    },
    {
      title: '4. Compter les réussites et les 1', page: 393,
      text: 'Comptez les dés qui atteignent la difficulté, puis retranchez une réussite pour chaque 1. S’il reste des réussites, l’action progresse ou réussit selon son objectif. Si au moins un dé avait réussi avant les annulations, mais que les 1 annulent tout, c’est un échec simple. Un échec critique exige qu’aucun dé n’ait atteint la difficulté et qu’au moins un 1 soit sorti. Aucun dé réussi et aucun 1 : échec simple. Un total annulé ne devient donc pas automatiquement un échec critique.',
    },
    {
      title: '5. Exemple de lecture des dés', page: 393,
      text: 'Exemple pédagogique, avec une difficulté de 6 : [8, 6, 4, 1, 2] donne deux réussites brutes moins un 1, soit une réussite. [8, 4, 3, 1, 2] donne une réussite annulée : échec simple. [5, 4, 3, 1, 2] ne contient aucune réussite brute et contient un 1 : échec critique. Le conteur décrit les conséquences en fonction de l’action, plutôt que d’appliquer la même catastrophe à tous les jets.',
    },
    {
      title: '6. Zéro point, spécialités et Volonté', page: 274,
      text: 'Sans un Talent, on peut généralement tenter l’action avec le seul attribut. Sans une Compétence, la difficulté augmente de 1. Sans la Connaissance requise, on ne peut normalement pas faire le jet. À partir de 4 points dans un attribut ou une capacité, une spécialité applicable permet de compter les 10 comme deux réussites. Dépenser un point de Volonté temporaire peut ajouter une réussite automatique à une action, au maximum une fois par tour de cette manière. Les prérequis particuliers restent applicables.',
    },
    {
      title: '7. Actions simples, opposées, étendues et multiples', page: 388,
      text: 'Une action simple se résout par un jet. En opposition, les deux parties lancent leurs groupements et les réussites de la résistance réduisent celles de l’action. Une action étendue accumule des réussites sur plusieurs jets ; le conteur fixe l’objectif, la durée de chaque jet et le temps disponible. Un échec n’ajoute rien, un échec critique peut anéantir les progrès. Pour plusieurs actions ordinaires dans le même tour, prenez le plus petit des groupements concernés et répartissez ses dés entre les actions. Une règle particulière peut remplacer cette procédure.',
    },
    {
      title: '8. Ce qui distingue la magie d’une capacité', page: 501,
      text: 'Les Sphères décrivent les domaines que votre mage sait percevoir ou transformer, et le rang indique les opérations accessibles. Elles ne constituent pas une liste fermée de sorts. Décrivez l’effet souhaité ; le conteur détermine les Sphères et les rangs nécessaires, ainsi que l’ampleur et les réussites requises. Il faut maîtriser toutes les Sphères d’un effet combiné. Leur simple possession ne garantit ni la réussite ni une portée, une durée ou une puissance illimitée.',
    },
    {
      title: '9. Le focus : pourquoi et comment votre mage agit', page: 566,
      text: 'La magie doit être cohérente avec le paradigme du personnage (ce qu’il croit du monde), sa pratique (sa méthode) et ses instruments (les moyens employés). Décrivez le rituel, la technique, les gestes ou les outils. Une capacité ordinaire peut aider à préparer l’effet, mais elle ne remplace pas le jet d’Arété. Dépasser le besoin d’instruments dépend de l’illumination et du type de mage.',
    },
    {
      title: '10. Magie coïncidente, vulgaire et témoins', page: 501,
      text: 'Un effet coïncident peut passer pour un événement plausible dans la réalité et les circonstances considérées ; un effet vulgaire la contredit de façon manifeste. Le conteur apprécie cette distinction en fonction du contexte et du Consensus, pas seulement de l’explication donnée par le joueur. Une magie vulgaire reste vulgaire sans spectateur ; la présence de témoins dormeurs change sa difficulté et les risques. Les croyances des lieux et les mises en scène crédibles peuvent compter, sans rendre toute magie automatiquement coïncidente.',
    },
    {
      title: '11. Lancer l’Arété, sans ajouter les points de Sphère', page: 501,
      text: 'Lancez un nombre de d10 égal à l’Arété, sans y ajouter attribut, capacité ou Sphère. La difficulté de base est le plus haut rang de Sphère utilisé par l’effet +3 en coïncident, +4 en vulgaire sans témoins, +5 en vulgaire avec témoins. Exemple de calcul : un effet dont le plus haut rang requis est 2 a une difficulté de base de 5, 6 ou 7. Aucune Sphère ne dépasse l’Arété ; une Volonté permanente inférieure limite aussi les dés magiques et les rangs utilisables.',
    },
    {
      title: '12. Modificateurs et exceptions', page: 503,
      text: 'Les outils, le temps de préparation, la distraction et d’autres circonstances peuvent modifier la difficulté magique. Le modificateur net est limité à ±3 ; la difficulté va de 3 à 10. Les dépassements du maximum demandent des réussites supplémentaires. Chaque point de Quintessence dépensé peut réduire la difficulté de 1, au maximum −3, avec la limite de transfert par tour de l’Avatar. Certaines Sphères ont des règles spécifiques : Psyché utilise souvent la Volonté de sa cible, Esprit le Goulet. Consultez leur aide avant d’appliquer le tableau général.',
    },
    {
      title: '13. Réussites : effet, dégâts, durée et cibles', page: 502,
      text: 'Avant le jet, accordez-vous sur le résultat recherché et les réussites nécessaires. Les repères du livre vont d’une réussite pour une opération simple à plusieurs dizaines pour les plus grandes prouesses ; ce sont des repères d’ampleur, pas les rangs des Sphères. Le résultat peut être partiel si les réussites sont insuffisantes. Les résistances, esquives ou contremagies applicables réduisent le résultat. Un effet peut aussi nécessiter un jet de combat pour atteindre sa cible.',
    },
    {
      title: '14. Table de base des dégâts ou de la durée', page: 504,
      text: 'Avec 1 réussite : 0 dégât ou un tour ; 2 : 2 niveaux ou une scène ; 3 : 6 niveaux ou un jour ; 4 : 8 niveaux ou une histoire ; 5 : 10 niveaux ou six mois ; à partir de 6 : réussites × 2 niveaux, ou durée fixée par le conteur. On choisit dégâts ou durée, pas les deux simultanément avec cette table. Les niveaux servent aussi de base aux soins de Vie ou à l’énergie obtenue avec Prime. La nature du dommage et les protections se traitent ensuite. Forces ajoute une réussite aux dégâts, pas une réussite générale à toute opération.',
    },
    {
      title: '15. Répartition des réussites : une option du livre', page: 504,
      text: 'Si le groupe utilise cette règle optionnelle, chaque réussite au-delà du minimum nécessaire peut acheter une cible supplémentaire, 2 niveaux de dégâts de plus ou un palier de durée. Ce mécanisme doit être annoncé comme une option de table ; il ne faut pas le mélanger silencieusement avec la table de base. Les rituels et actions magiques étendues possèdent aussi leurs limites propres.',
    },
    {
      title: '16. Paradoxe : la conséquence de la magie', page: 502,
      text: 'Un effet coïncident réussi ne donne pas de Paradoxe ; un effet vulgaire réussi en donne 1. Sur échec critique, avec R le rang de la plus haute Sphère utilisée : coïncident = R points ; vulgaire sans témoins = 1 + R ; vulgaire avec témoins = 2 + 2R. L’échec critique ruine l’effet et expose à ses conséquences. Le Paradoxe accumulé peut déclencher un contrecoup ; il n’est pas automatiquement dépensé à chaque sort.',
    },
    {
      title: '17. À suivre pendant la partie', page: 330,
      text: 'Gardez séparés les scores permanents et les réserves dépensées. La Volonté temporaire soutient les actions ; la Quintessence fournit de l’énergie et partage sa roue avec le Paradoxe. Les blessures imposent leurs malus aux actions ordinaires, avec les exceptions des jets d’Arété, d’Avatar et d’absorption. Un tour représente environ trois secondes en combat, une scène une séquence de jeu ; une séance n’est pas nécessairement un scénario complet.',
    },
  ],
};

export const CAMPAIGN_BRIEF: RuleEntry = {
  kind: "Système de jeu",
  page: 384,
  text: "Vous jouez un mage, une personne éveillée capable de modifier la réalité. Le conteur décrit le monde et joue les autres personnages. Les mages des joueurs forment une cabale. À votre tour, dites ce que vous voulez obtenir et comment vous vous y prenez. Le conteur vous dit si le résultat est évident ou si vous devez lancer les dés.",
  sections: [
    {
      title: "Lire les points sur la fiche", page: 385,
      text: "Un trait est une caractéristique de votre mage. Son score est le nombre de points remplis sur sa ligne. Un attribut mesure une faculté générale, comme la Dextérité. Une capacité représente ce que vous savez faire, comme conduire ou vous cacher.\n\nPour une capacité, 0 signifie sans entraînement, 1 débutant, 2 entraîné, 3 compétent, 4 expert et 5 maître. Avec 4 ou 5, une spécialité qui s’applique à votre action permet de compter les 10 comme deux réussites.\n\nUn historique décrit un avantage concret comme un allié ou des ressources. Son article précise ce que chaque point vous apporte.",
    },
    {
      title: "Quel jet faire avec une fiche déjà prête ?", page: 385,
      text: "Pour escalader un mur ou chercher une piste, utilisez les traits ordinaires indiqués par le conteur. Un d10 est un dé à dix faces. Le groupement est la poignée de dés à lancer.\n\nLa difficulté est le chiffre à atteindre sur chaque dé. Les réussites sont comptées après le lancer.\n\nAvec zéro point dans un Talent, lancez généralement l’attribut seul. Pour une Compétence inconnue, ajoutez 1 à la difficulté. Une Connaissance requise demande normalement au moins un point.",
    },
    {
      title: "Lire les scores de magie", page: 68,
      text: "Les Sphères indiquent sur quoi vous pouvez agir. Correspondance gouverne les distances et les liens, Entropie les probabilités et le déclin, Esprit les esprits et leurs mondes, Forces les énergies, Matière les substances inertes, Prime l’énergie magique, Psyché les pensées et les émotions, Temps le cours du temps, Vie les organismes vivants.\n\nLes rangs ordinaires vont de 1 (percevoir) à 5 (maîtriser). Les rangs 6 à 10 relèvent de l’option des archimages.\n\nL’Arété mesure votre compréhension de la magie et fournit les dés. Le focus est votre façon de pratiquer : le paradigme est ce que vous croyez, la pratique est votre méthode et les instruments sont ce que vous employez.",
    },
    {
      title: "Avant la première séance", page: 340,
      text: "Convenez du ton, des limites de la table et des règles optionnelles. Choisissez un lieu de départ, un problème qui touche le groupe et une raison pour laquelle les mages agissent ensemble. Chaque joueur précise le concept, la Nature et le focus de son mage. Le focus associe un paradigme, une pratique et au moins sept instruments au départ.",
    },
    {
      title: "Préparer les fiches", page: 252,
      text: "Classez les groupes d’attributs et répartissez 7/5/3 points au-dessus de leur valeur initiale de 1. Répartissez 13/9/5 en capacités, avec 3 maximum avant bonus, puis 7 points d’historiques et 6 points de Sphère dont le premier en affinité. Les valeurs de départ sont Arété 1, Volonté 5, Quintessence égale à l’Avatar et Paradoxe 0. Il reste 15 points de bonus. Aucune Sphère ne dépasse l’Arété.",
    },
    {
      title: "Jet ordinaire", page: 385,
      text: "Le joueur décrit ce qu’il fait. Le conteur choisit généralement Attribut + Capacité et fixe la difficulté, 6 par défaut. Lancez un d10 par point.\n\nChaque dé qui atteint la difficulté donne une réussite. Chaque 1 annule une réussite. Une action simple demande normalement une réussite nette.\n\nSi le total tombe à zéro, c’est un échec simple, sauf si aucun dé n’avait atteint la difficulté et qu’au moins un 1 est sorti. Dans ce cas, c’est un échec critique.",
    },
    {
      title: "Exemple de lecture des dés", page: 393,
      text: "Dextérité 3 et Furtivité 2 donnent 5d10. À difficulté 6, [8, 6, 4, 2, 1] donne deux réussites brutes et une annulation, soit une réussite.\n\nEn opposition, les réussites de l’adversaire réduisent les vôtres. Pour une action étendue, cumulez les réussites jusqu’au seuil fixé par le conteur.",
    },
    {
      title: "Choisir la difficulté", page: 387,
      text: "La difficulté se fixe selon l’obstacle, pas selon le personnage. Repères : 3 routinier, 4 facile, 5 simple, 6 moyen (le cas par défaut), 7 ardu, 8 difficile, 9 extrêmement difficile. Une difficulté 10 reste exceptionnelle. Plus elle monte, plus un échec critique devient probable : n’allez pas au-delà de 9 sans bonne raison.\n\nPour une tâche plus ambitieuse, augmentez plutôt le nombre de réussites demandées que la difficulté.",
    },
    {
      title: "Ce que valent les réussites", page: 387,
      text: "Une fois les dés lus, le nombre de réussites nettes donne la qualité du résultat : 1 réussite, un résultat tout juste suffisant ; 2, un résultat correct ; 3, une réussite complète ; 4, un résultat remarquable ; 5 ou plus, un résultat éclatant. Le conteur décrit la scène en conséquence.",
    },
    {
      title: "Jets courants à la table", page: 385,
      text: "Ces associations sont des repères pour aller vite ; le conteur peut toujours en choisir une autre selon la façon dont vous agissez.\n\nRemarquer un détail : Perception + Vigilance. Réagir à une surprise : Astuce + Vigilance. Fouiller un lieu ou un dossier : Intelligence + Investigation. Se souvenir d’un savoir : Intelligence + la Connaissance concernée (Occultisme, Cosmologie, Érudition…). Se faufiler sans bruit : Dextérité + Furtivité. Grimper, courir, sauter : Force ou Dextérité + Athlétisme. Convaincre un groupe : Charisme + Expression. Mentir : Manipulation + Subterfuge. Intimider : Force ou Manipulation + Intimidation. Lire les émotions d’autrui : Perception + Empathie. Tenir bon face à la peur ou à une contrainte : Volonté seule.",
    },
    {
      title: "Plusieurs actions dans le même tour", page: 388,
      text: "Pour faire plusieurs choses en un tour, annoncez-les toutes. Prenez le plus petit des groupements concernés et répartissez ses dés entre les actions. Une défense (esquive, blocage, parade) compte comme une action si vous l’ajoutez à votre tour.",
    },
    {
      title: "Jet de magie", page: 501,
      text: "Décrivez l’effet et les instruments employés. Identifiez les Sphères et leurs rangs nécessaires, puis lancez l’Arété, limitée par la Volonté permanente si celle-ci est plus basse.\n\nPrenez le rang de Sphère le plus élevé utilisé et ajoutez +3 en coïncident, +4 en vulgaire sans témoin dormeur ou +5 en vulgaire avec témoins dormeurs.\n\nDemandez au conteur les réussites nécessaires et appliquez les règles propres à l’effet, comme le Goulet pour certains jets d’Esprit.",
    },
    {
      title: "Exemple de jeu · sentir une présence vivante", page: 523,
      text: "Une porte est fermée. Vous voulez savoir si quelqu’un est vivant juste derrière. Votre mage a Vie 1, Arété 3 et Volonté permanente 5. Vous décrivez comment il écoute les battements du vivant avec son instrument. Le conteur juge l’effet coïncident, c’est-à-dire plausible dans ces circonstances, et demande une réussite.\n\nVie 1 autorise cette perception. Arété 3 donne trois dés. La difficulté vaut 1 + 3, soit 4. Avec 8, 5 et 1, deux dés atteignent 4 et le 1 annule une réussite. Il en reste une : le conteur vous révèle la présence vivante.\n\nUn effet visiblement impossible est vulgaire. Un témoin dormeur est une personne non éveillée qui assiste à la magie.",
    },
    {
      title: "Volonté, Quintessence et Paradoxe", page: 330,
      text: "La Volonté mesure votre détermination. Son score permanent sert aux jets et sa réserve temporaire diminue quand vous dépensez des points. La Quintessence est l’énergie magique disponible. Le Paradoxe mesure la réaction de la réalité à vos effets.\n\nDépenser 1 point de Volonté temporaire peut ajouter une réussite automatique, au plus une fois par tour de cette manière. La Quintessence peut réduire la difficulté magique de −1 par point, jusqu’à −3 et dans la limite de l’Avatar.\n\nUn effet vulgaire réussi donne 1 point de Paradoxe. Sur échec critique, avec R le rang le plus élevé utilisé, le gain vaut R en coïncident, 1 + R en vulgaire sans témoins, 2 + 2R avec témoins.",
    },
    {
      title: "Regagner la Volonté", page: 331,
      text: "À la fin d’un scénario qui se termine bien, chaque personnage récupère toute la Volonté dépensée pendant l’aventure ; si l’histoire a mal tourné, le conteur peut limiter ce retour à la moitié. En cours de route : 1 ou 2 points pour un exploit, 1 ou 2 points quand le mage agit selon sa Nature (en jeu, jamais hors jeu), et 1 point après une vraie nuit de repos, une fois par jour.",
    },
    {
      title: "Regagner la Quintessence", page: 332,
      text: "L’Avatar absorbe la Quintessence quand le mage médite dans un Node. Le Tass (Quintessence matérialisée) et certains Prodiges servent aussi de réserve. Pour absorber davantage que ce que permet l’Avatar, il faut la Sphère de Prime.",
    },
    {
      title: "Contremagie", page: 545,
      text: "Seul un Éveillé peut contrer un effet magique qui le vise. C’est une action totale : elle remplace votre prochaine action et n’est plus possible si vous avez déjà agi ce tour-ci. Comme pour une esquive, chaque réussite du jet de contremagie retire une réussite au jet d’Arété adverse. Les variantes du groupement et de la difficulté sont détaillées p. 545-547.",
    },
    {
      title: "Contrecoup du Paradoxe", page: 549,
      text: "Quand un mage accumule beaucoup de Paradoxe d’un coup, généralement 5 points ou plus, le conteur peut demander un jet de contrecoup. Il lance autant de dés que la roue porte de points de Paradoxe, difficulté 6. Chaque réussite libère 1 point, qui disparaît de la roue ; le Paradoxe permanent, lui, reste. La libération se manifeste par un contrecoup dont la forme et la gravité dépendent du conteur : douleur, phénomène étrange, défaut tenace ou pire.",
    },
    {
      title: "Combat pas à pas", page: 399,
      text: "1. Initiative : chacun lance 1d10 et ajoute Dextérité + Astuce. Le meilleur total joue d’abord, puis on descend. Un tour dure environ trois secondes.\n\n2. Attaque : à mains nues, Dextérité + Bagarre ; avec une arme de contact, Dextérité + Mêlée ; à distance, Dextérité + Armes à feu (ou Armes à énergie). La difficulté et les dégâts dépendent de la manœuvre et de l’arme : voir les tableaux de combat p. 418 et suivantes. Une attaque magique passe par l’Arété, et par un jet de combat s’il faut toucher la cible.\n\n3. Dégâts : lancez le groupement de dégâts de l’arme (au contact, il part de la Force), difficulté 6. Chaque réussite d’attaque au-delà de la première ajoute un dé de dégâts. Chaque réussite de dégâts inflige 1 niveau de santé.",
    },
    {
      title: "Se défendre", page: 411,
      text: "Esquiver : Dextérité + Athlétisme ; difficulté 5 contre un coup au contact, jusqu’à 9 ou 10 contre une balle tirée à bout portant. Bloquer à mains nues : Dextérité + Bagarre, difficulté 6 à 8 selon ce qui arrive. Parer avec une arme : Dextérité + Mêlée. Chaque réussite défensive retire une réussite à l’attaquant ; il faut en obtenir au moins autant que lui pour éviter complètement le coup. Les réussites retirées réduisent aussi les dés de dégâts bonus.",
    },
    {
      title: "Types de dégâts et absorption", page: 406,
      text: "Contondants (/) : coups de poing, chutes légères, matraques. Létaux (X) : lames, balles, chutes graves, électricité, poisons. Aggravés (*) : les plus terribles, dont le feu ; ils guérissent très mal.\n\nAvant de cocher les cases, la cible tente d’absorber : Vigueur, difficulté 6, chaque réussite annule 1 niveau, contre les dégâts contondants. Un humain, mage compris, ne peut normalement pas absorber les dégâts létaux ou aggravés, sauf par la magie, une armure ou la règle optionnelle des dégâts cinématiques (p. 412).",
    },
    {
      title: "Santé et malus", page: 406,
      text: "Sept cases, de la plus légère à la plus grave : Contusion (aucun malus), Blessure légère (−1), Blessure moyenne (−1, déplacement réduit de moitié), Blessure grave (−2, plus de course), Handicap (−2), Infirmité (−5), Invalidité (plus aucune action). Le malus retire des dés aux actions ordinaires, mais pas aux jets d’Arété, d’Avatar ni d’absorption.",
    },
    {
      title: "Guérir naturellement", page: 407,
      text: "Les temps se cumulent case par case. Dégâts contondants : une heure pour chaque case de Contusion à Blessure grave, trois heures pour Handicap, six heures pour Infirmité, douze heures pour Invalidité. Dégâts létaux et aggravés : un jour (Contusion), trois jours (légère), une semaine (moyenne), un mois (grave), deux mois (Handicap), trois mois (Infirmité), cinq mois (Invalidité). La médecine et la Sphère de Vie raccourcissent ces délais.",
    },
    {
      title: "Action, blessures et fin de séance", page: 399,
      text: "En combat, l’initiative est 1d10 + Dextérité + Astuce. Résolvez l’attaque, la défense, les dégâts et l’absorption selon la manœuvre. Notez la gravité des blessures et le malus du niveau atteint.\n\nEn fin de séance, attribuez les XP et notez les conséquences. Distinguez la fin d’une séance de la fin d’un scénario, qui intervient dans la récupération de Volonté.",
    },
    {
      title: "Dépenser l’expérience", page: 336,
      text: "Coûts en XP pour monter d’un point : attribut, niveau actuel × 4 ; capacité, niveau actuel × 2 ; nouvelle capacité, 3 ; historique, niveau actuel × 3 (avec l’accord du conteur) ; Volonté, niveau actuel × 1 ; Arété, niveau actuel × 8 ; Sphère d’affinité, niveau actuel × 7 ; autre Sphère, niveau actuel × 8 ; nouvelle Sphère, 10. Une Sphère ne peut jamais dépasser l’Arété. La fiche calcule ces coûts et les déduit en mode campagne.",
    },
  ],
};
