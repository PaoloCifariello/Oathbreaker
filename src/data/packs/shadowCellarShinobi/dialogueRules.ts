import type { DialogueRule } from '@/systems/narrative';

/**
 * Pure declarative dialogue rules for Kestrel (Shadow Mentor) and Brack (Under-Dock Fence).
 * Zero embedded branching; out-of-order trial completion safely grants any skipped lesson rewards.
 */
export const SHADOW_CELLAR_DIALOGUE_RULES: DialogueRule[] = [
  // =========================================================================
  // KESTREL — MASKED SHINOBI MENTOR
  // =========================================================================

  // Priority 90: Trial cleared + missed Lesson 1 (out-of-order safety: grants Duskwood Dirk + all 4 moves + Twin Tanto!)
  {
    id: 'kestrel_mastery_catchup',
    speaker: 'npc_kestrel',
    priority: 92,
    when: [
      { fact: 'shadow_cellar.trialCleared', op: 'eq', value: true },
      { fact: 'ability.tech_night_step', op: 'neq', value: true },
      { fact: 'shadow_cellar.lesson1Done', op: 'neq', value: true },
    ],
    textKey: 'dlg.kestrel.mastery_catchup',
    choices: [
      {
        labelKey: 'dlg.kestrel.mastery.c0',
        tag: 'action',
        nextNodeId: null,
        effects: [
          { type: 'set', fact: 'npc.npc_kestrel.met', value: true },
          { type: 'set', fact: 'shadow_cellar.lesson1Done', value: true },
          { type: 'set', fact: 'shadow_cellar.lesson2Done', value: true },
          { type: 'set', fact: 'shadow_cellar.lesson3Done', value: true },
          { type: 'addItem', itemId: 'wpn_dusk_dirk', qty: 1 },
          { type: 'addItem', itemId: 'wpn_twin_tanto', qty: 1 },
          { type: 'unlockTechnique', techniqueId: 'tech_shadow_crouch', autoEquip: true },
          { type: 'unlockTechnique', techniqueId: 'tech_smoke_bomb', autoEquip: true },
          { type: 'unlockTechnique', techniqueId: 'tech_snuff_kunai', autoEquip: true },
          { type: 'unlockTechnique', techniqueId: 'tech_night_step', autoEquip: true },
          { type: 'completeQuest', questId: 'sq_shadow_cellar_trial' },
          { type: 'adjustBond', npcId: 'npc_kestrel', delta: 2 },
        ],
      },
    ],
  },

  // Priority 90: Trial cleared (normal order or skipped Lesson 2/3 — ensures all 4 moves + Twin Tanto!)
  {
    id: 'kestrel_mastery',
    speaker: 'npc_kestrel',
    priority: 90,
    when: [
      { fact: 'shadow_cellar.trialCleared', op: 'eq', value: true },
      { fact: 'ability.tech_night_step', op: 'neq', value: true },
      { fact: 'shadow_cellar.lesson1Done', op: 'eq', value: true },
    ],
    textKey: 'dlg.kestrel.mastery',
    choices: [
      {
        labelKey: 'dlg.kestrel.mastery.c0',
        tag: 'action',
        nextNodeId: null,
        effects: [
          { type: 'set', fact: 'shadow_cellar.lesson2Done', value: true },
          { type: 'set', fact: 'shadow_cellar.lesson3Done', value: true },
          { type: 'unlockTechnique', techniqueId: 'tech_shadow_crouch', autoEquip: true },
          { type: 'unlockTechnique', techniqueId: 'tech_smoke_bomb', autoEquip: true },
          { type: 'unlockTechnique', techniqueId: 'tech_snuff_kunai', autoEquip: true },
          { type: 'unlockTechnique', techniqueId: 'tech_night_step', autoEquip: true },
          { type: 'addItem', itemId: 'wpn_twin_tanto', qty: 1 },
          { type: 'completeQuest', questId: 'sq_shadow_cellar_trial' },
          { type: 'adjustBond', npcId: 'npc_kestrel', delta: 2 },
        ],
      },
    ],
  },

  // Priority 80: Post-Trial Return (includes optional [Practice Spar] rematch resetting Captain + cellar_L6/L7)
  {
    id: 'kestrel_post_trial',
    speaker: 'npc_kestrel',
    priority: 80,
    when: [
      { fact: 'shadow_cellar.trialCleared', op: 'eq', value: true },
      { fact: 'ability.tech_night_step', op: 'eq', value: true },
    ],
    textKey: 'dlg.kestrel.post_trial',
    choices: [
      {
        labelKey: 'dlg.kestrel.post_trial.spar',
        tag: 'action',
        nextNodeId: null,
        effects: [
          { type: 'emitEvent', event: 'shadow:practiceSpar' },
          { type: 'emitEvent', event: 'fx:toast', payload: { text: 'Sparring pit reset: Captain ready.' } },
        ],
      },
      {
        labelKey: 'dlg.kestrel.post_trial.leave',
        tag: 'leave',
        nextNodeId: null,
      },
    ],
  },

  // Priority 65: Lesson 3 — Snuff Kunai
  {
    id: 'kestrel_lesson3',
    speaker: 'npc_kestrel',
    priority: 65,
    when: [
      { fact: 'shadow_cellar.lesson2Done', op: 'eq', value: true },
      { fact: 'shadow_cellar.lesson3Done', op: 'neq', value: true },
    ],
    textKey: 'dlg.kestrel.lesson3',
    choices: [
      {
        labelKey: 'dlg.kestrel.lesson3.c0',
        tag: 'action',
        nextNodeId: null,
        effects: [
          { type: 'set', fact: 'shadow_cellar.lesson3Done', value: true },
          { type: 'unlockTechnique', techniqueId: 'tech_snuff_kunai', autoEquip: true },
          { type: 'advanceQuest', questId: 'sq_shadow_cellar_trial', stageId: 'pass_trial' },
        ],
      },
      {
        labelKey: 'dlg.kestrel.leave',
        tag: 'leave',
        nextNodeId: null,
      },
    ],
  },

  // Priority 60: Lesson 2 — Smoke Bomb
  {
    id: 'kestrel_lesson2',
    speaker: 'npc_kestrel',
    priority: 60,
    when: [
      { fact: 'shadow_cellar.lesson1Done', op: 'eq', value: true },
      { fact: 'shadow_cellar.lesson2Done', op: 'neq', value: true },
    ],
    textKey: 'dlg.kestrel.lesson2',
    choices: [
      {
        labelKey: 'dlg.kestrel.lesson2.c0',
        tag: 'action',
        nextNodeId: 'kestrel_lesson2_done',
        effects: [
          { type: 'set', fact: 'shadow_cellar.lesson2Done', value: true },
          { type: 'unlockTechnique', techniqueId: 'tech_smoke_bomb', autoEquip: true },
        ],
      },
      {
        labelKey: 'dlg.kestrel.leave',
        tag: 'leave',
        nextNodeId: null,
      },
    ],
  },

  {
    id: 'kestrel_lesson2_done',
    speaker: 'npc_kestrel',
    priority: 1,
    isFollowupNode: true,
    textKey: 'dlg.kestrel.lesson2_done',
    choices: [
      {
        labelKey: 'dlg.kestrel.lesson3.c0',
        tag: 'action',
        nextNodeId: null,
        effects: [
          { type: 'set', fact: 'shadow_cellar.lesson3Done', value: true },
          { type: 'unlockTechnique', techniqueId: 'tech_snuff_kunai', autoEquip: true },
          { type: 'advanceQuest', questId: 'sq_shadow_cellar_trial', stageId: 'pass_trial' },
        ],
      },
      {
        labelKey: 'dlg.kestrel.leave',
        tag: 'leave',
        nextNodeId: null,
      },
    ],
  },

  // Priority 55: Lesson 1 — Shadow Crouch & Backstab + Duskwood Dirk
  {
    id: 'kestrel_lesson1',
    speaker: 'npc_kestrel',
    priority: 55,
    when: [{ fact: 'shadow_cellar.lesson1Done', op: 'neq', value: true }],
    textKey: 'dlg.kestrel.intro',
    onEnterEffects: [
      { type: 'set', fact: 'npc.npc_kestrel.met', value: true },
      { type: 'startQuest', questId: 'sq_shadow_cellar_trial', stageId: 'learn_basics' },
    ],
    choices: [
      {
        labelKey: 'dlg.kestrel.intro.c0',
        tag: 'action',
        nextNodeId: 'kestrel_lesson1_done',
        effects: [
          { type: 'set', fact: 'shadow_cellar.lesson1Done', value: true },
          { type: 'unlockTechnique', techniqueId: 'tech_shadow_crouch', autoEquip: true },
          { type: 'addItem', itemId: 'wpn_dusk_dirk', qty: 1 },
          { type: 'advanceQuest', questId: 'sq_shadow_cellar_trial', stageId: 'learn_basics' },
        ],
      },
      {
        labelKey: 'dlg.kestrel.leave',
        tag: 'leave',
        nextNodeId: null,
      },
    ],
  },

  {
    id: 'kestrel_lesson1_done',
    speaker: 'npc_kestrel',
    priority: 1,
    isFollowupNode: true,
    textKey: 'dlg.kestrel.lesson1_done',
    choices: [
      {
        labelKey: 'dlg.kestrel.lesson2.c0',
        tag: 'action',
        nextNodeId: 'kestrel_lesson2_done',
        effects: [
          { type: 'set', fact: 'shadow_cellar.lesson2Done', value: true },
          { type: 'unlockTechnique', techniqueId: 'tech_smoke_bomb', autoEquip: true },
        ],
      },
      {
        labelKey: 'dlg.kestrel.leave',
        tag: 'leave',
        nextNodeId: null,
      },
    ],
  },

  // Priority 20: Mid-Trial Tip Fallback
  {
    id: 'kestrel_trial_tip',
    speaker: 'npc_kestrel',
    priority: 20,
    textKey: 'dlg.kestrel.trial_tip',
    choices: [
      {
        labelKey: 'dlg.kestrel.leave',
        tag: 'leave',
        nextNodeId: null,
      },
    ],
  },

  // =========================================================================
  // BRACK — UNDER-DOCK FENCE (Max 2 Gear Pieces + Coastal Supplies + 2 Dark Dyes)
  // =========================================================================
  {
    id: 'brack_intro',
    speaker: 'npc_brack',
    priority: 40,
    once: true,
    textKey: 'dlg.brack.intro',
    onEnterEffects: [{ type: 'set', fact: 'npc.npc_brack.met', value: true }],
    choices: [
      {
        labelKey: 'dlg.brack.shop',
        tag: 'shop',
        nextNodeId: null,
        effects: [{ type: 'openShop', shopId: 'shadow_fence' }],
      },
      {
        labelKey: 'dlg.brack.rumor',
        tag: 'lead',
        nextNodeId: 'brack_rumor_reply',
      },
      {
        labelKey: 'dlg.brack.leave',
        tag: 'leave',
        nextNodeId: null,
      },
    ],
  },

  {
    id: 'brack_rumor_reply',
    speaker: 'npc_brack',
    priority: 1,
    isFollowupNode: true,
    textKey: 'dlg.brack.rumor_reply',
    choices: [
      {
        labelKey: 'dlg.brack.shop',
        tag: 'shop',
        nextNodeId: null,
        effects: [{ type: 'openShop', shopId: 'shadow_fence' }],
      },
      {
        labelKey: 'dlg.brack.leave',
        tag: 'leave',
        nextNodeId: null,
      },
    ],
  },

  {
    id: 'brack_return',
    speaker: 'npc_brack',
    priority: 20,
    textKey: 'dlg.brack.return',
    choices: [
      {
        labelKey: 'dlg.brack.shop',
        tag: 'shop',
        nextNodeId: null,
        effects: [{ type: 'openShop', shopId: 'shadow_fence' }],
      },
      {
        labelKey: 'dlg.brack.leave',
        tag: 'leave',
        nextNodeId: null,
      },
    ],
  },
];
