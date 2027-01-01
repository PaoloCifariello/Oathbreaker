import type { DialogueRule } from '@/systems/narrative/types';

/**
 * Pure declarative Fact-Blackboard dialogue rules for `pack-region2-saltwood-coast`.
 * Enforces grounded world-building:
 * - Cliff road corsairs challenge with a toll shakedown before fighting.
 * - Zero psychic strangers: Orla, Toma, and Bess never use `{playerName}` or grant instant
 *   confidant trust before first-contact introductions (`metOrla`, `metToma`, `metBess`).
 */
export const SALTWOOD_COAST_DIALOGUE_RULES: DialogueRule[] = [
  // ===========================================================================
  // SALTWOOD CORSAIR — Motivated Cliff Road Toll Shakedown (Zero Silent Aggro!)
  // ===========================================================================
  {
    id: 'corsair_toll_shakedown',
    speaker: 'npc_corsair_leader',
    priority: 80,
    when: [
      { fact: 'saltwood.cliffTollResolved', op: 'neq', value: true },
      { fact: 'saltwood.cliffTollHostile', op: 'neq', value: true },
    ],
    textKey: 'dlg.corsair.toll.text',
    choices: [
      {
        id: 'corsair_pay_toll',
        labelKey: 'dlg.corsair.toll.pay',
        tag: 'action',
        goldCost: 15,
        effects: [{ type: 'set', fact: 'saltwood.cliffTollResolved', value: true }],
        nextNodeId: 'corsair_toll_paid',
      },
      {
        id: 'corsair_refuse_fight',
        labelKey: 'dlg.corsair.toll.refuse',
        tag: 'blunt',
        effects: [{ type: 'set', fact: 'saltwood.cliffTollHostile', value: true }],
        nextNodeId: null,
      },
      {
        id: 'corsair_back_off',
        labelKey: 'dlg.corsair.toll.backOff',
        tag: 'leave',
        effects: [
          { type: 'emitEvent', event: 'world:nudgePlayer', payload: { dx: -36, dy: 0 } },
        ],
        nextNodeId: null,
      },
    ],
  },
  {
    id: 'corsair_toll_paid',
    speaker: 'npc_corsair_leader',
    priority: 1,
    isFollowupNode: true,
    textKey: 'dlg.corsair.paid.text',
    choices: [
      {
        id: 'corsair_paid_pass',
        labelKey: 'dlg.common.understood',
        tag: 'leave',
        nextNodeId: null,
      },
    ],
  },

  // ===========================================================================
  // MAGISTER ORLA — Guarded First Contact, Spark Verification & Arcane Lessons 1-3
  // ===========================================================================
  {
    id: 'orla_intro_post_vault1',
    speaker: 'npc_orla',
    priority: 95,
    when: [
      { fact: 'saltwood.metOrla', op: 'neq', value: true },
      { fact: 'vault1.twistWitnessed', op: 'eq', value: true },
    ],
    textKey: 'dlg.orla.introPostVault1.text',
    choices: [
      {
        id: 'orla_confirm_maren',
        labelKey: 'dlg.orla.choice.confirmCourier',
        tag: 'lead',
        effects: [
          { type: 'set', fact: 'saltwood.metOrla', value: true },
          { type: 'set', fact: 'npc.npc_orla.met', value: true },
          { type: 'set', fact: 'saltwood.orlaTrialDone', value: true },
          { type: 'startQuest', questId: 'mq_saltwood_tide', stageId: 'meet_orla' },
          { type: 'advanceQuest', questId: 'mq_saltwood_tide', stageId: 'train_arcane' },
        ],
        nextNodeId: 'orla_verified_post_vault1',
      },
      {
        id: 'orla_leave_unmet_v1',
        labelKey: 'dlg.orla.choice.justLooking',
        tag: 'leave',
        nextNodeId: null,
      },
    ],
  },
  {
    id: 'orla_verified_post_vault1',
    speaker: 'npc_orla',
    priority: 1,
    isFollowupNode: true,
    textKey: 'dlg.orla.verifiedPostVault1.text',
    choices: [
      {
        id: 'orla_start_lesson1',
        labelKey: 'dlg.orla.choice.beginLesson1',
        tag: 'action',
        nextNodeId: 'orla_lesson1_grant',
      },
      {
        id: 'orla_ask_sixth',
        labelKey: 'dlg.orla.choice.askSixth',
        tag: 'lead',
        nextNodeId: 'orla_sixth_note',
      },
      {
        id: 'orla_leave',
        labelKey: 'dlg.common.later',
        tag: 'leave',
        nextNodeId: null,
      },
    ],
  },
  {
    id: 'orla_intro_early',
    speaker: 'npc_orla',
    priority: 90,
    when: [
      { fact: 'saltwood.metOrla', op: 'neq', value: true },
      { fact: 'vault1.twistWitnessed', op: 'neq', value: true },
    ],
    textKey: 'dlg.orla.introEarly.text',
    choices: [
      {
        id: 'orla_early_introduce',
        labelKey: 'dlg.orla.choice.stateBusiness',
        tag: 'action',
        effects: [
          { type: 'set', fact: 'saltwood.metOrla', value: true },
          { type: 'set', fact: 'npc.npc_orla.met', value: true },
          { type: 'startQuest', questId: 'mq_saltwood_tide', stageId: 'train_arcane' },
        ],
        nextNodeId: 'orla_early_spark_challenge',
      },
      {
        id: 'orla_early_leave',
        labelKey: 'dlg.orla.choice.stepBack',
        tag: 'leave',
        nextNodeId: null,
      },
    ],
  },
  {
    id: 'orla_early_spark_challenge',
    speaker: 'npc_orla',
    priority: 1,
    isFollowupNode: true,
    textKey: 'dlg.orla.sparkChallenge.text',
    choices: [
      {
        id: 'orla_early_focus_drill',
        labelKey: 'dlg.orla.choice.focusDrill',
        tag: 'action',
        effects: [{ type: 'set', fact: 'saltwood.orlaTrialDone', value: true }],
        nextNodeId: 'orla_trial_passed',
      },
      {
        id: 'orla_early_hit_brazier',
        labelKey: 'dlg.orla.choice.castAtBrazier',
        tag: 'leave',
        nextNodeId: null,
      },
    ],
  },
  {
    id: 'orla_awaiting_spark',
    speaker: 'npc_orla',
    priority: 68,
    when: [
      { fact: 'saltwood.metOrla', op: 'eq', value: true },
      { fact: 'saltwood.orlaTrialDone', op: 'neq', value: true },
    ],
    textKey: 'dlg.orla.awaitingSpark.text',
    choices: [
      {
        id: 'orla_await_drill',
        labelKey: 'dlg.orla.choice.focusDrill',
        tag: 'action',
        effects: [{ type: 'set', fact: 'saltwood.orlaTrialDone', value: true }],
        nextNodeId: 'orla_trial_passed',
      },
      {
        id: 'orla_await_brazier',
        labelKey: 'dlg.orla.choice.castAtBrazier',
        tag: 'leave',
        nextNodeId: null,
      },
    ],
  },
  {
    id: 'orla_trial_passed',
    speaker: 'npc_orla',
    priority: 1,
    isFollowupNode: true,
    textKey: 'dlg.orla.trialPassed.text',
    choices: [
      {
        id: 'orla_trial_to_l1',
        labelKey: 'dlg.orla.choice.beginLesson1',
        tag: 'action',
        nextNodeId: 'orla_lesson1_grant',
      },
      {
        id: 'orla_trial_later',
        labelKey: 'dlg.common.later',
        tag: 'leave',
        nextNodeId: null,
      },
    ],
  },
  {
    id: 'orla_sixth_note',
    speaker: 'npc_orla',
    priority: 1,
    isFollowupNode: true,
    textKey: 'dlg.orla.sixthNote.text',
    choices: [
      {
        id: 'orla_sixth_to_lesson',
        labelKey: 'dlg.orla.choice.beginLesson1',
        tag: 'action',
        when: [{ fact: 'saltwood.lesson1Done', op: 'neq', value: true }],
        nextNodeId: 'orla_lesson1_grant',
      },
      {
        id: 'orla_sixth_done',
        labelKey: 'dlg.common.understood',
        tag: 'leave',
        nextNodeId: null,
      },
    ],
  },
  {
    id: 'orla_lesson1_grant',
    speaker: 'npc_orla',
    priority: 1,
    isFollowupNode: true,
    textKey: 'dlg.orla.lesson1Grant.text',
    onEnterEffects: [
      { type: 'set', fact: 'saltwood.lesson1Done', value: true },
      { type: 'addItem', itemId: 'wpn_ashwood_staff', qty: 1 },
      { type: 'unlockTechnique', techniqueId: 'tech_staff_focus', autoEquip: false },
      { type: 'adjustBond', npcId: 'npc_orla', delta: 1 },
    ],
    choices: [
      {
        id: 'orla_l1_next',
        labelKey: 'dlg.orla.choice.readyLesson2',
        tag: 'action',
        nextNodeId: 'orla_lesson2_grant',
      },
      {
        id: 'orla_l1_leave',
        labelKey: 'dlg.common.testFirst',
        tag: 'leave',
        nextNodeId: null,
      },
    ],
  },
  {
    id: 'orla_lesson2_grant',
    speaker: 'npc_orla',
    priority: 1,
    isFollowupNode: true,
    textKey: 'dlg.orla.lesson2Grant.text',
    onEnterEffects: [
      { type: 'set', fact: 'saltwood.lesson2Done', value: true },
      { type: 'unlockTechnique', techniqueId: 'tech_rune_lance', autoEquip: true },
      { type: 'adjustBond', npcId: 'npc_orla', delta: 1 },
    ],
    choices: [
      {
        id: 'orla_l2_next',
        labelKey: 'dlg.orla.choice.readyLesson3',
        tag: 'action',
        nextNodeId: 'orla_lesson3_grant',
      },
      {
        id: 'orla_l2_leave',
        labelKey: 'dlg.common.testFirst',
        tag: 'leave',
        nextNodeId: null,
      },
    ],
  },
  {
    id: 'orla_lesson3_grant',
    speaker: 'npc_orla',
    priority: 1,
    isFollowupNode: true,
    textKey: 'dlg.orla.lesson3Grant.text',
    onEnterEffects: [
      { type: 'set', fact: 'saltwood.lesson3Done', value: true },
      { type: 'unlockTechnique', techniqueId: 'tech_aegis_ward', autoEquip: true },
      { type: 'advanceQuest', questId: 'mq_saltwood_tide', stageId: 'seek_tide_vault' },
      { type: 'adjustBond', npcId: 'npc_orla', delta: 1 },
    ],
    choices: [
      {
        id: 'orla_l3_done',
        labelKey: 'dlg.common.understood',
        tag: 'leave',
        nextNodeId: null,
      },
    ],
  },
  {
    id: 'orla_hub_lesson1',
    speaker: 'npc_orla',
    priority: 62,
    when: [
      { fact: 'saltwood.metOrla', op: 'eq', value: true },
      { fact: 'saltwood.orlaTrialDone', op: 'eq', value: true },
      { fact: 'saltwood.lesson1Done', op: 'neq', value: true },
    ],
    textKey: 'dlg.orla.hubTraining.text',
    choices: [
      {
        id: 'orla_hub_l1',
        labelKey: 'dlg.orla.choice.beginLesson1',
        tag: 'action',
        nextNodeId: 'orla_lesson1_grant',
      },
      {
        id: 'orla_hub_l1_leave',
        labelKey: 'dlg.common.later',
        tag: 'leave',
        nextNodeId: null,
      },
    ],
  },
  {
    id: 'orla_hub_lesson2',
    speaker: 'npc_orla',
    priority: 61,
    when: [
      { fact: 'saltwood.metOrla', op: 'eq', value: true },
      { fact: 'saltwood.lesson1Done', op: 'eq', value: true },
      { fact: 'saltwood.lesson2Done', op: 'neq', value: true },
    ],
    textKey: 'dlg.orla.hubTraining.text',
    choices: [
      {
        id: 'orla_hub_l2',
        labelKey: 'dlg.orla.choice.readyLesson2',
        tag: 'action',
        nextNodeId: 'orla_lesson2_grant',
      },
      {
        id: 'orla_hub_l2_leave',
        labelKey: 'dlg.common.later',
        tag: 'leave',
        nextNodeId: null,
      },
    ],
  },
  {
    id: 'orla_hub_lesson3',
    speaker: 'npc_orla',
    priority: 60,
    when: [
      { fact: 'saltwood.metOrla', op: 'eq', value: true },
      { fact: 'saltwood.lesson2Done', op: 'eq', value: true },
      { fact: 'saltwood.lesson3Done', op: 'neq', value: true },
    ],
    textKey: 'dlg.orla.hubTraining.text',
    choices: [
      {
        id: 'orla_hub_l3',
        labelKey: 'dlg.orla.choice.readyLesson3',
        tag: 'action',
        nextNodeId: 'orla_lesson3_grant',
      },
      {
        id: 'orla_hub_l3_leave',
        labelKey: 'dlg.common.later',
        tag: 'leave',
        nextNodeId: null,
      },
    ],
  },
  {
    id: 'orla_idle_trained',
    speaker: 'npc_orla',
    priority: 40,
    when: [
      { fact: 'saltwood.metOrla', op: 'eq', value: true },
      { fact: 'saltwood.lesson3Done', op: 'eq', value: true },
    ],
    textKey: 'dlg.orla.idleTrained.text',
    choices: [
      {
        id: 'orla_idle_ask_sixth',
        labelKey: 'dlg.orla.choice.askSixth',
        tag: 'lead',
        nextNodeId: 'orla_sixth_note',
      },
      {
        id: 'orla_idle_leave',
        labelKey: 'dlg.common.later',
        tag: 'leave',
        nextNodeId: null,
      },
    ],
  },

  // ===========================================================================
  // TOMA — Harbor Outfitter (Stranger First Contact -> Warmer Return Visits)
  // ===========================================================================
  {
    id: 'toma_first_discount',
    speaker: 'npc_toma',
    priority: 80,
    when: [
      { fact: 'saltwood.metToma', op: 'neq', value: true },
      { fact: 'world_map.harborDyeDiscount', op: 'eq', value: true },
    ],
    textKey: 'dlg.toma.firstDiscount.text',
    choices: [
      {
        id: 'toma_first_shop_disc',
        labelKey: 'dlg.toma.choice.introAndShop',
        tag: 'shop',
        effects: [
          { type: 'set', fact: 'saltwood.metToma', value: true },
          { type: 'set', fact: 'npc.npc_toma.met', value: true },
          { type: 'openShop', shopId: 'saltwood_outfitter' },
        ],
        nextNodeId: null,
      },
      {
        id: 'toma_first_leave_disc',
        labelKey: 'dlg.toma.choice.justLooking',
        tag: 'leave',
        effects: [
          { type: 'set', fact: 'saltwood.metToma', value: true },
          { type: 'set', fact: 'npc.npc_toma.met', value: true },
        ],
        nextNodeId: null,
      },
    ],
  },
  {
    id: 'toma_first_stranger',
    speaker: 'npc_toma',
    priority: 72,
    when: [{ fact: 'saltwood.metToma', op: 'neq', value: true }],
    textKey: 'dlg.toma.firstStranger.text',
    choices: [
      {
        id: 'toma_first_shop',
        labelKey: 'dlg.toma.choice.introAndShop',
        tag: 'shop',
        effects: [
          { type: 'set', fact: 'saltwood.metToma', value: true },
          { type: 'set', fact: 'npc.npc_toma.met', value: true },
          { type: 'openShop', shopId: 'saltwood_outfitter' },
        ],
        nextNodeId: null,
      },
      {
        id: 'toma_first_leave',
        labelKey: 'dlg.toma.choice.justLooking',
        tag: 'leave',
        effects: [
          { type: 'set', fact: 'saltwood.metToma', value: true },
          { type: 'set', fact: 'npc.npc_toma.met', value: true },
        ],
        nextNodeId: null,
      },
    ],
  },
  {
    id: 'toma_return_discount',
    speaker: 'npc_toma',
    priority: 60,
    when: [
      { fact: 'saltwood.metToma', op: 'eq', value: true },
      { fact: 'world_map.harborDyeDiscount', op: 'eq', value: true },
    ],
    textKey: 'dlg.toma.discount.text',
    choices: [
      {
        id: 'toma_open_shop_disc',
        labelKey: 'dlg.toma.choice.shop',
        tag: 'shop',
        effects: [{ type: 'openShop', shopId: 'saltwood_outfitter' }],
        nextNodeId: null,
      },
      {
        id: 'toma_leave_disc',
        labelKey: 'dlg.common.later',
        tag: 'leave',
        nextNodeId: null,
      },
    ],
  },
  {
    id: 'toma_intro',
    speaker: 'npc_toma',
    priority: 50,
    when: [{ fact: 'saltwood.metToma', op: 'eq', value: true }],
    textKey: 'dlg.toma.intro.text',
    choices: [
      {
        id: 'toma_open_shop',
        labelKey: 'dlg.toma.choice.shop',
        tag: 'shop',
        effects: [{ type: 'openShop', shopId: 'saltwood_outfitter' }],
        nextNodeId: null,
      },
      {
        id: 'toma_leave',
        labelKey: 'dlg.common.later',
        tag: 'leave',
        nextNodeId: null,
      },
    ],
  },

  // ===========================================================================
  // BESS — The Salt & Lantern Innkeeper (Stranger First Contact -> Earned Rumors)
  // ===========================================================================
  {
    id: 'bess_first_stranger',
    speaker: 'npc_bess',
    priority: 65,
    when: [{ fact: 'saltwood.metBess', op: 'neq', value: true }],
    textKey: 'dlg.bess.firstStranger.text',
    choices: [
      {
        id: 'bess_first_rest',
        labelKey: 'dlg.bess.choice.introAndRest',
        tag: 'action',
        effects: [
          { type: 'set', fact: 'saltwood.metBess', value: true },
          { type: 'set', fact: 'npc.npc_bess.met', value: true },
          { type: 'emitEvent', event: 'inn:hearthRest' },
        ],
        nextNodeId: 'bess_rested',
      },
      {
        id: 'bess_first_pass',
        labelKey: 'dlg.bess.choice.passingThrough',
        tag: 'leave',
        effects: [
          { type: 'set', fact: 'saltwood.metBess', value: true },
          { type: 'set', fact: 'npc.npc_bess.met', value: true },
        ],
        nextNodeId: null,
      },
    ],
  },
  {
    id: 'bess_intro',
    speaker: 'npc_bess',
    priority: 50,
    when: [{ fact: 'saltwood.metBess', op: 'eq', value: true }],
    textKey: 'dlg.bess.intro.text',
    choices: [
      {
        id: 'bess_rest',
        labelKey: 'dlg.bess.choice.hearthRest',
        tag: 'action',
        effects: [{ type: 'emitEvent', event: 'inn:hearthRest' }],
        nextNodeId: 'bess_rested',
      },
      {
        id: 'bess_rumor',
        labelKey: 'dlg.bess.choice.rumors',
        tag: 'lead',
        nextNodeId: 'bess_rumor_reply',
      },
      {
        id: 'bess_leave',
        labelKey: 'dlg.common.later',
        tag: 'leave',
        nextNodeId: null,
      },
    ],
  },
  {
    id: 'bess_rested',
    speaker: 'npc_bess',
    priority: 1,
    isFollowupNode: true,
    textKey: 'dlg.bess.rested.text',
    choices: [
      {
        id: 'bess_rested_rumors',
        labelKey: 'dlg.bess.choice.rumors',
        tag: 'lead',
        nextNodeId: 'bess_rumor_reply',
      },
      {
        id: 'bess_rested_done',
        labelKey: 'dlg.common.thanks',
        tag: 'leave',
        nextNodeId: null,
      },
    ],
  },
  {
    id: 'bess_rumor_reply',
    speaker: 'npc_bess',
    priority: 1,
    isFollowupNode: true,
    textKey: 'dlg.bess.rumor.text',
    choices: [
      {
        id: 'bess_rumor_done',
        labelKey: 'dlg.common.understood',
        tag: 'leave',
        nextNodeId: null,
      },
    ],
  },

  // ===========================================================================
  // MAREN KAEL — Chapter 2 Scholar Enclave Arrival (Saltwood Harbor only!)
  // ===========================================================================
  {
    id: 'maren_saltwood_arrival',
    speaker: 'npc_maren',
    priority: 98,
    when: [
      { fact: 'core.mapId', op: 'eq', value: 'saltwood_harbor' },
      { fact: 'vault1.twistWitnessed', op: 'eq', value: true },
    ],
    textKey: 'dlg.maren.saltwoodArrival.text',
    onEnterEffects: [
      { type: 'startQuest', questId: 'mq_saltwood_tide', stageId: 'meet_orla' },
    ],
    choices: [
      {
        id: 'maren_sw_clasp',
        labelKey: 'dlg.maren.saltwood.askClasp',
        tag: 'lead',
        nextNodeId: 'maren_saltwood_clasp',
      },
      {
        id: 'maren_sw_leave',
        labelKey: 'dlg.common.later',
        tag: 'leave',
        nextNodeId: null,
      },
    ],
  },
  {
    id: 'maren_saltwood_clasp',
    speaker: 'npc_maren',
    priority: 1,
    isFollowupNode: true,
    textKey: 'dlg.maren.saltwoodClasp.text',
    choices: [
      {
        id: 'maren_sw_done',
        labelKey: 'dlg.common.understood',
        tag: 'leave',
        nextNodeId: null,
      },
    ],
  },
];
