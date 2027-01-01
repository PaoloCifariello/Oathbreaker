import type { NpcDefinition } from '@/types/game';

export const ALDERBROOK_NPCS: NpcDefinition[] = [
  {
    id: 'npc_sera',
    name: 'Sera Vance',
    title: 'Relic Hunter',
    role: 'companion',
    isCompanion: true,
    isRomanceable: true,
    region: 'Alderbrook',
    lastKnownLocation: 'Alderbrook · Village Square',
    bio: 'Quick-witted elven relic hunter carrying an unmarked silver coin. Claims she is only here for gold.',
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
      'A locked tower... neat trick.',
      'Watch your purse in a gold rush.',
      'Old relics smell like old lies.',
    ],
    ambientBarks: [
      {
        id: 'sera_inn_coin',
        textKey: 'bark.inn.sera_coin',
        when: [{ fact: 'core.mapId', op: 'eq', value: 'alderbrook_inn_int' }],
      },
    ],
  },
  {
    id: 'npc_rowan',
    name: 'Rowan Hale',
    title: 'Oathsworn Squire',
    role: 'companion',
    isCompanion: true,
    isRomanceable: true,
    region: 'Alderbrook',
    lastKnownLocation: 'Alderbrook · Watchtower Steps',
    bio: 'Sir Haldor\'s steadfast squire for six years. Torn between loyalty to his fallen mentor and the tower\'s secret.',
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
      'No one passed that stair last night.',
      'Forty years of peace, shaken.',
      'Sir Haldor kept his Oaths.',
    ],
  },
  {
    id: 'npc_maren',
    name: 'Maren Kael',
    title: 'Wandering Runesmith',
    role: 'companion',
    isCompanion: true,
    isRomanceable: true,
    region: 'Alderbrook',
    lastKnownLocation: 'Alderbrook · East Brook',
    bio: 'Sharp-minded tiefling runesmith studying Vault resonance along the riverbed. Warm and mischievously curious.',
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
      'Hear that? The riverbed is humming.',
      'Old runes never lie.',
      'Frost binds, fire wakes...',
    ],
    ambientBarks: [
      {
        id: 'maren_alderbrook_hum',
        textKey: 'bark.maren.alderbrook_hum',
        when: [{ fact: 'core.mapId', op: 'eq', value: 'alderbrook' }],
      },
      {
        id: 'maren_harbor_salt',
        textKey: 'bark.maren.harbor_salt',
        when: [{ fact: 'core.mapId', op: 'eq', value: 'saltwood_harbor' }],
      },
    ],
  },
  {
    id: 'npc_bram',
    name: 'Bram Ironfoot',
    title: 'Master Blacksmith',
    role: 'merchant',
    region: 'Alderbrook',
    lastKnownLocation: 'Alderbrook · Hearth & Anvil',
    bio: 'Gruff dwarven master smith. Reforges steel up to +5 and binds elemental runes into blades.',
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
      'Bring Runeshards—I\'ll make steel sing.',
      'Honest fire keeps runes tame.',
      'Good blade\'s balanced when it counts.',
    ],
    ambientBarks: [
      {
        id: 'bram_day_coal',
        textKey: 'bark.bram.day_coal',
        timePhase: 'day',
        when: [{ fact: 'core.mapId', op: 'neq', value: 'alderbrook_inn_int' }],
      },
      {
        id: 'bram_dusk_pint',
        textKey: 'bark.bram.dusk_pint',
        timePhase: 'dusk',
        when: [{ fact: 'core.mapId', op: 'neq', value: 'alderbrook_inn_int' }],
      },
      {
        id: 'bram_inn_pint',
        textKey: 'bark.inn.bram_pint',
        when: [{ fact: 'core.mapId', op: 'eq', value: 'alderbrook_inn_int' }],
      },
    ],
  },
  {
    id: 'npc_mirella',
    name: 'Mirella',
    title: 'Keeper of The Copper Kettle',
    role: 'romance',
    isRomanceable: true,
    region: 'Alderbrook',
    lastKnownLocation: 'Alderbrook · The Copper Kettle',
    bio: 'Warm-hearted, sharp-tongued keeper of the village inn. Nothing enters Alderbrook without crossing her ledgers.',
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
      'Stew\'s hot, rumors are free.',
      'Clean boots, dirty secrets today.',
      'Scratch Cinder\'s chin for luck.',
    ],
    ambientBarks: [
      { id: 'mirella_day_cinder', textKey: 'bark.mirella.day_cinder', timePhase: 'day' },
      { id: 'mirella_dusk_gossip', textKey: 'bark.mirella.dusk_gossip', timePhase: 'dusk' },
    ],
  },
  {
    id: 'npc_pip',
    name: 'Pip of Willowfen',
    title: 'Tavern Bard',
    role: 'villager',
    region: 'Alderbrook',
    lastKnownLocation: 'Alderbrook · Village Fountain',
    bio: 'Sunlit-haired minstrel who knows an old, forbidden sixth verse to the ballad of the Five Oaths.',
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
      'Rhyming "murder" is tricky...',
    ],
    ambientBarks: [
      {
        id: 'pip_day_string',
        textKey: 'bark.pip.day_string',
        timePhase: 'day',
        when: [{ fact: 'core.mapId', op: 'neq', value: 'alderbrook_inn_int' }],
      },
      {
        id: 'pip_dusk_crowd',
        textKey: 'bark.pip.dusk_crowd',
        timePhase: 'dusk',
        when: [{ fact: 'core.mapId', op: 'neq', value: 'alderbrook_inn_int' }],
      },
      {
        id: 'pip_inn_song_1',
        textKey: 'bark.inn.pip_song_1',
        when: [{ fact: 'core.mapId', op: 'eq', value: 'alderbrook_inn_int' }],
      },
      {
        id: 'pip_inn_tune',
        textKey: 'bark.inn.pip_tune',
        when: [{ fact: 'core.mapId', op: 'eq', value: 'alderbrook_inn_int' }],
      },
    ],
  },
  {
    id: 'npc_corin',
    name: 'Corin Weaver',
    title: 'Outfitter & Dyer',
    role: 'merchant',
    region: 'Alderbrook',
    lastKnownLocation: 'Alderbrook · Outfitter Stall',
    bio: 'Traveling tailor and dyer stocking hats, cloaks, blades, and rich fabric dyes by the flower cart.',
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
      'Fresh cloaks & indigo dye!',
      'Pointed hats, bows & cowls!',
      'Need a fresh tunic dye?',
    ],
    ambientBarks: [
      { id: 'corin_day_indigo', textKey: 'bark.corin.day_indigo', timePhase: 'day' },
      { id: 'corin_dusk_brother', textKey: 'bark.corin.dusk_brother', timePhase: 'dusk' },
    ],
  },
  {
    id: 'npc_barnaby',
    name: 'Old Barnaby',
    title: 'Taproom Regular',
    role: 'villager',
    region: 'Alderbrook',
    lastKnownLocation: 'Alderbrook · The Copper Kettle',
    bio: 'Silver-whiskered tavern fixture who measures every evening by Mirella\'s spiced cider cask.',
    appearance: {
      ancestry: 'human',
      bodyFrame: 'male',
      skinIndex: 1,
      hairStyle: 'tousled',
      hairColorIndex: 4, // Silver-grey
      eyeColorIndex: 2, // Amber
      outfitColorIndex: 0, // Warm Forest/Earth Tunic
      cloakColorIndex: -1,
      accessory: 'none',
      weapon: 'none',
    },
    behavior: 'idle',
    defaultDialogueId: 'dlg_barnaby',
    ambientLines: [
      'Hic--I swear that floorboard moved first!',
      'Mirella! Pour the good stuff--the watchtower\'s spinning again!',
    ],
    ambientBarks: [
      { id: 'barnaby_inn_1', textKey: 'bark.inn.barnaby_1' },
      { id: 'barnaby_inn_2', textKey: 'bark.inn.barnaby_2' },
    ],
  },
  {
    id: 'npc_tamsin',
    name: 'Tamsin',
    title: 'Traveling Peddler',
    role: 'villager',
    region: 'Alderbrook',
    lastKnownLocation: 'Alderbrook · The Copper Kettle',
    bio: 'Sharp-tongued road peddler with bone dice in her coat and an ear for east-road trouble.',
    appearance: {
      ancestry: 'human',
      bodyFrame: 'female',
      skinIndex: 2,
      hairStyle: 'ponytail',
      hairColorIndex: 2, // Raven Ink
      eyeColorIndex: 1, // Emerald
      outfitColorIndex: 3, // Slate Shadow
      cloakColorIndex: 1, // Earth Cloak
      accessory: 'scarf',
      weapon: 'none',
    },
    behavior: 'idle',
    defaultDialogueId: 'dlg_tamsin',
    ambientLines: ['Bone dice never lie--only the folk rolling them.'],
    ambientBarks: [{ id: 'tamsin_inn_1', textKey: 'bark.inn.tamsin_1' }],
  },
];
