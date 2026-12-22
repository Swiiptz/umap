# Atlas de l’Umbra — Plan de travail de la carte

Branche `refonte-cosmos` · [Démo locale d’Édimbourg](http://127.0.0.1:5183/umap/#/lieux/edinburgh)

Conserver les modifications locales. Travailler en démo ou sur émulateur, sans toucher à Firebase de production, pousser ni déployer. Cocher chaque tâche après vérification et consigner les résultats en fin de document.

## Acquis en démo

- [x] Carnet latéral redimensionnable, fiches et aperçu 3D.
- [x] Mode immersion avec I et Échap, tiroir mobile à trois positions.
- [x] Menus contextuels, recherche et vues mémorisées.
- [x] Manipulation des marqueurs et modèles 3D, validation des déplacements.
- [x] Mesure, ambiances et commandes de partage MJ en démo.

## P1 — Qualité et stabilité

- [x] **Conserver la carte d’Édimbourg.** PNG original, dimensions et coordonnées inchangés. Accès à la définition native dans « Affichage », « Taille réelle de l’image ».
- [x] **Charge 3D en démo.** Comparer 0, 30 et 60 modèles avec zoom et déplacement, puis pluie et portrait.
- [ ] **Endurance.** Mesurer la mémoire après plusieurs changements de cartes réelles et sur une session longue.
- [ ] **Tactile réel.** Sur téléphone ou tablette physique, tester pincement, panoramique, appui long, déplacement avec validation et annulation, tiroir, clavier virtuel et rotation. Vérifier que le point actif reste visible.
- [x] **Partage MJ en démo.** Un meneur et deux joueurs dans des onglets distincts, reprise individuelle, reconnexion, arrêt et repère caché.
- [ ] **Partage réseau.** Rejouer sur émulateur avec sessions isolées et notes privées de test.

## P2 — Finitions esthétiques

- [ ] Ajuster les ombres de contact et les ombres portées des bâtiments à différentes échelles et lumières.
- [x] Harmoniser halos, bordures et contrastes sur fonds clairs et sombres. Vérifier les bords des fiches et les états de sélection.
- [ ] Relier les fiches des repères aux personnages, séances et événements associés, selon les droits de lecture.
- [ ] Fluidifier les passages entre cartes et restaurer le cadrage au retour.
- [x] Retirer météo et cycle du jour, sans usage à la table. Le son du lieu et la teinte des plans, désormais fixe, restent.

## Passe dédiée — Animation, UX et UI

Faire une première passe après P2, puis rejouer les parcours après P3. Suivre la [direction artistique](../DESIGN.md).

Parcours de référence — Rechercher The Last Drop, ouvrir la fiche, consulter un lien, revenir à la carte, déplacer un pion, annuler, passer en immersion puis en sortir.

- [ ] **Animation.** Harmoniser les durées et accélérations du carnet, du tiroir, des fiches, du zoom et des sélections. Vérifier les gestes interrompus, les clics répétés et la préférence de réduction des animations.
- [ ] **UX.** Rejouer le parcours comme MJ puis comme joueur. Contrôler le nombre de gestes, le retour arrière, le maintien du contexte, le focus clavier et les retours de sauvegarde ou d’erreur.
- [ ] **UI.** Comparer les captures avant et après sur ordinateur, tablette et téléphone. Vérifier la hiérarchie des titres, la lisibilité, les icônes, les cibles tactiles et les chevauchements avec la mini-carte, y compris avec des noms longs.
- [ ] **Validation.** Comparer la fluidité aux mesures P1. Documenter les anomalies restantes et retester chaque correction.

## P3 — Expérience de jeu

- [ ] **Projection sécurisée.** Prévoir une vue limitée aux informations autorisées aux joueurs. Tester l’ouverture des fiches, la recherche, les aperçus et les changements de carte avec des données MJ cachées.
- [ ] **Brouillard de guerre.** Permettre au MJ de révéler progressivement des zones et de les masquer à nouveau. Vérifier la synchronisation après reconnexion.
- [ ] **Déplacements animés.** Animer les trajets validés des personnages, gérer les interruptions et proposer un déplacement instantané en mouvement réduit.
- [ ] **Étages et intérieurs.** Compléter la navigation existante, les passages aller-retour et la mémorisation du cadrage par étage.
- [ ] **Ambiances sonores personnalisées.** Associer un son au lieu, régler le volume et prévoir la coupure locale. Vérifier les transitions et l’absence de lectures simultanées involontaires.

## Journal de validation

Dernier bilan avant ce plan — 119 tests réussis et compilation réussie. Formats mobiles simulés. Le tactile physique et le partage simultané restent à valider.

| Date | Tâche | Appareil, navigateur et rôle | Résultat et mesures | Suite |
| --- | --- | --- | --- | --- |
| 22 décembre 2026 | Carte | Navigateur intégré | 1 448 px affichés sur 1 448 px à densité 1. PNG identique à la copie historique. | Conserver ce fond. |
| 22 décembre 2026 | Partage | Démo locale, MJ, Ailsa, Callum | Les deux suivent à 115 %. Callum se détache, Ailsa suit à 161 %. Après rechargement, Callum rejoint à 161 %. Arrêt répercuté. Chantry cachée absente des vues joueurs et introuvable par Ailsa. | Sessions sur réseau à tester. |
| 22 décembre 2026 | Carnet | Ordinateur, tablette et téléphone simulés | Vérifié nuit, sélection et accès aux liens PNJ et séances dans le formulaire. | Aucun appareil physique connecté par ADB. |
| 22 décembre 2026 | Projection | MJ en démo | Ouverture et arrêt depuis le menu MJ. Test des pixels révélés et recouverts, effacement à la perte de données. Tests de filtrage des cartes et repères. | Vérifier sur un second écran. |
| 22 décembre 2026 | Outils de table | Démo, MJ à 1440 × 860 et joueuse à 768 × 1024 | Révéler un point puis inviter la table, révéler un groupe, annuler, tout est répercuté chez la joueuse. Mesure d’un trajet et correction de l’échelle enregistrées. Pose d’un modèle 3D. | Projection à rejouer. |
| 22 décembre 2026 | Partage de la vue | Démo, deux onglets | Le suivi tient malgré une heure d’écart entre les horloges. Il cassait auparavant dès 6 s. Arrêt répercuté. | Deux appareils réels. |
| 22 décembre 2026 | Cadrage | Téléphone 375 × 812 et tablette 768 × 1024 simulés | La carte s’ouvre centrée et remplit la hauteur, à 195 % et 139 % de la vue générale. | Appareil physique. |
| 22 décembre 2026 | Accès | Émulateur Firestore, règles du projet, JDK 21 | Script complet réussi trois fois de suite. Il échouait par moments quand l’écriture suivait aussitôt l’abonnement. Il attend maintenant les abonnements. Cause exacte non établie. | Partage réseau entre deux navigateurs. |
| 22 décembre 2026 | Refonte des commandes | MJ et joueur en démo, 1440 × 900, 1440 × 760, 973 × 889, 768 × 1024 et 375 × 812 simulés | Outils groupés en icônes avec infobulle, nommés sur téléphone, outils MJ visibles, menus « Table » et « Affichage », zoom en bas à droite, repères colorés de 26 px au moins, noms au survol ou à la sélection, formulaire de point raccourci. Styles regroupés dans `src/pages/map/chrome.css`. 128 tests et compilation réussis. | Tactile physique, projection. |

Non vérifié lors de cette passe — réduction des animations, projection après modifications, tactile physique, endurance.

### Lancer les tests d’accès

L’émulateur exige Java 21 ou plus, alors que le Java par défaut du poste est le 17. Le dépôt n’a pas de `firebase.json`. Sans configuration, l’émulateur autorise tout et ne teste rien. En créer un dans un dossier temporaire, avec une copie de `firestore.rules` et le port 8183, puis y lancer `firebase emulators:exec --only firestore --project demo-umap "node D:/Dev/Umap/scripts/test-firestore.mjs"`.

### Mesures locales

[Banc de mesure Vite](http://127.0.0.1:5183/umap/scripts/map-bench.html) · 800 × 500, six modèles répétés, déplacements et zoom, une seconde de stabilisation puis environ 2,7 s par mesure. Deux passages. Le fond a été décodé en 28 à 33 ms. Les modèles sont préchargés.

| Scène | Rendus 3D par seconde | Démarrage du rendu | Tas JavaScript |
| --- | --- | --- | --- |
| Fond seul | Sans 3D | — | 57 Mio |
| 30 bâtiments | 144 | 112 à 134 ms | 64 à 69 Mio |
| 60 bâtiments | 143,2 à 144 | 103 à 115 ms | 74 à 90 Mio |
| 60 bâtiments, nuit, pluie (retirées depuis) et aperçu | 142,1 à 143,6 | 137 à 143 ms | 76 à 89 Mio |
| Retour au fond seul | Sans 3D | — | 83 à 96 Mio |

Le compteur mesure les cycles de rendu de la couche Three.js dans le navigateur de test. Le 95e centile des intervalles entre rappels du navigateur était de 7,1 ms. Le tas JavaScript exclut la mémoire graphique. Ces mesures courtes ne permettent pas de conclure sur une éventuelle fuite.

### Intégré, validation complémentaire en attente

- Les repères peuvent référencer des fiches de chronique visibles. Vérifier la sauvegarde et le changement de droits entre deux sessions.
- Brouillard avec pinceaux Révéler et Recouvrir, ombres ajustées, animations et option de déplacement instantané. Rejouer le parcours complet avec réduction des mouvements.
- Projection visuelle simplifiée dans une fenêtre séparée sur un poste MJ de confiance. Fond, brouillard et marqueurs publics uniquement. Les modèles sont symbolisés. Fermer puis relancer lors d’un changement de lieu. Le filtrage visuel ne remplace pas les autorisations du backend.
- Étages modifiables depuis le rangement MJ, retour à la vue générale et mémorisation du cadrage mobile. Vérifier plusieurs intérieurs imbriqués.
- Piste personnalisée par lien HTTPS direct, chargée après action locale. Employer une adresse partageable sans secret. Vérifier la lecture sur appareil réel.
