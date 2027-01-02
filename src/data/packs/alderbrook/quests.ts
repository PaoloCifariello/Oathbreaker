import type { QuestDefinition } from '@/types/game';

export const REGION1_QUESTS: QuestDefinition[] = [
  {
    id: 'mq_ironbound_silence',
    title: 'The Ironbound Silence',
    category: 'main',
    region: 'Alderbrook',
    summary:
      'Sir Haldor—one of the Five Oathkeepers—was found dead behind his barred tower door, his Vault-Key stolen and an unmarked silver coin on his tongue.',
    stageTitles: {
      dusk_arrival: 'quest.mq_ironbound_silence.title.dusk',
      night_pursuit: 'quest.mq_ironbound_silence.title.night',
    },
    stageSummaries: {
      dusk_arrival: 'quest.mq_ironbound_silence.summary.dusk',
      night_pursuit: 'quest.mq_ironbound_silence.summary.night',
    },
    stages: [
      {
        id: 'dusk_arrival',
        text: 'Get a room at The Copper Kettle',
      },
      {
        id: 'night_pursuit',
        text: 'Follow the cloaked runner across Alderbrook',
      },
      {
        id: 'gather_threads',
        text: 'Ask Rowan to unbar Haldor\'s tower',
      },
      {
        id: 'inspect_tower',
        text: 'Search inside Sir Haldor\'s watchtower',
      },
      {
        id: 'follow_north_trail',
        text: 'Follow tracks north to Old Mill Woods & Vault I',
      },
      {
        id: 'uncover_sanctum',
        text: 'Drain Vault I\'s atrium and search its Sanctum',
      },
    ],
  },
  {
    id: 'sq_maple_cottage',
    title: 'A Roof on Maple Lane',
    category: 'side',
    region: 'Alderbrook',
    summary:
      'A modest stone-and-timber cottage across the eastern brook stands empty. Ask Mirella about the deed.',
    stages: [
      { id: 'check_deed', text: 'Ask Mirella about the Maple Lane cottage' },
      { id: 'earn_standing', text: 'Save gold & standing for Maple Lane Cottage' },
    ],
  },
  {
    id: 'sq_whispering_rune',
    title: 'The Witness Beneath the Stone',
    category: 'companion',
    region: 'Alderbrook',
    summary:
      'Runesmith Maren Kael suspects the mossy Northern Arch keystone is humming with Vault resonance.',
    stages: [
      { id: 'inspect_arch_rune', text: 'Touch the Northern Arch keystone' },
      { id: 'share_findings', text: 'Report back to Maren by the brook' },
    ],
  },
];
