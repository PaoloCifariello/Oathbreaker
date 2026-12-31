import type { DialogueRule, DialogueRuleChoice, NarrativeEffect } from '@/systems/narrative';

const UNBAR_BASE_EFFECTS: NarrativeEffect[] = [
  { type: 'set', fact: 'npc.npc_rowan.met', value: true },
  { type: 'openDoor', doorFlag: 'tower_unbarred' },
  { type: 'advanceQuest', questId: 'mq_ironbound_silence', stageId: 'inspect_tower' },
  { type: 'adjustBond', npcId: 'npc_rowan', delta: 1 },
];

const UNBAR_SOFT_EFFECTS: NarrativeEffect[] = [
  { type: 'set', fact: 'npc.npc_rowan.met', value: true },
  { type: 'openDoor', doorFlag: 'tower_unbarred' },
  { type: 'set', fact: 'flag.rowan_softened', value: true },
  { type: 'advanceQuest', questId: 'mq_ironbound_silence', stageId: 'inspect_tower' },
  { type: 'adjustBond', npcId: 'npc_rowan', delta: 2 },
];

const LEAVE_VIGIL_CHOICE: DialogueRuleChoice = {
  labelKey: 'dlg.rowan.intro.c2',
  tag: 'leave',
  nextNodeId: null,
};

export const ROWAN_DIALOGUE_RULES: DialogueRule[] = [
  {
    id: 'rowan_after_prints',
    speaker: 'npc_rowan',
    priority: 75,
    when: [{ fact: 'flag.rowan_saw_prints_react', op: 'eq', value: true }],
    textKey: 'dlg.rowan.after_prints',
    choices: [{ labelKey: 'dlg.rowan.after_prints.c0', tag: 'leave', nextNodeId: null }],
  },
  {
    id: 'rowan_react_prints',
    speaker: 'npc_rowan',
    priority: 72,
    when: [{ fact: 'flag.clue_tower_prints', op: 'eq', value: true }],
    textKey: 'dlg.rowan.react_prints',
    choices: [
      {
        labelKey: 'dlg.rowan.react_prints.c0',
        tag: 'lead',
        nextNodeId: null,
        effects: [
          { type: 'set', fact: 'flag.rowan_saw_prints_react', value: true },
          { type: 'adjustBond', npcId: 'npc_rowan', delta: 1 },
        ],
      },
    ],
  },
  {
    id: 'rowan_waiting_tower',
    speaker: 'npc_rowan',
    priority: 65,
    when: [{ fact: 'flag.tower_unbarred', op: 'eq', value: true }],
    textKey: 'dlg.rowan.waiting_tower',
    choices: [{ labelKey: 'dlg.rowan.waiting_tower.c0', tag: 'leave', nextNodeId: null }],
  },
  {
    id: 'rowan_intro_shinobi',
    speaker: 'npc_rowan',
    priority: 55,
    when: [
      { fact: 'flag.tower_unbarred', op: 'neq', value: true },
      { fact: 'player.equipTags', op: 'includes', value: 'style_shinobi' },
    ],
    textKey: 'dlg.rowan.intro_shinobi',
    choices: [
      {
        labelKey: 'dlg.rowan.intro_shinobi.c0',
        tag: 'origin',
        nextNodeId: 'rowan_unbar_door',
        effects: UNBAR_BASE_EFFECTS,
      },
      {
        labelKey: 'dlg.rowan.intro_shinobi.c1',
        tag: 'flirt',
        nextNodeId: 'rowan_unbar_soft',
        effects: UNBAR_SOFT_EFFECTS,
      },
      LEAVE_VIGIL_CHOICE,
    ],
  },
  {
    id: 'rowan_intro_spellsword',
    speaker: 'npc_rowan',
    priority: 54,
    when: [
      { fact: 'flag.tower_unbarred', op: 'neq', value: true },
      { fact: 'player.equipTags', op: 'includes', value: 'style_spellsword' },
    ],
    textKey: 'dlg.rowan.intro_spellsword',
    choices: [
      {
        labelKey: 'dlg.rowan.intro_spellsword.c0',
        tag: 'origin',
        nextNodeId: 'rowan_unbar_door',
        effects: [
          { type: 'set', fact: 'npc.npc_rowan.met', value: true },
          { type: 'openDoor', doorFlag: 'tower_unbarred' },
          { type: 'advanceQuest', questId: 'mq_ironbound_silence', stageId: 'inspect_tower' },
          { type: 'adjustBond', npcId: 'npc_rowan', delta: 2 },
        ],
      },
      LEAVE_VIGIL_CHOICE,
    ],
  },
  {
    id: 'rowan_intro',
    speaker: 'npc_rowan',
    priority: 30,
    when: [{ fact: 'flag.tower_unbarred', op: 'neq', value: true }],
    textKey: 'dlg.rowan.intro',
    choices: [
      {
        labelKey: 'dlg.rowan.intro.c0',
        tag: 'lead',
        nextNodeId: 'rowan_unbar_door',
        effects: UNBAR_BASE_EFFECTS,
      },
      {
        labelKey: 'dlg.rowan.intro.c1',
        tag: 'flirt',
        nextNodeId: 'rowan_unbar_soft',
        effects: UNBAR_SOFT_EFFECTS,
      },
      LEAVE_VIGIL_CHOICE,
    ],
  },
  {
    id: 'rowan_unbar_door',
    speaker: 'npc_rowan',
    priority: 0,
    isFollowupNode: true,
    textKey: 'dlg.rowan.unbar_door',
    choices: [
      {
        labelKey: 'dlg.rowan.unbar_door.c0',
        tag: 'lead',
        nextNodeId: null,
        effects: [{ type: 'unlockClue', clueId: 'clue_haldor_visitor' }],
      },
    ],
  },
  {
    id: 'rowan_unbar_soft',
    speaker: 'npc_rowan',
    priority: 0,
    isFollowupNode: true,
    textKey: 'dlg.rowan.unbar_soft',
    choices: [
      {
        labelKey: 'dlg.rowan.unbar_soft.c0',
        tag: 'lead',
        nextNodeId: null,
        effects: [{ type: 'unlockClue', clueId: 'clue_haldor_visitor' }],
      },
    ],
  },
];
