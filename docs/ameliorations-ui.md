# Améliorations d'interface à faire

Liste vivante des finitions d'interface repérées mais pas encore faites.
On coche quand c'est livré, on ajoute dès qu'on remarque quelque chose.
Priorité : **P1** gêne l'usage · **P2** se remarque · **P3** finition.

## Fiche et notes

- [x] **P1 — Lecture des notes par défaut.** Ouvrir les notes du personnage, des lieux, de la chronique et de la table en lecture. « Modifier » active la saisie et « Terminer » rétablit la lecture.
- [x] **P1 — Roue des Sphères.** Afficher les cinq rangs au survol, au clavier et au toucher. Distinguer les deux réserves et les cases permanentes.
- [x] **Chronique.** Adapter le formulaire de création et les informations à chaque type de fiche. Relier documents et événements à une séance.
- [x] **Glisser-déposer.** Réordonner les blocs en mode édition. Le MJ peut organiser les séances et événements dans la chronologie.
- [x] **Personnages.** Présenter les fiches joueurs en premier, puis les PNJ du MJ regroupés, filtrables et archivables.
- [x] **Atouts et handicaps** dans Identité, avec modèles M20, saisie libre, accès réglable par le MJ, budget de création et rappel en séance.
- [x] **Puissance des PNJ** avec filtre par classe et budget ajustable. Les fiches existantes restent en mode Libre tant que le MJ ne choisit pas de classe.
- [x] **Suppression des PNJ** après confirmation du nom. Le récit de la Chronique reste disponible.
- [x] **Affinité sans secte** parmi les neuf Sphères. Choisir ensuite une secte conserve l’affinité si elle est compatible.
- [x] **Expérience.** Accorder des XP à un joueur ou à toute la table en une transaction, depuis une fiche ou le tableau de bord MJ.
- [x] **Atlas.** Stabiliser le survol de la Terre, dégager la vue pendant la lecture et adoucir les effets de lumière.

## Mouvement et transitions

- [ ] **P2 — Passage Atlas → carte.** Aujourd'hui la carte apparaît d'un coup. Faire grandir la vignette cliquée de la fiche du royaume jusqu'à la carte (View Transitions API, repli en fondu simple).
- [ ] **P2 — Retour carte → Atlas.** Le chemin inverse : la carte se replie dans sa vignette, la fiche du royaume est déjà ouverte.
- [x] **P2 — Zoom et déplacement adoucis.** La molette, les boutons et le recentrage animent la vue sur 180 ms. Le glisser et le pincement suivent le geste directement.
- [ ] **P2 — Inertie au glisser.** Lâcher la carte en mouvement la laisse glisser un peu, puis s'arrêter (décélération exponentielle, coupée par `prefers-reduced-motion`).
- [ ] **P3 — Pose d'un modèle 3D.** Le modèle tombe de quelques pixels et se pose avec un léger rebond d'échelle (≤ 200 ms). Même chose, en sens inverse, à la suppression.
- [ ] **P3 — Pose d'un point ou d'un texte.** Petit fondu + translation de 4 px au lieu d'une apparition sèche.
- [ ] **P3 — Fiche d'un élément.** Le panneau de détail remplace la page du lieu sans transition ; faire un glissement horizontal court entre les deux vues du carnet.
- [ ] **P3 — Brouillard.** Le dévoilement est instantané. Faire « fondre » la brume sur le tracé (masque animé en opacité, ~300 ms).
- [ ] **P3 — Survol des vignettes de modèles.** Faire tourner lentement l'aperçu du modèle survolé (ou passer en mini-vue 3D) au lieu d'une image fixe.
- [ ] **P3 — Ouverture des panneaux d'outils.** Uniformiser les durées et courbes de toutes les apparitions (rail, palette, dialogues, fiche du royaume) dans des jetons `--dur-1/2/3` documentés dans DESIGN.md.

## Carte des lieux

- [x] **P1 — Aperçu avant pose.** En mode modèle, montrer le modèle choisi en transparence sous le curseur avant de cliquer (rotation et taille visibles).
- [ ] **P2 — Rotation et taille directement sur la carte.** Poignées autour du modèle sélectionné (rotation au cercle, taille au coin), en plus des boutons de la fiche.
- [x] **P2 — Recherche dans la palette.** Champ de filtre au-dessus des familles quand la liste dépasse ~100 modèles.
- [ ] **P2 — Sélection multiple.** Cadre de sélection pour déplacer ou cacher plusieurs éléments à la fois (utile pour préparer une scène).
- [x] **P2 — Mini-carte.** Petit aperçu de la carte entière avec le cadre de la vue, en zoom fort.
- [ ] **P2 — Lisibilité des modèles dézoomés.** En dessous d'une certaine échelle, remplacer les modèles par une pastille d'icône pour garder la carte lisible.
- [ ] **P3 — Ombres portées réelles** des modèles sur la carte (une seule lumière, ombre douce), si le coût reste faible.
- [ ] **P3 — Retour visuel de l'annulation.** Faire clignoter brièvement l'élément restauré ou retiré par Ctrl+Z.
- [ ] **P3 — Curseurs dédiés** par outil (pinceau de brume, gomme, crayon) dessinés dans le style gravure.
- [ ] **P3 — Mobile : palette en tiroir.** Sur téléphone, la palette pourrait monter en tiroir depuis le bas avec une poignée, plutôt qu'au-dessus du rail.

