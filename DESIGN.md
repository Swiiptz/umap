---
name: Atlas de l'Umbra
description: Une planche gravée du ciel de l'Umbra ; la navigation en est le bord.
world: gravure-celeste
seed: none (pinned)
colors:
  ink-0: "#080a1c"
  ink-1: "#0d1026"
  ink-2: "#141938"
  plate: "rgba(13, 16, 38, 0.86)"
  gold: "#d8c79c"
  gold-bright: "#ecdcb0"
  gold-ink: "#17140c"
  line: "rgba(216, 199, 156, 0.24)"
  line-strong: "rgba(216, 199, 156, 0.55)"
  text: "#efe6cf"
  text-muted: "#c4baa0"
  text-faint: "#978e77"
  danger: "#f0a08a"
  sphere-correspondance: "oklch(0.78 0.11 238)"
  sphere-entropie: "oklch(0.74 0.12 355)"
  sphere-esprit: "oklch(0.8 0.1 188)"
  sphere-forces: "oklch(0.76 0.15 38)"
  sphere-matiere: "oklch(0.78 0.1 72)"
  sphere-prime: "oklch(0.85 0.13 95)"
  sphere-psyche: "oklch(0.78 0.12 318)"
  sphere-temps: "oklch(0.78 0.1 280)"
  sphere-vie: "oklch(0.8 0.13 145)"
typography:
  display:
    fontFamily: "IM Fell English SC, IM Fell English, Georgia, serif"
    fontSize: "3rem"
    fontWeight: 400
    lineHeight: 1.15
    letterSpacing: "0.02em"
  headline:
    fontFamily: "IM Fell English SC, IM Fell English, Georgia, serif"
    fontSize: "2.125rem"
    fontWeight: 400
    lineHeight: 1.15
    letterSpacing: "0.02em"
  title:
    fontFamily: "IM Fell English SC, IM Fell English, Georgia, serif"
    fontSize: "1.375rem"
    fontWeight: 400
    lineHeight: 1.15
    letterSpacing: "0.01em"
  nav:
    fontFamily: "IM Fell English SC, IM Fell English, Georgia, serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    letterSpacing: "0.04em"
  accent:
    fontFamily: "IM Fell English, Georgia, serif"
    fontSize: "1.125rem"
    fontWeight: 400
  body:
    fontFamily: "Alegreya Sans, Segoe UI, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Alegreya Sans, Segoe UI, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
rounded:
  s: "2px"
  m: "4px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "24px"
  "6": "32px"
  "7": "48px"
  "8": "72px"
components:
  button:
    backgroundColor: "{colors.ink-1}"
    textColor: "{colors.text}"
    rounded: "{rounded.s}"
    padding: "0 24px"
    height: "44px"
  button-hover:
    backgroundColor: "{colors.ink-2}"
  button-primary:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.gold-ink}"
    rounded: "{rounded.s}"
    padding: "0 24px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.gold-bright}"
  field-input:
    backgroundColor: "{colors.ink-0}"
    textColor: "{colors.text}"
    rounded: "{rounded.s}"
    padding: "0 12px"
    height: "46px"
  plate-panel:
    backgroundColor: "{colors.plate}"
    rounded: "{rounded.m}"
    padding: "24px"
  plate-list:
    backgroundColor: "{colors.plate}"
    rounded: "{rounded.m}"
    padding: "3px"
  nav-link:
    textColor: "{colors.text-muted}"
    typography: "{typography.nav}"
    padding: "0 16px"
  nav-link-active:
    textColor: "{colors.text}"
  tag:
    rounded: "{rounded.s}"
    padding: "1px 8px"
---

# Design System: Atlas de l'Umbra

Système tiré du code livré (`src/styles/tokens.css`, `src/styles/base.css`, `src/shell/shell.css`, `src/pages/*.css`, `src/auth/login.css`, `src/ui/runes.tsx`, peau « gravure » de `src/proto/`). Le code fait foi ; ce document en explique les règles.

## Overview

**Creative North Star: « Gravure céleste »**

Le site entier est une planche gravée du ciel de l'Umbra. Une nuit marine profonde, semée d'étoiles fines, porte des filets d'or pâle tracés deux fois, comme au burin, et un texte ivoire d'imprimerie ancienne. La navigation est le bord de la planche (un bandeau gravé en haut, une frise de runes dessous), pas un menu d'application. L'Atlas, la carte 3D en strates, occupe toute la planche sous ce bandeau ; les autres sections sont des pages étroites, centrées, posées sur le même ciel.

