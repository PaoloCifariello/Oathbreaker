import type { QuestDefinition } from '@/types/game';

export const REGION1_QUESTS: QuestDefinition[] = [
  {
    id: 'mq_ironbound_silence',
    title: 'The Ironbound Silence',
    category: 'main',
    region: 'Alderbrook',
    summary:
      'Sir Haldor—one of the Five Oathkeepers who sealed the ancient Vaults forty years ago—was found dead behind his own barred tower door. His Vault-Key is missing, and an erased silver coin was left on his tongue.',
    stages: [
      {
        id: 'gather_threads',
        text: 'Ask around Alderbrook Square, inspect Sir Haldor’s sealed tower, and learn who arrived before the tremor.',
      },
      {
        id: 'speak_rowan_and_sera',
        text: 'Compare what Haldor’s squire Rowan knows with relic-hunter Sera’s account by the fountain.',
      },
      {
        id: 'prepare_for_hills',
        text: 'All leads point north past the Stone Arch toward Vault I (The Sunken Cistern). Speak with Blacksmith Bram to prepare your gear.',
      },
    ],
  },
  {
    id: 'sq_maple_cottage',
    title: 'A Roof on Maple Lane',
    category: 'side',
    region: 'Alderbrook',
    summary:
      'A modest stone-and-timber cottage across the eastern brook stands empty. With enough coin and renown in town, you could buy the deed and make it your own.',
    stages: [
      {
        id: 'check_deed',
        text: 'Inspect the modest cottage across the eastern brook and ask Innkeeper Mirella who holds the deed.',
      },
      {
        id: 'earn_standing',
        text: 'Earn coin and local trust in Alderbrook to claim the Maple Lane cottage (unlocks full furnishing & cohabitation in Milestone 4).',
      },
    ],
  },
  {
    id: 'sq_whispering_rune',
    title: 'The Witness Beneath the Stone',
    category: 'companion',
    region: 'Alderbrook',
    summary:
      'Wandering runesmith Maren Kael noticed the mossy border stones by the brook humming since the tremor. She suspects the Five Vaults weren’t built to imprison a weapon.',
    stages: [
      {
        id: 'inspect_arch_rune',
        text: 'Examine the ancient keystone above the Northern Trail Arch and report its warmth to Maren by the brook.',
      },
      {
        id: 'share_findings',
        text: 'Return to Maren Kael by the eastern brook with what you observed.',
      },
    ],
  },
];
