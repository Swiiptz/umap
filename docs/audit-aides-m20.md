# Aides de la fiche : sources et périmètre

Le wiki présente des extraits du texte original, puis des précisions de jeu. L’aide rapide et le récapitulatif pédagogique utilisent aussi des synthèses du livre de base **Mage : l’Ascension, édition 20e anniversaire, version française** présent localement dans `docs/`. Les numéros ci-dessous servent à la vérification interne. La présentation de cette édition est confirmée sur le [site de l’éditeur](https://www.arkhane-asylum.fr/jeu/Mage-Ascension-ed-20e-anniversaire/). Les mécaniques ont été recherchées dans le livre local, pas déduites de cette page commerciale.

## Sources consultées

- Création, budgets, progression : p. 250-257, 335-337.
- Attributs et spécialités : p. 273-275.
- Capacités principales et secondaires, leurs rangs et restrictions : p. 275-300.
- Historiques : p. 301-328, avec vérification des mécanismes particuliers d’Arcane, Avatar, Bibliothèque, Contacts, Culte, Destinée, Rêve et Totem.
- Arété, Volonté, Quintessence et Paradoxe : p. 328-333.
- Jets : p. 382 et suivantes ; santé et guérison : p. 406-409.
- Magie et rangs des neuf Sphères : p. 501-524.
- Focus : p. 566-602.

## Ce que l’aide affiche

Chaque attribut et capacité officielle de la fiche a des repères propres pour ses cinq scores, les règles de jet, les règles sans entraînement, les spécialités et un exemple. Les exemples de combinaisons sont explicitement présentés comme des propositions de jeu ; ce ne sont pas des difficultés officielles universelles.

Chaque Sphère a ses cinq rangs, ses combinaisons et limites importantes, le lien entre Arété et Volonté permanente, les spécialités et le tableau générique de difficulté et de Paradoxe. Les exceptions de Psyché, Esprit, Entropie et Temps sont signalées : le tableau générique ne les remplace pas.

Les réserves distinguent score permanent et dépense temporaire. La santé détaille les pénalités, l’absorption, le dépassement de la piste, les délais cumulatifs de guérison et les soins magiques. Les historiques gardent leurs échelles et les mécanismes particuliers disposent de compléments. Les rubriques de création, de focus et de progression ouvrent aussi leur aide.

## Corrections et limites explicites

- **Vol** signifie vol aérien, pas vol à la tire.
- **Aplomb** sert à soutenir une explication plausible de la magie ; ce n’est pas simplement le sang-froid.
- **Picoler** couvre la fête et les inhibitions sociales, pas la résistance aux toxines.
- **Folklore/Données DR** porte sur les peuples surnaturels.
- **Psyché 1** ne lit pas les pensées précises.
- **Vie 2** permet déjà les modifications personnelles mineures ; les créations et métamorphoses plus poussées demandent les rangs et combinaisons appropriés.
- La Volonté peut **reporter** le contrecoup, sans effacer le Paradoxe.
- Le bonus de **Totem** n’est pas égal au rang : les bénéfices détaillés remplacent cette ancienne approximation.
- **Cultures étrangères** existe dans l’application, mais aucune entrée autonome de ce nom n’a été retrouvée p. 298-300. Elle est présentée comme une capacité maison, sans inventer d’échelle officielle.
- Le livre décrit certains historiques au-delà de cinq points ; le plafond actuel de la fiche demeure une limite de l’application, signalée pour Bibliothèque et Contacts.
- L’aide explique les règles ; elle n’implémente pas une validation automatique de chaque exception, une résolution universelle des sorts, ni l’intégralité des suppléments. Les atouts et handicaps libres et objets personnels demandent toujours leur définition avec le conteur.

## Maintenance

`traitDetails.ts` porte les repères et exemples. `wikiDetails.ts` porte les compléments sourcés et corrections. `wiki.ts` reste le point d’accès public. Les extraits sélectionnés sont dans `bookExcerpts.json`. Le PDF reste local. Le livre de base mentionne les rangs optionnels 6 à 10. L’annexe « The Keys to the Universe » de Masters of the Art détaille les rangs 6 à 9 des neuf Sphères. Les 36 entrées de `archsphereExcerpts.json` associent passages anglais et traductions pour le wiki. Les équivalents français de Pattern, Gauntlet, Shroud, Pericarp, Shard Realm, Tellurian et Seekings sont recoupés avec la VF. Les tests vérifient la couverture des traits, la présence de leurs rangs propres, les règles à zéro point et les exceptions identifiées ; ils ne remplacent pas une relecture du livre.
