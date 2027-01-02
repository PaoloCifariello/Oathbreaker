import type { DialogueRule, DialogueRuleChoice } from '@/systems/narrative';

const RENT_AMBER_ROOM_CHOICE: DialogueRuleChoice = {
  labelKey: 'mirella.rent_room',
  tag: 'action',
  goldCost: 3,
  when: [
    { fact: 'prologue.stage', op: 'eq', value: 'complete' },
    { fact: 'flag.inn_room_paid', op: 'neq', value: true },
  ],
  nextNodeId: 'mirella_rent_room_ok',
  effects: [{ type: 'set', fact: 'flag.inn_room_paid', value: true }],
};

export const MIRELLA_DIALOGUE_RULES: DialogueRule[] = [
  {
    id: 'mirella_dusk_checkin',
    speaker: 'npc_mirella',
    priority: 90,
    when: [
      { fact: 'prologue.stage', op: 'eq', value: 'dusk_arrival' },
      { fact: 'flag.inn_room_paid', op: 'neq', value: true },
    ],
    textKey: 'prologue.mirella.checkin_1',
    choices: [
      {
        labelKey: 'prologue.choice.checkin_pay',
        tag: 'action',
        goldCost: 3,
        nextNodeId: 'mirella_dusk_checkin_ok',
        effects: [
          { type: 'set', fact: 'flag.inn_room_paid', value: true },
          { type: 'set', fact: 'npc.npc_mirella.met', value: true },
          { type: 'set', fact: 'npc.npc_mirella.spoken', value: true },
        ],
      },
      {
        labelKey: 'prologue.choice.checkin_dry',
        tag: 'action',
        goldCost: 3,
        nextNodeId: 'mirella_dusk_checkin_ok',
        effects: [
          { type: 'set', fact: 'flag.inn_room_paid', value: true },
          { type: 'set', fact: 'npc.npc_mirella.met', value: true },
          { type: 'set', fact: 'npc.npc_mirella.spoken', value: true },
        ],
      },
      {
        labelKey: 'prologue.choice.checkin_tab',
        tag: 'action',
        when: [{ fact: 'player.gold', op: 'lt', value: 3 }],
        nextNodeId: 'mirella_dusk_checkin_ok',
        effects: [
          { type: 'set', fact: 'flag.inn_room_paid', value: true },
          { type: 'set', fact: 'npc.npc_mirella.met', value: true },
          { type: 'set', fact: 'npc.npc_mirella.spoken', value: true },
        ],
      },
    ],
  },
  {
    id: 'mirella_dusk_paid',
    speaker: 'npc_mirella',
    priority: 85,
    when: [
      { fact: 'prologue.stage', op: 'eq', value: 'dusk_arrival' },
      { fact: 'flag.inn_room_paid', op: 'eq', value: true },
    ],
    textKey: 'prologue.mirella.checkin_2',
    choices: [{ labelKey: 'dlg.mirella.return_plain.c0', tag: 'leave', nextNodeId: null }],
  },
  {
    id: 'mirella_after_ledger',
    speaker: 'npc_mirella',
    priority: 70,
    when: [{ fact: 'flag.mirella_ledger_seen', op: 'eq', value: true }],
    textKey: 'dlg.mirella.after_ledger',
    choices: [
      RENT_AMBER_ROOM_CHOICE,
      { labelKey: 'dlg.mirella.after_ledger.c0', tag: 'leave', nextNodeId: null },
    ],
  },
  {
    id: 'mirella_intro',
    speaker: 'npc_mirella',
    priority: 35,
    once: true,
    when: [{ fact: 'prologue.stage', op: 'eq', value: 'complete' }],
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
    choices: [
      RENT_AMBER_ROOM_CHOICE,
      { labelKey: 'dlg.mirella.after_flirt.c0', tag: 'leave', nextNodeId: null },
    ],
  },
  {
    id: 'mirella_return_plain',
    speaker: 'npc_mirella',
    priority: 10,
    textKey: 'dlg.mirella.return_plain',
    choices: [
      RENT_AMBER_ROOM_CHOICE,
      { labelKey: 'dlg.mirella.return_plain.c0', tag: 'leave', nextNodeId: null },
    ],
  },
  {
    id: 'mirella_dusk_checkin_ok',
    speaker: 'npc_mirella',
    priority: 0,
    isFollowupNode: true,
    textKey: 'prologue.mirella.checkin_2',
    choices: [{ labelKey: 'dlg.mirella.return_plain.c0', tag: 'leave', nextNodeId: null }],
  },
  {
    id: 'mirella_rent_room_ok',
    speaker: 'npc_mirella',
    priority: 0,
    isFollowupNode: true,
    textKey: 'mirella.rent_room_ok',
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
