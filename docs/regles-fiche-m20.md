# Spécification de la fiche — règles Mage 20e anniversaire

Source : *Mage : l'Ascension, édition 20e anniversaire* (VF), chapitre VI (p. 245-339), santé p. 406, Quintessence/Paradoxe p. 331-333, focus p. 566-602, atouts et handicaps p. 646-655. Le PDF reste local (`docs/*.pdf` est ignoré par git) : ce document résume les règles **avec mes propres mots** et renvoie aux pages, il ne recopie pas le livre.

## 1. Écarts entre la fiche actuelle et le livre

| # | Gravité | Fiche actuelle (`atlas_fiches.html`) | Règle M20 | Correction |
|---|---|---|---|---|
| R1 | Bug | Volonté initiale à 1 | Volonté de départ 5 (p. 253, 257) | Initialiser à 5 |
| R2 | Bug | Quintessence initiale à 0 | Quintessence de départ = valeur de l'historique Avatar (p. 257) | Calculer depuis Avatar |
| R3 | Bug | « Arété » a une piste de points dépensés (`areteSpent`) | L'Arété n'a pas de réserve temporaire ; seule la Volonté en a une | Supprimer la piste d'Arété |
| R4 | Manque | Sphères plafonnées à 5 quel que soit le reste | Aucune Sphère ne peut dépasser l'Arété (création comme progression, p. 257) | Bloquer au-dessus de l'Arété, avec explication |
| R5 | Manque | Mode création = décompte indicatif, tout est libre | Règles strictes : 7/5/3, 13/9/5, 3 max par capacité avant bonus, 7 historiques, 6 Sphères dont la 1re en affinité, Arété ≤ 3, 15 points de bonus avec barème | Assistant de création qui valide chaque étape (§ 2) |
| R6 | Manque | Aucun suivi des points de bonus | Barème des bonus (§ 2.6) | Compteur des 15 bonus, plus les handicaps (7 max) |
| R7 | Manque | Sphère d'affinité libre | L'affinité doit faire partie de la liste de la secte (p. 251-252), une seule par personnage | Liste filtrée selon la secte choisie |
| R8 | Manque | Historique Avatar non obligatoire | Avatar ≥ 1 obligatoire (p. 254) | Validation |
| R9 | Manque | Pas de capacités secondaires | Trois listes de capacités secondaires (p. 289-300) | Les ajouter, repliées par défaut |
| R10 | Manque | Santé en simples cases | Trois types de dégâts : contondant `/`, létal `X`, aggravé `*` (p. 406) | Chaque case porte un type ; malus de dés affiché |
| R11 | Manque | Pas de Paradoxe permanent | Le Paradoxe permanent occupe la roue et ne s'efface pas (p. 332) | Cases « gravées » sur la roue |
| R12 | Manque | Focus en texte libre | Focus = un paradigme + une pratique + au moins 7 instruments (p. 256) | Champs structurés et compteur d'instruments |
| R13 | Manque | Historiques à coût identique | Certains historiques coûtent le double (`$` : Amélioration, Sanctum/Laboratoire, Totem ; p. 252-253) | Barème par historique |
| R14 | Manque | Pas d'atouts ni de handicaps structurés | Règle optionnelle, p. 646-655 ; handicaps : 7 points de bonus maximum | Section dédiée, avec activation par le MJ |
| R15 | Détail | Plusieurs points d'XP achetés d'un coup | On n'augmente un trait que d'un point à la fois (p. 336) | Un achat = un point ; enchaîner reste possible |
| R16 | Détail | XP = un seul nombre | Gains par séance et par scénario selon des catégories (§ 4) | Jauge d'XP avec journal |
| R17 | Détail | Le code appelle la roue « Résonance » | La Résonance est un trait optionnel distinct (p. 256, 333) | Renommer en interne ; Résonance optionnelle à part |

Ce qui est **déjà juste** : les listes d'attributs et de capacités principales, les neuf Sphères, les sept niveaux de santé et leurs malus, la roue commune Quintessence/Paradoxe de 20 cases, le barème XP (attribut ×4, capacité 3 puis ×2, Sphère 10 puis ×7 en affinité et ×8 sinon, Arété ×8, Volonté ×1, historique ×3), et le remboursement quand on baisse un trait.

## 2. Création de personnage (assistant en 5 étapes)

Le mode création devient un **assistant** : chaque étape affiche son budget, ce qui reste et les règles qui bloquent. Le MJ peut toujours forcer une valeur, et l'écart est alors signalé.

