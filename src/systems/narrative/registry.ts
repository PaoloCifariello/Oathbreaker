import type { DialogueRule } from './types';

const rulesByPack = new Map<string, DialogueRule[]>();
const rulesById = new Map<string, DialogueRule>();
const duplicateRuleIds: string[] = [];

/**
 * Pluggable pack registration hook for declarative dialogue rules.
 * Each DLC pack registers its own rule slice without touching core or sibling packs.
 */
export function registerDialogueRules(packId: string, rules: DialogueRule[]): void {
  const stamped: DialogueRule[] = rules.map((r) => ({ ...r, packId }));
  rulesByPack.set(packId, stamped);

  for (const rule of stamped) {
    if (rulesById.has(rule.id)) {
      duplicateRuleIds.push(rule.id);
    }
    rulesById.set(rule.id, rule);
  }
}

export function getRuleById(ruleId: string): DialogueRule | undefined {
  return rulesById.get(ruleId);
}

export function getRulesForSpeaker(speakerId: string): DialogueRule[] {
  const matched: DialogueRule[] = [];
  for (const rules of rulesByPack.values()) {
    for (const rule of rules) {
      if (rule.speaker === speakerId) {
        matched.push(rule);
      }
    }
  }
  return matched;
}

export function getAllRegisteredRules(): DialogueRule[] {
  const all: DialogueRule[] = [];
  for (const rules of rulesByPack.values()) {
    all.push(...rules);
  }
  return all;
}

export function getDuplicateRuleIds(): string[] {
  return [...duplicateRuleIds];
}