L'or ne brille pas : c'est une encre. La profondeur vient des tons de nuit et des plaques translucides, jamais d'un halo, d'un flou ou d'une ombre portée décorative. Les neuf couleurs de Sphère restent des accents de section : la rune d'un onglet, la rune du filet de titre, une étiquette. Elles ne remplissent jamais une région.

Ce monde refuse le rail latéral d'application, le parchemin beige de fantasy et le « fond noir avec un néon qui brille ».

**Key Characteristics:**
- Nuit marine teintée (jamais de noir pur) avec un champ d'étoiles fixe en fond de page.
- Or pâle en double filet : bordure de 1px plus un second filet intérieur.
- Capitales IM Fell English SC pour les titres, italique IM Fell English pour les intros, Alegreya Sans pour lire.
- Runes inventées, en trait gravé, une par Sphère ; chaque section en porte une.
- Plaques de nuit translucides (`plate`) sans flou d'arrière-plan.
- Coins à peine adoucis (2px, 4px) : des plaques taillées, pas des pilules.

## Colors

Une nuit marine en trois tons, une seule encre d'or, un texte ivoire ; les Sphères n'interviennent qu'en accent de section.

### Primary
- **Or gravé** (gold) : tous les filets forts, le soulignement de la section active, l'anneau de focus, le curseur de saisie, la sélection de texte, l'aplat du bouton principal. Sa variante **Or vif** (gold-bright) sert au survol du bouton principal, aux liens et aux intertitres de page ; **Encre d'or** (gold-ink) est le texte posé sur un aplat d'or.
- **Filets** (line, line-strong) : l'or à 24 % et 55 % d'opacité. `line` pour les filets intérieurs et séparateurs, `line-strong` pour les bords extérieurs et les doubles traits de la frise et du bandeau.

### Tertiary
- **Les neuf Sphères** (sphere-*) : clarté 0,74 à 0,85 en OKLCH, lisibles sur la nuit. Rôles : rune de chaque onglet du bandeau (opacité 0,75, pleine au survol et à l'état actif), rune centrale du filet de titre de page, `.tag`, encoches du sceau de l'Atlas. L'attribut `data-sphere` redéfinit `--sphere` pour toute une sous-arborescence.

| Section | Sphère |
|---|---|
| Atlas | Correspondance |
| Lieux | Matière |
| Personnages | Psyché |
| Chronique | Temps |
| MJ | Prime |

### Neutral
- **Nuit profonde** (ink-0) : fond de page sous le champ d'étoiles, fond des champs de saisie, fond de la scène 3D.
- **Nuit de planche** (ink-1) : bandeau, frise, barre du bas, fond des boutons, filet de séparation intérieur des doubles filets.
- **Nuit relevée** (ink-2) : survol des boutons.
- **Plaque** (plate) : nuit translucide à 86 % pour tout ce qui se pose sur le ciel ou la carte : panneaux, listes, encarts, carte de connexion, fiche de royaume, navigation des strates.
- **Ivoire** (text), **Ivoire éteint** (text-muted), **Ivoire pâle** (text-faint) : texte, texte secondaire et intros, liens discrets et états vides.
- **Erreur** (danger) : messages d'erreur du formulaire de connexion seulement.

### Named Rules
**La règle de l'encre unique.** L'or est la seule couleur de structure. Un filet, un soulignement, un focus, un bord : c'est de l'or, jamais une couleur de Sphère.

**La règle de l'accent de section.** Une couleur de Sphère se limite à un trait (rune, étiquette, sceau). Elle ne remplit pas de fond, de bandeau ni de bouton.

## Typography

**Display Font:** IM Fell English SC (repli IM Fell English, Georgia)
**Body Font:** Alegreya Sans (repli Segoe UI, sans-serif)
**Label/Mono Font:** IM Fell English, romain et italique, pour les intros, titres de ligne et noms gravés

**Character:** des petites capitales d'imprimerie du XVIIe siècle pour tout ce qui nomme, une humane sans empattement pour tout ce qui se lit. Les deux fontes Fell n'ont qu'une graisse (400) ; on ne simule jamais de gras.

### Hierarchy
- **Display** (400, 3rem, 1,15) : titre de page. 2,125rem sous 768px.
- **Headline** (400, 2,125rem) : titre de la carte de connexion ; le titre de la fiche de royaume suit à 1,75rem.
- **Title** (400, 1,375rem) : intertitres de page en or vif, nom de l'Atlas dans le bandeau (1,125rem sur téléphone).
- **Nav** (400, 1,0625rem, interlettrage 0,04em) : noms de section du bandeau ; 1rem sous 1100px ; 0,75rem sans interlettrage dans la barre du bas.
- **Accent** (IM Fell English, 1,125rem) : intro de page et sous-titre de connexion en italique, 60ch au plus ; titres de ligne de liste en romain ; message d'attente (« Ouverture de l'Umbra… ») en italique.
- **Body** (400, 1,0625rem, 1,55) : texte courant ; encarts limités à 68ch. Graisse 500 pour les boutons, 700 pour le bouton principal.
- **Label** (400, 0,9375rem) : libellés de champ, métadonnées de liste, compte.

