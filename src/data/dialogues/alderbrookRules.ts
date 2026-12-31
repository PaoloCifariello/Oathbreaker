import { registerDialogueRules, type DialogueRule } from '@/systems/narrative';

/**
 * Declarative, rule-scored dialogue rules for base Alderbrook NPCs.
 * - Zero raw prose here: every textKey and labelKey lives in alderbrookLocales.ts (EN + IT).
 * - Vault I epilogue reactions live strictly inside pack-region1-vault1/dialogueRules.ts.
 * - Priority ladder:
 *   90+ = Pack story epilogues (registered by DLC packs)
 *   70–85 = Active quest / clue state reactions
 *   50–60 = Dynamic live look (`player.equipTags`) first-meet overrides
 *   30–40 = Standard first-meet intros
 *   10–25 = Context-aware short follow-up return barks (prevents infinite intro loops)
 */
export const ALDERBROOK_DIALOGUE_RULES: DialogueRule[] = [
  // ===========================================================================
  // ROWAN HALE — Oathsworn Squire
  // ===========================================================================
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
        effects: [
          { type: 'set', fact: 'npc.npc_rowan.met', value: true },
          { type: 'openDoor', doorFlag: 'tower_unbarred' },
          { type: 'advanceQuest', questId: 'mq_ironbound_silence', stageId: 'inspect_tower' },
          { type: 'adjustBond', npcId: 'npc_rowan', delta: 1 },
        ],
      },
      {
        labelKey: 'dlg.rowan.intro_shinobi.c1',
        tag: 'flirt',
        nextNodeId: 'rowan_unbar_soft',
        effects: [
          { type: 'set', fact: 'npc.npc_rowan.met', value: true },
          { type: 'openDoor', doorFlag: 'tower_unbarred' },
          { type: 'set', fact: 'flag.rowan_softened', value: true },
          { type: 'advanceQuest', questId: 'mq_ironbound_silence', stageId: 'inspect_tower' },
          { type: 'adjustBond', npcId: 'npc_rowan', delta: 2 },
        ],
      },
      { labelKey: 'dlg.rowan.intro.c2', tag: 'leave', nextNodeId: null },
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
      { labelKey: 'dlg.rowan.intro.c2', tag: 'leave', nextNodeId: null },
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
        effects: [
          { type: 'set', fact: 'npc.npc_rowan.met', value: true },
          { type: 'openDoor', doorFlag: 'tower_unbarred' },
          { type: 'advanceQuest', questId: 'mq_ironbound_silence', stageId: 'inspect_tower' },
          { type: 'adjustBond', npcId: 'npc_rowan', delta: 1 },
        ],
      },
      {
        labelKey: 'dlg.rowan.intro.c1',
        tag: 'flirt',
        nextNodeId: 'rowan_unbar_soft',
        effects: [
          { type: 'set', fact: 'npc.npc_rowan.met', value: true },
          { type: 'openDoor', doorFlag: 'tower_unbarred' },
          { type: 'set', fact: 'flag.rowan_softened', value: true },
          { type: 'advanceQuest', questId: 'mq_ironbound_silence', stageId: 'inspect_tower' },
          { type: 'adjustBond', npcId: 'npc_rowan', delta: 2 },
        ],
      },
      { labelKey: 'dlg.rowan.intro.c2', tag: 'leave', nextNodeId: null },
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

  // ===========================================================================
  // SERA VANCE — Relic Hunter
  // ===========================================================================
  {
    id: 'sera_after_tower',
    speaker: 'npc_sera',
    priority: 72,
    when: [{ fact: 'flag.clue_tower_prints', op: 'eq', value: true }],
    textKey: 'dlg.sera.after_tower',
    choices: [{ labelKey: 'dlg.sera.after_tower.c0', tag: 'leave', nextNodeId: null }],
  },
  {
    id: 'sera_first_meet',
    speaker: 'npc_sera',
    priority: 35,
    once: true,
    when: [{ fact: 'npc.npc_sera.met', op: 'neq', value: true }],
    textKey: 'dlg.sera.first_meet',
    choices: [
      {
        labelKey: 'dlg.sera.first_meet.c0',
        tag: 'insight',
        nextNodeId: 'sera_coin_caught',
        effects: [
          { type: 'set', fact: 'npc.npc_sera.met', value: true },
          { type: 'set', fact: 'flag.sera_hill_tip', value: true },
          { type: 'adjustBond', npcId: 'npc_sera', delta: 2 },
          { type: 'unlockClue', clueId: 'clue_sera_coin' },
        ],
      },
      {
        labelKey: 'dlg.sera.first_meet.c1',
        tag: 'flirt',
        nextNodeId: 'sera_flirt_reply',
        effects: [
          { type: 'set', fact: 'npc.npc_sera.met', value: true },
          { type: 'set', fact: 'flag.flirted_sera_early', value: true },
          { type: 'adjustBond', npcId: 'npc_sera', delta: 2 },
        ],
      },
      {
        labelKey: 'dlg.sera.first_meet.c2',
        tag: 'blunt',
        nextNodeId: 'sera_blunt_reply',
        effects: [
          { type: 'set', fact: 'npc.npc_sera.met', value: true },
          { type: 'unlockClue', clueId: 'clue_haldor_coin' },
        ],
      },
    ],
  },
  {
    id: 'sera_return_flirt',
    speaker: 'npc_sera',
    priority: 22,
    when: [{ fact: 'flag.flirted_sera_early', op: 'eq', value: true }],
    textKey: 'dlg.sera.return_flirt',
    choices: [{ labelKey: 'dlg.sera.return_flirt.c0', tag: 'leave', nextNodeId: null }],
  },
  {
    id: 'sera_return_chat',
    speaker: 'npc_sera',
    priority: 10,
    textKey: 'dlg.sera.return_chat',
    choices: [{ labelKey: 'dlg.sera.return_chat.c0', tag: 'leave', nextNodeId: null }],
  },
  {
    id: 'sera_coin_caught',
    speaker: 'npc_sera',
    priority: 0,
    isFollowupNode: true,
    textKey: 'dlg.sera.coin_caught',
    choices: [{ labelKey: 'dlg.sera.coin_caught.c0', tag: 'leave', nextNodeId: null }],
  },
  {
    id: 'sera_flirt_reply',
    speaker: 'npc_sera',
    priority: 0,
    isFollowupNode: true,
    textKey: 'dlg.sera.flirt_reply',
    choices: [{ labelKey: 'dlg.sera.flirt_reply.c0', tag: 'leave', nextNodeId: null }],
  },
  {
    id: 'sera_blunt_reply',
    speaker: 'npc_sera',
    priority: 0,
    isFollowupNode: true,
    textKey: 'dlg.sera.blunt_reply',
    choices: [{ labelKey: 'dlg.sera.blunt_reply.c0', tag: 'leave', nextNodeId: null }],
  },

  // ===========================================================================
  // MAREN KAEL — Wandering Runesmith
  // ===========================================================================
  {
    id: 'maren_after_reward',
    speaker: 'npc_maren',
    priority: 75,
    when: [{ fact: 'flag.maren_rewarded', op: 'eq', value: true }],
    textKey: 'dlg.maren.after_reward',
    choices: [{ labelKey: 'dlg.maren.after_reward.c0', tag: 'leave', nextNodeId: null }],
  },
  {
    id: 'maren_arch_report',
    speaker: 'npc_maren',
    priority: 72,
    when: [{ fact: 'flag.inspected_arch_keystone', op: 'eq', value: true }],
    textKey: 'dlg.maren.arch_report',
    choices: [
      {
        labelKey: 'dlg.maren.arch_report.c0',
        tag: 'lead',
        nextNodeId: null,
        effects: [
          { type: 'set', fact: 'flag.maren_rewarded', value: true },
          { type: 'completeQuest', questId: 'sq_whispering_rune' },
          { type: 'adjustBond', npcId: 'npc_maren', delta: 2 },
          { type: 'adjustGold', delta: 25 },
          { type: 'addItem', itemId: 'mat_runeshard', qty: 1 },
          { type: 'unlockClue', clueId: 'clue_vault_beacon' },
        ],
      },
    ],
  },
  {
    id: 'maren_intro',
    speaker: 'npc_maren',
    priority: 35,
    once: true,
    when: [{ fact: 'npc.npc_maren.met', op: 'neq', value: true }],
    textKey: 'dlg.maren.intro',
    choices: [
      {
        labelKey: 'dlg.maren.intro.c0',
        tag: 'lead',
        nextNodeId: null,
        effects: [
          { type: 'set', fact: 'npc.npc_maren.met', value: true },
          { type: 'startQuest', questId: 'sq_whispering_rune', stageId: 'inspect_arch_rune' },
          { type: 'adjustBond', npcId: 'npc_maren', delta: 1 },
        ],
      },
      {
        labelKey: 'dlg.maren.intro.c1',
        tag: 'flirt',
        nextNodeId: 'maren_flirt_reply',
        effects: [
          { type: 'set', fact: 'npc.npc_maren.met', value: true },
          { type: 'startQuest', questId: 'sq_whispering_rune', stageId: 'inspect_arch_rune' },
          { type: 'adjustBond', npcId: 'npc_maren', delta: 2 },
        ],
      },
    ],
  },
  {
    id: 'maren_waiting_arch',
    speaker: 'npc_maren',
    priority: 15,
    textKey: 'dlg.maren.waiting_arch',
    choices: [{ labelKey: 'dlg.maren.waiting_arch.c0', tag: 'leave', nextNodeId: null }],
  },
  {
    id: 'maren_flirt_reply',
    speaker: 'npc_maren',
    priority: 0,
    isFollowupNode: true,
    textKey: 'dlg.maren.flirt_reply',
    choices: [{ labelKey: 'dlg.maren.flirt_reply.c0', tag: 'leave', nextNodeId: null }],
  },

  // ===========================================================================
  // BRAM IRONFOOT — Master Blacksmith (Forge tag, NEVER Lead!)
  // ===========================================================================
  {
    id: 'bram_return_discount',
    speaker: 'npc_bram',
    priority: 25,
    when: [{ fact: 'flag.bram_discount', op: 'eq', value: true }],
    textKey: 'dlg.bram.return_discount',
    choices: [
      {
        labelKey: 'dlg.bram.open_forge',
        tag: 'forge',
        nextNodeId: null,
        effects: [{ type: 'openForge' }],
      },
      { labelKey: 'dlg.bram.return_discount.c1', tag: 'leave', nextNodeId: null },
    ],
  },
  {
    id: 'bram_intro',
    speaker: 'npc_bram',
    priority: 35,
    once: true,
    when: [{ fact: 'npc.npc_bram.met', op: 'neq', value: true }],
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
      {
        labelKey: 'dlg.bram.open_forge',
        tag: 'forge',
        nextNodeId: null,
        effects: [{ type: 'openForge' }],
      },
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

  // ===========================================================================
  // MIRELLA — Keeper of The Copper Kettle
  // ===========================================================================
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

  // ===========================================================================
  // PIP OF WILLOWFEN — Tavern Bard
  // ===========================================================================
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

  // ===========================================================================
  // CORIN WEAVER — Outfitter & Dyer (Shop tag, NEVER Lead/PISTA!)
  // ===========================================================================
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
        effects: [
          { type: 'set', fact: 'npc.npc_corin.met', value: true },
          { type: 'openShop', shopId: 'tailor' },
        ],
      },
      {
        labelKey: 'dlg.corin.ask_north',
        tag: 'insight',
        nextNodeId: 'corin_tip',
        effects: [{ type: 'set', fact: 'npc.npc_corin.met', value: true }],
      },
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
        effects: [
          { type: 'set', fact: 'npc.npc_corin.met', value: true },
          { type: 'openShop', shopId: 'tailor' },
        ],
      },
      {
        labelKey: 'dlg.corin.ask_north',
        tag: 'insight',
        nextNodeId: 'corin_tip',
        effects: [{ type: 'set', fact: 'npc.npc_corin.met', value: true }],
      },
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
        effects: [
          { type: 'set', fact: 'npc.npc_corin.met', value: true },
          { type: 'openShop', shopId: 'tailor' },
        ],
      },
      {
        labelKey: 'dlg.corin.ask_north',
        tag: 'insight',
        nextNodeId: 'corin_tip',
        effects: [{ type: 'set', fact: 'npc.npc_corin.met', value: true }],
      },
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

export function registerAlderbrookDialogueRules(): void {
  registerDialogueRules('core-alderbrook', ALDERBROOK_DIALOGUE_RULES);
}
