# Atlas de l’Umbra · Revue de la refonte

16 décembre 2026 · branche `refonte-cosmos` · révision `c2a1a96`

## Point du 17 décembre 2026

- **Enquête** — recherche par type, nom et numéro, hypothèses personnelles, zoom et déplacement libre. Toutes les relations directes sont affichées. Le bouton Niveau 2 déploie les voisins indirects issus des fiches accessibles. Le cadrage est local au compte, au centre et aux dimensions de la fenêtre.
- **Chronique** — le rappel de la séance précédente affiche le résumé rédigé par le MJ. Sans résumé, la lecture commence directement par la séance.
- **Scène MJ** — les épingles et les 200 dernières révélations effectuées depuis cette scène sont stockées dans le journal du MJ. La liste par joueur distingue les destinataires à la date de publication des droits actuels sur les fiches. Les modifications de visibilité faites ailleurs ne sont pas historisées.
- **Cartes et Atlas** — restauration locale du cadrage, repère à l’arrivée par un passage, plans des points d’intérêt, ombre projetée sur le modèle sélectionné et aperçu des points sur les cartes de la rubrique Lieux. Les points existants sans plan restent physiques.
- **Personnage** — portrait par URL, grimoire et effets en texte libre, objectif de progression, favoris de jets à valeurs fixes et contrôle du paradigme, de la pratique et des instruments distincts.
- **Validation** — 103 tests locaux, compilation et compression des GLB. Parcours de démo sur ordinateur et formats mobiles simulés. Restauration d’un export fictif et contrôle des accès après import sur émulateur.

### Préparer une préproduction isolée

Le workflow de vérification de la branche ne publie aucun site. Le fichier firebase.local.json sert à l’émulateur. Le test exige Java 21 et Firebase CLI. Depuis la racine du dépôt, exécuter la commande suivante.

    firebase emulators:exec --only firestore --project demo-umap --config firebase.local.json "node scripts/test-firestore.mjs"

Le scénario utilise un MJ, deux joueurs, une session anonyme et deux clients du même compte. Pour vérifier une restauration, ajouter --export-on-exit suivi d’un répertoire temporaire inédit. Relancer ensuite avec --import sur ce répertoire et passer --restored au script Node.

Avant toute bascule, vérifier une sauvegarde indépendante et une restauration sur un environnement séparé. Sur une copie des données, normaliser les champs hidden et only des fiches, points et tracés, ainsi que hidden pour les pions. Contrôler les destinataires et l’auteur de chaque ancien contenu partagé. En cas de doute, garder le contenu masqué. Renseigner authorUid à partir d’une identité vérifiée. Le paramètre de compilation VITE_SCOPED_READS=true active les requêtes filtrées et les valeurs par défaut pour les nouvelles écritures. Il doit être testé avec les règles candidates et les index de préproduction avant publication.

Les règles locales traitent les audiences explicites. Le brouillard géométrique et les plans sont des aides de jeu. Pour les données confidentielles, prévoir une séparation serveur des contenus réservés par carte, des métadonnées et des médias privés. La validation des codes de découverte par les joueurs doit être déportée vers un service de confiance avant de réserver les modifications des royaumes au MJ. Vérifier également la politique des comptes autorisés à rejoindre la campagne.

Les essais restants concernent les gestes tactiles réels, la fluidité des 41 royaumes sur téléphone, les pertes WebGL, la synchronisation entre appareils, la relecture M20 et les conventions propres à la table.


## Avancement du 16 décembre

Les cases du [suivi UI](ameliorations-ui.md) distinguent les fonctions présentes des finitions ouvertes. Le bilan ci-dessous actualise les constats de la révision initiale.

| Parcours | Livré sur la branche locale | Vérification encore utile |
|---|---|---|
| Atlas | Affichage des noms après calcul, Horizon inclus, Terre rapprochée, raccourci Édimbourg selon les droits et découverte cliquable | Rotation sur tablette, arrivée d’une révélation à distance |
| Carte | Tiroir mobile, inertie, brouillard progressif, transitions, classement des vignettes, sélection groupée MJ | Retour à froid avec plusieurs cartes et connexion lente |
| Maquettes 3D | Poignées, teinte, survol, symboles au dézoom, préchargement limité | Vérifier les modèles hauts et le repli sans WebGL |
| Fiche et Chronique | Résumé de séance et accès mobile à la dernière séance publiée | Tester les blessures à libellés longs avec texte agrandi |
| MJ | Scène épinglée sur cet appareil, destinataires et confirmation de révélation | Tester deux comptes et des permissions représentatives sur émulateur |
| Livraison | CI sous Node 24, tests avant déploiement, compression des GLB avec contrôle de la géométrie | Vérifier le pipeline distant. Aucun déploiement effectué |

### Suite du produit

