import type { ItemDefinition } from '@/types/game';

/**
 * Pack-scoped regional coastal supplies sold by Toma at Saltwood Outfitter.
 * Core Arcane gear silhouettes (`wpn_ashwood_staff`, `arm_scholar_coat`, `hat_wanderer`, `hat_silver_circlet`)
 * live in src/data/items.ts and reuse existing core baked PNG sheets.
 */
export const SALTWOOD_COAST_ITEMS: ItemDefinition[] = [
  {
    id: 'cons_salt_flatbread',
    name: 'Saltwood Rosemary Flatbread',
    slot: 'consumable',
    description: 'Crisp oven-charred coastal flatbread brushed with olive oil and sea salt. Restores 26 HP.',
    rarity: 'common',
    availability: 'region2',
    regionTier: 2,
    healAmount: 26,
    value: 14,
  },
  {
    id: 'cons_tide_draught',
    name: 'Tide-Sage Draught',
    slot: 'consumable',
    description: 'Cool turquoise infusion brewed at the Enclave to steady nerves and mend wounds. Restores 38 HP.',
    rarity: 'uncommon',
    availability: 'region2',
    regionTier: 2,
    healAmount: 38,
    value: 22,
  },
];
