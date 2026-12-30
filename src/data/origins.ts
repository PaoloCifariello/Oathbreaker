import type { OriginDefinition, OriginId } from '@/types/game';

export const ORIGINS: OriginDefinition[] = [
  {
    id: 'relic_debt',
    name: 'The Marked Coin',
    hook: 'Three months ago a dying smuggler pressed an unmarked forty-year-old silver coin into your palm and whispered one word: "Alderbrook."',
    startingGold: 45,
    startingFlag: 'origin_marked_coin',
  },
  {
    id: 'missing_kin',
    name: 'A Sister’s Trail',
    hook: 'Your older sibling rode north with the first relic-hunters when the tremor hit the hills—their letters stopped abruptly three nights ago.',
    startingGold: 35,
    startingFlag: 'origin_missing_kin',
  },
  {
    id: 'disgraced_squire',
    name: 'The Broken Swear',
    hook: 'You once guarded caravans for the Guilds until you refused to burn a village ledger. Now you walk free, chasing honest coin and buried truths.',
    startingGold: 40,
    startingFlag: 'origin_broken_swear',
  },
];

export const ORIGIN_BY_ID: Record<OriginId, OriginDefinition> = Object.fromEntries(
  ORIGINS.map((o) => [o.id, o]),
) as Record<OriginId, OriginDefinition>;
