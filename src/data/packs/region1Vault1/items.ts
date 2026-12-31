import type { ItemDefinition } from '@/types/game';

export const VAULT1_ITEMS: ItemDefinition[] = [
  {
    id: 'wpn_oathbreaker_edge',
    name: 'Cistern Oathblade',
    slot: 'weapon',
    description: 'Water-quenched steel etched with an erased sixth crest. Clean, lethal balance.',
    rarity: 'rare',
    visualWeapon: 'sword',
    skillName: 'Oathbreaker Arc',
    skillDescription: 'Wide Vault-steel slash forged to cleave stone constructs.',
    attackBonus: 11,
    value: 95,
  },
  {
    id: 'arm_cistern_signet_coat',
    name: 'Cistern Warden’s Coat',
    slot: 'armor',
    description: 'Waxed slate wool reinforced with brass pauldrons from Vault I’s guardian.',
    rarity: 'rare',
    visualOutfitColorIndex: 2,
    visualPauldrons: true,
    defenseBonus: 6,
    value: 110,
  },
  {
    id: 'relic_vault1_key_fragment',
    name: 'Vault I Key-Fragment',
    slot: 'quest',
    description: 'Cracked bronze key-half bearing Sir Haldor’s personal watchtower stamp.',
    rarity: 'relic',
    value: 0,
  },
];
