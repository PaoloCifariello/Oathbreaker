import type { DialogueRule, DialogueRuleChoice, NarrativeEffect } from '@/systems/narrative';

const OPEN_SHOP_MET_EFFECTS: NarrativeEffect[] = [
  { type: 'set', fact: 'npc.npc_corin.met', value: true },
  { type: 'openShop', shopId: 'tailor' },
];

const ASK_NORTH_CHOICE: DialogueRuleChoice = {
  labelKey: 'dlg.corin.ask_north',
  tag: 'insight',
  nextNodeId: 'corin_tip',
  effects: [{ type: 'set', fact: 'npc.npc_corin.met', value: true }],
};

export const CORIN_DIALOGUE_RULES: DialogueRule[] = [
  {
    id: 'corin_closed_evening',
    speaker: 'npc_corin',
    priority: 95,
    when: [{ fact: 'core.timePhase', op: 'in', value: ['dusk', 'night'] }],
    textKey: 'dlg.corin.closed_evening',
    choices: [{ labelKey: 'dlg.corin.closed_evening.leave', tag: 'leave', nextNodeId: null }],
  },
  {
    id: 'corin_closed_inn',
    speaker: 'npc_corin',
    priority: 94,
    when: [{ fact: 'core.mapId', op: 'eq', value: 'alderbrook_inn_int' }],
    textKey: 'dlg.corin.closed_evening',
    choices: [{ labelKey: 'dlg.corin.closed_evening.leave', tag: 'leave', nextNodeId: null }],
  },
  {
    id: 'corin_intro_shinobi',
    speaker: 'npc_corin',
    priority: 55,
    once: true,
    when: [
      { fact: 'npc.npc_corin.met', op: 'neq', value: true },
      { fact: 'player.equipTags', op: 'includes', value: 'style_shinobi' },
    ],
    textKey: 'dlg.corin.intro_shinobi',
    choices: [
      {
        labelKey: 'dlg.corin.intro_shinobi.c0',
        tag: 'shop',
        nextNodeId: null,
        effects: OPEN_SHOP_MET_EFFECTS,
      },
      ASK_NORTH_CHOICE,
    ],
  },
  {
    id: 'corin_intro_spellsword',
    speaker: 'npc_corin',
    priority: 54,
    once: true,
    when: [
      { fact: 'npc.npc_corin.met', op: 'neq', value: true },
      { fact: 'player.equipTags', op: 'includes', value: 'style_spellsword' },
    ],
    textKey: 'dlg.corin.intro_spellsword',
    choices: [
      {
        labelKey: 'dlg.corin.intro_spellsword.c0',
        tag: 'shop',
        nextNodeId: null,
        effects: OPEN_SHOP_MET_EFFECTS,
      },
      ASK_NORTH_CHOICE,
    ],
  },
  {
    id: 'corin_intro',
    speaker: 'npc_corin',
    priority: 35,
    once: true,
    when: [{ fact: 'npc.npc_corin.met', op: 'neq', value: true }],
    textKey: 'dlg.corin.intro',
    choices: [
      {
        labelKey: 'dlg.corin.intro.c0',
        tag: 'shop',
        nextNodeId: null,
        effects: OPEN_SHOP_MET_EFFECTS,
      },
      ASK_NORTH_CHOICE,
    ],
  },
  {
    id: 'corin_return_shop',
    speaker: 'npc_corin',
    priority: 10,
    textKey: 'dlg.corin.return_shop',
    choices: [
      {
        labelKey: 'dlg.corin.open_shop',
        tag: 'shop',
        nextNodeId: null,
        effects: [{ type: 'openShop', shopId: 'tailor' }],
      },
      { labelKey: 'dlg.corin.return_shop.c1', tag: 'leave', nextNodeId: null },
    ],
  },
  {
    id: 'corin_tip',
    speaker: 'npc_corin',
    priority: 0,
    isFollowupNode: true,
    textKey: 'dlg.corin.tip',
    choices: [
      {
        labelKey: 'dlg.corin.tip.c0',
        tag: 'shop',
        nextNodeId: null,
        effects: [{ type: 'openShop', shopId: 'tailor' }],
      },
      { labelKey: 'dlg.corin.tip.c1', tag: 'leave', nextNodeId: null },
    ],
  },
];
