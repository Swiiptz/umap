# Améliorations d'interface à faire

Pour la carte, suivre le [plan de travail de l’Atlas et la passe animation, UX et UI](plan-carte.md).

Suivi de la branche refonte-cosmos. Voir aussi la [revue de refonte](audit-refonte-cosmos.md) pour le périmètre des essais et les chantiers produit.
On coche quand c'est livré, on ajoute dès qu'on remarque quelque chose.
Priorité : **P1** gêne l'usage · **P2** se remarque · **P3** finition.

## Passe du 22 décembre 2026 : tout le site sauf la carte de lieu

- [x] Page MJ : scène en tête avec recherche, une ligne par joueur, derniers jets, royaumes repliés par strate.
- [x] Jets : le nom d'un trait ouvre sa règle, « Lancer les dés » prépare le jet ; favoris nommés d'après les traits, choix « Pour moi / Montrer à la table ».
- [x] Chronique : onglets sur une ligne, titre réduit, marque « Nouveau », lien du récit d'un PNJ vers sa fiche de jeu (MJ).
- [x] Règles : catégories repliables, fermées sur téléphone.
- [x] Lieux : recherche et favoris à partir de six cartes. PNJ : actions dans un menu.
- [x] Atlas : noms sans fond noir. Déconnexion confirmée. Pages d'essai `/essai` retirées.
- [ ] Publier `firestore.rules`, mais jamais seul : sauvegarder la base, compléter `hidden` et `only` sur les anciennes données, compiler avec `VITE_SCOPED_READS=true`, puis tout publier ensemble (voir `audit-refonte-cosmos.md`). Sinon les joueurs ne voient plus rien. Sans la règle `rolls`, les jets partagés sont refusés hors démo.

Vérifié en démo à 1280, 768 et 375 px, MJ et joueuse. Non vérifié : téléphone physique, plusieurs appareils en réseau.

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

- [x] **P2 — Passage Atlas → carte.** Transition native entre la vignette et la carte, avec fondu de repli.
- [x] **P2 — Retour carte → Atlas.** Le lien du royaume rouvre sa fiche. Le partage de l’image dépend du chargement des données.
- [x] **P2 — Zoom et déplacement adoucis.** La molette, les boutons et le recentrage animent la vue sur 180 ms. Le glisser et le pincement suivent le geste directement.
- [x] **P2 — Inertie au glisser.** Décélération courte après un geste rapide. Le réglage de réduction des animations la désactive.
- [ ] **P3 — Pose d'un modèle 3D.** Le modèle tombe de quelques pixels et se pose avec un léger rebond d'échelle (≤ 200 ms). Même chose, en sens inverse, à la suppression.
- [x] **P3 — Pose d'un point ou d'un texte.** Petit fondu + translation de 4 px au lieu d'une apparition sèche.
- [x] **P3 — Fiche d'un élément.** Glissement horizontal court à l’ouverture du détail.
- [x] **P3 — Brouillard.** Le tracé apparaît progressivement dans le masque.
- [ ] **P3 — Survol des vignettes de modèles.** Faire tourner lentement l'aperçu du modèle survolé (ou passer en mini-vue 3D) au lieu d'une image fixe.
- [x] **P3 — Ouverture des panneaux d'outils.** Les panneaux, onglets et dialogues de carte utilisent les durées courtes et moyennes de la charte.

## Carte des lieux

