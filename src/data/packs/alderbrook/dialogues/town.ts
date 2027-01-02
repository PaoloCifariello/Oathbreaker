import type { DialogueRule, NarrativeEffect } from '@/systems/narrative';

const TAMSIN_DICE_WAGER: NarrativeEffect = {
  type: 'rollDiceWager',
  stake: 5,
  opponentNameKey: 'npc.npc_tamsin.title',
  winNodeId: 'tamsin_dice_win',
  tieNodeId: 'tamsin_dice_tie',
  loseNodeId: 'tamsin_dice_lose',
};

export const TOWN_DIALOGUE_RULES: DialogueRule[] = [
  {
    id: 'pip_inn_entry',
    speaker: 'npc_pip',
    priority: 95,
    when: [{ fact: 'core.mapId', op: 'eq', value: 'alderbrook_inn_int' }],
    textKey: 'dlg.pip.inn_entry',
    choices: [
      {
        labelKey: 'dlg.pip.inn_tip',
        tag: 'oath',
        goldCost: 2,
        nextNodeId: 'pip_inn_sixth_verse',
        effects: [
          { type: 'set', fact: 'npc.npc_pip.met', value: true },
          { type: 'set', fact: 'flag.heard_pip_sixth_verse', value: true },
          { type: 'emitEvent', event: 'fx:sfx', payload: { sound: 'lute_pluck' } },
        ],
      },
      { labelKey: 'dlg.pip.inn_leave', tag: 'leave', nextNodeId: null },
    ],
  },
  {
    id: 'pip_inn_sixth_verse',
    speaker: 'npc_pip',
    priority: 0,
    isFollowupNode: true,
    textKey: 'dlg.pip.inn_sixth_verse',
    choices: [{ labelKey: 'dlg.pip.inn_sixth_leave', tag: 'leave', nextNodeId: null }],
  },
  {
    id: 'pip_after_verse',
    speaker: 'npc_pip',
    priority: 25,
    when: [{ fact: 'flag.pip_verse_heard', op: 'eq', value: true }],
    textKey: 'dlg.pip.after_verse',
    choices: [{ labelKey: 'dlg.pip.after_verse.c0', tag: 'leave', nextNodeId: null }],
  },
  {
    id: 'pip_intro',
    speaker: 'npc_pip',
    priority: 15,
    textKey: 'dlg.pip.intro',
    choices: [
      {
        labelKey: 'dlg.pip.intro.c0',
        tag: 'oath',
        nextNodeId: 'pip_sixth_verse',
        effects: [
          { type: 'set', fact: 'npc.npc_pip.met', value: true },
          { type: 'set', fact: 'flag.pip_verse_heard', value: true },
          { type: 'unlockClue', clueId: 'clue_sixth_verse' },
        ],
      },
      { labelKey: 'dlg.pip.intro.c1', tag: 'leave', nextNodeId: null },
    ],
  },
  {
    id: 'pip_sixth_verse',
    speaker: 'npc_pip',
    priority: 0,
    isFollowupNode: true,
    textKey: 'dlg.pip.sixth_verse',
    choices: [{ labelKey: 'dlg.pip.sixth_verse.c0', tag: 'leave', nextNodeId: null }],
  },
  {
    id: 'tamsin_chat',
    speaker: 'npc_tamsin',
    priority: 95,
    when: [{ fact: 'core.mapId', op: 'eq', value: 'alderbrook_inn_int' }],
    textKey: 'dlg.tamsin.chat',
    onEnterEffects: [{ type: 'set', fact: 'npc.npc_tamsin.met', value: true }],
    choices: [
      {
        labelKey: 'dlg.tamsin.roll_dice',
        tag: 'action',
        goldCost: 5,
        effects: [TAMSIN_DICE_WAGER],
      },
      {
        labelKey: 'dlg.tamsin.ask_coast',
        tag: 'lead',
        nextNodeId: 'tamsin_east_road',
      },
      { labelKey: 'dlg.tamsin.leave', tag: 'leave', nextNodeId: null },
    ],
  },
  {
    id: 'tamsin_dice_win',
    speaker: 'npc_tamsin',
    priority: 0,
    isFollowupNode: true,
    textKey: 'dlg.tamsin.dice_win',
    choices: [
      {
        labelKey: 'dlg.tamsin.roll_again',
        tag: 'action',
        goldCost: 5,
        effects: [TAMSIN_DICE_WAGER],
      },
      { labelKey: 'dlg.tamsin.leave', tag: 'leave', nextNodeId: null },
    ],
  },
  {
    id: 'tamsin_dice_tie',
    speaker: 'npc_tamsin',
    priority: 0,
    isFollowupNode: true,
    textKey: 'dlg.tamsin.dice_tie',
    choices: [
      {
        labelKey: 'dlg.tamsin.roll_again',
        tag: 'action',
        goldCost: 5,
        effects: [TAMSIN_DICE_WAGER],
      },
      { labelKey: 'dlg.tamsin.leave', tag: 'leave', nextNodeId: null },
    ],
  },
  {
    id: 'tamsin_dice_lose',
    speaker: 'npc_tamsin',
    priority: 0,
    isFollowupNode: true,
    textKey: 'dlg.tamsin.dice_lose',
    choices: [
      {
        labelKey: 'dlg.tamsin.roll_again',
        tag: 'action',
        goldCost: 5,
        effects: [TAMSIN_DICE_WAGER],
      },
      { labelKey: 'dlg.tamsin.leave', tag: 'leave', nextNodeId: null },
    ],
  },
  {
    id: 'tamsin_east_road',
    speaker: 'npc_tamsin',
    priority: 0,
    isFollowupNode: true,
    textKey: 'dlg.tamsin.east_road',
    choices: [{ labelKey: 'dlg.tamsin.east_leave', tag: 'leave', nextNodeId: null }],
  },
];