- [ ] **Avant une campagne réelle** — revoir les règles Firestore et les requêtes ensemble, contrôler les permissions en émulation et vérifier les sauvegardes. Les filtres clients ne garantissent pas la confidentialité.
- [ ] **Séance** — ajouter un historique des révélations par destinataire, un résumé de fin de séance et une vue de contrôle par joueur. Les épingles du MJ restent locales.
- [ ] **Exploration** — restituer le dernier cadrage, représenter les voyages et faire évoluer Édimbourg par couches physique, spirituelle, magique, politique et enquête.
- [ ] **Personnages** — portraits, grimoire personnel, favoris de jets, effets actifs et progression. Auditer les règles M20 avec les conventions de table.
- [x] **Enquête** — constellation des mentions et des liens entre fiches, lieux et personnages. Chaque compte peut ajouter, modifier, classer et supprimer ses hypothèses. Les pistes dont une extrémité devient inaccessible disparaissent de la vue. La confidentialité côté serveur reste à vérifier avec les règles Firestore.
- [ ] **Chronique** — présentation des pièces par nature et nouveautés depuis la dernière visite.
- [ ] **Ambiance** — scénographie propre aux royaumes, phénomènes temporaires, choix du son par lieu, mode silencieux par défaut.
- [ ] **Mesures** — résolution adaptative, miniatures de cartes, profilage sur téléphone, tests des passages au clavier et des interactions multi-appareils.

## Audit initial

Le meilleur fil conducteur pour la suite est une séance à Édimbourg. Un joueur retrouve son enquête, le MJ dévoile un indice, le groupe franchit un passage et la Chronique garde la trace de cette découverte. Chaque amélioration ci-dessous sert une étape de ce parcours.

## Ce qui tient déjà bien

- L’encre bleu nuit, les filets d’or, les signes des Sphères et la typographie donnent une identité commune au ciel, aux cartes et aux fiches. La roue interactive d’Ailsa est le meilleur exemple de cette grammaire visuelle.
- L’Atlas combine strates, index, recherche, révélation, pause et accès textuel de secours. Les cartes ont déjà des favoris, du brouillard, des points, des modèles et des passages. Garder ces acquis.
- La Chronique réunit séances, PNJ, factions, documents, codex, chronologie et notes. La fiche propose déjà un mode En séance, des jets, un inventaire et de l’XP. Le tableau MJ possède déjà une rubrique de préparation.

## Lot 1 · Rendre le ciel lisible et la campagne prête à jouer

### Corriger les noms superposés

En vue complète à 1280 × 720, les noms de l’Umbra proche et de l’Underworld se recouvrent autour de la Terre. Une vérification ultérieure a isolé le problème au premier affichage. Au repos, les onze noms visibles ne se recouvraient pas.

Dans [Cosmos.tsx](../src/proto/Cosmos.tsx), LabelLayout calcule déjà les collisions et pose data-show. Les règles qui effacent les noms écartés vivent dans [proto.css](../src/proto/proto.css), importé par ProtoPage. Le build ne contient ces sélecteurs que dans la feuille ProtoPage. [AtlasPage.tsx](../src/pages/AtlasPage.tsx) importe sa propre feuille.

1. Correction du diagnostic initial — AtlasPage importe aussi ProtoPage, donc les règles sont chargées. Le correctif masque les noms avant le premier calcul et fait participer Horizon au placement.
2. Rejouer le test à froid, puis après un passage par les essais. Comparer les deux rendus avant de modifier le calcul des collisions.
3. Si la scène reste dense, privilégier la sélection, la découverte récente et les repères majeurs. Afficher les noms secondaires au rapprochement. L’index doit toujours donner accès à chaque royaume autorisé.

Critère de réussite — aucun nom superposé au repos à 390, 768 et 1280 px avec 1, 10 et 41 royaumes. Vérifier aussi après rotation, changement de strate, pause et recentrage.

### Donner un point de départ à la saison 1

À 390 × 844 avec un seul royaume visible, la Terre est petite au centre des anneaux. Conserver le ciel et utiliser l’espace inférieur libre pour une invitation discrète « Explorer Édimbourg ». Cadrer la Terre de plus près. À la visite suivante, proposer « Reprendre à Greyfriars » si le lieu reste accessible. Garder la vue générale à portée de main. Masquer l’invitation dès que le joueur explore.

Critère de réussite — un débutant ouvre la carte en une action sans connaître le terme Penumbra. Le raccourci disparaît si le MJ retire l’accès.

### Vérifier les secrets avant une campagne réelle

La branche ne contient pas les règles Firestore déployées. Le client s’abonne à des collections entières dans [firebaseBackend.ts](../src/data/firebaseBackend.ts) et filtre notamment les points cachés dans [PlaceMapPage.tsx](../src/pages/PlaceMapPage.tsx). Les codes de découverte sont résolus côté client. Ces constats ne permettent pas de conclure sur les droits réels en production.

