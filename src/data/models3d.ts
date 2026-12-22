/**
 * Catalogue des modèles 3D plaçables sur les cartes de lieux.
 * Tous viennent des packs Kenney (licence CC0), rangés dans public/models/<pack>/.
 * `size` : largeur au sol par défaut, en pixels de l'image de la carte (le zoom la met à l'échelle).
 */

export interface ModelEntry {
  id: string;
  label: string;
  group: ModelGroup;
  size: number;
}

export const MODEL_GROUPS = ["Ville moderne", "Véhicules", "Médiéval", "Gothique", "Technocratie", "Nature et féerie", "Personnages"] as const;
export type ModelGroup = (typeof MODEL_GROUPS)[number];

const m = (id: string, label: string, group: ModelGroup, size: number): ModelEntry => ({ id, label, group, size });

export const MODELS: ModelEntry[] = [
  m("city-kit-commercial/building-a", "Immeuble de briques", "Ville moderne", 30),
  m("city-kit-commercial/building-b", "Immeuble à corniche", "Ville moderne", 30),
  m("city-kit-commercial/building-c", "Immeuble de bureaux", "Ville moderne", 30),
  m("city-kit-commercial/building-d", "Boutiques", "Ville moderne", 30),
  m("city-kit-commercial/building-e", "Immeuble d'angle", "Ville moderne", 30),
  m("city-kit-commercial/building-h", "Grand magasin", "Ville moderne", 34),
  m("city-kit-commercial/building-skyscraper-a", "Tour de verre", "Ville moderne", 28),
  m("city-kit-commercial/building-skyscraper-b", "Gratte-ciel", "Ville moderne", 28),
  m("city-kit-commercial/building-skyscraper-c", "Siège de société", "Ville moderne", 30),
  m("city-kit-suburban/building-type-a", "Maison", "Ville moderne", 22),
  m("city-kit-suburban/building-type-c", "Maison à étage", "Ville moderne", 22),
  m("city-kit-suburban/building-type-f", "Pavillon", "Ville moderne", 22),
  m("city-kit-suburban/building-type-k", "Maison de ville", "Ville moderne", 22),
  m("city-kit-suburban/building-type-p", "Villa", "Ville moderne", 26),
  m("city-kit-suburban/tree-large", "Arbre de square", "Ville moderne", 10),

  m("car-kit/sedan", "Berline", "Véhicules", 10),
  m("car-kit/taxi", "Taxi", "Véhicules", 10),
  m("car-kit/police", "Voiture de police", "Véhicules", 10),
  m("car-kit/ambulance", "Ambulance", "Véhicules", 12),
  m("car-kit/van", "Fourgonnette", "Véhicules", 11),
  m("car-kit/truck", "Camion", "Véhicules", 13),
  m("car-kit/firetruck", "Pompiers", "Véhicules", 14),
  m("car-kit/suv-luxury", "Berline noire", "Véhicules", 11),

  m("castle-kit/tower-square", "Tour carrée", "Médiéval", 16),
  m("castle-kit/tower-hexagon-base", "Tour ronde", "Médiéval", 16),
  m("castle-kit/tower-top", "Donjon", "Médiéval", 16),
  m("castle-kit/gate", "Porte fortifiée", "Médiéval", 20),
  m("castle-kit/wall", "Rempart", "Médiéval", 16),
  m("castle-kit/bridge-draw", "Pont-levis", "Médiéval", 16),
  m("castle-kit/flag", "Étendard", "Médiéval", 6),
  m("castle-kit/siege-trebuchet", "Trébuchet", "Médiéval", 14),
  m("fantasy-town-kit/windmill", "Moulin à vent", "Médiéval", 20),
  m("fantasy-town-kit/watermill", "Moulin à eau", "Médiéval", 20),
  m("fantasy-town-kit/fountain-round-detail", "Fontaine", "Médiéval", 14),
  m("fantasy-town-kit/stall", "Étal", "Médiéval", 9),
  m("fantasy-town-kit/stall-red", "Étal rouge", "Médiéval", 9),
  m("fantasy-town-kit/stall-green", "Étal vert", "Médiéval", 9),
  m("fantasy-town-kit/cart", "Charrette", "Médiéval", 9),
  m("fantasy-town-kit/cart-high", "Chariot bâché", "Médiéval", 10),
  m("fantasy-town-kit/lantern", "Lanterne", "Médiéval", 5),
  m("fantasy-town-kit/banner-red", "Bannière rouge", "Médiéval", 6),
  m("fantasy-town-kit/banner-green", "Bannière verte", "Médiéval", 6),

  m("graveyard-kit/crypt", "Crypte", "Gothique", 16),
  m("graveyard-kit/crypt-a", "Mausolée", "Gothique", 14),
  m("graveyard-kit/crypt-large", "Grande crypte", "Gothique", 20),
  m("graveyard-kit/gravestone-cross", "Tombe à croix", "Gothique", 5),
  m("graveyard-kit/gravestone-round", "Pierre tombale", "Gothique", 5),
  m("graveyard-kit/gravestone-decorative", "Tombe ornée", "Gothique", 5),
  m("graveyard-kit/cross-column", "Calvaire", "Gothique", 6),
  m("graveyard-kit/iron-fence", "Grille de fer", "Gothique", 10),
  m("graveyard-kit/iron-fence-border-gate", "Portail de fer", "Gothique", 12),
  m("graveyard-kit/lightpost-double", "Réverbère", "Gothique", 6),
  m("graveyard-kit/lantern-candle", "Lanterne à bougie", "Gothique", 4),
  m("graveyard-kit/candle-multiple", "Cierges", "Gothique", 4),
  m("graveyard-kit/altar-stone", "Autel de pierre", "Gothique", 9),
  m("graveyard-kit/coffin", "Cercueil", "Gothique", 7),
  m("graveyard-kit/pillar-obelisk", "Obélisque", "Gothique", 6),
  m("graveyard-kit/urn-round", "Urne", "Gothique", 4),
  m("graveyard-kit/fire-basket", "Brasero", "Gothique", 5),
  m("graveyard-kit/pine-crooked", "Pin tordu", "Gothique", 9),

  m("space-kit/satelliteDish_large", "Antenne parabolique", "Technocratie", 14),
  m("space-kit/machine_generator", "Générateur", "Technocratie", 9),
  m("space-kit/machine_wireless", "Émetteur", "Technocratie", 8),
  m("space-kit/hangar_roundGlass", "Dôme de verre", "Technocratie", 20),
  m("space-kit/structure_detailed", "Structure", "Technocratie", 14),
  m("space-kit/rover", "Véhicule d'exploration", "Technocratie", 11),
  m("space-kit/craft_speederA", "Engin volant", "Technocratie", 12),
  m("space-kit/turret_single", "Tourelle", "Technocratie", 8),
  m("space-kit/desk_computer", "Poste de travail", "Technocratie", 7),
  m("space-kit/rock_crystalsLargeA", "Cristaux", "Technocratie", 10),

  m("nature-kit/statue_ring", "Cercle de pierre", "Nature et féerie", 14),
  m("nature-kit/stone_tallA", "Menhir", "Nature et féerie", 6),
  m("nature-kit/stone_tallE", "Pierre levée", "Nature et féerie", 6),
  m("nature-kit/statue_obelisk", "Obélisque ancien", "Nature et féerie", 6),
  m("nature-kit/statue_head", "Tête de pierre", "Nature et féerie", 8),
  m("nature-kit/statue_column", "Colonne", "Nature et féerie", 5),
  m("nature-kit/mushroom_redGroup", "Cercle de champignons", "Nature et féerie", 7),
  m("nature-kit/mushroom_tanTall", "Champignon géant", "Nature et féerie", 6),
  m("nature-kit/campfire_stones", "Feu de camp", "Nature et féerie", 6),
  m("nature-kit/tent_detailedOpen", "Tente", "Nature et féerie", 11),
  m("nature-kit/tree_oak_dark", "Chêne sombre", "Nature et féerie", 12),
  m("nature-kit/tree_pineDefaultA", "Sapin", "Nature et féerie", 9),
  m("nature-kit/tree_fat", "Arbre ancien", "Nature et féerie", 12),
  m("nature-kit/log_stack", "Bûches", "Nature et féerie", 7),
  m("nature-kit/plant_bushLarge", "Buisson", "Nature et féerie", 7),
  m("fantasy-town-kit/tree", "Arbre", "Nature et féerie", 10),
  m("fantasy-town-kit/tree-crooked", "Arbre tordu", "Nature et féerie", 10),
  m("fantasy-town-kit/tree-high-round", "Peuplier", "Nature et féerie", 8),
  m("fantasy-town-kit/rock-large", "Rocher", "Nature et féerie", 9),
  m("fantasy-town-kit/rock-wide", "Dalle rocheuse", "Nature et féerie", 10),

  m("graveyard-kit/character-ghost", "Spectre", "Personnages", 5),
  m("graveyard-kit/character-vampire", "Vampire", "Personnages", 5),
  m("graveyard-kit/character-skeleton", "Squelette", "Personnages", 5),
  m("graveyard-kit/character-keeper", "Gardien", "Personnages", 5),
  m("space-kit/astronautA", "Homme en combinaison", "Personnages", 5),
  m("space-kit/alien", "Créature", "Personnages", 5),
];

