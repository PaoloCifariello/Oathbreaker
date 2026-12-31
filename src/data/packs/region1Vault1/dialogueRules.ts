import { registerDialogueRules, type DialogueRule } from '@/systems/narrative';
import { VAULT1_PACK_ID } from './maps';

/**
 * Self-contained Vault I epilogue dialogue rules.
 * Plugged cleanly into the central narrative engine without editing base Alderbrook rules!
 */
export const VAULT1_DIALOGUE_RULES: DialogueRule[] = [
  {
    id: 'vault1_rowan_epilogue',
    speaker: 'npc_rowan',
    priority: 95,
    when: [{ fact: 'vault1.twistWitnessed', op: 'eq', value: true }],
    textKey: 'dlg.rowan.epilogue_vault1',
    choices: [
      {
        labelKey: 'dlg.rowan.epilogue_vault1.c0',
        tag: 'oath',
        nextNodeId: null,
        effects: [{ type: 'adjustBond', npcId: 'npc_rowan', delta: 1 }],
      },
    ],
  },
  {
    id: 'vault1_sera_epilogue',
    speaker: 'npc_sera',
    priority: 95,
    when: [{ fact: 'vault1.twistWitnessed', op: 'eq', value: true }],
    textKey: 'dlg.sera.epilogue_vault1',
    choices: [
      {
        labelKey: 'dlg.sera.epilogue_vault1.c0',
        tag: 'flirt',
        nextNodeId: null,
        effects: [{ type: 'adjustBond', npcId: 'npc_sera', delta: 1 }],
      },
    ],
  },
  {
    id: 'vault1_maren_epilogue',
    speaker: 'npc_maren',
    priority: 95,
    when: [{ fact: 'vault1.twistWitnessed', op: 'eq', value: true }],
    textKey: 'dlg.maren.epilogue_vault1',
    choices: [
      {
        labelKey: 'dlg.maren.epilogue_vault1.c0',
        tag: 'leave',
        nextNodeId: null,
      },
    ],
  },
];

export function registerVault1DialogueRules(): void {
  registerDialogueRules(VAULT1_PACK_ID, VAULT1_DIALOGUE_RULES);
}
