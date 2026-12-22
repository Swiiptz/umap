# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

TypeScript + React + React Three Fiber (three.js récent), bundlé avec Vite, déployé sur GitHub Pages via une GitHub Action. Backend : Firebase existant (projet `umap-50aa5`, Auth email/mot de passe + Firestore, SDK compat chargé en CDN aujourd'hui). Développement local sur un faux Firebase en mémoire avec données de démo, pour ne jamais toucher aux données de la campagne. Choix de l'utilisateur, 2026-12-10.

## Users

- **Le MJ** (propriétaire du dépôt) : prépare et mène une chronique de *Mage : l'Ascension 20e anniversaire*. Il écrit le lore, révèle les royaumes, les documents et les entrées du codex au fil des séances, suit les fiches des PJ et distribue l'XP.
- **Les joueurs** : un groupe de joueurs de mages débutants, qui découvrent l'univers de Mage pas à pas. Ils consultent leur fiche, la carte, leurs documents et leurs notes, et ajoutent ce que leur personnage apprend.
- **Situation d'usage** : table mixte, parfois en présentiel (tablette posée sur la table, téléphones des joueurs), parfois à distance (PC). Usage pendant la séance et entre les séances.

## Product Purpose

L'espace commun de la chronique : l'Atlas de l'Umbra où le cosmos se révèle au fil des découvertes, les cartes des lieux, les fiches de personnages, le carnet de campagne et les documents obtenus en jeu. Succès : les joueurs ont envie d'ouvrir le site entre les séances, chaque découverte est un moment marquant à la table, et le MJ gagne du temps en préparation comme en séance.

## Positioning

Ce n'est pas un VTT générique ni un wiki : c'est un instrument de **découverte progressive** taillé pour une odyssée Mage en plusieurs saisons. Le cosmos n'existe pour les joueurs que là où ils l'ont découvert, et tout le contenu (royaumes, codex, documents, PNJ) peut être préparé par le MJ puis révélé au bon moment.

## Operating Context

- Chronique en mode odyssée, en plusieurs **saisons**. Saison 1 : Édimbourg, sur Terre. La ville peut changer selon ce que font les joueurs.
- Ton mêlé : enquête, horreur gothique, émerveillement cosmique, politique de factions (Traditions, Technocratie, Nephandi, Marauders).
- Les joueurs ne connaissent pas l'univers : le site doit leur apprendre le monde sans rien dévoiler d'avance.
- Les joueurs obtiennent en jeu des **documents** (lettres, photos, coupures, pages de grimoire, PDF) qui doivent vivre dans le site.
- Contenu écrit par le MJ ; les joueurs peuvent ajouter les éléments qu'ils apprennent. L'origine (MJ ou joueur) doit être distinguable, notamment par la couleur.

## Capabilities and Constraints

**Existant à conserver (logique et données)**
- Atlas 3D : cosmologie en anneaux (Terre/Penumbra au centre, Haut-Umbra au-dessus, monde des morts en dessous, Songe à part, planètes réparties entre l'Horizon et l'Umbra lointaine), 44 royaumes actuels, déblocage par codes, déblocages partagés par tout le groupe en temps réel.
- Carte 2D : points d'intérêt (icône, couleur, tags, déplacement), surligneur à main levée, notes personnelles par carte, description du lieu. Carte actuelle : Édimbourg (`assets/edinburgh-central-city-map.png`).
- Fiches : règles M20 (coûts XP, mode création, cadran Quintessence/Paradoxe sur 20 cases, santé, antécédents, Sphères, Arête, Volonté), fiches d'antagonistes, attribution d'XP par le MJ.
- Carnet : résumés de séance, notes personnelles des joueurs, liens `[[Séance]]`, images.
- Collections Firestore existantes : `shared/unlocked`, `realms/{key}/pins|strokes|info`, `users/{uid}/notes|journal`, `journal`, `characters`, `npcs`.

**Décidé pour la refonte**
- Royaumes en **arbre de profondeur illimitée**, éditables par le MJ ; navigation 3D par plongée de niveau en niveau, fil d'Ariane, liste arborescente avec recherche.
- Atlas : au départ, **noir total sauf la Terre** ; un royaume n'apparaît qu'une fois découvert. Caméra en orbite avec vol au clic, vol libre au clavier en option.
- Un royaume découvert ouvre : sa fiche de lore, ses cartes 2D, une vue 3D rapprochée. La Terre porte plusieurs villes (une par saison au besoin).
- Codes de déblocage conservés mais plus lisibles dans le code source.
- Une **fiche de personnage unique et complète**, qui doit être la page la plus belle du site, plus une version compacte en séance et une vue MJ de tous les PJ.
- Nouvelles sections : tableau de bord MJ, PNJ et factions, chronologie, codex débloqué par le MJ, documents, inventaire et Merveilles, mode « table » plein écran pour tablette.
- Contenu MJ caché possible sur chaque élément ; carnet et chronologie regroupés par saison.
- Les 4 pages refaites sont publiées ensemble (pas de mélange ancien/nouveau en prod).
- URLs libres de changer.

**Contraintes**
- **Pas d'accès à la console Firebase** à ce jour : les règles Firestore ne peuvent pas être modifiées. Conséquence : codes de déblocage et contenu MJ caché ne sont que masqués dans l'interface, lisibles par un joueur qui interroge la base. Les nouvelles données doivent réutiliser des chemins déjà autorisés (ex. `realms/{key}/info`) tant que les règles sont inconnues.
- Pas de stockage de fichiers : images et documents stockés compressés dans Firestore (limite ~1 Mio par document).
- Doit bien fonctionner sur PC, tablette et téléphone.

**Ouvert**
- Récupérer l'accès à la console Firebase, ou migrer vers un projet Firebase dont le MJ est propriétaire.
- Contenu réel du lore, des PNJ et des documents : à écrire par le MJ.

## Brand Commitments

- Nom : **Atlas de l'Umbra**. Interface entièrement en français.
- L'utilisateur exige d'être « dans l'univers de Mage, avec des runes » : vocabulaire, glyphes et symboles du jeu (Sphères, Traditions, Umbra), dessinés pour le projet, sans reprendre les logos ou illustrations de l'éditeur.

## Evidence on Hand

- Code et données du prototype : `atlas_umbra_3d_prototype.html`, `atlas_map_2d.html`, `atlas_fiches.html`, `atlas_carnet.html`.
- Carte d'Édimbourg : `assets/edinburgh-central-city-map.png` (droits d'usage à vérifier si le site devient public).
- Pas de lore rédigé, de portraits, de documents de jeu ni de modèles 3D fournis : toute donnée de démo est synthétique et doit être signalée comme telle.

## Product Principles

1. **Révéler plutôt que montrer** : rien n'existe pour les joueurs avant d'être découvert, et chaque révélation est un moment.
2. **Le MJ prépare, la table vit** : tout se prépare en avance et se révèle d'un geste en séance.
3. **Apprendre l'univers en jouant** : le site enseigne Mage aux débutants à mesure de leurs découvertes, jamais par un manuel.
4. **La table d'abord** : lisible en séance, sur tablette comme sur téléphone, d'un coup d'œil.
5. **La voix de chacun** : ce qu'écrit le MJ et ce qu'ajoutent les joueurs coexistent et restent distinguables.

## Accessibility & Inclusion

Lisibilité en séance sur tablette et téléphone (tailles de texte, contraste sur fond sombre), navigation clavier sur PC, et respect de `prefers-reduced-motion` pour la 3D et les animations.
