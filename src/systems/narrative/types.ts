import type { RuneElement } from '@/types/game';

export type FactValue = string | number | boolean | string[];

export type FactBlackboard = Record<string, FactValue>;

export type FactOp =
  | 'eq'
  | 'neq'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'in'
  | 'includes'
  | 'exists';

export interface FactPredicate {
  fact: string;
  op: FactOp;
  value?: FactValue;
}

export type SemanticChoiceTag =
  | 'shop'
  | 'forge'
  | 'lead'
  | 'insight'
  | 'flirt'
  | 'leave'
  | 'action'
  | 'blunt'
  | 'oath'
  | 'origin';

export type NarrativeEffect =
  | { type: 'set'; fact: string; value: FactValue }
  | { type: 'inc'; fact: string; by?: number }
  | { type: 'dec'; fact: string; by?: number }
  | { type: 'addItem'; itemId: string; qty?: number }
  | { type: 'removeItem'; itemId: string; qty?: number }
  | { type: 'adjustGold'; delta: number }
  | { type: 'unlockClue'; clueId: string; region?: string }
  | { type: 'startQuest'; questId: string; stageId: string }
  | { type: 'advanceQuest'; questId: string; stageId: string }
  | { type: 'completeQuest'; questId: string }
  | { type: 'adjustBond'; npcId: string; delta: number }
  | { type: 'openShop'; shopId: string }
  | { type: 'openForge' }
  | { type: 'openDoor'; doorFlag: string }
  | { type: 'unlockRune'; element: Exclude<RuneElement, 'none'> }
  | { type: 'unlockTechnique'; techniqueId: string; autoEquip?: boolean }
  | { type: 'petCat' }
  | {
      type: 'rollDiceWager';
      stake: number;
      opponentNameKey: string;
      winNodeId: string;
      tieNodeId: string;
      loseNodeId: string;
    }
  | { type: 'emitEvent'; event: string; payload?: Record<string, unknown> };

export interface DialogueRuleChoice {
  id?: string;
  /** Required i18n key (never raw prose) */
  labelKey: string;
  tag?: SemanticChoiceTag;
  /** Optional gold cost — cleanly disables choice if player gold < goldCost */
  goldCost?: number;
  /** Optional item reagent cost — cleanly disables choice if player owns fewer than qty */
  itemCost?: { itemId: string; qty: number };
  when?: FactPredicate[];
  nextNodeId?: string | null;
  effects?: NarrativeEffect[];
}

export interface DialogueRule {
  id: string;
  /** Set automatically by registerDialogueRules(packId, rules) */
  packId?: string;
  /** NPC speaker ID (must exist in NPC_REGISTRY) */
  speaker: string;
  /** Higher priority wins on entry resolution */
  priority: number;
  /** If true, skipped once `seen.<id>` is true */
  once?: boolean;
  /** Minimum dialogue turns before this rule can fire again */
  cooldown?: number;
  /** True for non-entry reply nodes reached only via nextNodeId */
  isFollowupNode?: boolean;
  when?: FactPredicate[];
  /** Required i18n key (never raw prose) */
  textKey: string;
  choices: DialogueRuleChoice[];
  onEnterEffects?: NarrativeEffect[];
}

export interface LastDialogueMatch {
  speaker: string;
  ruleId: string;
  textKey: string;
  priority: number;
  packId: string;
  matchedAtTurn: number;
}

export const ALLOWED_FACT_PREFIXES = [
  'core.',
  'player.',
  'quest.',
  'npc.',
  'flag.',
  'seen.',
  'prologue.',
  'vault1.',
  'ability.',
  'shadow_cellar.',
  'world_map.',
  'saltwood.',
] as const;
