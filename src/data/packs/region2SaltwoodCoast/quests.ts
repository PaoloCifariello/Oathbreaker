import type { QuestDefinition } from '@/types/game';

export const SALTWOOD_COAST_QUESTS: QuestDefinition[] = [
  {
    id: 'mq_saltwood_tide',
    title: 'Salt and the Sixth Seal',
    category: 'main',
    region: 'Saltwood Coast',
    summary: 'Follow the sandstone cliff road to Saltwood Harbor and seek Magister Orla at the Scholar Enclave.',
    stages: [
      { id: 'reach_harbor', text: 'Follow Saltwood Cliff Road east to Saltwood Harbor.' },
      { id: 'meet_orla', text: 'Speak with Magister Orla in the Scholar Enclave courtyard.' },
      { id: 'train_arcane', text: 'Complete Orla\'s Runesmith lessons to attune Arcane techniques.' },
      { id: 'seek_tide_vault', text: 'Await low tide at the north sea-cave arch toward Vault II.' },
    ],
  },
];
