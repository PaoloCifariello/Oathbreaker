import type { DialogueRule, DialogueRuleChoice } from '@/systems/narrative';

const OPEN_FORGE_CHOICE: DialogueRuleChoice = {
  labelKey: 'dlg.bram.open_forge',
  tag: 'forge',
  nextNodeId: null,
  effects: [{ type: 'openForge' }],
};

export const BRAM_DIALOGUE_RULES: DialogueRule[] = [
  {
    id: 'bram_inn_offduty',
    speaker: 'npc_bram',
    priority: 95,
    when: [{ fact: 'core.mapId', op: 'eq', value: 'alderbrook_inn_int' }],
    textKey: 'dlg.bram.inn_offduty',
    choices: [
      {
        labelKey: 'dlg.bram.inn_buy_ale',
        tag: 'action',
        goldCost: 2,
        when: [{ fact: 'flag.bought_bram_ale', op: 'neq', value: true }],
        nextNodeId: 'bram_inn_ale_story',
        effects: [
          { type: 'set', fact: 'flag.bought_bram_ale', value: true },
          { type: 'set', fact: 'npc.npc_bram.met', value: true },
          { type: 'adjustBond', npcId: 'npc_bram', delta: 1 },
          { type: 'emitEvent', event: 'fx:sfx', payload: { sound: 'cider_pour' } },
        ],
      },
      {
        labelKey: 'dlg.bram.inn_ask_early',
        tag: 'insight',
        nextNodeId: 'bram_inn_closed_early',
      },
      { labelKey: 'dlg.bram.inn_offduty.leave', tag: 'leave', nextNodeId: null },
    ],
  },
  {
    id: 'bram_inn_ale_story',
    speaker: 'npc_bram',
    priority: 0,
    isFollowupNode: true,
    textKey: 'dlg.bram.inn_ale_story',
    onEnterEffects: [{ type: 'set', fact: 'flag.heard_bram_clasp_rumor', value: true }],
    choices: [
      {
        labelKey: 'dlg.bram.inn_ask_oath',
        tag: 'oath',
        nextNodeId: 'bram_inn_oath_reply',
        effects: [{ type: 'set', fact: 'flag.heard_bram_clasp_rumor', value: true }],
      },
      { labelKey: 'dlg.bram.inn_ale_leave', tag: 'leave', nextNodeId: null },
    ],
  },
  {
    id: 'bram_inn_oath_reply',
    speaker: 'npc_bram',
    priority: 0,
    isFollowupNode: true,
    textKey: 'dlg.bram.inn_oath_reply',
    choices: [{ labelKey: 'dlg.bram.inn_oath_leave', tag: 'leave', nextNodeId: null }],
  },
  {
    id: 'bram_inn_closed_early',
    speaker: 'npc_bram',
    priority: 0,
    isFollowupNode: true,
    textKey: 'dlg.bram.inn_closed_early',
    choices: [{ labelKey: 'dlg.bram.inn_early_leave', tag: 'leave', nextNodeId: null }],
  },
  {
    id: 'bram_dusk_offduty',
    speaker: 'npc_bram',
    priority: 94,
    when: [{ fact: 'core.timePhase', op: 'eq', value: 'dusk' }],
    textKey: 'dlg.bram.inn_offduty',
    choices: [{ labelKey: 'dlg.bram.inn_offduty.leave', tag: 'leave', nextNodeId: null }],
  },
  {
    id: 'bram_return_discount',
    speaker: 'npc_bram',
    priority: 25,
    when: [{ fact: 'flag.bram_discount', op: 'eq', value: true }],
    textKey: 'dlg.bram.return_discount',
    choices: [
      OPEN_FORGE_CHOICE,
      { labelKey: 'dlg.bram.return_discount.c1', tag: 'leave', nextNodeId: null },
    ],
  },
  {
    id: 'bram_intro',
    speaker: 'npc_bram',
    priority: 35,
    once: true,
    textKey: 'dlg.bram.intro',
    choices: [
      {
        labelKey: 'dlg.bram.intro.c0',
        tag: 'forge',
        nextNodeId: null,
        effects: [
          { type: 'set', fact: 'npc.npc_bram.met', value: true },
          { type: 'openForge' },
        ],
      },
      {
        labelKey: 'dlg.bram.intro.c1',
        tag: 'insight',
        nextNodeId: 'bram_grant_discount',
        effects: [
          { type: 'set', fact: 'npc.npc_bram.met', value: true },
          { type: 'set', fact: 'flag.bram_discount', value: true },
          { type: 'adjustBond', npcId: 'npc_bram', delta: 2 },
        ],
      },
      { labelKey: 'dlg.bram.intro.c2', tag: 'leave', nextNodeId: null },
    ],
  },
  {
    id: 'bram_return_plain',
    speaker: 'npc_bram',
    priority: 10,
    textKey: 'dlg.bram.return_plain',
    choices: [
      OPEN_FORGE_CHOICE,
      { labelKey: 'dlg.bram.return_plain.c1', tag: 'leave', nextNodeId: null },
    ],
  },
  {
    id: 'bram_grant_discount',
    speaker: 'npc_bram',
    priority: 0,
    isFollowupNode: true,
    textKey: 'dlg.bram.grant_discount',
    choices: [
      {
        labelKey: 'dlg.bram.grant_discount.c0',
        tag: 'forge',
        nextNodeId: null,
        effects: [{ type: 'openForge' }],
      },
      { labelKey: 'dlg.bram.grant_discount.c1', tag: 'leave', nextNodeId: null },
    ],
  },
];
