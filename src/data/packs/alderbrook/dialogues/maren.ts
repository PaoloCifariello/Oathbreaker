import type { DialogueRule } from '@/systems/narrative';

export const MAREN_DIALOGUE_RULES: DialogueRule[] = [
  {
    id: 'maren_after_reward',
    speaker: 'npc_maren',
    priority: 75,
    when: [{ fact: 'flag.maren_rewarded', op: 'eq', value: true }],
    textKey: 'dlg.maren.after_reward',
    choices: [{ labelKey: 'dlg.maren.after_reward.c0', tag: 'leave', nextNodeId: null }],
  },
  {
    id: 'maren_arch_report',
    speaker: 'npc_maren',
    priority: 72,
    when: [{ fact: 'flag.inspected_arch_keystone', op: 'eq', value: true }],
    textKey: 'dlg.maren.arch_report',
    choices: [
      {
        labelKey: 'dlg.maren.arch_report.c0',
        tag: 'lead',
        nextNodeId: null,
        effects: [
          { type: 'set', fact: 'flag.maren_rewarded', value: true },
          { type: 'completeQuest', questId: 'sq_whispering_rune' },
          { type: 'adjustBond', npcId: 'npc_maren', delta: 2 },
          { type: 'adjustGold', delta: 25 },
          { type: 'addItem', itemId: 'mat_runeshard', qty: 1 },
          { type: 'unlockClue', clueId: 'clue_vault_beacon' },
        ],
      },
    ],
  },
  {
    id: 'maren_intro',
    speaker: 'npc_maren',
    priority: 35,
    once: true,
    when: [{ fact: 'npc.npc_maren.met', op: 'neq', value: true }],
    textKey: 'dlg.maren.intro',
    choices: [
      {
        labelKey: 'dlg.maren.intro.c0',
        tag: 'lead',
        nextNodeId: null,
        effects: [
          { type: 'set', fact: 'npc.npc_maren.met', value: true },
          { type: 'startQuest', questId: 'sq_whispering_rune', stageId: 'inspect_arch_rune' },
          { type: 'adjustBond', npcId: 'npc_maren', delta: 1 },
        ],
      },
      {
        labelKey: 'dlg.maren.intro.c1',
        tag: 'flirt',
        nextNodeId: 'maren_flirt_reply',
        effects: [
          { type: 'set', fact: 'npc.npc_maren.met', value: true },
          { type: 'startQuest', questId: 'sq_whispering_rune', stageId: 'inspect_arch_rune' },
          { type: 'adjustBond', npcId: 'npc_maren', delta: 2 },
        ],
      },
    ],
  },
  {
    id: 'maren_waiting_arch',
    speaker: 'npc_maren',
    priority: 15,
    textKey: 'dlg.maren.waiting_arch',
    choices: [{ labelKey: 'dlg.maren.waiting_arch.c0', tag: 'leave', nextNodeId: null }],
  },
  {
    id: 'maren_flirt_reply',
    speaker: 'npc_maren',
    priority: 0,
    isFollowupNode: true,
    textKey: 'dlg.maren.flirt_reply',
    choices: [{ labelKey: 'dlg.maren.flirt_reply.c0', tag: 'leave', nextNodeId: null }],
  },
];