## Modèles 3D comme points d'intérêt

Un modèle posé (bâtiment, crypte, arche, satellite…) n'est pas un décor : c'est un lieu où l'on peut entrer.

Fait :
- [x] **P1 — Nom, notes, étiquettes** propres à chaque modèle (« Taverne du Pendu » plutôt que « Immeuble de briques »).
- [x] **P1 — Destination** : un modèle peut mener vers une autre carte (l'intérieur du bâtiment, le quartier voisin) ou vers un royaume de l'Atlas.
- [x] **P1 — Passage retour** créé automatiquement sur la carte d'arrivée, pour pouvoir revenir.
- [x] **P1 — Traverser** : double-clic sur le modèle, ou bouton dans sa fiche ; la carte d'arrivée s'ouvre centrée sur le passage retour.
- [x] **P1 — Dans le carnet** : les modèles figurent dans la liste des points (avec leur vignette), cherchables par nom ou étiquette, et peuvent être mis en favori.
- [x] **P2 — Nom sur la carte** quand on zoome ou qu'on le sélectionne, avec une marque discrète s'il mène ailleurs.

À faire :
- [ ] **P2 — Animation de passage** : zoom sur le modèle puis fondu vers la carte d'arrivée, au lieu d'un changement sec.
- [ ] **P2 — Survol** : léger soulèvement du modèle et son nom en infobulle, pour sentir qu'il est cliquable.
- [ ] **P2 — Passage verrouillé** : un passage peut être « scellé » par le MJ (visible, mais impossible à traverser tant qu'il ne l'ouvre pas).
- [ ] **P2 — Couleur du modèle** : teinter un modèle (repaire d'une Tradition, bâtiment de la Technocratie) pour le lire d'un coup d'œil.
- [x] **P2 — Visibilité par joueur** : révéler un lieu à un seul personnage plutôt qu'à toute la table.
- [ ] **P3 — Sons et ambiance** : une courte ambiance sonore associée à un lieu, jouée à l'ouverture de sa fiche.
- [ ] **P3 — Modèles animés** (fumée d'une cheminée, rotation d'une antenne, lueur d'un cercle de pierres) pour signaler un lieu actif.
- [x] **P3 — Fil d'Ariane des passages** : « Édimbourg › Vieille Ville › Taverne » en haut du carnet quand on est entré par des passages.
- [x] **P3 — Arrivée sur une carte sans passage retour** : centrer sur un point d'arrivée défini par le MJ.

## Atlas et fiche du royaume

- [ ] **P2 — Défilement des cartes.** Au-delà de 4 cartes par royaume, passer la rangée en carrousel horizontal avec accroche (`scroll-snap`).
- [ ] **P2 — Réordonner les cartes** d'un royaume (glisser-déposer, MJ).
- [ ] **P3 — Vignette vivante.** Au survol d'une carte, montrer le nombre de points visibles et un léger zoom de l'image.

## Système et cohérence

- [ ] **P2 — Jetons manquants.** Le détecteur signale des valeurs hors système dans `place-map.css` : tailles 0.75 / 0.8125 / 1.5 / 1.75 rem, `border-radius: 999px`, ombres `rgba(0,0,0,.8)`. Les ramener aux jetons ou les documenter dans DESIGN.md.
- [ ] **P2 — Un seul composant de dialogue** pour toute l'application (la carte a le sien, `pm-dialog`) ; le partager avec la fiche de personnage et le tableau MJ.
- [ ] **P3 — Infobulles du rail** : les mêmes partout (Atlas, carte, fiche), avec le raccourci clavier.

## Performance perçue

- [ ] **P2 — Alléger les modèles 3D.** Passer les `.glb` Kenney dans gltf-transform (`optimize --compress meshopt`) pour réduire le poids et le temps d'apparition ; nécessite d'installer l'outil (à valider).
- [ ] **P2 — Précharger** les modèles de la famille ouverte dans la palette pendant que l'utilisateur hésite.
- [ ] **P3 — Squelette de chargement** de la carte (cadre + grain) au lieu d'un fond vide pendant le chargement de l'image.

## Hors interface, à ne pas oublier

- [ ] **P1 — Règles Firestore.** Les points cachés, le brouillard et les points privés ne sont masqués que par l'interface. Écrire des règles pour que les joueurs ne puissent ni lire les éléments `hidden`, ni écrire dans `info/fog` et `shared/maps`.
