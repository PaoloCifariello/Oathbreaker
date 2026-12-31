import type { QuestDefinition } from '@/types/game';

export const SHADOW_CELLAR_QUESTS: QuestDefinition[] = [
  {
    id: 'sq_shadow_cellar_trial',
    title: 'The Snuffed Flame',
    category: 'side',
    region: 'Saltwood Quay',
    summary: 'Follow damp prints along Saltwood Quay to Kestrel in the hidden Shadow Cellar.',
    stages: [
      { id: 'find_cellar', text: 'Follow the alley trail to the hidden Shadow Cellar.' },
      { id: 'learn_basics', text: 'Learn Kestrel\'s shadow techniques in the cellar alcove.' },
      { id: 'pass_trial', text: 'Cross the cellar and best the Masked Cellar Captain.' },
    ],
  },
];
