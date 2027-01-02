import type { RuneElement } from '@/types/game';
import { getRulesForSpeaker } from './registry';
import type {
  DialogueRule,
  FactBlackboard,
  FactPredicate,
  FactValue,
  NarrativeEffect,
} from './types';

export function evaluatePredicate(pred: FactPredicate, facts: FactBlackboard): boolean {
  const actual = facts[pred.fact];
  const expected = pred.value;

  switch (pred.op) {
    case 'exists':
      return expected === false ? actual === undefined : actual !== undefined;
    case 'eq':
      return actual === expected;
    case 'neq':
      return actual !== expected;
    case 'gt':
      return typeof actual === 'number' && typeof expected === 'number' && actual > expected;
    case 'gte':
      return typeof actual === 'number' && typeof expected === 'number' && actual >= expected;
    case 'lt':
      return typeof actual === 'number' && typeof expected === 'number' && actual < expected;
    case 'lte':
      return typeof actual === 'number' && typeof expected === 'number' && actual <= expected;
    case 'in':
      return Array.isArray(expected) && typeof actual === 'string' && expected.includes(actual);
    case 'includes':
      return (
        Array.isArray(actual) &&
        typeof expected === 'string' &&
        actual.includes(expected)
      );
    default:
      return false;
  }
}

export function evaluateWhen(when: FactPredicate[] | undefined, facts: FactBlackboard): boolean {
  if (!when || when.length === 0) return true;
  return when.every((pred) => evaluatePredicate(pred, facts));
}

export interface RuleSelectionResult {
  rule: DialogueRule | null;
  matchedCount: number;
}

/**
 * Selects the highest-priority eligible entry rule for `speakerId`:
 * - Ignores follow-up reply nodes (`isFollowupNode: true`)
 * - Skips exhausted `once` rules (`seen.<id> === true`)
 * - Respects optional `cooldown` turns
 * - Evaluates all `when` predicates against live FactBlackboard
 * - Deterministic tie-break by rule `id` ascending
 */
export function selectDialogueRule(
  speakerId: string,
  facts: FactBlackboard,
  currentTurn = 0,
  lastPlayedTurns: Record<string, number> = {},
): RuleSelectionResult {
  const all = getRulesForSpeaker(speakerId);
  const eligible = all.filter((rule) => {
    if (rule.isFollowupNode) return false;
    if (rule.once && facts[`seen.${rule.id}`] === true) return false;
    if (rule.cooldown && rule.cooldown > 0) {
      const prev = lastPlayedTurns[rule.id];
      if (prev !== undefined && currentTurn - prev < rule.cooldown) {
        return false;
      }
    }
    return evaluateWhen(rule.when, facts);
  });

  if (eligible.length === 0) {
    return { rule: null, matchedCount: 0 };
  }

  eligible.sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    return a.id.localeCompare(b.id);
  });

  return { rule: eligible[0]!, matchedCount: eligible.length };
}

export interface NarrativeEffectActions {
  setFact: (fact: string, value: FactValue) => void;
  incFact: (fact: string, by: number) => void;
  addItem: (itemId: string, qty: number) => void;
  removeItem: (itemId: string, qty: number) => void;
  adjustGold: (delta: number) => void;
  unlockClue: (clueId: string, region?: string) => void;
  startQuest: (questId: string, stageId: string) => void;
  advanceQuest: (questId: string, stageId: string) => void;
  completeQuest: (questId: string) => void;
  adjustBond: (npcId: string, delta: number) => void;
  openShop: (shopId: string) => void;
  openForge: () => void;
  openDoor: (doorFlag: string) => void;
  unlockRune: (element: Exclude<RuneElement, 'none'>) => void;
  unlockTechnique: (techniqueId: string, autoEquip?: boolean) => void;
  petCat: () => void;
  rollDiceWager?: (effect: Extract<NarrativeEffect, { type: 'rollDiceWager' }>) => void;
  emitEvent: (event: string, payload?: Record<string, unknown>) => void;
}

export function executeNarrativeEffects(
  effects: NarrativeEffect[] | undefined,
  actions: NarrativeEffectActions,
): void {
  if (!effects || effects.length === 0) return;

  for (const ef of effects) {
    switch (ef.type) {
      case 'set':
        actions.setFact(ef.fact, ef.value);
        break;
      case 'inc':
        actions.incFact(ef.fact, ef.by ?? 1);
        break;
      case 'dec':
        actions.incFact(ef.fact, -(ef.by ?? 1));
        break;
      case 'addItem':
        actions.addItem(ef.itemId, ef.qty ?? 1);
        break;
      case 'removeItem':
        actions.removeItem(ef.itemId, ef.qty ?? 1);
        break;
      case 'adjustGold':
        actions.adjustGold(ef.delta);
        break;
      case 'unlockClue':
        actions.unlockClue(ef.clueId, ef.region);
        break;
      case 'startQuest':
        actions.startQuest(ef.questId, ef.stageId);
        break;
      case 'advanceQuest':
        actions.advanceQuest(ef.questId, ef.stageId);
        break;
      case 'completeQuest':
        actions.completeQuest(ef.questId);
        break;
      case 'adjustBond':
        actions.adjustBond(ef.npcId, ef.delta);
        break;
      case 'openShop':
        actions.openShop(ef.shopId);
        break;
      case 'openForge':
        actions.openForge();
        break;
      case 'openDoor':
        actions.openDoor(ef.doorFlag);
        break;
      case 'unlockRune':
        actions.unlockRune(ef.element);
        break;
      case 'unlockTechnique':
        actions.unlockTechnique(ef.techniqueId, ef.autoEquip);
        break;
      case 'petCat':
        actions.petCat();
        break;
      case 'rollDiceWager':
        actions.rollDiceWager?.(ef);
        break;
      case 'emitEvent':
        actions.emitEvent(ef.event, ef.payload);
        break;
    }
  }
}
