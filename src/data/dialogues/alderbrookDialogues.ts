import type { DialogueScript } from '@/types/game';

export const ALDERBROOK_DIALOGUES: DialogueScript[] = [
  // ---------------------------------------------------------------------------
  // SERA VANCE — Sharp-tongued Relic Hunter (Sporadic Companion & Slow-Burn Romance)
  // ---------------------------------------------------------------------------
  {
    id: 'dlg_sera',
    entryNodeId: 'first_meet',
    conditionalEntries: [
      { condition: { type: 'hasFlag', flag: 'met_sera' }, nodeId: 'return_chat' },
    ],
    nodes: {
      first_meet: {
        id: 'first_meet',
        speakerName: 'Sera Vance',
        speakerTitle: 'Relic Hunter',
        speakerNpcId: 'npc_sera',
        text: 'She flips a tarnished silver coin between her knuckles without looking up from the fountain. "New boots, dust from the southern pass, and you haven’t blinked at the watch-seals on Haldor’s tower once. Either you’re terribly brave, {playerName}, or you’re terrible at pretending to be a tourist."',
        choices: [
          {
            text: 'You know my name already? You’ve been busy.',
            tag: 'insight',
            nextNodeId: 'name_banter',
            effects: [
              { type: 'setFlag', flag: 'met_sera', value: true },
              { type: 'changeAffinity', npcId: 'npc_sera', delta: 1 },
            ],
          },
          {
            text: 'Hold on—the crest on that silver coin you’re spinning has been chiselled off.',
            tag: 'insight',
            nextNodeId: 'coin_recognition',
            effects: [
              { type: 'setFlag', flag: 'met_sera', value: true },
              { type: 'changeAffinity', npcId: 'npc_sera', delta: 2 },
              {
                type: 'addClue',
                clueId: 'clue_sera_coin',
                title: 'Two Erased Coins',
                text: 'Sera Vance carries a forty-year-old silver coin with its royal crest chiselled off—matching the coin found on Sir Haldor’s tongue.',
              },
            ],
          },
          {
            text: 'Careful—flattery like that might make me think you want company.',
            tag: 'flirt',
            nextNodeId: 'flirt_opener',
            effects: [
              { type: 'setFlag', flag: 'met_sera', value: true },
              { type: 'setFlag', flag: 'flirted_sera_early', value: true },
              { type: 'changeAffinity', npcId: 'npc_sera', delta: 2 },
            ],
          },
          {
            text: 'Just passing through. Tell me what actually happened in that tower.',
            tag: 'blunt',
            nextNodeId: 'tower_facts',
            effects: [{ type: 'setFlag', flag: 'met_sera', value: true }],
          },
        ],
      },
      name_banter: {
        id: 'name_banter',
        speakerName: 'Sera Vance',
        speakerTitle: 'Relic Hunter',
        speakerNpcId: 'npc_sera',
        text: '"Mirella’s chalkboard at the inn is practically a town herald—and a sharp-eyed stranger walking in at golden hour gets noticed." She finally meets your eyes, amused and measuring. "I’m Sera. If you’re sniffing around the Sunken Cistern north of town, you should know someone beat the relic-hunters to the punch last night."',
        choices: [
          { text: 'You mean Sir Haldor’s murder.', tag: 'quest', nextNodeId: 'tower_facts' },
          { text: 'And what brings *you* here before everyone else?', tag: 'insight', nextNodeId: 'sera_motive' },
        ],
      },
      coin_recognition: {
        id: 'coin_recognition',
        speakerName: 'Sera Vance',
        speakerTitle: 'Relic Hunter',
        speakerNpcId: 'npc_sera',
        text: 'Her fingers freeze mid-spin. For a heartbeat the easy smirk vanishes, replaced by razor focus. "Well, well. So you’ve seen one before. That makes two of us in a town full of fools chasing bronze spoons. Keep your voice low—Haldor’s boy by the tower isn’t the only one listening."',
        choices: [
          {
            text: 'Tell me what happened in Haldor’s tower, and maybe we trade notes later.',
            tag: 'quest',
            nextNodeId: 'tower_facts',
            effects: [{ type: 'advanceQuest', questId: 'mq_ironbound_silence', stageId: 'speak_rowan_and_sera' }],
          },
        ],
      },
      flirt_opener: {
        id: 'flirt_opener',
        speakerName: 'Sera Vance',
        speakerTitle: 'Relic Hunter',
        speakerNpcId: 'npc_sera',
        text: 'A genuine laugh slips past her guard, bright over the splash of the fountain. "Bold move, {playerName}. I don’t travel with strays—bad for business, worse for my nerves. Still... if you survive whatever’s waking north of the arch, buy me a cider at The Copper Kettle and we’ll see."',
        choices: [
          { text: 'Deal. Now tell me about the tower before you disappear.', tag: 'quest', nextNodeId: 'tower_facts' },
        ],
      },
      tower_facts: {
        id: 'tower_facts',
        speakerName: 'Sera Vance',
        speakerTitle: 'Relic Hunter',
        speakerNpcId: 'npc_sera',
        text: '"Sir Haldor—the great Ironbound hero of the Five Oaths—found cold behind an iron-barred door at dawn. Vault-Key gone. And laid neat as a prayer on his tongue? An unmarked silver coin from forty years ago. Talk to his squire Rowan by the steps. The boy’s hiding something—even if he doesn’t realize what yet."',
        choices: [
          {
            text: 'I’ll speak with Rowan. Don’t vanish before we cross paths again, Sera.',
            tag: 'quest',
            nextNodeId: null,
            effects: [
              { type: 'advanceQuest', questId: 'mq_ironbound_silence', stageId: 'speak_rowan_and_sera' },
              {
                type: 'addClue',
                clueId: 'clue_haldor_coin',
                title: 'The Coin on Haldor’s Tongue',
                text: 'Sir Haldor was killed behind a barred door. His Vault-Key was stolen, and an unmarked 40-year-old silver coin was left in his mouth.',
              },
            ],
          },
        ],
      },
      sera_motive: {
        id: 'sera_motive',
        speakerName: 'Sera Vance',
        speakerTitle: 'Relic Hunter',
        speakerNpcId: 'npc_sera',
        text: 'Her gaze drifts toward the northern archway. "Everyone’s got a reason to dig up old dirt. Mine’s personal, and I don’t hand out personal stories on a first afternoon. Ask me again when we’ve bled in the same ruin."',
        choices: [
          { text: 'Fair enough. What happened in Haldor’s tower?', tag: 'quest', nextNodeId: 'tower_facts' },
        ],
      },
      return_chat: {
        id: 'return_chat',
        speakerName: 'Sera Vance',
        speakerTitle: 'Relic Hunter',
        speakerNpcId: 'npc_sera',
        text: '"Still poking around the square? I’m heading north toward the Cistern ridge once dusk settles. Don’t be surprised if I steal the best chest before you get there—unless you’d rather split a delve sometime."',
        choices: [
          {
            text: 'Next ruin we cross paths in, we split the risk—and the loot.',
            tag: 'flirt',
            nextNodeId: null,
            effects: [{ type: 'changeAffinity', npcId: 'npc_sera', delta: 1 }],
          },
          { text: 'I’ll see you on the road, Sera.', nextNodeId: null },
        ],
      },
    },
  },

  // ---------------------------------------------------------------------------
  // ROWAN HALE — Oathsworn Squire (Sporadic Companion & Slow-Burn Romance)
  // ---------------------------------------------------------------------------
  {
    id: 'dlg_rowan',
    entryNodeId: 'intro',
    conditionalEntries: [
      { condition: { type: 'hasFlag', flag: 'met_rowan' }, nodeId: 'after_intro' },
    ],
    nodes: {
      intro: {
        id: 'intro',
        speakerName: 'Rowan Hale',
        speakerTitle: 'Oathsworn Squire',
        speakerNpcId: 'npc_rowan',
        text: 'He stands rigid before the wax-sealed tower door, knuckles pale around his sword hilt. Dark circles sit beneath earnest eyes. "The watch sealed the tower until the magistrate rides in from Highwatch. If you’re another relic-hunter hoping to glimpse a dead hero’s trophies—please, leave him his peace."',
        choices: [
          {
            text: 'I’m not here to gawk. You were on watch last night—what did you actually hear?',
            tag: 'insight',
            nextNodeId: 'rowan_opens',
            effects: [
              { type: 'setFlag', flag: 'met_rowan', value: true },
              { type: 'changeAffinity', npcId: 'npc_rowan', delta: 1 },
            ],
          },
          {
            text: 'You look like you haven’t slept since dawn, Rowan. Step off the steps for a breath.',
            tag: 'flirt',
            nextNodeId: 'rowan_softens',
            effects: [
              { type: 'setFlag', flag: 'met_rowan', value: true },
              { type: 'changeAffinity', npcId: 'npc_rowan', delta: 2 },
            ],
          },
          {
            text: 'I’ll leave you to your vigil.',
            nextNodeId: null,
          },
        ],
      },
      rowan_softens: {
        id: 'rowan_softens',
        speakerName: 'Rowan Hale',
        speakerTitle: 'Oathsworn Squire',
        speakerNpcId: 'npc_rowan',
        text: 'His rigid shoulders drop half an inch, caught off guard by genuine kindness. "I... thank you. Everyone else has been whispering about Vault-gold like vultures. Six years I carried his shield, {playerName}. And last night—before he barred his door—he looked *terrified*."',
        choices: [
          { text: 'Terrified of what? Did he say anything to you?', tag: 'quest', nextNodeId: 'rowan_opens' },
        ],
      },
      rowan_opens: {
        id: 'rowan_opens',
        speakerName: 'Rowan Hale',
        speakerTitle: 'Oathsworn Squire',
        speakerNpcId: 'npc_rowan',
        text: 'Rowan lowers his voice, glancing toward the cobblestone square. "No footsteps. No forced lock. Just the smell of wet river-stone and cedar ash at midnight—and Sir Haldor’s own voice murmuring, *\'We swore five oaths, and you kept none of them.\'* Then silence. Whoever killed him... Haldor let them in."',
        choices: [
          {
            text: 'That means the killer knew him from forty years ago—maybe one of the Five.',
            tag: 'oath',
            nextNodeId: 'rowan_pact',
            effects: [
              { type: 'setFlag', flag: 'rowan_shared_secret', value: true },
              { type: 'changeAffinity', npcId: 'npc_rowan', delta: 1 },
              {
                type: 'addClue',
                clueId: 'clue_haldor_visitor',
                title: 'An Invited Killer',
                text: 'Rowan heard Sir Haldor speak calmly to his killer behind the barred door: "We swore five oaths, and you kept none of them." The room smelled of river-stone and cedar ash.',
              },
            ],
          },
          {
            text: 'Even heroes hide ugly debts, Rowan. Are you sure you want to know the truth?',
            tag: 'blunt',
            nextNodeId: 'rowan_pact',
            effects: [
              { type: 'setFlag', flag: 'rowan_shared_secret', value: true },
              {
                type: 'addClue',
                clueId: 'clue_haldor_visitor',
                title: 'An Invited Killer',
                text: 'Rowan heard Sir Haldor speak calmly to his killer behind the barred door. The killer knew the Five Oaths intimately.',
              },
            ],
          },
        ],
      },
      rowan_pact: {
        id: 'rowan_pact',
        speakerName: 'Rowan Hale',
        speakerTitle: 'Oathsworn Squire',
        speakerNpcId: 'npc_rowan',
        text: '"I have to know—even if it breaks every story I grew up believing. Once the magistrate relieves me at dusk, I’m riding north to the Sunken Cistern. If you’re heading past the Stone Arch too... I’d be glad to watch your back when the dark closes in."',
        choices: [
          {
            text: 'I’ll meet you near the Cistern ridge, Rowan. Stay sharp.',
            tag: 'quest',
            nextNodeId: null,
            effects: [
              { type: 'advanceQuest', questId: 'mq_ironbound_silence', stageId: 'prepare_for_hills' },
            ],
          },
        ],
      },
      after_intro: {
        id: 'after_intro',
        speakerName: 'Rowan Hale',
        speakerTitle: 'Oathsworn Squire',
        speakerNpcId: 'npc_rowan',
        text: '"Have you spoken to Bram at the smithy yet? If we’re stepping into a cracked Vault, plain road-iron won’t cut it. I’ll catch up with you north of the arch soon, {playerName}."',
        choices: [
          { text: 'Don’t forget to get some rest before you ride out.', tag: 'flirt', nextNodeId: null, effects: [{ type: 'changeAffinity', npcId: 'npc_rowan', delta: 1 }] },
          { text: 'I’ll stop by the smithy. See you north of the arch.', nextNodeId: null },
        ],
      },
    },
  },

  // ---------------------------------------------------------------------------
  // MAREN KAEL — Wandering Tiefling Runesmith (Sporadic Companion & Romance)
  // ---------------------------------------------------------------------------
  {
    id: 'dlg_maren',
    entryNodeId: 'intro',
    conditionalEntries: [
      { condition: { type: 'hasFlag', flag: 'inspected_arch_keystone' }, nodeId: 'arch_report' },
      { condition: { type: 'hasFlag', flag: 'met_maren' }, nodeId: 'waiting_arch' },
    ],
    nodes: {
      intro: {
        id: 'intro',
        speakerName: 'Maren Kael',
        speakerTitle: 'Wandering Runesmith',
        speakerNpcId: 'npc_maren',
        text: 'Her wide-brimmed hat tilts up as she traces a mossy boulder beside the brook, frost-blue light glimmering faintly at the tip of her staff. "Oh, good—someone who doesn’t walk like a tax collector. Tell me, {playerName}: do you hear that faint singing in the riverbed, or have I finally inhaled too much rune-chalk?"',
        choices: [
          {
            text: 'I can feel a low hum in the stone. What’s causing it?',
            tag: 'insight',
            nextNodeId: 'maren_theory',
            effects: [
              { type: 'setFlag', flag: 'met_maren', value: true },
              { type: 'changeAffinity', npcId: 'npc_maren', delta: 1 },
            ],
          },
          {
            text: 'Hard to focus on singing stones when a mysterious runesmith is smiling at me.',
            tag: 'flirt',
            nextNodeId: 'maren_flirt',
            effects: [
              { type: 'setFlag', flag: 'met_maren', value: true },
              { type: 'changeAffinity', npcId: 'npc_maren', delta: 2 },
            ],
          },
        ],
      },
      maren_flirt: {
        id: 'maren_flirt',
        speakerName: 'Maren Kael',
        speakerTitle: 'Wandering Runesmith',
        speakerNpcId: 'npc_maren',
        text: 'Her tail flicks with unabashed delight, amber eyes gleaming under the hat brim. "My, Alderbrook *is* full of pleasant surprises. I’m Maren Kael—and if you can keep up with both my jokes and my research, we are going to get along dangerously well."',
        choices: [
          { text: 'Try me. What’s got you kneeling in the moss?', tag: 'quest', nextNodeId: 'maren_theory' },
        ],
      },
      maren_theory: {
        id: 'maren_theory',
        speakerName: 'Maren Kael',
        speakerTitle: 'Wandering Runesmith',
        speakerNpcId: 'npc_maren',
        text: '"Every scholar insists the Five Vaults are ancient armories or monster cages. Nonsense! Look at the harmonic chisel-work—these runes weren’t carved to contain a beast. They were carved to silence a *voice*. Do me a favor? Inspect the mossy keystone on the Northern Trail Arch and tell me if it’s warm to the touch."',
        choices: [
          {
            text: 'I’ll check the Northern Arch and bring back word.',
            tag: 'quest',
            nextNodeId: null,
            effects: [
              { type: 'startQuest', questId: 'sq_whispering_rune', stageId: 'inspect_arch_rune' },
            ],
          },
        ],
      },
      waiting_arch: {
        id: 'waiting_arch',
        speakerName: 'Maren Kael',
        speakerTitle: 'Wandering Runesmith',
        speakerNpcId: 'npc_maren',
        text: '"The Northern Arch sits just past the square, between the inn and Haldor’s tower. Press your palm against the keystone—if it’s warm, my whole treatise just caught fire."',
        choices: [{ text: 'I’ll go check it now.', nextNodeId: null }],
      },
      arch_report: {
        id: 'arch_report',
        speakerName: 'Maren Kael',
        speakerTitle: 'Wandering Runesmith',
        speakerNpcId: 'npc_maren',
        text: '"Warm like sun-baked iron—and pulsing in a slow rhythm? Ha! I *knew* it!" She scribbles frantically in a pocket ledger, then grins up at you. "That pulse is a beacon calling the other four Vaults. When you’re ready to delve the Sunken Cistern, take me along—my Frost runes will crack seals your steel can’t touch."',
        choices: [
          {
            text: 'You’ve got yourself a delve partner, Maren.',
            tag: 'quest',
            nextNodeId: null,
            effects: [
              { type: 'completeQuest', questId: 'sq_whispering_rune' },
              { type: 'changeAffinity', npcId: 'npc_maren', delta: 2 },
              { type: 'addGold', amount: 25 },
              {
                type: 'addClue',
                clueId: 'clue_vault_beacon',
                title: 'The Singing Stones',
                text: 'Maren Kael confirmed the Vault I keystone is pulsing like a waking beacon—not a broken cage, but a signal calling out to the other four Vaults.',
              },
            ],
          },
        ],
      },
    },
  },

  // ---------------------------------------------------------------------------
  // BRAM IRONFOOT — Dwarven Blacksmith (Upgrades & Runes Teaser)
  // ---------------------------------------------------------------------------
  {
    id: 'dlg_bram',
    entryNodeId: 'intro',
    nodes: {
      intro: {
        id: 'intro',
        speakerName: 'Bram Ironfoot',
        speakerTitle: 'Master Blacksmith',
        speakerNpcId: 'npc_bram',
        text: 'Sparks dance off his anvil as he sets down a glowing bar of steel and wipes his brow. "Afternoon, {playerName}. Bring me Runeshards from the hills north of the arch—I’ll reforge your gear up to +5 and bind Fire, Frost, or Shadow runes right into the fuller."',
        choices: [
          {
            text: 'Let’s use the forge — upgrade gear or bind a rune.',
            tag: 'quest',
            nextNodeId: null,
            effects: [{ type: 'openModal', modal: 'forge' }],
          },
          {
            text: 'Wait—doesn’t the Third Oath forbid forging Vault-silver?',
            tag: 'oath',
            nextNodeId: 'bram_oath',
          },
          {
            text: 'What kinds of weapons and armor do you work with?',
            tag: 'insight',
            nextNodeId: 'bram_craft',
            effects: [{ type: 'changeAffinity', npcId: 'npc_bram', delta: 1 }],
          },
          { text: 'I’ll be back once I haul out some shards, Bram.', nextNodeId: null },
        ],
      },
      bram_oath: {
        id: 'bram_oath',
        speakerName: 'Bram Ironfoot',
        speakerTitle: 'Master Blacksmith',
        speakerNpcId: 'npc_bram',
        text: 'Bram’s eyes narrow, the warm cheer cooling for half a second. "Vault-*silver*, aye. Nasty, cold stuff—whispers when you hammer it. Runeshards are just crystal; honest fire keeps ’em tame. Though between us? Whoever murdered poor Haldor didn’t leave an ordinary coin behind. Smelled of old furnace soot, Rowan said."',
        choices: [{ text: 'Noted. Keep the forge hot, Bram.', nextNodeId: null }],
      },
      bram_craft: {
        id: 'bram_craft',
        speakerName: 'Bram Ironfoot',
        speakerTitle: 'Master Blacksmith',
        speakerNpcId: 'npc_bram',
        text: 'He taps the warm iron anvil with a grin. "Swords, curved dirks, rune-bound staves, reinforced bows—whatever feels right in your hands. No sense boxing a traveler into one trade when the Vaults reward folks who adapt."',
        choices: [{ text: 'I’ll be back once I haul out some shards, Bram.', nextNodeId: null }],
      },
    },
  },

  // ---------------------------------------------------------------------------
  // MIRELLA — Innkeeper of The Copper Kettle (Town Hub, Cottage Deed & World Fling)
  // ---------------------------------------------------------------------------
  {
    id: 'dlg_mirella',
    entryNodeId: 'intro',
    nodes: {
      intro: {
        id: 'intro',
        speakerName: 'Mirella',
        speakerTitle: 'Keeper of The Copper Kettle',
        speakerNpcId: 'npc_mirella',
        text: 'She leans on the warm timber doorframe, resting a copper tankard on her hip with a knowing grin. "Welcome to Alderbrook, {playerName}. Rooms are full of noisy treasure-hunters, stew’s spiced with thyme, and if you want the real gossip about town, you came to the right woman."',
        choices: [
          {
            text: 'I saw a cozy cottage for sale across the eastern brook. Who owns it?',
            tag: 'quest',
            nextNodeId: 'cottage_info',
            effects: [{ type: 'startQuest', questId: 'sq_maple_cottage', stageId: 'earn_standing' }],
          },
          {
            text: 'Forget the rumors—what time does the innkeeper get off work?',
            tag: 'flirt',
            nextNodeId: 'mirella_flirt',
            effects: [
              { type: 'setFlag', flag: 'flirted_mirella', value: true },
              { type: 'changeAffinity', npcId: 'npc_mirella', delta: 2 },
            ],
          },
          {
            text: 'Who arrived in town right before Sir Haldor died?',
            tag: 'insight',
            nextNodeId: 'mirella_guests',
          },
          { text: 'Maybe later, Mirella.', nextNodeId: null },
        ],
      },
      cottage_info: {
        id: 'cottage_info',
        speakerName: 'Mirella',
        speakerTitle: 'Keeper of The Copper Kettle',
        speakerNpcId: 'npc_mirella',
        text: '"Old Miller’s place on Maple Lane! Modest stone hearth, good roof, tiny herb patch out front. The council’s holding the deed for two hundred gold—or less if you actually help this town survive the mess brewing in the hills. Nice place to hang a sword... or share a kettle with someone special."',
        choices: [{ text: 'I might just buy it once I earn the coin.', nextNodeId: null }],
      },
      mirella_flirt: {
        id: 'mirella_flirt',
        speakerName: 'Mirella',
        speakerTitle: 'Keeper of The Copper Kettle',
        speakerNpcId: 'npc_mirella',
        text: 'Her emerald eyes spark with wicked amusement as she steps a fraction closer. "Direct *and* easy on the eyes—now that’s rare among adventurers. Keep that charm intact after sunset, sweetheart. When the last loud mercenary snores off his ale, the back lantern stays lit."',
        choices: [{ text: 'I’ll remember the back lantern.', nextNodeId: null }],
      },
      mirella_guests: {
        id: 'mirella_guests',
        speakerName: 'Mirella',
        speakerTitle: 'Keeper of The Copper Kettle',
        speakerNpcId: 'npc_mirella',
        text: '"Besides that silver-haired elf Sera and the horned scholar by the brook? One cloaked traveler paid in plain copper, drank nothing, and asked how old the cedar trees up by Haldor’s ridge were. Checked out an hour before dawn—and left the bed unmade."',
        choices: [
          {
            text: 'Cedar trees... Rowan smelled cedar ash inside the tower.',
            tag: 'insight',
            condition: { type: 'hasFlag', flag: 'rowan_shared_secret' },
            nextNodeId: null,
            effects: [
              {
                type: 'addClue',
                clueId: 'clue_cloaked_guest',
                title: 'The Dawn Checkout',
                text: 'A cloaked stranger stayed at The Copper Kettle asking about the cedar ridge, then vanished an hour before dawn—matching the cedar ash Rowan smelled in Haldor’s tower.',
              },
            ],
          },
          { text: 'Good eye, Mirella. I owe you a drink.', nextNodeId: null },
        ],
      },
    },
  },

  // ---------------------------------------------------------------------------
  // PIP — Tavern Bard
  // ---------------------------------------------------------------------------
  {
    id: 'dlg_pip',
    entryNodeId: 'intro',
    nodes: {
      intro: {
        id: 'intro',
        speakerName: 'Pip of Willowfen',
        speakerTitle: 'Tavern Bard',
        speakerNpcId: 'npc_pip',
        text: 'He strums a bright, wistful chord on his lute. "Care for a verse, {playerName}? Folks only remember the grand chorus about the Five Oathkeepers—how they sealed the Pale War beneath five hills. Nobody sings the quiet sixth verse my grandmother taught me."',
        choices: [
          { text: 'How does the sixth verse go?', tag: 'oath', nextNodeId: 'sixth_verse' },
          { text: 'Keep playing—it’s good for the square.', nextNodeId: null },
        ],
      },
      sixth_verse: {
        id: 'sixth_verse',
        speakerName: 'Pip of Willowfen',
        speakerTitle: 'Tavern Bard',
        speakerNpcId: 'npc_pip',
        text: 'He drops the melody to a haunting minor key: *"Five went down with blades of bright, / Six came back in borrowed light— / One they buried under stone, / Lest the realm recall the throne."* He blinks and forces a grin. "Chilly, right? Probably just old tavern nonsense."',
        choices: [
          {
            text: '"Six came back..." I’m writing that down.',
            tag: 'insight',
            nextNodeId: null,
            effects: [
              {
                type: 'addClue',
                clueId: 'clue_sixth_verse',
                title: 'The Forgotten Sixth Verse',
                text: 'Pip’s old ballad hints that six—not five—returned from the Vaults forty years ago, and one was buried beneath stone.',
              },
            ],
          },
        ],
      },
    },
  },
  // ---------------------------------------------------------------------------
  // CORIN WEAVER — Town Outfitter, Weapon Stall & Gear Dyer
  // ---------------------------------------------------------------------------
  {
    id: 'dlg_corin',
    entryNodeId: 'intro',
    nodes: {
      intro: {
        id: 'intro',
        speakerName: 'Corin Weaver',
        speakerTitle: 'Outfitter & Dyer',
        speakerNpcId: 'npc_corin',
        text: 'He shakes out a bolt of wine-red wool with a bright grin. "Traveler! Need a pointed hat, a quiet cowl, a proper bow, or a fresh dye bath for that tunic? Everything I stitch is built for real roads—not parlor portraits."',
        choices: [
          {
            text: 'Show me your gear, outfits, and fabric dyes.',
            tag: 'quest',
            nextNodeId: null,
            effects: [{ type: 'openModal', modal: 'tailor' }],
          },
          { text: 'Just browsing the square for now.', nextNodeId: null },
        ],
      },
    },
  },
];
