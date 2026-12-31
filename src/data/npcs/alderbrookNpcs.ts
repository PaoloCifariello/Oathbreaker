import type { NpcDefinition } from '@/types/game';

export const ALDERBROOK_NPCS: NpcDefinition[] = [
  {
    id: 'npc_sera',
    name: 'Sera Vance',
    title: 'Relic Hunter',
    role: 'companion',
    isCompanion: true,
    isRomanceable: true,
    bio: 'A quick-witted elven relic hunter who reached Alderbrook two days before the tremor. She insists she is only here for coin—her eyes say otherwise.',
    appearance: {
      ancestry: 'elf',
      skinIndex: 0,
      hairStyle: 'ponytail',
      hairColorIndex: 4, // Moon Silver
      eyeColorIndex: 1, // Emerald
      outfitColorIndex: 3, // Slate Shadow
      cloakColorIndex: 0, // Crimson Mantle
      accessory: 'scarf',
      weapon: 'dagger',
      weaponTier: 2,
      weaponRune: 'none',
    },
    behavior: 'idle',
    defaultDialogueId: 'dlg_sera',
    ambientLines: [
      'Funny how every "noble relic" smells like rusted blood.',
      'Watch your coin purse in a gold rush, traveler.',
      'A locked tower from the inside... neat trick.',
    ],
  },
  {
    id: 'npc_rowan',
    name: 'Rowan Hale',
    title: 'Oathsworn Squire',
    role: 'companion',
    isCompanion: true,
    isRomanceable: true,
    bio: 'Sir Haldor’s steadfast squire for six years. Torn between fierce loyalty to his fallen mentor and the unsettling clues left inside the tower.',
    appearance: {
      ancestry: 'human',
      skinIndex: 1,
      hairStyle: 'tousled',
      hairColorIndex: 1, // Chestnut
      eyeColorIndex: 0, // Cobalt
      outfitColorIndex: 1, // Steel Tunic
      cloakColorIndex: 2, // Midnight Cape
      accessory: 'none',
      weapon: 'sword',
      hasPauldrons: true,
      weaponTier: 1,
      weaponRune: 'none',
    },
    behavior: 'watch',
    defaultDialogueId: 'dlg_rowan',
    ambientLines: [
      'No one passed that stair last night. I was awake.',
      'Forty years of peace... undone by one tremor.',
      'Sir Haldor never broke an Oath. He couldn’t have.',
    ],
  },
  {
    id: 'npc_maren',
    name: 'Maren Kael',
    title: 'Wandering Runesmith',
    role: 'companion',
    isCompanion: true,
    isRomanceable: true,
    bio: 'A sharp-minded tiefling scholar of pre-kingdom runes. Warm, mischievously curious, and convinced the Five Vaults hold a secret far older than the war.',
    appearance: {
      ancestry: 'tiefling',
      skinIndex: 1, // Night Plum
      hairStyle: 'long',
      hairColorIndex: 2, // Raven Ink
      eyeColorIndex: 2, // Amber
      outfitColorIndex: 4, // Arcane Indigo
      cloakColorIndex: 3, // Twilight Plum
      accessory: 'wanderer_hat',
      weapon: 'staff',
      weaponTier: 2,
      weaponRune: 'frost',
    },
    behavior: 'idle',
    defaultDialogueId: 'dlg_maren',
    ambientLines: [
      'Listen closely—even the bridge stones are humming.',
      'Old runes never lie, even when chroniclers do.',
      'Frost binds, fire wakes, shadow remembers...',
    ],
  },
  {
    id: 'npc_bram',
    name: 'Bram Ironfoot',
    title: 'Master Blacksmith',
    role: 'merchant',
    bio: 'Alderbrook’s gruff dwarven smith. Keeps the warmest hearth in town and knows more about Vault-steel than he lets on.',
    appearance: {
      ancestry: 'dwarf',
      skinIndex: 0,
      hairStyle: 'braided',
      hairColorIndex: 3, // Copper Ember
      eyeColorIndex: 2, // Amber
      outfitColorIndex: 2, // Wine Velvet / Forge Apron
      cloakColorIndex: -1,
      accessory: 'none',
      weapon: 'hammer',
      weaponTier: 3,
      weaponRune: 'fire',
    },
    behavior: 'smith',
    defaultDialogueId: 'dlg_bram',
    ambientLines: [
      'Bring me Vault-shards and honest steel—I’ll make it sing.',
      'Third Oath says never forge Vault-silver. Doesn’t say a word about runes.',
      'Good blade’s like a good friend: balanced when it counts.',
    ],
  },
  {
    id: 'npc_mirella',
    name: 'Mirella',
    title: 'Keeper of The Copper Kettle',
    role: 'romance',
    isRomanceable: true,
    bio: 'Sharp-tongued, warm-hearted owner of Alderbrook’s inn. Nothing enters town without crossing her threshold or her ledgers.',
    appearance: {
      ancestry: 'human',
      skinIndex: 2,
      hairStyle: 'bob',
      hairColorIndex: 3, // Copper Ember
      eyeColorIndex: 1, // Emerald
      outfitColorIndex: 2, // Wine Velvet
      cloakColorIndex: -1,
      accessory: 'circlet',
      weapon: 'none',
    },
    behavior: 'idle',
    defaultDialogueId: 'dlg_mirella',
    ambientLines: [
      'Ale’s cold, stew’s hot, and rumors are free if you smile nicely.',
      'Half the strangers in town wear clean boots and dirty secrets.',
      'Careful, darling—Cinder bites if you skip his chin scratches.',
    ],
  },
  {
    id: 'npc_pip',
    name: 'Pip of Willowfen',
    title: 'Tavern Bard',
    role: 'villager',
    bio: 'A sunlit-haired minstrel who turns village gossip into ballads before the ink dries.',
    appearance: {
      ancestry: 'human',
      skinIndex: 0,
      hairStyle: 'tousled',
      hairColorIndex: 0, // Sunburst Gold
      eyeColorIndex: 0, // Cobalt
      outfitColorIndex: 4, // Arcane Indigo
      cloakColorIndex: 0, // Crimson Mantle
      accessory: 'none',
      weapon: 'lute',
    },
    behavior: 'bard',
    defaultDialogueId: 'dlg_pip',
    ambientLines: [
      '♪ Five heroes marched in silver light... ♪',
      '♪ Four keys left when dusk turns bright... ♪',
      'Don’t mind me—just rhyming "murder" with "further."',
    ],
  },
  {
    id: 'npc_corin',
    name: 'Corin Weaver',
    title: 'Outfitter & Dyer',
    role: 'merchant',
    bio: 'A cheerful traveling tailor who set up beside Alderbrook’s flower cart, selling cloaks, hats, blades, and rich fabric dyes.',
    appearance: {
      ancestry: 'human',
      skinIndex: 1,
      hairStyle: 'bob',
      hairColorIndex: 1,
      eyeColorIndex: 2,
      outfitColorIndex: 0,
      cloakColorIndex: 3,
      accessory: 'scarf',
      weapon: 'none',
    },
    behavior: 'idle',
    defaultDialogueId: 'dlg_corin',
    ambientLines: [
      'Fresh cloaks, pointed hats, and genuine indigo dye!',
      'A sharp outfit makes half the monsters think twice.',
      'Need a dirk, staff, or bow? Step right up!',
    ],
  },
];