Chiffres alignés partout ; `.num` et les tableaux passent en chiffres tabulaires.

### Named Rules
**La règle des capitales qui nomment.** IM Fell English SC sert aux noms (titres, sections, strates). Elle ne compose jamais une phrase ni un bouton.

## Layout

**Coquille.** Une grille verticale : bandeau de 60px, frise de 20px, puis la zone principale qui défile seule. Le bandeau place le sceau et le titre à gauche, les sections centrées, le compte à droite. La frise répète 64 runes de 12px entre deux doubles filets d'or (`3px double`).

**Pages de section.** Colonne centrée de 880px au plus. Tête : 72px au-dessus, titre, intro, puis le filet gravé (deux doubles traits d'or) portant la rune de la section en 26px. Corps : 32px au-dessus, 72px en bas, 24px entre blocs.

**Atlas.** La carte remplit toute la zone principale sans défilement. Plaques de l'interface aux angles, à 24px des bords : aide clavier en bas à gauche, navigation des strates en bas à droite, fiche du royaume centrée en bas.

**Rythme.** Échelle de 4 / 8 / 12 / 16 / 24 / 32 / 48 / 72px. Cibles tactiles de 44px au moins (boutons, déconnexion, strates et fermeture de fiche sur écran tactile).

**Paliers.**
- **Au-delà de 1100px** : bandeau complet, nom du compte visible.
- **1100px et moins** : les sections se resserrent (16px de marge latérale, 8px entre onglets), le nom du compte disparaît.
- **900 à 1240px (Atlas)** : la fiche de royaume se range à gauche pour laisser la place aux strates.
- **899px et moins (téléphone, tablette portrait)** : bandeau de 52px souligné d'un double filet, frise masquée, sections dans une barre fixe de 64px en bas (rune au-dessus du nom, double filet en haut, marge de zone sûre). Sur l'Atlas, à 899px et moins, les strates deviennent une rangée défilante en bas, la fiche remonte au-dessus et l'aide clavier disparaît (aussi sur tout écran tactile).
- **767px et moins** : titre de page à 2,125rem, marges de page à 16px.
- **480px et moins** : carte de connexion resserrée.
- **400px et moins** : la mention « Démo » laisse la place au compte.

## Elevation & Depth

Pas d'ombre portée pour hiérarchiser. La profondeur vient de trois tons de nuit et de la plaque translucide posée sur le ciel ou la carte. Le relief des bords est gravé, pas projeté : le double filet est une ombre intérieure en deux temps.

### Shadow Vocabulary
- **Double filet de bouton** (`box-shadow: inset 0 0 0 2px var(--ink-1), inset 0 0 0 3px var(--line)`) : sous une bordure `line-strong` de 1px.
- **Double filet de plaque** (`box-shadow: inset 0 0 0 3px var(--ink-0|--ink-1), inset 0 0 0 4px var(--line)`) : bloc principal de la page et dialogues seulement.
- **Carte de connexion** (`inset 0 0 0 4px var(--ink-1), inset 0 0 0 5px var(--line), 0 24px 60px -20px rgba(0,0,0,0.7)`) : seule ombre portée du site, parce que la carte flotte seule au milieu du ciel.
- **Ombre de lisibilité** (`text-shadow: 0 0 8px rgba(0,0,0,0.9)`) : texte posé directement sur la scène 3D (noms de strate).

### Named Rules
**La règle de l'éclat net.** La lumière suit la souris sur les filets dorés seulement (`atmosphere.css`) : jamais de voile ni de halo sur le contenu, jamais de fond coloré derrière les pages. Les cartes s'inclinent de 3° au plus. Une rune se trace une fois à l'arrivée sur une page.

**La règle de la cérémonie.** Les effets longs sont réservés aux moments de jeu : les d10 gravés de runes roulent jusqu'au résultat déjà tiré, un sceau de cire se brise à la première ouverture d'une fiche révélée. Une séance s'affiche sans cérémonie. Avec « réduire les animations », le résultat paraît aussitôt.

**L'encre des joueurs.** Chaque joueur a une couleur unique, choisie loin de celles des autres ; les noms de ceux qui ont complété un texte sont sous ce texte.

**La règle de la plaque sans flou.** Une plaque est de la nuit à 86 % d'opacité. Pas de `backdrop-filter`, pas de verre dépoli.

## Shapes

Des plaques taillées : 2px pour les boutons, champs, lignes de liste et étiquettes ; 4px pour les panneaux, listes, encarts et la carte de connexion. Les bords sont des filets fins (1px) doublés ; le soulignement actif est un trait de 3px fait de deux lignes de 1px. Les runes suivent une grille de 24, trait de 1,5, extrémités carrées, angles vifs.

**Runes** (`src/ui/runes.tsx`). Glyphes inventés pour le projet, chacun bâti sur une hampe verticale que des marques qualifient : Correspondance (deux hampes liées par un chevron), Entropie (hampe brisée), Esprit (voile sous un point), Forces (traits obliques frappés), Matière (losange sur son assise), Prime (six rais brisés autour d'un cœur), Psyché (hampe enroulée), Temps (sablier), Vie (deux feuilles), plus les états `verrouille`, `decouvert`, `secret`, `apport`, `sceau`. Le **sceau de l'Atlas** est un cercle ivoire éteint portant neuf encoches aux couleurs des Sphères et le losange de Prime au centre. Une rune est décorative (`aria-hidden`) sauf si elle reçoit `label`.

## Components

### Buttons
Des plaques gravées, sobres au repos.
- **Shape:** coins de 2px, hauteur de 44px au moins, 24px de marge latérale.
- **Par défaut :** nuit de planche, bord `line-strong`, double filet intérieur, texte ivoire en graisse 500.
- **Hover / Focus :** le bord passe à l'or, le fond à la nuit relevée (160ms) ; focus en anneau d'or de 2px décalé de 2px.
- **Principal :** aplat d'or, texte en encre d'or graisse 700, filet intérieur sombre ; or vif au survol.
- **Discret :** filet simple `line`, fond transparent, aligné à gauche.

### Chips
- **Style :** `.tag` en trait seulement : bord en `currentColor`, texte de la Sphère courante, 0,875rem. `.tag-quiet` en ivoire pâle.

### Cards / Containers
- **Corner Style :** 4px.
- **Background :** plaque translucide.
- **Panneau :** bord `line` simple, 24px de marge. **Un seul double filet par page**, réservé au bloc principal (fiche ouverte, scène du MJ, fiche de royaume) et aux dialogues.
- **Liste :** bord `line-strong`, 3px de retrait, puis chaque ligne dans son propre filet `line` de 2px de rayon ; titre de ligne en IM Fell English 1,125rem, métadonnées en label ivoire éteint.
- **Encart provisoire (`.coming`) :** filet simple `line`, rune du sceau en or, texte ivoire éteint. Il disparaît section par section.
- **Carte de connexion :** 420px au plus, sceau centré, double filet à 4px, seule ombre portée.

### Inputs / Fields
- **Style :** libellé toujours visible au-dessus ; champ de 46px sur nuit profonde, bord `line-strong`, coins de 2px.
- **Focus :** le bord passe à l'or (anneau sans décalage) ; curseur d'or. Survol : bord ivoire pâle.
- **Error :** message sous le formulaire en couleur `danger`.

### Navigation
- **Bandeau :** chaque section porte la rune de sa Sphère (18px) puis son nom en petites capitales ivoire éteint. Survol : texte ivoire, rune pleine. Section active : texte ivoire et double filet d'or de 3px sous le nom, qui s'ouvre du centre (`scaleX` de 0,4 à 1 en 320ms).
- **Barre du bas (≤899px) :** même onglets en colonne, rune sur le nom, double filet actif à 4px du bas.
- **Compte :** mention « Démo » en italique dans un cartouche filet d'or ; « Se déconnecter » en lien souligné d'un filet.

### Atlas : la carte gravée
- **Plaques :** fiche du royaume et navigation des strates en plaque translucide, bord `line-strong` et double filet ; aucune barre de couleur sur un seul côté. Strate courante : texte ivoire dans un triple filet (or, nuit, `line-strong`), sans aplat.
- **Noms de royaume :** IM Fell English italique ivoire à contour d'encre serré, sans fond (couleur du royaume au survol ou à la sélection). **Noms de strate :** petites capitales or à 0,8 rem, gravés au sol.
- **Scène :** fond et brouillard #0d1026, champ d'étoiles sans saturation, sol du disque #0a0c1f à 0,93 d'opacité. Strates teintées du chaud au froid : proche #3d4a8a, Horizon #2c3670, lointaine #1f2656 (opacité 0,55, 0,75 pour la strate visée, 0,22 pour les autres). Géométrie sacrée, cercles de strate, lignes de ley et constellations tracés à l'encre d'or (#d8c79c) entre 0,35 et 0,45 d'opacité. Aucun post-traitement : ni bloom, ni vignette.

### Carte de lieu : les commandes
- **Places fixes :** outils à gauche, groupés par intention, en icônes de 36px avec infobulle ; recherche, table, affichage et carnet en haut à droite ; cadrage en bas à droite. Sous 900px, les outils s'ouvrent, nommés, depuis un seul bouton en bas à gauche.
- **Matière :** plaque de nuit **opaque**, filet d'or simple, coins de 4px et ombre courte. L'image de la carte est claire et chargée : la plaque translucide de l'Atlas n'y serait pas lisible.
- **Outil actif :** aplat d'or, le seul de l'écran.
- **Repères :** petit sceau de 26px au moins, rempli de la couleur du point assombrie, liseré et glyphe ivoire. La carte domine, les commandes restent fines.
- **Noms :** au survol ou à la sélection par défaut, encre à contour ivoire comme les noms imprimés. Jamais de rectangle sombre sur la carte.

### Mouvement
- `--ease-out` exponentielle ; 160ms pour les survols, 320ms pour le soulignement actif et l'entrée de la fiche (fondu et montée de 12 à 16px).
- Seuls la couleur, le fond, l'opacité et la transformation s'animent.
- `prefers-reduced-motion` ramène toutes les durées à 0,01ms.

## Do's and Don'ts

### Do:
- **Do** habiller tout bouton, case à cocher ou en-tête repliable. Le gris par défaut du navigateur ne doit jamais apparaître.
- **Do** tracer chaque bord en or : bordure de 1px plus filet intérieur, `line` ou `line-strong`.
- **Do** poser tout contenu flottant sur la plaque translucide (86 %), sans flou.
- **Do** donner à chaque section sa Sphère par `data-sphere` et sa rune dans l'onglet et le filet de titre.
- **Do** réserver IM Fell English SC aux noms, l'italique IM Fell English aux intros et états d'attente, Alegreya Sans au reste.
- **Do** thématiser les surfaces du navigateur : sélection en aplat d'or avec texte encre d'or, barre de défilement fine en `line-strong`, focus en anneau d'or de 2px, curseur de saisie en or.
- **Do** dessiner toute nouvelle icône comme une rune de la grille 24, trait 1,5, extrémités carrées.

### Don't:
- **Don't** employer de texte en dégradé.
- **Don't** mettre de verre ni de `backdrop-filter` sur une plaque.
- **Don't** marquer une plaque ou une ligne d'une barre de couleur sur un seul côté.
- **Don't** ajouter de surtitre en petites capitales au-dessus d'un titre (kicker, eyebrow).
- **Don't** utiliser d'emoji ni de glyphe Unicode comme icône ; ni futhark, ni runes détournées, ni symboles de l'éditeur, ni caractères d'écritures existantes.
- **Don't** remplir une région avec une couleur de Sphère ni utiliser de noir pur.
- **Don't** revenir au rail latéral d'application ni au parchemin beige.
- **Don't** ajouter de bloom de post-traitement à la scène, ni de halo ou d'ombre portée décorative aux plaques et au texte de l'interface (dans la scène, seuls les astres et l'éclat d'une révélation gardent un halo discret).