/**
 * Modèles qui vivent : flamme, cristal ou pierre qui luit, et sa fumée.
 * `at` : hauteur du foyer, `size` : largeur de la lueur, en largeurs au sol du modèle.
 */
export const LIVING_MODELS: Record<string, { color: string; at: number; size: number; smoke?: boolean }> = {
  "nature-kit/campfire_stones": { color: "#ffb35c", at: 0.12, size: 0.9, smoke: true },
  "graveyard-kit/fire-basket": { color: "#ffb35c", at: 0.36, size: 0.9, smoke: true },
  "graveyard-kit/candle-multiple": { color: "#ffd98a", at: 0.7, size: 0.9 },
  "graveyard-kit/lantern-candle": { color: "#ffd98a", at: 0.7, size: 0.9 },
  "space-kit/rock_crystalsLargeA": { color: "#b79bff", at: 0.25, size: 0.6 },
  "nature-kit/statue_ring": { color: "#8fe8d6", at: 0.7, size: 0.5 },
};

/** Facteur commun : les tailles ci-dessus restent lisibles quand la carte est vue en entier. */
export const MODEL_SCALE = 1.6;
/** Inclinaison de la vue : un pixel de hauteur remonte d'autant à l'écran. */
export const MODEL_TILT = 0.58;
/** Largeur au sol d'un modèle posé, en pixels de l'image. */
export const modelFootprint = (id: string | undefined, size = 1) => (MODELS.find((x) => x.id === id)?.size ?? 10) * size * MODEL_SCALE;

export const modelById = (id: string | undefined) => MODELS.find((x) => x.id === id);
export const modelUrl = (id: string) => `${import.meta.env.BASE_URL}models/${id}.glb`;
export const modelPreview = (id: string) => {
  const [pack, name] = id.split("/");
  return `${import.meta.env.BASE_URL}models/${pack}/previews/${name}.webp`;
};
