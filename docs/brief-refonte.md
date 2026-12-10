# Brief de refonte — Atlas de l'Umbra

Brief `/impeccable shape` (2026-12-10), à confirmer. Les faits produit sont dans [PRODUCT.md](../PRODUCT.md). Aucun code ni contrat de direction n'est écrit à ce stade.

## 1. Mission et public

- **MJ** : prépare la chronique, révèle royaumes, documents, codex et PNJ en séance, suit les PJ.
- **Joueurs débutants** : découvrent Mage pas à pas, consultent fiche, carte, documents et notes, ajoutent ce qu'ils apprennent.
- **Scène physique** : le soir, lumière basse, une tablette posée au milieu de la table et des téléphones en main ; ou chacun chez soi sur PC, lors des séances à distance. Cette scène justifie un fond sombre : ce n'est pas un choix par défaut.

## 2. Ce que le site doit prouver

Le cosmos se révèle. Au premier lancement, un joueur voit la Terre seule dans le noir, et comprend qu'il reste tout un univers à découvrir. Chaque découverte (royaume, document, entrée du codex) est un moment visible par toute la table.

## 3. Direction retenue (fixée par l'utilisateur)

`seed: none (pinned)`. Mots de l'utilisateur : « cosmos des sphères », « dans l'univers de mage avec des runes », « faut mixer les deux ».

- **Monde** : un cosmos arcanique. Le cosmos des Sphères fournit la lumière, la couleur et l'espace ; les runes fournissent l'écriture, les signes et la matière gravée.
- **Couleur** : stratégie *Full palette*. Les neuf Sphères sont neuf rôles de couleur nommés (Correspondance, Entropie, Esprit, Forces, Matière, Prime, Psyché, Temps, Vie), et chacune colore des régions entières (champ de nébuleuse d'un royaume, bandeau d'une section de fiche), pas de simples accents. Le fond est une encre nuit teintée (violet-indigo profond), jamais du noir pur.
- **Garde-fou** : la combinaison « fond quasi noir + un accent néon + bords lumineux » est le cliché des interfaces générées par IA. On l'évite : plusieurs couleurs de Sphère qui portent des surfaces, des runes en trait gravé plutôt qu'en halo, et de la lumière seulement là où quelque chose se révèle.
- **Runes** : jeu de glyphes dessiné pour le projet (SVG en traits) : une rune par Sphère, par faction et par type d'élément, plus des sigils d'état (verrouillé, découvert, secret MJ, apport d'un joueur). Elles remplacent tous les emoji. Aucun logo ni symbole officiel de l'éditeur.
- **Typographie** : une police d'affichage tirée des livres hermétiques imprimés (piste : les fontes Fell, type IM Fell), une police de texte et d'interface humaniste très lisible en petite taille et sur téléphone, et des chiffres tabulaires pour les fiches. Les choix définitifs se font à la construction. Exclus : Cinzel, Cormorant et les polices de « fantasy » génériques.
- **Origine des contenus** : ce qu'écrit le MJ est à l'encre de la couleur maîtresse ; chaque joueur a sa couleur et son sigil, et ses ajouts portent la marque de leur auteur.

## 4. Surfaces, modes Impeccable et patterns de page

| Surface | Mode | Pattern | Rôle de l'univers visuel |
|---|---|---|---|
| Atlas 3D | Experience | Hors catalogue, scène 3D (validé avec l'utilisateur) | Porte toute la page |
| Mode table (plein écran) | Experience | Hors catalogue, plein écran | Porte toute la page |
| Carte d'un lieu | Operate | Hors catalogue, canevas de carte (validé) | Typo, palette, une signature |
| Fiche de personnage | Operate, mise en vitrine | 2 · Détail avec édition en place | Signature : la roue des Sphères |
| Personnages (PJ, antagonistes) | Operate | 1 · Liste | Typo, palette |
| Tableau de bord MJ | Operate | 4 · Tableau de bord | Typo, palette |
| Carnet de campagne | Read | 8 · Volet partagé (séances / lecture-édition) | Typo, palette |
| Codex | Read | 8 · Volet partagé (entrées / lecture) | Signature : rune scellée puis révélée |
| Documents | Read | 1 · Liste en galerie, plus 2 · Détail en visionneuse | Signature : sceau de provenance |
| PNJ et factions | Operate | 1 · Liste, plus 2 · Détail | Typo, palette |
| Chronologie | Read | 10 · Flux chronologique (par saison) | Typo, palette |
| Inventaire et Merveilles | Operate | 1 · Liste | Typo, palette |
| Édition des royaumes (MJ) | Operate | 8 · Volet partagé (arbre / éditeur) | Typo, palette |
| Connexion | Operate | 3 · Formulaire (auth) | Typo, palette |

**Navigation commune** : Atlas · Lieux · Personnages · Chronique (carnet, chronologie, codex, documents) · MJ (visible du seul MJ). Sur PC, un rail latéral avec des runes et des libellés ; sur téléphone, une barre en bas de 5 entrées ; le mode table masque toute l'interface.

## 5. Moments signature

- **Révélation d'un royaume** (Atlas) : sa rune se trace trait par trait dans le noir, son orbite s'embrase dans la couleur de sa Sphère, puis la caméra plonge vers lui. C'est le même rituel quand le MJ débloque en direct et quand un joueur entre un code.
- **Plongée de niveau en niveau** : cliquer un royaume fait voler la caméra jusqu'à lui ; ses sous-royaumes apparaissent comme un système à part entière, et un fil d'Ariane permet de remonter.
- **Roue des Sphères** (fiche) : les neuf Sphères disposées en astrolabe autour de l'Arête ; chaque point est un éclat de lumière dans le cercle runique de sa Sphère, et le cadran Quintessence / Paradoxe en occupe le centre.
- **Sceau d'un document** : un document révélé arrive scellé du sigil de sa provenance, puis s'ouvre comme un objet.

## 6. Contenus et volumes réalistes

- Royaumes : 41 au départ, sans doute plus de 100 à terme, sur 4 ou 5 niveaux de profondeur.
- Joueurs : 3 à 5 ; antagonistes et PNJ : de quelques-uns à une centaine.
- Saisons : de 1 à plusieurs, chacune avec 10 à 30 séances.
- Documents : de 0 à quelques centaines (images compressées, ~1 Mio maximum par document).
- **États à couvrir partout** : vide (début de campagne), verrouillé ou non découvert, secret MJ, apport d'un joueur, chargement, hors ligne ou synchro perdue, erreur, contenu trop long.

## 7. Contraintes et décisions ouvertes

- Firebase sans accès à la console : les secrets ne sont que masqués, et les nouvelles données réutilisent des chemins déjà autorisés. Il faut décider avant la mise en ligne : accès à la console, ou nouveau projet Firebase.
- Les 4 pages refaites sortent ensemble, via une PR.
- Respect de `prefers-reduced-motion` : les révélations se font alors en simple fondu.
- Contrainte de performance de la 3D sur tablette et téléphone : ne charger que le niveau affiché.
- **Hors périmètre** : lanceur de dés, ambiance sonore, recherche globale (non retenus).
- **Anti-objectifs** : parchemin et fantasy générique, néon cyberpunk, interface de MMO chargée, reprise des symboles officiels de l'éditeur.