1. **Concept et identité** : nom, concept, affiliation (Traditions, Union Technocratique, Disparates), secte, Essence (Dynamique, Motivale, Primordiale, Questive), Nature et Attitude (liste des archétypes p. 267-273), motivation.
2. **Attributs** : chacun commence à 1. On classe Physique, Social et Mental, puis on répartit 7, 5 et 3 points. Maximum 5.
3. **Capacités** : on classe Talents, Compétences et Connaissances, puis on répartit 13, 9 et 5 points. Chaque capacité part de 0, avec **3 maximum** avant les points de bonus. Les capacités secondaires puisent dans les mêmes budgets.
4. **Avantages** : 7 points d'historiques, dont **Avatar ≥ 1** obligatoire ; certains historiques sont réservés à la Technocratie ou aux chamanes. Le focus (paradigme, pratique, 7 instruments ou plus) est gratuit.
5. **Touches finales** : 6 points de Sphères, dont le **1er** dans une Sphère d'affinité de la secte, et aucune Sphère au-dessus de l'Arété. Arété 1, Volonté 5, Quintessence égale à l'Avatar, Paradoxe 0. Puis les **15 points de bonus**.

### 2.6 Barème des points de bonus (p. 253)

| Trait | Coût |
|---|---|
| Attribut | 5 par point |
| Capacité | 2 par point (peut dépasser 3) |
| Historique | 1 par point (2 pour les historiques `$`) |
| Sphère | 7 par point |
| Arété | 4 par point, **3 maximum** à la création |
| Volonté | 1 par point |
| Quintessence | 1 pour 4 points |
| Atout | son coût |
| Handicap | rapporte sa valeur, **7 au maximum** |

L'assistant affiche un **budget de bonus** qui se vide à mesure qu'on dépense. La fiche passe en « Campagne » seulement quand tout est cohérent, ou sur décision du MJ.

### Options de la table

Sans secte, l’affinité se choisit parmi les neuf Sphères. Choisir une secte filtre les possibilités. Le MJ peut changer l’affinité en campagne.

Dans **Identité**, le joueur peut modifier ses atouts et handicaps à la création. Le MJ peut réserver cette modification au MJ ou l’autoriser aussi en campagne. Les handicaps génétiques liés aux Améliorations ne rapportent aucun bonus. Les effets en jeu sont des rappels à appliquer à la table.

### Budget des PNJ

Le MJ peut fixer un budget propre à chaque PNJ à partir de cinq repères maison. Figurant propose 40 XP, Initié 100, Vétéran 250, Élite 450 et Légende 750. Le mode Libre retire la limite. Changer de classe conserve les rangs et signale tout dépassement.

Les dépenses cumulent les coûts de chaque rang depuis 1 en attributs et en Arété, 5 en Volonté et 0 en capacités, historiques et Sphères. Le premier point d’historique coûte 3 XP, ou 6 à coût double. L’affinité modifie le calcul des Sphères. Baisser un rang restitue les XP correspondants. Les réserves, les atouts et les handicaps restent hors de ce budget.

## 3. Pendant la campagne

- **Volonté** : une valeur permanente (10 maximum) et une réserve temporaire qu'on dépense et qu'on récupère. L'interface aide à la récupération : agir selon sa Nature, fin d'un scénario réussi, historique Destinée (p. 330-331).
- **Roue Quintessence / Paradoxe** (20 cases) : la Quintessence avance dans un sens, le Paradoxe dans l'autre, et les deux partagent la même roue. Les cases de Paradoxe permanent sont gravées. On rappelle qu'on ne dépense pas plus de 3 points de Quintessence par jet (−1 de difficulté chacun) et qu'à 20 points de Paradoxe accumulés, un contrecoup grave menace (p. 331-333).
- **Santé** : Contusion (0), Blessure légère (−1), Blessure moyenne (−1), Blessure grave (−2), Handicap (−2), Infirmité (−5), Invalidité. Chaque case porte un type de dégâts, et le malus courant s'affiche à côté de la réserve de dés (il ne s'applique pas aux jets d'Avatar, d'absorption ni d'Arété).
- **Sphères** : bloquées au-dessus de l'Arété, avec la raison affichée.

## 4. Jauge d'XP

- **Barème d'achat** (p. 253, 336), un point à la fois :
  - nouvelle capacité 3, puis niveau actuel ×2 ;
  - attribut niveau actuel ×4 ;
  - nouvelle Sphère 10, puis ×7 pour la Sphère d'affinité et ×8 pour les autres ;
  - Arété ×8, Volonté ×1 ;
  - historique ×3 (×6 pour les `$`), seulement si le MJ l'autorise (option du conteur).
- **Gains** (p. 335-336), saisis par le MJ :
  - en fin de séance (« chapitre ») : Automatique, Courbe d'apprentissage, Focus, Héroïsme (1 point chacun) ;
  - en fin de scénario : Réussite, Danger, Sagesse, Drame (1 point chacun) ;
  - montant libre en plus, avec un motif.
