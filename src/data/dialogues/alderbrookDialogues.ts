import type { DialogueScript } from '@/types/game';

/**
 * Stateful, anti-bloat Alderbrook dialogues:
 * - Max ~18–25 words per box, 2–3 choices max
 * - Zero infinite intro loops: subsequent talks switch to context-aware 1-line follow-ups
 * - Every choice triggers a tangible micro-consequence (unlocks door, records clue, grants discount/item, shifts reaction)
 */
export const ALDERBROOK_DIALOGUES: DialogueScript[] = [
  // ---------------------------------------------------------------------------
  // ROWAN HALE — Oathsworn Squire (Unbars Sir Haldor's Watchtower!)
  // ---------------------------------------------------------------------------
  {
    id: 'dlg_rowan',
    entryNodeId: 'intro',
    conditionalEntries: [
      { condition: { type: 'hasFlag', flag: 'vault1_twist_witnessed' }, nodeId: 'epilogue_vault1' },
      { condition: { type: 'hasFlag', flag: 'rowan_saw_prints_react' }, nodeId: 'after_prints' },
      { condition: { type: 'hasFlag', flag: 'clue_tower_prints' }, nodeId: 'react_prints' },
      { condition: { type: 'hasFlag', flag: 'tower_unbarred' }, nodeId: 'waiting_tower' },
      { condition: { type: 'styleTagIs', style: 'shinobi' }, nodeId: 'intro_shinobi' },
      { condition: { type: 'styleTagIs', style: 'spellsword' }, nodeId: 'intro_spellsword' },
    ],
    nodes: {
      intro: {
        id: 'intro',
        speakerName: 'Rowan Hale',
        speakerTitle: 'Oathsworn Squire',
        speakerNpcId: 'npc_rowan',
        text: '"Halt, {sir|lady}—the tower’s sealed by Watch wax. Six years I guarded Sir Haldor, and last night no one passed these stairs."',
        choices: [
          {
            text: 'Unbar the door, Rowan. If no one used the stairs, the truth is inside.',
            tag: 'quest',
            nextNodeId: 'unbar_door',
            effects: [
              { type: 'setFlag', flag: 'met_rowan', value: true },
              { type: 'setFlag', flag: 'tower_unbarred', value: true },
              { type: 'advanceQuest', questId: 'mq_ironbound_silence', stageId: 'inspect_tower' },
              { type: 'changeAffinity', npcId: 'npc_rowan', delta: 1 },
            ],
          },
          {
            text: 'You haven’t slept since dawn. Let me look inside so you don’t carry this alone.',
            tag: 'flirt',
            nextNodeId: 'unbar_soft',
            effects: [
              { type: 'setFlag', flag: 'met_rowan', value: true },
              { type: 'setFlag', flag: 'tower_unbarred', value: true },
              { type: 'setFlag', flag: 'rowan_softened', value: true },
              { type: 'advanceQuest', questId: 'mq_ironbound_silence', stageId: 'inspect_tower' },
              { type: 'changeAffinity', npcId: 'npc_rowan', delta: 2 },
            ],
          },
          { text: 'I’ll leave you to your vigil for now.', nextNodeId: null },
        ],
      },
      intro_shinobi: {
        id: 'intro_shinobi',
        speakerName: 'Rowan Hale',
        speakerTitle: 'Oathsworn Squire',
        speakerNpcId: 'npc_rowan',
        text: '"Easy with that face-wrap, {playerName}—folk are jumpy since Haldor died behind a barred door. No one passed these stairs."',
        choices: [
          {
            text: 'Unbar the door, Rowan. A stealthy eye might spot what guards missed.',
            tag: 'origin',
            nextNodeId: 'unbar_door',
            effects: [
              { type: 'setFlag', flag: 'met_rowan', value: true },
              { type: 'setFlag', flag: 'tower_unbarred', value: true },
              { type: 'advanceQuest', questId: 'mq_ironbound_silence', stageId: 'inspect_tower' },
              { type: 'changeAffinity', npcId: 'npc_rowan', delta: 1 },
            ],
          },
          {
            text: 'You haven’t slept since dawn. Let me help carry this.',
            tag: 'flirt',
            nextNodeId: 'unbar_soft',
            effects: [
              { type: 'setFlag', flag: 'met_rowan', value: true },
              { type: 'setFlag', flag: 'tower_unbarred', value: true },
              { type: 'setFlag', flag: 'rowan_softened', value: true },
              { type: 'advanceQuest', questId: 'mq_ironbound_silence', stageId: 'inspect_tower' },
              { type: 'changeAffinity', npcId: 'npc_rowan', delta: 2 },
            ],
          },
          { text: 'I’ll leave you to your vigil for now.', nextNodeId: null },
        ],
      },
      intro_spellsword: {
        id: 'intro_spellsword',
        speakerName: 'Rowan Hale',
        speakerTitle: 'Oathsworn Squire',
        speakerNpcId: 'npc_rowan',
        text: '"Silvered steel and a hunter’s harness—good. Sir Haldor died behind this barred door, and no one passed these stairs."',
        choices: [
          {
            text: 'Unbar the door, Rowan. Let a tracker read the room.',
            tag: 'origin',
            nextNodeId: 'unbar_door',
            effects: [
              { type: 'setFlag', flag: 'met_rowan', value: true },
              { type: 'setFlag', flag: 'tower_unbarred', value: true },
              { type: 'advanceQuest', questId: 'mq_ironbound_silence', stageId: 'inspect_tower' },
              { type: 'changeAffinity', npcId: 'npc_rowan', delta: 2 },
            ],
          },
          { text: 'I’ll leave you to your vigil for now.', nextNodeId: null },
        ],
      },
      unbar_door: {
        id: 'unbar_door',
        speakerName: 'Rowan Hale',
        speakerTitle: 'Oathsworn Squire',
        speakerNpcId: 'npc_rowan',
        text: 'He breaks the wax seal grimly. "I heard Haldor whisper about broken Oaths and smelled cedar ash. Go inside—look closely."',
        choices: [
          {
            text: 'I’ll check the study right now.',
            tag: 'quest',
            nextNodeId: null,
            effects: [
              {
                type: 'addClue',
                clueId: 'clue_haldor_visitor',
                title: 'Invited Killer',
                text: 'Rowan heard Haldor speak to his killer behind the barred door; cedar ash lingered.',
              },
            ],
          },
        ],
      },
      unbar_soft: {
        id: 'unbar_soft',
        speakerName: 'Rowan Hale',
        speakerTitle: 'Oathsworn Squire',
        speakerNpcId: 'npc_rowan',
        text: 'His tense shoulders drop as he pulls the bar free. "Thank you, {playerName}. Cedar ash hung in the air—check the study."',
        choices: [
          {
            text: 'Wait here. I’ll tell you what I find.',
            tag: 'quest',
            nextNodeId: null,
            effects: [
              {
                type: 'addClue',
                clueId: 'clue_haldor_visitor',
                title: 'Invited Killer',
                text: 'Rowan heard Haldor speak to his killer behind the barred door; cedar ash lingered.',
              },
            ],
          },
        ],
      },
      waiting_tower: {
        id: 'waiting_tower',
        speakerName: 'Rowan Hale',
        speakerTitle: 'Oathsworn Squire',
        speakerNpcId: 'npc_rowan',
        text: '"The tower door’s unbarred, {playerName}. Check Haldor’s study table and the floor by the north slit."',
        choices: [{ text: 'Heading inside now.', nextNodeId: null }],
      },
      react_prints: {
        id: 'react_prints',
        speakerName: 'Rowan Hale',
        speakerTitle: 'Oathsworn Squire',
        speakerNpcId: 'npc_rowan',
        text: '"Wet river-clay prints inside a locked tower? That mud only comes from Alderbrook Hills—north through the Stone Arch."',
        choices: [
          {
            text: 'I’m heading north to Alderbrook Hills next.',
            tag: 'quest',
            nextNodeId: null,
            effects: [
              { type: 'setFlag', flag: 'rowan_saw_prints_react', value: true },
              { type: 'changeAffinity', npcId: 'npc_rowan', delta: 1 },
            ],
          },
        ],
      },
      after_prints: {
        id: 'after_prints',
        speakerName: 'Rowan Hale',
        speakerTitle: 'Oathsworn Squire',
        speakerNpcId: 'npc_rowan',
        text: '"Stay sharp past the Northern Arch, {playerName}. Once the magistrate arrives, I’ll catch up on the Cistern trail."',
        choices: [{ text: 'See you on the ridge, Rowan.', nextNodeId: null }],
      },
      epilogue_vault1: {
        id: 'epilogue_vault1',
        speakerName: 'Rowan Hale',
        speakerTitle: 'Oathsworn Squire',
        speakerNpcId: 'npc_rowan',
        text: '"A secret tunnel straight from Vault I into Haldor’s floor? Forty years he wasn’t guarding a monster—he was hiding someone."',
        choices: [
          {
            text: 'And whoever lived down there finally walked out.',
            tag: 'oath',
            nextNodeId: null,
            effects: [{ type: 'changeAffinity', npcId: 'npc_rowan', delta: 1 }],
          },
        ],
      },
    },
  },

  // ---------------------------------------------------------------------------
  // SERA VANCE — Sharp-tongued Relic Hunter
  // ---------------------------------------------------------------------------
  {
    id: 'dlg_sera',
    entryNodeId: 'first_meet',
    conditionalEntries: [
      { condition: { type: 'hasFlag', flag: 'vault1_twist_witnessed' }, nodeId: 'epilogue_vault1' },
      { condition: { type: 'hasFlag', flag: 'clue_tower_prints' }, nodeId: 'after_tower' },
      { condition: { type: 'hasFlag', flag: 'flirted_sera_early' }, nodeId: 'return_flirt' },
      { condition: { type: 'hasFlag', flag: 'met_sera' }, nodeId: 'return_chat' },
    ],
    nodes: {
      first_meet: {
        id: 'first_meet',
        speakerName: 'Sera Vance',
        speakerTitle: 'Relic Hunter',
        speakerNpcId: 'npc_sera',
        text: 'She flips a tarnished silver coin over her knuckles. "New boots, steady eyes—you’re not just sightseeing in Alderbrook, {playerName}."',
        choices: [
          {
            text: 'The crest on that silver coin has been chiselled clean off.',
            tag: 'insight',
            nextNodeId: 'coin_caught',
            effects: [
              { type: 'setFlag', flag: 'met_sera', value: true },
              { type: 'setFlag', flag: 'sera_hill_tip', value: true },
              { type: 'changeAffinity', npcId: 'npc_sera', delta: 2 },
              {
                type: 'addClue',
                clueId: 'clue_sera_coin',
                title: 'Sera’s Unmarked Coin',
                text: 'Sera Vance carries a 40-year-old unmarked silver coin matching Haldor’s death mark.',
              },
            ],
          },
          {
            text: 'Careful—flattery like that might make me think you want company.',
            tag: 'flirt',
            nextNodeId: 'flirt_reply',
            effects: [
              { type: 'setFlag', flag: 'met_sera', value: true },
              { type: 'setFlag', flag: 'flirted_sera_early', value: true },
              { type: 'changeAffinity', npcId: 'npc_sera', delta: 2 },
            ],
          },
          {
            text: 'Skip the banter. What do you know about Haldor’s tower?',
            tag: 'blunt',
            nextNodeId: 'blunt_reply',
            effects: [
              { type: 'setFlag', flag: 'met_sera', value: true },
              {
                type: 'addClue',
                clueId: 'clue_haldor_coin',
                title: 'Coin on Haldor’s Tongue',
                text: 'Haldor’s Vault-Key was stolen; an unmarked silver coin was left on his tongue.',
              },
            ],
          },
        ],
      },
      coin_caught: {
        id: 'coin_caught',
        speakerName: 'Sera Vance',
        speakerTitle: 'Relic Hunter',
        speakerNpcId: 'npc_sera',
        text: 'Her fingers freeze. "Sharp eyes. Keep quiet—talk to Rowan by the tower, then check the overturned cart north in Alderbrook Hills."',
        choices: [{ text: 'Deal. Don’t vanish before we compare notes.', nextNodeId: null }],
      },
      flirt_reply: {
        id: 'flirt_reply',
        speakerName: 'Sera Vance',
        speakerTitle: 'Relic Hunter',
        speakerNpcId: 'npc_sera',
        text: 'A real laugh slips past her guard. "Bold, {playerName}. Get Rowan to unbar Haldor’s tower first—then buy me a cider."',
        choices: [{ text: 'You’ve got a deal, Sera.', nextNodeId: null }],
      },
      blunt_reply: {
        id: 'blunt_reply',
        speakerName: 'Sera Vance',
        speakerTitle: 'Relic Hunter',
        speakerNpcId: 'npc_sera',
        text: '"Vault-Key stolen, unmarked silver coin left on his tongue. Talk to his squire Rowan—he’s guarding the door."',
        choices: [{ text: 'I’ll speak with Rowan.', nextNodeId: null }],
      },
      after_tower: {
        id: 'after_tower',
        speakerName: 'Sera Vance',
        speakerTitle: 'Relic Hunter',
        speakerNpcId: 'npc_sera',
        text: '"Found muddy tracks in the tower? Told you the real mess sits north past the Stone Arch. Try not to die first."',
        choices: [{ text: 'See you in Alderbrook Hills.', nextNodeId: null }],
      },
      return_flirt: {
        id: 'return_flirt',
        speakerName: 'Sera Vance',
        speakerTitle: 'Relic Hunter',
        speakerNpcId: 'npc_sera',
        text: '"Still owing me that cider, {playerName}. Check Haldor’s tower before dusk—I’ll be heading north soon."',
        choices: [{ text: 'Don’t spend all my luck.', nextNodeId: null }],
      },
      return_chat: {
        id: 'return_chat',
        speakerName: 'Sera Vance',
        speakerTitle: 'Relic Hunter',
        speakerNpcId: 'npc_sera',
        text: '"Rowan’s still hovering by Haldor’s steps. Get inside that tower, then we’ll see who reaches the Hills first."',
        choices: [{ text: 'Later, Sera.', nextNodeId: null }],
      },
      epilogue_vault1: {
        id: 'epilogue_vault1',
        speakerName: 'Sera Vance',
        speakerTitle: 'Relic Hunter',
        speakerNpcId: 'npc_sera',
        text: 'Her cocky grin vanishes. "Forty years in a velvet chair with chiselled silver coins? {playerName}... I think I know who the sixth name is."',
        choices: [
          {
            text: 'Save that confession for our next fire, Sera.',
            tag: 'flirt',
            nextNodeId: null,
            effects: [{ type: 'changeAffinity', npcId: 'npc_sera', delta: 1 }],
          },
        ],
      },
    },
  },

  // ---------------------------------------------------------------------------
  // MAREN KAEL — Wandering Tiefling Runesmith
  // ---------------------------------------------------------------------------
  {
    id: 'dlg_maren',
    entryNodeId: 'intro',
    conditionalEntries: [
      { condition: { type: 'hasFlag', flag: 'vault1_twist_witnessed' }, nodeId: 'epilogue_vault1' },
      { condition: { type: 'hasFlag', flag: 'maren_rewarded' }, nodeId: 'after_reward' },
      { condition: { type: 'hasFlag', flag: 'inspected_arch_keystone' }, nodeId: 'arch_report' },
      { condition: { type: 'hasFlag', flag: 'met_maren' }, nodeId: 'waiting_arch' },
    ],
    nodes: {
      intro: {
        id: 'intro',
        speakerName: 'Maren Kael',
        speakerTitle: 'Wandering Runesmith',
        speakerNpcId: 'npc_maren',
        text: 'Frost light glints on her staff. "Hear the riverbed humming? Touch the Northern Arch keystone for me—tell me if it’s warm."',
        choices: [
          {
            text: 'I’ll check the Northern Arch keystone and report back.',
            tag: 'quest',
            nextNodeId: null,
            effects: [
              { type: 'setFlag', flag: 'met_maren', value: true },
              { type: 'startQuest', questId: 'sq_whispering_rune', stageId: 'inspect_arch_rune' },
              { type: 'changeAffinity', npcId: 'npc_maren', delta: 1 },
            ],
          },
          {
            text: 'Hard to listen to rocks when a charming runesmith is smiling at me.',
            tag: 'flirt',
            nextNodeId: 'flirt_maren',
            effects: [
              { type: 'setFlag', flag: 'met_maren', value: true },
              { type: 'startQuest', questId: 'sq_whispering_rune', stageId: 'inspect_arch_rune' },
              { type: 'changeAffinity', npcId: 'npc_maren', delta: 2 },
            ],
          },
        ],
      },
      flirt_maren: {
        id: 'flirt_maren',
        speakerName: 'Maren Kael',
        speakerTitle: 'Wandering Runesmith',
        speakerNpcId: 'npc_maren',
        text: 'Her tail flicks with delight. "Flattery *and* fieldwork? Check that north keystone, {playerName}, and I’ll owe you a shard."',
        choices: [{ text: 'On my way, Maren.', nextNodeId: null }],
      },
      waiting_arch: {
        id: 'waiting_arch',
        speakerName: 'Maren Kael',
        speakerTitle: 'Wandering Runesmith',
        speakerNpcId: 'npc_maren',
        text: '"The Northern Arch sits between the inn and Haldor’s tower. Touch the keystone and let me know."',
        choices: [{ text: 'I’ll go check it.', nextNodeId: null }],
      },
      arch_report: {
        id: 'arch_report',
        speakerName: 'Maren Kael',
        speakerTitle: 'Wandering Runesmith',
        speakerNpcId: 'npc_maren',
        text: '"Pulsing warm?! Ha—Vault I isn’t a broken cage, it’s a waking beacon! Take this gold and Runeshard for Bram’s forge."',
        choices: [
          {
            text: 'Appreciate it, Maren. Save a Frost rune for Vault I.',
            tag: 'quest',
            nextNodeId: null,
            effects: [
              { type: 'setFlag', flag: 'maren_rewarded', value: true },
              { type: 'completeQuest', questId: 'sq_whispering_rune' },
              { type: 'changeAffinity', npcId: 'npc_maren', delta: 2 },
              { type: 'addGold', amount: 25 },
              { type: 'giveItem', itemId: 'mat_runeshard', qty: 1 },
              {
                type: 'addClue',
                clueId: 'clue_vault_beacon',
                title: 'The Singing Stones',
                text: 'Vault I’s keystone is pulsing like a waking beacon calling the other four Vaults.',
              },
            ],
          },
        ],
      },
      after_reward: {
        id: 'after_reward',
        speakerName: 'Maren Kael',
        speakerTitle: 'Wandering Runesmith',
        speakerNpcId: 'npc_maren',
        text: '"The Oath Stone north in Alderbrook Hills is humming even louder. Check the fissure up there when you’re ready."',
        choices: [{ text: 'Will do, Maren.', nextNodeId: null }],
      },
      epilogue_vault1: {
        id: 'epilogue_vault1',
        speakerName: 'Maren Kael',
        speakerTitle: 'Wandering Runesmith',
        speakerNpcId: 'npc_maren',
        text: '"A lived-in Sanctum and a broken key-half... If Vault I held a person, what on earth are the other four Vaults hiding?"',
        choices: [{ text: 'We’ll find out together, Maren.', nextNodeId: null }],
      },
    },
  },

  // ---------------------------------------------------------------------------
  // BRAM IRONFOOT — Dwarven Blacksmith (Real 20% Forge Discount!)
  // ---------------------------------------------------------------------------
  {
    id: 'dlg_bram',
    entryNodeId: 'intro',
    conditionalEntries: [
      { condition: { type: 'hasFlag', flag: 'bram_discount' }, nodeId: 'return_discount' },
      { condition: { type: 'hasFlag', flag: 'met_bram' }, nodeId: 'return_plain' },
    ],
    nodes: {
      intro: {
        id: 'intro',
        speakerName: 'Bram Ironfoot',
        speakerTitle: 'Master Blacksmith',
        speakerNpcId: 'npc_bram',
        text: 'Sparks fly off his anvil. "Bring Runeshards from the hills—I’ll reforge steel up to +5 and bind Fire, Frost, or Shadow runes."',
        choices: [
          {
            text: 'Let’s use the forge now.',
            tag: 'quest',
            nextNodeId: null,
            effects: [
              { type: 'setFlag', flag: 'met_bram', value: true },
              { type: 'openModal', modal: 'forge' },
            ],
          },
          {
            text: 'Honest forge-work—mind teaching me how Vault-shards temper steel?',
            tag: 'insight',
            nextNodeId: 'grant_discount',
            effects: [
              { type: 'setFlag', flag: 'met_bram', value: true },
              { type: 'setFlag', flag: 'bram_discount', value: true },
              { type: 'changeAffinity', npcId: 'npc_bram', delta: 2 },
            ],
          },
          { text: 'I’ll be back with shards.', nextNodeId: null },
        ],
      },
      grant_discount: {
        id: 'grant_discount',
        speakerName: 'Bram Ironfoot',
        speakerTitle: 'Master Blacksmith',
        speakerNpcId: 'npc_bram',
        text: 'He grins beneath his copper beard. "Finally someone who respects steel! Step inside my workshop anytime—20% off your reforging."',
        choices: [
          {
            text: 'Open Forge (20% discount active)',
            tag: 'quest',
            nextNodeId: null,
            effects: [{ type: 'openModal', modal: 'forge' }],
          },
          { text: 'Much obliged, Bram.', nextNodeId: null },
        ],
      },
      return_discount: {
        id: 'return_discount',
        speakerName: 'Bram Ironfoot',
        speakerTitle: 'Master Blacksmith',
        speakerNpcId: 'npc_bram',
        text: '"Forge is hot and your 20% discount’s on the slate, {playerName}. Need steel tempered?"',
        choices: [
          { text: 'Open Forge', tag: 'quest', nextNodeId: null, effects: [{ type: 'openModal', modal: 'forge' }] },
          { text: 'Not just yet.', nextNodeId: null },
        ],
      },
      return_plain: {
        id: 'return_plain',
        speakerName: 'Bram Ironfoot',
        speakerTitle: 'Master Blacksmith',
        speakerNpcId: 'npc_bram',
        text: '"Got fresh Runeshards from the hills? Step up to the anvil."',
        choices: [
          { text: 'Open Forge', tag: 'quest', nextNodeId: null, effects: [{ type: 'openModal', modal: 'forge' }] },
          { text: 'Later, Bram.', nextNodeId: null },
        ],
      },
    },
  },

  // ---------------------------------------------------------------------------
  // MIRELLA — Keeper of The Copper Kettle (Inn Ledger Lead, Cottage & Free Cider!)
  // ---------------------------------------------------------------------------
  {
    id: 'dlg_mirella',
    entryNodeId: 'intro',
    conditionalEntries: [
      { condition: { type: 'hasFlag', flag: 'mirella_ledger_seen' }, nodeId: 'after_ledger' },
      { condition: { type: 'hasFlag', flag: 'flirted_mirella' }, nodeId: 'after_flirt' },
      { condition: { type: 'hasFlag', flag: 'met_mirella' }, nodeId: 'return_plain' },
    ],
    nodes: {
      intro: {
        id: 'intro',
        speakerName: 'Mirella',
        speakerTitle: 'Keeper of The Copper Kettle',
        speakerNpcId: 'npc_mirella',
        text: '"Welcome to The Copper Kettle, {playerName}. Door’s open—stew’s hot inside, and rumors are free if you ask right."',
        choices: [
          {
            text: 'Who checked in right before Sir Haldor died?',
            tag: 'insight',
            nextNodeId: 'ledger_tip',
            effects: [
              { type: 'setFlag', flag: 'met_mirella', value: true },
              { type: 'setFlag', flag: 'mirella_ledger_hint', value: true },
            ],
          },
          {
            text: 'Who holds the deed to the empty cottage on Maple Lane?',
            tag: 'quest',
            nextNodeId: 'cottage_reply',
            effects: [
              { type: 'setFlag', flag: 'met_mirella', value: true },
              { type: 'startQuest', questId: 'sq_maple_cottage', stageId: 'earn_standing' },
            ],
          },
          {
            text: 'Never mind rumors—what time does the innkeeper get off work?',
            tag: 'flirt',
            nextNodeId: 'flirt_reply',
            effects: [
              { type: 'setFlag', flag: 'met_mirella', value: true },
              { type: 'setFlag', flag: 'flirted_mirella', value: true },
              { type: 'changeAffinity', npcId: 'npc_mirella', delta: 2 },
              { type: 'giveItem', itemId: 'cons_cider', qty: 1 },
            ],
          },
        ],
      },
      ledger_tip: {
        id: 'ledger_tip',
        speakerName: 'Mirella',
        speakerTitle: 'Keeper of The Copper Kettle',
        speakerNpcId: 'npc_mirella',
        text: '"A cloaked stranger took Room 2 and vanished before dawn. Step inside and read my Guest Ledger on the counter."',
        choices: [{ text: 'I’ll head inside and check the ledger.', nextNodeId: null }],
      },
      cottage_reply: {
        id: 'cottage_reply',
        speakerName: 'Mirella',
        speakerTitle: 'Keeper of The Copper Kettle',
        speakerNpcId: 'npc_mirella',
        text: '"Old Miller’s place! 200 gold—or less once you help Alderbrook through this mess. Fine hearth to share someday."',
        choices: [{ text: 'I’ll earn that deed.', nextNodeId: null }],
      },
      flirt_reply: {
        id: 'flirt_reply',
        speakerName: 'Mirella',
        speakerTitle: 'Keeper of The Copper Kettle',
        speakerNpcId: 'npc_mirella',
        text: 'Her emerald eyes gleam. "Bold *and* charming. Take a spiced cider on the house—and check my Guest Ledger inside."',
        choices: [{ text: 'Thanks, Mirella. I’ll stop inside.', nextNodeId: null }],
      },
      after_ledger: {
        id: 'after_ledger',
        speakerName: 'Mirella',
        speakerTitle: 'Keeper of The Copper Kettle',
        speakerNpcId: 'npc_mirella',
        text: '"Saw Room 2’s entry, did you? Cedar ridge lies north past the Stone Arch—watch your boots."',
        choices: [{ text: 'Good eye, Mirella.', nextNodeId: null }],
      },
      after_flirt: {
        id: 'after_flirt',
        speakerName: 'Mirella',
        speakerTitle: 'Keeper of The Copper Kettle',
        speakerNpcId: 'npc_mirella',
        text: '"Back lantern stays lit after dusk, sweetheart. Help yourself to the cider cask inside if you’re bruised."',
        choices: [{ text: 'I’ll remember that.', nextNodeId: null }],
      },
      return_plain: {
        id: 'return_plain',
        speakerName: 'Mirella',
        speakerTitle: 'Keeper of The Copper Kettle',
        speakerNpcId: 'npc_mirella',
        text: '"Door’s unlocked—step inside the Inn for warm cider or a look at my Guest Ledger."',
        choices: [{ text: 'Thanks, Mirella.', nextNodeId: null }],
      },
    },
  },

  // ---------------------------------------------------------------------------
  // PIP — Tavern Bard
  // ---------------------------------------------------------------------------
  {
    id: 'dlg_pip',
    entryNodeId: 'intro',
    conditionalEntries: [
      { condition: { type: 'hasFlag', flag: 'pip_verse_heard' }, nodeId: 'after_verse' },
    ],
    nodes: {
      intro: {
        id: 'intro',
        speakerName: 'Pip of Willowfen',
        speakerTitle: 'Tavern Bard',
        speakerNpcId: 'npc_pip',
        text: 'He strums a minor chord. "Everyone sings of the Five Oathkeepers—nobody sings my grandmother’s quiet sixth verse."',
        choices: [
          {
            text: 'Play me the sixth verse.',
            tag: 'oath',
            nextNodeId: 'sixth_verse',
            effects: [
              { type: 'setFlag', flag: 'pip_verse_heard', value: true },
              {
                type: 'addClue',
                clueId: 'clue_sixth_verse',
                title: 'The Sixth Verse',
                text: 'Old ballad hints six—not five—returned from the Vaults forty years ago.',
              },
            ],
          },
          { text: 'Keep playing—it lifts the square.', nextNodeId: null },
        ],
      },
      sixth_verse: {
        id: 'sixth_verse',
        speakerName: 'Pip of Willowfen',
        speakerTitle: 'Tavern Bard',
        speakerNpcId: 'npc_pip',
        text: '*"Five went down with blades of bright, / Six came back in borrowed light— / One they buried under stone."* Chilly, right?',
        choices: [{ text: '"Six came back..." I’ll remember that.', nextNodeId: null }],
      },
      after_verse: {
        id: 'after_verse',
        speakerName: 'Pip of Willowfen',
        speakerTitle: 'Tavern Bard',
        speakerNpcId: 'npc_pip',
        text: '"♪ If you find the sixth name north of the arch, save me a rhyme for it! ♪"',
        choices: [{ text: 'Will do, Pip.', nextNodeId: null }],
      },
    },
  },

  // ---------------------------------------------------------------------------
  // CORIN WEAVER — Town Outfitter & Gear Dyer
  // ---------------------------------------------------------------------------
  {
    id: 'dlg_corin',
    entryNodeId: 'intro',
    conditionalEntries: [
      { condition: { type: 'hasFlag', flag: 'met_corin' }, nodeId: 'return_shop' },
      { condition: { type: 'styleTagIs', style: 'shinobi' }, nodeId: 'intro_shinobi' },
      { condition: { type: 'styleTagIs', style: 'spellsword' }, nodeId: 'intro_spellsword' },
    ],
    nodes: {
      intro: {
        id: 'intro',
        speakerName: 'Corin Weaver',
        speakerTitle: 'Outfitter & Dyer',
        speakerNpcId: 'npc_corin',
        text: '"Need a shinobi cowl, fur mantle, silvered blade, or a fresh dye bath? Try anything on right here!"',
        choices: [
          {
            text: 'Show me your gear and dye vat.',
            tag: 'quest',
            nextNodeId: null,
            effects: [
              { type: 'setFlag', flag: 'met_corin', value: true },
              { type: 'openModal', modal: 'tailor' },
            ],
          },
          {
            text: 'Any word on the relic-hunters heading north?',
            tag: 'insight',
            nextNodeId: 'corin_tip',
            effects: [{ type: 'setFlag', flag: 'met_corin', value: true }],
          },
        ],
      },
      intro_shinobi: {
        id: 'intro_shinobi',
        speakerName: 'Corin Weaver',
        speakerTitle: 'Outfitter & Dyer',
        speakerNpcId: 'npc_corin',
        text: '"Ooh, masked and light-footed! Step up—I’ve got fluttering scarves, shadow wraps, and midnight dyes to finish that silhouette."',
        choices: [
          {
            text: 'Let’s try on your shadow gear and dyes.',
            tag: 'origin',
            nextNodeId: null,
            effects: [
              { type: 'setFlag', flag: 'met_corin', value: true },
              { type: 'openModal', modal: 'tailor' },
            ],
          },
          {
            text: 'Any word on the relic-hunters heading north?',
            tag: 'insight',
            nextNodeId: 'corin_tip',
            effects: [{ type: 'setFlag', flag: 'met_corin', value: true }],
          },
        ],
      },
      intro_spellsword: {
        id: 'intro_spellsword',
        speakerName: 'Corin Weaver',
        speakerTitle: 'Outfitter & Dyer',
        speakerNpcId: 'npc_corin',
        text: '"Now that’s a proper monster-hunter’s coat! Care to test a dark shoulder cape or fresh dye on the mirror?"',
        choices: [
          {
            text: 'Open the mirror and show me what you stock.',
            tag: 'origin',
            nextNodeId: null,
            effects: [
              { type: 'setFlag', flag: 'met_corin', value: true },
              { type: 'openModal', modal: 'tailor' },
            ],
          },
          {
            text: 'Any word on the relic-hunters heading north?',
            tag: 'insight',
            nextNodeId: 'corin_tip',
            effects: [{ type: 'setFlag', flag: 'met_corin', value: true }],
          },
        ],
      },
      corin_tip: {
        id: 'corin_tip',
        speakerName: 'Corin Weaver',
        speakerTitle: 'Outfitter & Dyer',
        speakerNpcId: 'npc_corin',
        text: '"Bunch of rough sorts camped west in Alderbrook Hills—even cracked a cart wheel hurrying off the road. Pack cider!"',
        choices: [
          {
            text: 'Let’s see your gear & cider.',
            tag: 'quest',
            nextNodeId: null,
            effects: [{ type: 'openModal', modal: 'tailor' }],
          },
          { text: 'Good to know, Corin.', nextNodeId: null },
        ],
      },
      return_shop: {
        id: 'return_shop',
        speakerName: 'Corin Weaver',
        speakerTitle: 'Outfitter & Dyer',
        speakerNpcId: 'npc_corin',
        text: '"Dye vat’s warm and shelves are stocked, {playerName}. Care to browse?"',
        choices: [
          { text: 'Open Outfitter & Dye Vat', tag: 'quest', nextNodeId: null, effects: [{ type: 'openModal', modal: 'tailor' }] },
          { text: 'Just passing through.', nextNodeId: null },
        ],
      },
    },
  },
];
