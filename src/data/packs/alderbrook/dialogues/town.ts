import type { DialogueRule } from '@/systems/narrative';

export const TOWN_DIALOGUE_RULES: DialogueRule[] = [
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
    id: 'barnaby_tipsy',
    speaker: 'npc_barnaby',
    priority: 10,
    textKey: 'dlg.barnaby.tipsy',
    onEnterEffects: [{ type: 'set', fact: 'npc.npc_barnaby.met', value: true }],
    choices: [{ labelKey: 'dlg.barnaby.leave', tag: 'leave', nextNodeId: null }],
  },
  {
    id: 'tamsin_chat',
    speaker: 'npc_tamsin',
    priority: 10,
    textKey: 'dlg.tamsin.chat',
    onEnterEffects: [{ type: 'set', fact: 'npc.npc_tamsin.met', value: true }],
    choices: [{ labelKey: 'dlg.tamsin.leave', tag: 'leave', nextNodeId: null }],
  },
];
