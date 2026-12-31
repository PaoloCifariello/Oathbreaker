import type { AncestryDefinition, AncestryId } from '@/types/game';

/**
 * Shared visual sprite anatomies & skin color ramps used by characterCompositor.ts
 * (NPCs, enemies, and hero) and CharacterCreator.tsx. Kept at src/data/ root as shared art data.
 */
export const ANCESTRIES: AncestryDefinition[] = [
  {
    id: 'human',
    name: 'Human',
    tagline: 'Adaptable travelers of Aurelia\'s coastal roads and market towns.',
    perkName: 'Silver Tongue',
    perkDescription: 'Locals open up more easily; unlocks extra persuasion & barter lines.',
    skinRamps: [
      { name: 'Warm Ivory', outline: '#4d2b22', shadow: '#cc9172', base: '#f0bc99', highlight: '#ffe0c7' },
      { name: 'Sunlit Honey', outline: '#47261a', shadow: '#b3744f', base: '#d99a6c', highlight: '#f2bd94' },
      { name: 'Olive Bronze', outline: '#3d2015', shadow: '#8c5538', base: '#b5744f', highlight: '#d49670' },
      { name: 'Deep Umber', outline: '#26140e', shadow: '#543021', base: '#784833', highlight: '#9e684e' },
      { name: 'Fair Porcelain', outline: '#52342e', shadow: '#d9a796', base: '#f7d6c4', highlight: '#fff0e6' },
      { name: 'Rich Mahogany', outline: '#1e0f0a', shadow: '#3d2117', base: '#593424', highlight: '#7d4d38' },
    ],
  },
  {
    id: 'elf',
    name: 'Elf',
    tagline: 'Keen-eyed wanderers who still remember the songs sung before the War.',
    perkName: 'Keen Sight',
    perkDescription: 'Spots faint ancient inscriptions, hidden switches, and unspoken tells.',
    hasPointedEars: true,
    skinRamps: [
      { name: 'Alabaster', outline: '#4a2e2c', shadow: '#cfa095', base: '#f2cec4', highlight: '#ffebe3' },
      { name: 'Golden Dawn', outline: '#4a2b1d', shadow: '#c28865', base: '#e6ae87', highlight: '#ffd4b3' },
      { name: 'Dusk Violet', outline: '#2d2138', shadow: '#6d5c82', base: '#9684ad', highlight: '#bfb0d4' },
      { name: 'Deep Cedar', outline: '#291610', shadow: '#613829', base: '#875440', highlight: '#ad7760' },
    ],
  },
  {
    id: 'dwarf',
    name: 'Dwarf',
    tagline: 'Stout crafters and vault-delvers with an eye for honest steel.',
    perkName: 'Forge-Wise',
    perkDescription: 'Blacksmith upgrades cost less, and forged steel whispers its flaws to you.',
    hasBeardByDefault: true,
    skinRamps: [
      { name: 'Hearth Ruddy', outline: '#4a241c', shadow: '#bd7c62', base: '#e3a286', highlight: '#ffc7ad' },
      { name: 'Weathered Tan', outline: '#3e2115', shadow: '#9c6343', base: '#c48660', highlight: '#e3aa84' },
      { name: 'Ironstone', outline: '#2b2524', shadow: '#736562', base: '#998884', highlight: '#bfb0ac' },
    ],
  },
  {
    id: 'orc',
    name: 'Orc',
    tagline: 'Broad-shouldered oath-keepers respected by sellswords and smiths alike.',
    perkName: 'Unbroken Resolve',
    perkDescription: 'Intimidating presence in tough talks; steadier timing when parrying heavy blows.',
    hasTusks: true,
    hasPointedEars: true,
    skinRamps: [
      { name: 'Moss Green', outline: '#1c2b1a', shadow: '#446b3b', base: '#639454', highlight: '#8cbf7a' },
      { name: 'Sage Bark', outline: '#20291c', shadow: '#546b4c', base: '#76916b', highlight: '#9fb893' },
      { name: 'Ash Olive', outline: '#242622', shadow: '#5c6156', base: '#808778', highlight: '#a8b09f' },
    ],
  },
  {
    id: 'goblin',
    name: 'Goblin',
    tagline: 'Quick-fingered, sharp-tongued opportunists who notice every loose coin.',
    perkName: 'Nimble Knack',
    perkDescription: 'Finds extra trinkets and coins in chests, and reads street gossip effortlessly.',
    hasWideEars: true,
    skinRamps: [
      { name: 'Briar Leaf', outline: '#1e2e16', shadow: '#537d32', base: '#7aa847', highlight: '#a8d46c' },
      { name: 'Fern Jade', outline: '#182b22', shadow: '#396e52', base: '#549671', highlight: '#81c29b' },
      { name: 'Ochre Moss', outline: '#2d2914', shadow: '#786b2d', base: '#a39445', highlight: '#ccb966' },
    ],
  },
  {
    id: 'dragonkin',
    name: 'Dragonkin',
    tagline: 'Proud scale-born travelers carrying ancient ember blood in their veins.',
    perkName: 'Cinder Blood',
    perkDescription: 'Natural warmth against frost and fire; resonates strongly with Vault runes.',
    hasHorns: 'dragon',
    hasTail: 'dragon',
    skinRamps: [
      { name: 'Emerald Scale', outline: '#122922', shadow: '#266953', base: '#3d9978', highlight: '#71c9a5' },
      { name: 'Ember Crimson', outline: '#361314', shadow: '#852828', base: '#ba413c', highlight: '#e67467' },
      { name: 'Cobalt Tide', outline: '#142136', shadow: '#2b4f82', base: '#4576b5', highlight: '#7ba9e0' },
      { name: 'Gilded Brass', outline: '#382411', shadow: '#8f6024', base: '#c78f3c', highlight: '#f0c46c' },
    ],
  },
  {
    id: 'tiefling',
    name: 'Tiefling',
    tagline: 'Horned wanderers with quick charm and a knack for seeing through pious lies.',
    perkName: 'Oath-Skeptic',
    perkDescription: 'Sees through flattery and false piety; unlocks clever charm & shadow insights.',
    hasHorns: 'tiefling',
    hasPointedEars: true,
    hasTail: 'tiefling',
    skinRamps: [
      { name: 'Garnet Red', outline: '#361218', shadow: '#872a36', base: '#bd4450', highlight: '#e67780' },
      { name: 'Night Plum', outline: '#24142b', shadow: '#5c346e', base: '#87539e', highlight: '#b884cf' },
      { name: 'Slate Indigo', outline: '#181c30', shadow: '#3c4978', base: '#5d6fa8', highlight: '#8ea0d6' },
      { name: 'Warm Peach', outline: '#452424', shadow: '#b5736e', base: '#db9b95', highlight: '#f7c8c3' },
    ],
  },
];

export const ANCESTRY_BY_ID: Record<AncestryId, AncestryDefinition> = Object.fromEntries(
  ANCESTRIES.map((a) => [a.id, a]),
) as Record<AncestryId, AncestryDefinition>;
