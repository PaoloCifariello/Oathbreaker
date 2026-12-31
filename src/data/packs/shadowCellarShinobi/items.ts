import type { ItemDefinition } from '@/types/game';

/**
 * Pack-scoped coastal supplies sold by Brack at the Under-Dock Fence.
 * All 6 Shinobi gear silhouettes already live in src/data/items.ts and reuse core baked PNGs.
 */
export const SHADOW_CELLAR_ITEMS: ItemDefinition[] = [
  {
    id: 'cons_brine_tonic',
    name: 'Saltwood Herbal Tonic',
    slot: 'consumable',
    description: 'Bitter sea-fennel tonic brewed beneath the piers. Restores 30 HP.',
    rarity: 'common',
    availability: 'shadow_mentor',
    regionTier: 2,
    healAmount: 30,
    value: 18,
  },
  {
    id: 'cons_ash_vial',
    name: 'Ash-Vial',
    slot: 'consumable',
    description: 'Sharp smoked-salt vial that clears all active technique cooldowns at once.',
    rarity: 'uncommon',
    availability: 'shadow_mentor',
    regionTier: 2,
    resetTechniqueCooldowns: true,
    value: 20,
  },
];
