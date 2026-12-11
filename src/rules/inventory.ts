
export const ITEM_TYPES = ["équipement", "arme", "Prodige", "Fétiche", "Appareil", "Talisman", "consommable"] as const;
export interface ItemBonus { trait: string; dice: number; difficulty: number }
export interface InventoryItem {
  id: string;
  name: string;
  type: typeof ITEM_TYPES[number];
  description: string;
  quantity: number;
  active: boolean;
  bonuses: ItemBonus[];
  arete?: number;
  quintessence?: number;
  powers?: string;
}

/** Les valeurs propres d'un Prodige ne modifient jamais automatiquement celles du porteur. */
export function bonusesFor(items: InventoryItem[] | undefined, trait: string): ItemBonus {
  return (items ?? []).filter((item) => item.active && item.quantity > 0)
    .flatMap((item) => item.bonuses).filter((bonus) => bonus.trait === trait)
    .reduce((sum, bonus) => ({ trait, dice: sum.dice + bonus.dice, difficulty: sum.difficulty + bonus.difficulty }), { trait, dice: 0, difficulty: 0 });
}