- [x] **P1 — Aperçu avant pose.** En mode modèle, montrer le modèle choisi en transparence sous le curseur avant de cliquer (rotation et taille visibles).
- [x] **P2 — Rotation et taille directement sur la carte.** Poignées autour du modèle sélectionné (rotation au cercle, taille au coin), en plus des boutons de la fiche.
- [x] **P2 — Recherche dans la palette.** Champ de filtre au-dessus des familles quand la liste dépasse ~100 modèles.
- [x] **P2 — Sélection multiple.** Le MJ encadre les éléments partagés, les déplace ensemble ou les cache. Les notes privées restent exclues.
- [x] **P2 — Mini-carte.** Petit aperçu de la carte entière avec le cadre de la vue, en zoom fort.
- [x] **P2 — Lisibilité des modèles dézoomés.** En dessous d'une certaine échelle, remplacer les modèles par une pastille d'icône pour garder la carte lisible.
- [ ] **P3 — Ombres portées réelles** des modèles sur la carte (une seule lumière, ombre douce), si le coût reste faible.
- [ ] **P3 — Retour visuel de l'annulation.** Faire clignoter brièvement l'élément restauré ou retiré par Ctrl+Z.
- [x] **P3 — Curseurs dédiés** par outil (pinceau de brume, gomme, crayon) dessinés dans le style gravure.
- [x] **P3 — Mobile : palette en tiroir.** Explorer, Outils et Recentrer restent accessibles sous la palette.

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
- [x] **P2 — Animation de passage** : zoom sur le modèle puis fondu vers la carte d'arrivée, au lieu d'un changement sec.
- [x] **P2 — Survol** : léger soulèvement du modèle et son nom en infobulle, pour sentir qu'il est cliquable.
- [x] **P2 — Passage verrouillé** : un passage peut être « scellé » par le MJ (visible, mais impossible à traverser tant qu'il ne l'ouvre pas).
- [x] **P2 — Couleur du modèle** : teinter un modèle (repaire d'une Tradition, bâtiment de la Technocratie) pour le lire d'un coup d'œil.
- [x] **P2 — Visibilité par joueur** : révéler un lieu à un seul personnage plutôt qu'à toute la table.
- [ ] **P3 — Sons et ambiance** : une courte ambiance sonore associée à un lieu, jouée à l'ouverture de sa fiche.
- [ ] **P3 — Modèles animés** (fumée d'une cheminée, rotation d'une antenne, lueur d'un cercle de pierres) pour signaler un lieu actif.
- [x] **P3 — Fil d'Ariane des passages** : « Édimbourg › Vieille Ville › Taverne » en haut du carnet quand on est entré par des passages.
- [x] **P3 — Arrivée sur une carte sans passage retour** : centrer sur un point d'arrivée défini par le MJ.

## Atlas et fiche du royaume

- [x] **P2 — Défilement des cartes.** Au-delà de 4 cartes par royaume, passer la rangée en carrousel horizontal avec accroche (`scroll-snap`).
- [x] **P2 — Réordonner les cartes** d'un royaume (glisser-déposer, MJ).
- [ ] **P3 — Vignette vivante.** Au survol d'une carte, montrer le nombre de points visibles et un léger zoom de l'image.

## Système et cohérence

- [ ] **P2 — Jetons manquants.** Le détecteur signale des valeurs hors système dans `place-map.css` : tailles 0.75 / 0.8125 / 1.5 / 1.75 rem, `border-radius: 999px`, ombres `rgba(0,0,0,.8)`. Les ramener aux jetons ou les documenter dans DESIGN.md.
- [ ] **P2 — Un seul composant de dialogue** pour toute l'application (la carte a le sien, `pm-dialog`) ; le partager avec la fiche de personnage et le tableau MJ.
- [ ] **P3 — Infobulles du rail** : les mêmes partout (Atlas, carte, fiche), avec le raccourci clavier.

## Performance perçue

- [x] **P2 — Alléger les modèles 3D.** Compression Meshopt et contrôle glTF au build. Les originaux restent dans public.
- [x] **P2 — Précharger** Préchargement limité aux quatre premiers modèles après 400 ms, sauf économie de données ou réseau 2G.
- [x] **P3 — Squelette de chargement** Cadre et message de chargement, avec état d’erreur si l’image échoue.

- [x] **P1 — Atlas** Décor immobile de chaque île fusionné par matière et zones de clic jamais dessinées : 929 à 622 dessins indexés par image, même rendu.

- [x] **P1 — Atlas** Royaumes rangés dans les couches données par le White Wolf Wiki ; codes et découvertes inchangés.
- [x] **P1 — PNJ sur la carte** L'outil Pion pose un PNJ de la Chronique ; sa fiche mène au pion et le pion à sa fiche. Un pion caché, dans le brouillard ou renommé ne révèle rien aux joueurs.

- [x] **P1 — Beaucoup de PNJ** Choix par recherche (nom, faction, lieu), pions serrés regroupés, calque PNJ, liste repliée dans le carnet.
- [x] **P1 — Montrer à la table** Plus d'invitation : un repère sur la carte ou le nom du lieu pendant 7 s, sans déplacer les joueurs.

- [x] **P1 — Nouveau PNJ depuis la carte** Le MJ comme les joueurs en posent un : son entrée de Chronique est créée, jamais de fiche de jeu. En ligne, les joueurs en ont besoin des nouvelles règles.
- [x] **P2 — Révélation** Points, pions PNJ, zones et brouillard levé s'animent brièvement chez le joueur qui regarde la carte.

## Hors interface, à ne pas oublier

- [ ] **P1 — Règles Firestore.** Les points cachés, le brouillard et les points privés ne sont masqués que par l'interface. Écrire des règles pour que les joueurs ne puissent ni lire les éléments `hidden`, ni écrire dans `info/fog` et `shared/maps`.