- Vérifier ensemble les règles, les requêtes et la séparation des données publiques et privées. Prévoir des tests sur émulateur pour le MJ, deux joueurs distincts et une session déconnectée.
- Tester un point secret, une note privée, une révélation individuelle et une modification du brouillard. Vérifier aussi la recherche, les liens, les titres et les extraits après retrait d’accès.
- Si les codes doivent rester secrets, valider la découverte côté serveur. Garder les textes confidentiels hors du code livré aux joueurs.

## Lot 2 · Accélérer la séance

| Écran | Changement proposé | Validation |
|---|---|---|
| Carte mobile | Remplacer la rangée de neuf outils visibles à 390 px par Explorer, Annoter et Outils. Ouvrir les outils avancés dans un tiroir, afficher le nom du mode actif et une sortie immédiate. | Déplacer la carte, poser une note et revenir à la navigation au pouce sans dessin accidentel. |
| Fiche | Garder la roue et le bouton de jet. Rendre santé, Volonté, Quintessence et Paradoxe lisibles avec leurs noms dans un résumé compact. | Lire l’état et lancer un jet sans défilement sur téléphone. |
| Tableau MJ | Placer la préparation et la scène courante avant la longue liste des personnages. Permettre d’épingler un lieu, un PNJ et un document. | Prévisualiser les destinataires puis révéler la pièce depuis la scène en deux gestes. |
| Chronique | Mettre en avant la dernière séance publiée, les pistes ouvertes et les nouveautés accessibles depuis la dernière visite. Garder les sept rubriques et la recherche pour consulter les archives. | Un joueur absent retrouve le dernier indice et ouvre son lieu depuis le résumé. |
| Navigation mobile | Tester les six onglets MJ à 320 et 390 px avec texte agrandi. Si nécessaire, raccourcir Personnages en Fiches et espacer les cibles. | Aucun libellé tronqué, navigation clavier et tactile possible. |

## Lot 3 · Faire de la révélation le moment fort

**Exemple de mise en scène** — Le MJ révèle une lettre trouvée à Greyfriars. Sur la carte, un trait doré rejoint le cimetière et la brume se retire localement. Un sceau propose « Lire la lettre ». La lettre porte sa date, sa provenance et un lien de retour. Dans la Chronique, l’événement reste consultable après la disparition de l’effet. Un joueur en plein jet conserve sa fiche et reçoit seulement l’invitation.

- Réutiliser l’événement de découverte de l’Atlas. Ajouter une trace durable, avec les mêmes destinataires, sans rejouer toute l’animation à la reconnexion.
- Animer la vignette du royaume vers la carte, puis restaurer cadrage, zoom et sélection au retour. Pour les passages, matérialiser le point d’arrivée. Prévoir un état scellé explicite.
- Distinguer les royaumes par leurs silhouettes et leur mouvement à distance. Réserver l’éclat à la découverte. Au dézoom sur la carte, remplacer les modèles trop petits par des signes lisibles.
- Honorer la pause et la réduction des animations. Toujours fournir un équivalent textuel. Garder le son facultatif et désactivé par défaut.

## Lot 4 · Mesurer et consolider

- L’image d’Édimbourg pèse 3,33 Mo. Produire une miniature et comparer un format compressé à l’original sur les plus petites rues avant de remplacer la carte détaillée.
- Le build donne environ 263 ko gzip pour le fichier principal, 263 ko pour Gltf, 197 ko pour la Chronique et 175 ko pour Firebase. Ces fichiers ne sont pas forcément chargés ensemble. Mesurer les requêtes à froid sur connexion, fiche et Atlas avant de redécouper.
- Mesurer la fluidité sur téléphone réel avec les 41 royaumes. Viser 30 images/s pendant une rotation sur l’appareil cible. Ajuster ensuite la résolution, les détails et la fréquence de rendu au repos. Vérifier la perte de WebGL et la navigation par index.
- Aligner Node local et CI avec la version requise par Firebase (avertissements avec Node 22.17, plusieurs paquets demandent au moins 24.12). Ajouter les tests à la CI avant le build.
- Après ces lots, reprendre la [liste UI](ameliorations-ui.md) pour les poignées de rotation, la sélection multiple, le classement des cartes, les dialogues partagés et les finitions. Reporter ombres dynamiques, pistes d’ambiance et animations décoratives jusqu’aux mesures sur mobile.

## Périmètre vérifié

Démo locale en rôle MJ, Atlas complet sur ordinateur, cadrage campagne et parcours Lieux → Édimbourg, Personnages → Ailsa, Chronique et MJ en fenêtre mobile simulée. La révision initiale passait 79 tests. Après les ajouts, 82 tests passent. Les essais de démonstration incluent les rôles MJ et joueur, des largeurs de 320, 390 et 1280 pixels, les manipulations 3D et la sélection groupée. La compression a réduit le total des 101 GLB de 8 101 456 à 6 104 808 octets. Ce total ne correspond pas au chargement initial. Les permissions de production, la synchronisation entre appareils, la fluidité sur téléphone physique et la totalité des règles M20 restent à valider. Les lots décrivent les objectifs initiaux. Consulter le tableau d’avancement en tête du document pour leur état actuel.
