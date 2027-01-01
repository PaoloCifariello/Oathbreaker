import type { DialogueRule } from '@/systems/narrative';

export const SERA_DIALOGUE_RULES: DialogueRule[] = [
  {
    id: 'sera_inn_offduty',
    speaker: 'npc_sera',
    priority: 96,
    when: [{ fact: 'core.mapId', op: 'eq', value: 'alderbrook_inn_int' }],
    textKey: 'dlg.sera.inn_offduty',
    choices: [{ labelKey: 'dlg.sera.inn_offduty.leave', tag: 'leave', nextNodeId: null }],
  },
  {
    id: 'sera_after_tower',
    speaker: 'npc_sera',
    priority: 72,
    when: [{ fact: 'flag.clue_tower_prints', op: 'eq', value: true }],
    textKey: 'dlg.sera.after_tower',
    choices: [{ labelKey: 'dlg.sera.after_tower.c0', tag: 'leave', nextNodeId: null }],
  },
  {
    id: 'sera_first_meet',
    speaker: 'npc_sera',
    priority: 35,
    once: true,
    when: [{ fact: 'npc.npc_sera.met', op: 'neq', value: true }],
    textKey: 'dlg.sera.first_meet',
    choices: [
      {
        labelKey: 'dlg.sera.first_meet.c0',
        tag: 'insight',
        nextNodeId: 'sera_coin_caught',
        effects: [
          { type: 'set', fact: 'npc.npc_sera.met', value: true },
          { type: 'set', fact: 'flag.sera_hill_tip', value: true },
          { type: 'adjustBond', npcId: 'npc_sera', delta: 2 },
          { type: 'unlockClue', clueId: 'clue_sera_coin' },
        ],
      },
      {
        labelKey: 'dlg.sera.first_meet.c1',
        tag: 'flirt',
        nextNodeId: 'sera_flirt_reply',
        effects: [
          { type: 'set', fact: 'npc.npc_sera.met', value: true },
          { type: 'set', fact: 'flag.flirted_sera_early', value: true },
          { type: 'adjustBond', npcId: 'npc_sera', delta: 2 },
        ],
      },
      {
        labelKey: 'dlg.sera.first_meet.c2',
        tag: 'blunt',
        nextNodeId: 'sera_blunt_reply',
        effects: [
          { type: 'set', fact: 'npc.npc_sera.met', value: true },
          { type: 'unlockClue', clueId: 'clue_haldor_coin' },
        ],
      },
    ],
  },
  {
    id: 'sera_return_flirt',
    speaker: 'npc_sera',
    priority: 22,
    when: [{ fact: 'flag.flirted_sera_early', op: 'eq', value: true }],
    textKey: 'dlg.sera.return_flirt',
    choices: [{ labelKey: 'dlg.sera.return_flirt.c0', tag: 'leave', nextNodeId: null }],
  },
  {
    id: 'sera_return_chat',
    speaker: 'npc_sera',
    priority: 10,
    textKey: 'dlg.sera.return_chat',
    choices: [{ labelKey: 'dlg.sera.return_chat.c0', tag: 'leave', nextNodeId: null }],
  },
  {
    id: 'sera_coin_caught',
    speaker: 'npc_sera',
    priority: 0,
    isFollowupNode: true,
    textKey: 'dlg.sera.coin_caught',
    choices: [{ labelKey: 'dlg.sera.coin_caught.c0', tag: 'leave', nextNodeId: null }],
  },
  {
    id: 'sera_flirt_reply',
    speaker: 'npc_sera',
    priority: 0,
    isFollowupNode: true,
    textKey: 'dlg.sera.flirt_reply',
    choices: [{ labelKey: 'dlg.sera.flirt_reply.c0', tag: 'leave', nextNodeId: null }],
  },
  {
    id: 'sera_blunt_reply',
    speaker: 'npc_sera',
    priority: 0,
    isFollowupNode: true,
    textKey: 'dlg.sera.blunt_reply',
    choices: [{ labelKey: 'dlg.sera.blunt_reply.c0', tag: 'leave', nextNodeId: null }],
  },
];
