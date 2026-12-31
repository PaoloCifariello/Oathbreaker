import type { DialogueRule } from '@/systems/narrative';

export const MIRELLA_DIALOGUE_RULES: DialogueRule[] = [
  {
    id: 'mirella_after_ledger',
    speaker: 'npc_mirella',
    priority: 70,
    when: [{ fact: 'flag.mirella_ledger_seen', op: 'eq', value: true }],
    textKey: 'dlg.mirella.after_ledger',
    choices: [{ labelKey: 'dlg.mirella.after_ledger.c0', tag: 'leave', nextNodeId: null }],
  },
  {
    id: 'mirella_intro',
    speaker: 'npc_mirella',
    priority: 35,
    once: true,
    when: [{ fact: 'npc.npc_mirella.met', op: 'neq', value: true }],
    textKey: 'dlg.mirella.intro',
    choices: [
      {
        labelKey: 'dlg.mirella.intro.c0',
        tag: 'insight',
        nextNodeId: 'mirella_ledger_tip',
        effects: [
          { type: 'set', fact: 'npc.npc_mirella.met', value: true },
          { type: 'set', fact: 'flag.mirella_ledger_hint', value: true },
        ],
      },
      {
        labelKey: 'dlg.mirella.intro.c1',
        tag: 'lead',
        nextNodeId: 'mirella_cottage_reply',
        effects: [
          { type: 'set', fact: 'npc.npc_mirella.met', value: true },
          { type: 'startQuest', questId: 'sq_maple_cottage', stageId: 'earn_standing' },
        ],
      },
      {
        labelKey: 'dlg.mirella.intro.c2',
        tag: 'flirt',
        nextNodeId: 'mirella_flirt_reply',
        effects: [
          { type: 'set', fact: 'npc.npc_mirella.met', value: true },
          { type: 'set', fact: 'flag.flirted_mirella', value: true },
          { type: 'adjustBond', npcId: 'npc_mirella', delta: 2 },
          { type: 'addItem', itemId: 'cons_cider', qty: 1 },
        ],
      },
    ],
  },
  {
    id: 'mirella_after_flirt',
    speaker: 'npc_mirella',
    priority: 22,
    when: [{ fact: 'flag.flirted_mirella', op: 'eq', value: true }],
    textKey: 'dlg.mirella.after_flirt',
    choices: [{ labelKey: 'dlg.mirella.after_flirt.c0', tag: 'leave', nextNodeId: null }],
  },
  {
    id: 'mirella_return_plain',
    speaker: 'npc_mirella',
    priority: 10,
    textKey: 'dlg.mirella.return_plain',
    choices: [{ labelKey: 'dlg.mirella.return_plain.c0', tag: 'leave', nextNodeId: null }],
  },
  {
    id: 'mirella_ledger_tip',
    speaker: 'npc_mirella',
    priority: 0,
    isFollowupNode: true,
    textKey: 'dlg.mirella.ledger_tip',
    choices: [{ labelKey: 'dlg.mirella.ledger_tip.c0', tag: 'leave', nextNodeId: null }],
  },
  {
    id: 'mirella_cottage_reply',
    speaker: 'npc_mirella',
    priority: 0,
    isFollowupNode: true,
    textKey: 'dlg.mirella.cottage_reply',
    choices: [{ labelKey: 'dlg.mirella.cottage_reply.c0', tag: 'leave', nextNodeId: null }],
  },
  {
    id: 'mirella_flirt_reply',
    speaker: 'npc_mirella',
    priority: 0,
    isFollowupNode: true,
    textKey: 'dlg.mirella.flirt_reply',
    choices: [{ labelKey: 'dlg.mirella.flirt_reply.c0', tag: 'leave', nextNodeId: null }],
  },
];
