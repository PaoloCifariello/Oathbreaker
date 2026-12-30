import type { ItemDefinition } from '@/types/game';

export const ITEMS: ItemDefinition[] = [
  {
    id: 'wpn_traveler_blade',
    name: 'Traveler’s Iron Blade',
    slot: 'weapon',
    description: 'Nick-edged from road work, yet balanced cleanly at the crossguard.',
    rarity: 'common',
    visualWeapon: 'sword',
    attackBonus: 6,
    upgradeLevel: 0,
    rune: 'none',
    value: 25,
  },
  {
    id: 'wpn_smuggler_dirk',
    name: 'Smuggler’s Dirk',
    slot: 'weapon',
    description: 'A slender dusk-steel blade meant for narrow alleys and loose locks.',
    rarity: 'common',
    visualWeapon: 'dagger',
    attackBonus: 5,
    upgradeLevel: 0,
    rune: 'none',
    value: 25,
  },
  {
    id: 'wpn_ashwood_staff',
    name: 'Ashwood Focus Staff',
    slot: 'weapon',
    description: 'Wrapped in worn copper wire that hums softly near Vault stonework.',
    rarity: 'common',
    visualWeapon: 'staff',
    attackBonus: 5,
    upgradeLevel: 0,
    rune: 'none',
    value: 25,
  },
  {
    id: 'quest_unmarked_coin',
    name: 'Unmarked Silver Coin',
    slot: 'quest',
    description: 'Cold, heavy silver struck forty years ago. Its royal crest has been chiselled clean away.',
    rarity: 'relic',
    value: 0,
  },
  {
    id: 'mat_vault_shard',
    name: 'Raw Runeshard',
    slot: 'material',
    description: 'A warm splinter of pre-kingdom crystal. Smiths use these to reforge steel.',
    rarity: 'uncommon',
    value: 30,
  },
];

export const ITEM_BY_ID: Record<string, ItemDefinition> = Object.fromEntries(
  ITEMS.map((i) => [i.id, i]),
);