- **Affichage** : une jauge **gagné / dépensé / disponible**. Le journal relie chaque gain à sa séance du carnet et chaque dépense au trait acheté. Chaque achat demande une justification narrative en une ligne, car le livre exige de justifier les améliorations en jeu (p. 336).
- **Vue MJ** : distribution en un geste par catégorie, pour tous les PJ ou pour certains.

## 5. Wiki des règles dans la fiche

Un clic (ou un appui long sur tablette) sur **n'importe quel trait** ouvre sa fiche de wiki : une définition courte, ce que représentent 1 à 5 points, les usages courants, le coût XP au niveau suivant, et la **référence de page M20**.

**Droits d'auteur** : les descriptions sont **rédigées pour le projet** (2 à 4 phrases originales par trait) à partir de ma lecture du livre, avec le renvoi de page. Je ne recopie pas le texte du livre : le site est public sur GitHub Pages et le PDF est une copie personnelle filigranée. Les noms de traits, les listes et les chiffres de règles sont de simples faits de jeu, et ils sont repris tels quels.

**Périmètre du wiki** : attributs, capacités principales et secondaires, historiques, Sphères (avec ce que permet chaque niveau), Arété, Volonté, Quintessence, Paradoxe, santé et types de dégâts, Essences, archétypes, sectes et leurs Sphères d'affinité, atouts et handicaps.

Ces entrées sont aussi la base du **codex** : le MJ choisit lesquelles sont visibles des joueurs dès le départ (les règles), tandis que les entrées de lore sur l'univers se révèlent au fil des découvertes.

## 6. Listes de référence (faits de jeu)

- **Essences** : Dynamique, Motivale, Primordiale, Questive.
- **Archétypes** : Activiste, Bienfaiteur, Bouffon, Gamin, Hacker, Hédoniste, Idéaliste, Innovateur, Machine, Martyr, Monstre, Pernicieux, Prophète, Redresseur de torts, Savant fou, Solitaire, Survivant, Traditionaliste, Visionnaire, Voyou.
- **Talents secondaires** : Animaux, Aplomb, Do, Fouilles, Haut rituel, Picoler, Rêve éveillé, Séduction, Vol (optionnel : Amateur).
- **Compétences secondaires** : Acrobaties, Armes à énergie, Biotechnologie, Équitation, Hypertechnologie, Réacteur dorsal, Tir à l'arc, Torture (optionnel : Professionnel).
- **Connaissances secondaires** : Connaissance locale, Cryptographie, Cultures étrangères, Démolition, Finance, Folklore/Données DR, Médias, Pharmacopée/Poisons, Systèmes de pensée (optionnel : Expert).
- **Historiques** : Accréditations, Alliés, Amélioration `$`, Arcane/Voile, Armes secrètes (Technocratie), Avatar/Génie, Bénédiction, Bibliothèque, Contacts, Culte, Destinée, Espions, Familier/Compagnon, Fausse identité, Fondation/Canevas, Forteresse mentale, Influence, Légende, Mentor, Merveille, Node, Parrain, Rang, Renforts, Renommée, Réquisitions (Technocratie), Ressources, Rêve/Hyperassimilation, Sanctum/Laboratoire `$`, Servants, Statut, Totem `$` (chamanes), Vies antérieures.
- **Sphères d'affinité par secte** (p. 251-252) :
  - Traditions : Adeptes du Virtuel (Correspondance/Données, Forces), Fraternité Akashite (Psyché, Vie), Chœur Céleste (Prime, Forces, Esprit), Culte de l'Extase (Temps, Vie, Psyché), Euthanatos (Entropie, Vie, Esprit), Ordre d'Hermès (Forces), Parlesonges (Esprit, Forces, Vie, Matière), Fils de l'Éther (Matière, Forces, Prime), Verbenae (Vie, Forces).
  - Union Technocratique : Ingénieurs du Vide (Science dimensionnelle, Correspondance, Forces), Itération X (Forces, Matière, Temps), Nouvel Ordre Mondial (Psyché, Correspondance/Données), Progéniteurs (Vie, Prime), Syndicat (Entropie, Psyché, Utilité primale).
  - Disparates : Ahl-i-Batin (Correspondance, Psyché ; jamais Entropie), Bata'a (Vie, Esprit), Enfants du Savoir (Forces, Matière, Prime, Entropie), Excavés (toutes), Kopa Loei (toutes), Ngoma (Vie, Psyché, Prime, Esprit), Orphelins (toutes), Sœurs d'Hippolyte (Vie, Psyché), Taftâni (Forces, Matière, Prime, Esprit), Templiers (Forces, Vie, Psyché, Prime), Wu Lung (Esprit, Forces, Matière, Vie).
