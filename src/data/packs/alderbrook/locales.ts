import type { LocaleSlice } from '@/i18n';

/**
 * Pure declarative EN + IT localization dictionary for the Alderbrook pack
 * (Alderbrook Village, Alderbrook Hills, Interiors, 7 NPCs, barks, dialogues, and props).
 */
export const ALDERBROOK_LOCALES = {
    en: {
      // Maps
      'map.alderbrook.name': 'Alderbrook',
      'map.alderbrook_hills.name': 'Alderbrook Hills',
      'map.alderbrook_tower_int.name': 'Sir Haldor\'s Watchtower',
      'map.alderbrook_smithy_int.name': 'Ironfoot\'s Workshop',
      'map.alderbrook_inn_int.name': 'The Copper Kettle Inn',
      'map.alderbrook_inn_upstairs_int.name': 'The Copper Kettle -- Upstairs',
      'map.alderbrook_inn_upstairs_int.subtitle': 'Guest Hallway & Rooms',
      'portal.inn_stairs_up': 'Upstairs to Guest Rooms',
      'portal.inn_stairs_down': 'Downstairs to Taproom',

      // NPC Role Subtitles, Locations & Bios
      'npc.npc_sera.title': 'Relic Hunter',
      'npc.npc_sera.loc': 'Alderbrook · Village Square',
      'npc.npc_sera.bio':
        'Quick-witted elven relic hunter carrying an unmarked silver coin. Claims she is only here for gold.',
      'npc.npc_rowan.title': 'Oathsworn Squire',
      'npc.npc_rowan.loc': 'Alderbrook · Watchtower Steps',
      'npc.npc_rowan.bio':
        'Sir Haldor\'s steadfast squire for six years. Torn between loyalty to his fallen mentor and the tower\'s secret.',
      'npc.npc_maren.title': 'Wandering Runesmith',
      'npc.npc_maren.loc': 'Alderbrook · East Brook',
      'npc.npc_maren.bio':
        'Sharp-minded tiefling runesmith studying Vault resonance along the riverbed. Warm and mischievously curious.',
      'npc.npc_bram.title': 'Master Blacksmith',
      'npc.npc_bram.loc': 'Alderbrook · Hearth & Anvil',
      'npc.npc_bram.bio':
        'Gruff dwarven master smith. Reforges steel up to +5 and binds elemental runes into blades.',
      'npc.npc_mirella.title': 'Keeper of The Copper Kettle',
      'npc.npc_mirella.loc': 'Alderbrook · The Copper Kettle',
      'npc.npc_mirella.bio':
        'Warm-hearted, sharp-tongued keeper of the village inn. Nothing enters Alderbrook without crossing her ledgers.',
      'npc.npc_pip.title': 'Tavern Bard',
      'npc.npc_pip.loc': 'Alderbrook · Village Fountain',
      'npc.npc_pip.bio':
        'Sunlit-haired minstrel who knows an old, forbidden sixth verse to the ballad of the Five Oaths.',
      'npc.npc_corin.title': 'Outfitter & Dyer',
      'npc.npc_corin.loc': 'Alderbrook · Outfitter Stall',
      'npc.npc_corin.bio':
        'Traveling tailor and dyer stocking hats, cloaks, blades, and rich fabric dyes by the flower cart.',
      'npc.npc_tamsin.title': 'Traveling Peddler',
      'npc.npc_tamsin.loc': 'Alderbrook · The Copper Kettle',
      'npc.npc_tamsin.bio':
        'Sharp-tongued road peddler with bone dice in her coat and an ear for east-road trouble.',

      // NPC Ambient Overhead Barks
      'npc.npc_sera.bark.0': 'A locked tower... neat trick.',
      'npc.npc_sera.bark.1': 'Watch your purse in a gold rush.',
      'npc.npc_sera.bark.2': 'Old relics smell like old lies.',
      'npc.npc_rowan.bark.0': 'No one passed that stair last night.',
      'npc.npc_rowan.bark.1': 'Forty years of peace, shaken.',
      'npc.npc_rowan.bark.2': 'Sir Haldor kept his Oaths.',
      'npc.npc_maren.bark.0': 'Hear that? The riverbed is humming.',
      'npc.npc_maren.bark.1': 'Old runes never lie.',
      'npc.npc_maren.bark.2': 'Frost binds, fire wakes...',
      'npc.npc_bram.bark.0': 'Bring Runeshards—I\'ll make steel sing.',
      'npc.npc_bram.bark.1': 'Honest fire keeps runes tame.',
      'npc.npc_bram.bark.2': 'Good blade\'s balanced when it counts.',
      'npc.npc_mirella.bark.0': 'Stew\'s hot, rumors are free.',
      'npc.npc_mirella.bark.1': 'Clean boots, dirty secrets today.',
      'npc.npc_mirella.bark.2': 'Scratch Cinder\'s chin for luck.',
      'npc.npc_pip.bark.0': '♪ Five heroes marched in silver light... ♪',
      'npc.npc_pip.bark.1': '♪ Four keys left when dusk turns bright... ♪',
      'npc.npc_pip.bark.2': 'Rhyming "murder" is tricky...',
      'npc.npc_corin.bark.0': 'Fresh cloaks & indigo dye!',
      'npc.npc_corin.bark.1': 'Pointed hats, bows & cowls!',
      'npc.npc_corin.bark.2': 'Need a fresh tunic dye?',
      'npc.npc_tamsin.bark.0': 'Bone dice never lie--only the folk rolling them.',
      'bark.bram.day_coal': 'Wet oak again. Half smoke, half sulk.',
      'bark.bram.dusk_pint': 'Anvil\'s cool. One cider before Mirella bolts the door.',
      'bark.pip.day_string': 'Third lute string snapped since Tuesday. Bad omen.',
      'bark.pip.dusk_crowd': 'Dusk crowd always tips better after the second verse.',
      'bark.corin.day_indigo': 'Indigo stains my thumbs till harvest. Worth every copper.',
      'bark.corin.dusk_brother': 'Wonder if Toma\'s still arguing with gulls down south.',
      'bark.mirella.day_cinder': 'Cinder stole a sausage off the sill again.',
      'bark.mirella.dusk_gossip': 'Lanterns up, tongues loose. Best hour for news.',
      'bark.maren.alderbrook_hum': 'Brook\'s louder today. Like iron humming under mud.',
      'bark.maren.harbor_salt': 'Salt in my ink, salt in my boots. Lovely.',
      'bark.inn.pip_song_1': '♪ Five heroes marched in silver light--who paid the bar tab that night? ♪',
      'bark.inn.pip_tune': 'Four strings left, still louder than the rain on the eaves.',
      'bark.inn.bram_pint': 'Coal dust washes down best with Mirella\'s dark ale.',
      'bark.inn.sera_coin': 'Half the room\'s armed. Funny night for a quiet hamlet.',
      'bark.inn.tamsin_1': 'Bone dice never lie--only the folk rolling them.',

      // Prologue Beat 1 (Dusk Arrival -> Living Copper Kettle -> Paid Bed Sleep)
      'prologue.caption.dusk': 'Alderbrook at dusk. Apple smoke, wet cobbles, and one quiet watchtower.',
      'prologue.obj.dusk': 'Get a room at The Copper Kettle',
      'prologue.obj.dusk_sleep': 'Turn in at The Amber Room whenever you\'re ready',
      'prologue.mirella.checkin_1': 'Dusty boots and a long road. I\'m Mirella--need stew or a bed? The Amber Room\'s free for three gold.',
      'prologue.choice.checkin_pay': 'Pay 3g -- "Just a bed and a quiet night."',
      'prologue.choice.checkin_dry': 'Pay 3g -- "Lively crowd for a small village."',
      'prologue.choice.checkin_tab': '"Pockets are light--can we settle up in the morning?"',
      'prologue.mirella.checkin_2': 'Been busy since the hills rumbled Tuesday--half the road thinks there\'s old silver up north. Your room\'s right up the stairs.',

      // Prologue Beat 2 (Midnight Break-In & Bridge Chase)
      'prologue.caption.night': 'Past midnight. Glass shatters across the square.',
      'prologue.obj.night_step_out': 'Step outside to see what broke',
      'prologue.obj.night_chase': 'Follow the cloaked runner to the bridge',
      'prologue.runner.bridge': 'Wrong night to stay awake.',
      'prologue.rowan.midnight': 'Hey--you! Did someone drop from the watchtower? Sir Haldor\'s door is bolted from inside--he won\'t answer!',
      'prologue.night.stay_square': 'The hooded runner bolted for the brook bridge--don\'t lose them.',

      // Prologue Beat 2C, Beat 3 (Dawn Aftermath) & Progressive Main Quest Discovery
      'quest.mq_ironbound_silence.title.dusk': 'A Room at Alderbrook',
      'quest.mq_ironbound_silence.summary.dusk': 'Just arrived in Alderbrook at dusk. Find a warm meal and a bed at The Copper Kettle.',
      'quest.mq_ironbound_silence.title.night': 'The Runner at Midnight',
      'quest.mq_ironbound_silence.summary.night': 'Glass shattered across the square past midnight. Someone dropped from the watchtower and bolted east.',
      'quest.mq_ironbound_silence.stage.dusk_arrival': 'Get a room at The Copper Kettle',
      'quest.mq_ironbound_silence.stage.night_pursuit': 'Follow the cloaked runner across Alderbrook',
      'prologue.obj.night_tower': 'Meet Rowan at the watchtower door',
      'prologue.rowan.tower_bolted': 'Rowan slams his shoulder into the oak door. "Barred solid from inside! Stay close--I\'m ringing the watch bell!"',
      'prologue.caption.dawn': 'By sunrise, they broke the bar. Sir Haldor lay dead inside--his Vault-Key gone.',
      'prologue.mirella.dawn': 'Watch found him at sunrise. Funny thing--the quiet guest in The Crow\'s Alcove vanished before first light.',

      // The Copper Kettle Tavern Actions, Rooms & Regulars
      'mirella.rent_room': 'Rent The Amber Room for the night (3g)',
      'mirella.rent_room_ok': 'Amber Room\'s aired out, key\'s in the latch. Sleep tight.',
      'inn.drink.toast': 'Warm clove cider hits the spot. You feel steadier already.',
      'inn.drink.tipsy': 'Second mug goes straight to the knees--the hearthlight sways softly.',
      'inn.drink.broke': 'Mirella taps the cask lid. "Two gold a mug--no free pours."',
      'inn.drink.closed_night': 'The cider cask is pegged shut for the night.',
      'inn.bed.title': 'The Amber Room -- Narrow Oak Bed',
      'inn.bed.unrented': 'Fresh wool blankets. Pay Mirella at the bar before claiming The Amber Room.',
      'inn.bed.sleep_now': 'Sleep until morning',
      'inn.bed.stay_up': 'Stay up a little longer',
      'inn.crow_alcove.dusk': 'The Crow\'s Alcove--bolted from inside. Faint cedar smoke drifts under the oak threshold.',
      'inn.crow_alcove.dawn': 'The Crow\'s Alcove stands unlatched. Untouched blankets--only grey cedar ash on the sill.',
      'inn.hearth_bunk.locked': 'The Hearth Bunk--loud snoring rattles the latch. Better leave him be.',
      'inn.ledger.dusk': 'Tonight\'s entry: "Hooded traveler -- The Crow\'s Alcove. Paid in copper. Asked for quiet."',
      'dlg.tamsin.chat': 'Tamsin rattles bone dice in her cup. "New face in Alderbrook! Care for a five-gold throw, or just stretching your legs?"',
      'dlg.tamsin.roll_dice': 'Roll bone dice (5g wager)',
      'dlg.tamsin.roll_again': 'Roll again (5g wager)',
      'dlg.tamsin.ask_coast': '"What\'s the news from the coast?"',
      'dlg.tamsin.leave': 'Maybe later',
      'dlg.tamsin.dice_win': 'She slides the coins across with a grin. "Beginner\'s luck--or loaded wrists. Another throw?"',
      'dlg.tamsin.dice_tie': 'Both cups clatter even. "Dead tie--keep your silver. Care to break it?"',
      'dlg.tamsin.dice_lose': 'She scoops your five gold neatly. "Bone remembers who feeds it. Want a rematch?"',
      'dlg.tamsin.east_road': '"Saltwood corsairs blocked the sandstone arch on the cliff road. Bring silver or a fast blade if you head east."',
      'dlg.tamsin.east_leave': '"Good to know."',
      'dlg.pip.inn_entry': 'A blond minstrel tunes his lute by the fire. "Evening, traveler! Toss two coins and I\'ll play something lively."',
      'dlg.pip.inn_tip': 'Toss 2g -- "Play something lively."',
      'dlg.pip.inn_leave': 'Just listening',
      'dlg.pip.inn_sixth_verse': 'He grins and strikes a bright chord. "Name\'s Pip! Here\'s to warm hearths, full purses, and roads without bandits!"',
      'dlg.pip.inn_sixth_leave': '"Cheers, Pip."',

      // Evening Shop Hours & Off-Duty Routines
      'door.smithy.closed_evening': 'Bolted for the evening. The forge coals are banked--Bram is likely at The Copper Kettle.',
      'dlg.bram.inn_offduty': 'A broad-shouldered dwarf nurses a dark pint. "Long day at the anvil. Buy a round or let an old smith drink."',
      'dlg.bram.inn_buy_ale': 'Buy him a dark ale (2g)',
      'dlg.bram.inn_ask_early': '"What\'s worth seeing around Alderbrook?"',
      'dlg.bram.inn_offduty.leave': 'Leave him to his pint',
      'dlg.bram.inn_ale_story': 'He raises the fresh mug. "Name\'s Bram. Need a blade tuned tomorrow, find my smithy by the south road--just not before sunrise."',
      'dlg.bram.inn_ask_oath': '"Good steel around here?"',
      'dlg.bram.inn_ale_leave': '"I\'ll remember that. Night, Bram."',
      'dlg.bram.inn_oath_reply': '"Best in the valley, when the hills aren\'t rattling my chimney stones loose. Drink up, traveler."',
      'dlg.bram.inn_oath_leave': 'Raise a hand and step back',
      'dlg.bram.inn_closed_early': '"Good apple cider, a stubborn old watchman up in that stone tower, and quiet woods--least till Tuesday\'s tremor."',
      'dlg.bram.inn_early_leave': '"Sounds peaceful enough."',
      'dlg.corin.closed_evening': 'Corin ties his dye-cloths shut. "Stall\'s closed till morning--even tailors put the needle down at dusk."',
      'dlg.corin.closed_evening.leave': 'Come back tomorrow',
      'dlg.sera.inn_offduty': 'An elf at the corner table eyes your boots. "Quiet inn, loud stride. Passing through, or chasing the northern rumor?"',
      'dlg.sera.inn_buy_cider': 'Buy her a cider (2g)',
      'dlg.sera.inn_call_coin': '"Just passing through. You?"',
      'dlg.sera.inn_offduty.leave': 'Leave her in peace',
      'dlg.sera.inn_cider_lead': 'She smirks over the rim. "Careful buying drinks for strangers--I\'m Sera. Watch your purse; this hamlet isn\'t as sleepy as it looks."',
      'dlg.sera.inn_cider_leave': '"Good advice. See you around, Sera."',
      'dlg.sera.inn_coin_spar': '"Same. Though an inn this small doesn\'t fill up for nothing. Name\'s Sera--try not to step on any toes tonight."',
      'dlg.sera.inn_coin_leave': '"Noted, Sera."',

      // -----------------------------------------------------------------------
      // DIALOGUES — ROWAN HALE
      // -----------------------------------------------------------------------
      'dlg.rowan.intro': {
        m: '"Halt, sir—the tower\'s sealed by Watch wax. Six years I guarded Sir Haldor, and last night no one passed these stairs."',
        f: '"Halt, lady—the tower\'s sealed by Watch wax. Six years I guarded Sir Haldor, and last night no one passed these stairs."',
      },
      'dlg.rowan.intro.c0': 'Unbar the door, Rowan. If no one used the stairs, the truth is inside.',
      'dlg.rowan.intro.c1': 'You haven\'t slept since dawn. Let me look inside so you don\'t carry this alone.',
      'dlg.rowan.intro.c2': 'I\'ll leave you to your vigil for now.',
      'dlg.rowan.intro_shinobi':
        '"Easy with that face-wrap--folk are jumpy since Haldor died behind a barred door. No one passed these stairs."',
      'dlg.rowan.intro_shinobi.c0': 'Unbar the door, Rowan. A stealthy eye might spot what guards missed.',
      'dlg.rowan.intro_shinobi.c1': 'You haven\'t slept since dawn. Let me help carry this.',
      'dlg.rowan.intro_spellsword':
        '"Silvered steel and a hunter\'s harness—good. Sir Haldor died behind this barred door, and no one passed these stairs."',
      'dlg.rowan.intro_spellsword.c0': 'Unbar the door, Rowan. Let a tracker read the room.',
      'dlg.rowan.unbar_door':
        'He breaks the wax seal grimly. "I heard Haldor whisper about broken Oaths and smelled cedar ash. Go inside—look closely."',
      'dlg.rowan.unbar_door.c0': 'I\'ll check the study right now.',
      'dlg.rowan.unbar_soft':
        'His tense shoulders drop as he pulls the bar free. "Thank you, {playerName}. Cedar ash hung in the air—check the study."',
      'dlg.rowan.unbar_soft.c0': 'Wait here. I\'ll tell you what I find.',
      'dlg.rowan.waiting_tower':
        '"The tower door\'s unbarred, {playerName}. Check Haldor\'s study table and the floor by the north slit."',
      'dlg.rowan.waiting_tower.c0': 'Heading inside now.',
      'dlg.rowan.react_prints':
        '"Wet river-clay prints inside a locked tower? That mud only comes from Alderbrook Hills—north through the Stone Arch."',
      'dlg.rowan.react_prints.c0': 'I\'m heading north to Alderbrook Hills next.',
      'dlg.rowan.after_prints':
        '"Stay sharp past the Northern Arch, {playerName}. Once the magistrate arrives, I\'ll catch up on the Cistern trail."',
      'dlg.rowan.after_prints.c0': 'See you on the ridge, Rowan.',

      // -----------------------------------------------------------------------
      // DIALOGUES — SERA VANCE
      // -----------------------------------------------------------------------
      'dlg.sera.first_meet': {
        m: 'She flips a tarnished silver coin. "New boots, sharp gaze—you\'re not just passing through Alderbrook, are you, lad?"',
        f: 'She flips a tarnished silver coin. "New boots, sharp gaze—you\'re not just passing through Alderbrook, are you, girl?"',
      },
      'dlg.sera.first_meet.c0': 'The crest on that silver coin has been chiselled clean off.',
      'dlg.sera.first_meet.c1': 'Careful—flattery like that might make me think you want company.',
      'dlg.sera.first_meet.c2': 'Skip the banter. What do you know about Haldor\'s tower?',
      'dlg.sera.coin_caught':
        'Her fingers freeze. "Sharp eyes. Keep quiet—talk to Rowan by the tower, then check the overturned cart north in Alderbrook Hills."',
      'dlg.sera.coin_caught.c0': 'Deal. Don\'t vanish before we compare notes.',
      'dlg.sera.flirt_reply':
        'A real laugh slips past her guard. "Bold, {playerName}. Get Rowan to unbar Haldor\'s tower first—then buy me a cider."',
      'dlg.sera.flirt_reply.c0': 'You\'ve got a deal, Sera.',
      'dlg.sera.blunt_reply':
        '"Vault-Key stolen, unmarked silver coin left on his tongue. Talk to his squire Rowan—he\'s guarding the door."',
      'dlg.sera.blunt_reply.c0': 'I\'ll speak with Rowan.',
      'dlg.sera.after_tower':
        '"Found muddy tracks in the tower? Told you the real mess sits north past the Stone Arch. Try not to die first."',
      'dlg.sera.after_tower.c0': 'See you in Alderbrook Hills.',
      'dlg.sera.return_flirt':
        '"Still owing me that cider, {playerName}. Check Haldor\'s tower before dusk—I\'ll be heading north soon."',
      'dlg.sera.return_flirt.c0': 'Don\'t spend all my luck.',
      'dlg.sera.return_chat':
        '"Rowan\'s still hovering by Haldor\'s steps. Get inside that tower, then we\'ll see who reaches the Hills first."',
      'dlg.sera.return_chat.c0': 'Later, Sera.',

      // -----------------------------------------------------------------------
      // DIALOGUES — MAREN KAEL
      // -----------------------------------------------------------------------
      'dlg.maren.intro':
        'Frost light glints on her staff. "Hear the riverbed humming? Touch the Northern Arch keystone for me—tell me if it\'s warm."',
      'dlg.maren.intro.c0': 'I\'ll check the Northern Arch keystone and report back.',
      'dlg.maren.intro.c1': 'Hard to listen to rocks when a charming runesmith is smiling at me.',
      'dlg.maren.flirt_reply':
        'Her tail flicks with delight. "Flattery *and* fieldwork? Check that north keystone, {playerName}, and I\'ll owe you a shard."',
      'dlg.maren.flirt_reply.c0': 'On my way, Maren.',
      'dlg.maren.waiting_arch':
        '"The Northern Arch sits between the inn and Haldor\'s tower. Touch the keystone and let me know."',
      'dlg.maren.waiting_arch.c0': 'I\'ll go check it.',
      'dlg.maren.arch_report':
        '"Pulsing warm?! Ha—Vault I isn\'t a broken cage, it\'s a waking beacon! Take this gold and Runeshard for Bram\'s forge."',
      'dlg.maren.arch_report.c0': 'Appreciate it, Maren. Save a Frost rune for Vault I.',
      'dlg.maren.after_reward':
        '"The Oath Stone north in Alderbrook Hills is humming even louder. Check the fissure up there when you\'re ready."',
      'dlg.maren.after_reward.c0': 'Will do, Maren.',

      // -----------------------------------------------------------------------
      // DIALOGUES — BRAM IRONFOOT
      // -----------------------------------------------------------------------
      'dlg.bram.intro': {
        m: '"Good shoulders for ironwork, lad! Bring Runeshards from the hills—I\'ll reforge steel up to +5 and bind elemental runes."',
        f: '"Steady eyes for ironwork, lass! Bring Runeshards from the hills—I\'ll reforge steel up to +5 and bind elemental runes."',
      },
      'dlg.bram.intro.c0': 'Let\'s use the forge now.',
      'dlg.bram.intro.c1': 'Honest forge-work—mind teaching me how Vault-shards temper steel?',
      'dlg.bram.intro.c2': 'I\'ll be back with shards.',
      'dlg.bram.grant_discount':
        'He grins beneath his copper beard. "Finally someone who respects steel! Step inside my workshop anytime—20% off your reforging."',
      'dlg.bram.grant_discount.c0': 'Open Forge (20% discount active)',
      'dlg.bram.grant_discount.c1': 'Much obliged, Bram.',
      'dlg.bram.return_discount':
        '"Forge is hot and your 20% discount\'s on the slate, {playerName}. Need steel tempered?"',
      'dlg.bram.return_discount.c1': 'Not just yet.',
      'dlg.bram.return_plain': '"Got fresh Runeshards from the hills? Step up to the anvil."',
      'dlg.bram.return_plain.c1': 'Later, Bram.',
      'dlg.bram.open_forge': 'Open Forge',

      // -----------------------------------------------------------------------
      // DIALOGUES — MIRELLA
      // -----------------------------------------------------------------------
      'dlg.mirella.intro': {
        m: '"Welcome in, handsome—door to The Copper Kettle\'s open. Stew\'s hot inside, and rumors are free if you ask right."',
        f: '"Welcome in, darling—door to The Copper Kettle\'s open. Stew\'s hot inside, and rumors are free if you ask right."',
      },
      'dlg.mirella.intro.c0': 'Who checked in right before Sir Haldor died?',
      'dlg.mirella.intro.c1': 'Who holds the deed to the empty cottage on Maple Lane?',
      'dlg.mirella.intro.c2': 'Never mind rumors—what time does the innkeeper get off work?',
      'dlg.mirella.ledger_tip':
        '"A cloaked stranger took The Crow\'s Alcove and vanished before dawn. Step inside and read my Guest Ledger on the counter."',
      'dlg.mirella.ledger_tip.c0': 'I\'ll head inside and check the ledger.',
      'dlg.mirella.cottage_reply':
        '"Old Miller\'s place! 200 gold—or less once you help Alderbrook through this mess. Fine hearth to share someday."',
      'dlg.mirella.cottage_reply.c0': 'I\'ll earn that deed.',
      'dlg.mirella.flirt_reply':
        'Her emerald eyes gleam. "Bold and charming. Take a spiced cider on the house—and check my Guest Ledger inside."',
      'dlg.mirella.flirt_reply.c0': 'Thanks, Mirella. I\'ll stop inside.',
      'dlg.mirella.after_ledger':
        '"Saw The Crow\'s Alcove entry, did you? Cedar ridge lies north past the Stone Arch—watch your boots."',
      'dlg.mirella.after_ledger.c0': 'Good eye, Mirella.',
      'dlg.mirella.after_flirt':
        '"Back lantern stays lit after dusk, sweetheart. Help yourself to the cider cask inside if you\'re bruised."',
      'dlg.mirella.after_flirt.c0': 'I\'ll remember that.',
      'dlg.mirella.return_plain':
        '"Door\'s unlocked—step inside the Inn for warm cider or a look at my Guest Ledger."',
      'dlg.mirella.return_plain.c0': 'Thanks, Mirella.',

      // -----------------------------------------------------------------------
      // DIALOGUES — PIP OF WILLOWFEN
      // -----------------------------------------------------------------------
      'dlg.pip.intro':
        'He strums a minor chord. "Everyone sings of the Five Oathkeepers—nobody sings my grandmother\'s quiet sixth verse."',
      'dlg.pip.intro.c0': 'Play me the sixth verse.',
      'dlg.pip.intro.c1': 'Keep playing—it lifts the square.',
      'dlg.pip.sixth_verse':
        '"Five went down with blades of bright, / Six came back in borrowed light— / One they buried under stone." Chilly, right?',
      'dlg.pip.sixth_verse.c0': '"Six came back..." I\'ll remember that.',
      'dlg.pip.after_verse':
        '"♪ If you find the sixth name north of the arch, save me a rhyme for it! ♪"',
      'dlg.pip.after_verse.c0': 'Will do, Pip.',

      // -----------------------------------------------------------------------
      // DIALOGUES — CORIN WEAVER
      // -----------------------------------------------------------------------
      'dlg.corin.intro':
        '"Need a shinobi cowl, fur mantle, silvered blade, or a fresh dye bath? Try anything on right here!"',
      'dlg.corin.intro.c0': 'Show me your gear and dye vat.',
      'dlg.corin.intro_shinobi':
        '"Ooh, masked and light-footed! Step up—I\'ve got fluttering scarves, shadow wraps, and midnight dyes to finish that silhouette."',
      'dlg.corin.intro_shinobi.c0': 'Let\'s try on your shadow gear and dyes.',
      'dlg.corin.intro_spellsword':
        '"Now that\'s a proper monster-hunter\'s coat! Care to test a dark shoulder cape or fresh dye on the mirror?"',
      'dlg.corin.intro_spellsword.c0': 'Open the mirror and show me what you stock.',
      'dlg.corin.ask_north': 'Any word on the relic-hunters heading north?',
      'dlg.corin.tip':
        '"Bunch of rough sorts camped west in Alderbrook Hills—even cracked a cart wheel hurrying off the road. Pack cider!"',
      'dlg.corin.tip.c0': 'Let\'s see your gear and cider.',
      'dlg.corin.tip.c1': 'Good to know, Corin.',
      'dlg.corin.return_shop':
        '"Dye vat\'s warm and shelves are stocked. Care to browse?"',
      'dlg.corin.open_shop': 'Open Outfitter & Dye Vat',
      'dlg.corin.return_shop.c1': 'Just passing through.',

      // -----------------------------------------------------------------------
      // BUILDINGS, PROPS & CHESTS — ALDERBROOK + HILLS + INTERIORS
      // -----------------------------------------------------------------------
      'bldg.copper_kettle_inn.name': 'The Copper Kettle Inn',
      'bldg.haldor_tower.name': 'Sir Haldor\'s Watchtower',
      'bldg.haldor_tower.locked':
        'Sealed by crimson Watch wax. Speak with Rowan Hale by the steps to get inside.',
      'bldg.bram_smithy.name': 'Ironfoot\'s Hearth & Anvil',
      'bldg.maple_cottage.name': 'Maple Lane Cottage',
      'bldg.maple_cottage.examine':
        'Locked and shuttered. Ask Mirella at The Copper Kettle about the cottage deed.',

      'prop.north_stone_arch.title': 'Ancient Northern Archway',
      'prop.north_stone_arch.text':
        'The mossy keystone pulses warm beneath your hand—like iron left near a live furnace.',
      'prop.north_trail_sign.title': 'Northern Trailhead Sign',
      'prop.north_trail_sign.text':
        'NORTH: Alderbrook Hills → Old Mill Woods → Vault I (The Sunken Cistern). Fresh chalk reads: "TREMOR AHEAD."',
      'prop.north_mud_trail_1.title': 'Fresh Muddy Boot Prints',
      'prop.north_mud_trail_1.text':
        'Heavy clay-caked tracks matching the watchtower—striding briskly north through the Stone Arch.',
      'prop.square_fountain.title': 'Fountain of the Five Oaths',
      'prop.square_fountain.text':
        'Five bronze stars ring the weathered limestone basin—yet the fifth star has been scratched smooth.',
      'prop.notice_board.title': 'Alderbrook Notice Board',
      'prop.notice_board.text':
        'BOUNTY: Hill road prowlers • DECREE: Haldor\'s Tower sealed • FOR SALE: Maple Lane Cottage (ask Mirella).',
      'prop.bram_forge.title': 'Bram\'s Forge & Rune Anvil',
      'prop.smith_quench.title': 'Quench Bucket',
      'prop.smith_quench.text':
        'Cool water slick with forge scale—tongs rest across the iron-banded rim.',
      'prop.smith_woodpile.title': 'Split Oak Firewood',
      'prop.smith_woodpile.text':
        'Dry seasoned oak stacked neatly under the eaves to feed Bram\'s hearth.',
      'prop.smith_rack.title': 'Forged Blade Rack',
      'prop.smith_rack.text':
        'Freshly quenched longswords rest snugly against the smithy timber wall.',
      'prop.cottage_sign.title': 'Cottage For Sale — Maple Lane',
      'prop.cottage_sign.text':
        'Painted on weathered pine: "MODEST HEARTH & GARDEN — Ask Mirella at The Copper Kettle."',
      'prop.south_signpost.title': 'Crossroads Signpost',
      'prop.south_signpost.text':
        'NORTH: Alderbrook Hills • WEST: Ironfoot Smithy • EAST: Maple Lane Bridge.',
      'prop.east_coastal_sign.title': 'Eastern Coastal Milestone',
      'prop.east_coastal_sign.text':
        'EAST: Saltwood Cliff Road -> Saltwood Harbor. Keep to the sandstone ridge.',
      'prop.flower_cart.title': 'Corin\'s Flower & Dye Cart',
      'prop.flower_cart.text':
        'Golden marigolds, indigo dye pots, and bolts of fresh wool scent the breeze.',
      'prop.market_stall_sq.title': 'Village Market Stall',
      'prop.market_stall_sq.text':
        'Bolts of dyed wool, valley apples, and parchment jars wait under striped cloth.',
      'prop.tavern_patio_table.title': 'Copper Kettle Patio Table',
      'prop.tavern_patio_table.text':
        'Warm pewter tankards and a forgotten bowl of salted hazelnuts catch the sun.',
      'prop.cottage_laundry.title': 'Sun-Dried Linen Line',
      'prop.cottage_laundry.text':
        'Freshly aired tunics and aprons sway in the valley breeze beside the garden.',
      'prop.planter_square.title': 'Marigold Planter',
      'prop.planter_square.text': 'Warm thyme and marigolds planted beside the plaza stones.',
      'prop.bench_east.title': 'Sun-Warmed Bench',
      'prop.bench_east.text': 'Generations of carved initials line the weathered oak armrest.',
      'prop.bench_brook.title': 'Brookside Bench',
      'prop.bench_brook.text': 'A quiet spot to watch reeds sway along the bend of the river.',
      'prop.barrel_inn1.title': 'Spiced Cider Cask',
      'prop.barrel_inn1.text': 'Smells of crisp autumn apples and clove.',
      'prop.planter_cottage.title': 'Cottage Herb Box',
      'prop.planter_cottage.text': 'Wild rosemary still grows bravely beside the empty doorstep.',

      // Alderbrook Hills props & chests
      'prop.old_mill_open_arch.title': 'Old Mill Pass',
      'prop.old_mill_open_arch.text':
        'Fallen stones have been dragged aside. Fresh river-clay tracks lead straight north into Old Mill Woods and Vault I.',
      'prop.old_mill_sign.title': 'Old Mill Pass Marker',
      'prop.old_mill_sign.text':
        'NORTH: Old Mill Woods → Vault I (The Sunken Cistern). Beware relic-looters and flooded sluices.',
      'prop.hills_mud_1.title': 'Clay Trail Tracks',
      'prop.hills_mud_1.text':
        'The watchtower footprints continue straight up this ridge toward Old Mill Pass.',
      'prop.hills_broken_cart.title': 'Overturned Relic-Hunter Cart',
      'prop.hills_broken_cart.text':
        'Splintered axle and spilled crowbars—abandoned in a panic when the tremor split the hill three nights ago.',
      'prop.hills_sign.title': 'Borderlands Trailhead',
      'prop.hills_sign.text':
        'SOUTH: Alderbrook • WEST: Relic-Hunter Camp • EAST: Ridge Overlook • NORTH: Old Mill Woods & Vault I.',
      'prop.hills_oath_stone.title': 'Cracked Oath Standing Stone',
      'prop.hills_oath_stone.text':
        'An ancient boundary pillar split clean down the middle—its gold Vault runes hum faintly beneath your palm.',
      'prop.hills_fissure.title': 'Jagged Tremor Fissure',
      'prop.hills_fissure.text':
        'A fresh scar across the meadow earth. Warm subterranean air drifts upward from the dark crack.',
      'prop.hills_camp_tent.title': 'Relic-Hunter Camp',
      'prop.hills_camp_tent.text':
        'Cold embers, a torn map of the Cistern floodgates, and muddy boots—whoever camped here left in a hurry.',
      'chest.chest_hills_east.text':
        'Inside the weathered ironbound chest lie 35 Gold, 2 Raw Runeshards, and a humming Shadow Rune!',

      // Alderbrook Interiors props
      'prop.tower_hearth.title': 'Cold Cedar-Ash Hearth',
      'prop.tower_hearth.text':
        'Grey cedar ash still smells sharp and resinous—burned fresh around midnight.',
      'prop.tower_study_table.title': 'Haldor\'s Study Table',
      'prop.tower_study_table.text':
        'Fresh red wax bears the crisp imprint of an unmarked coin—its royal crest chiselled clean off.',
      'prop.tower_tipped_chair.title': 'Overturned Oak Chair',
      'prop.tower_tipped_chair.text':
        'Toppled toward the hearth, not the barred door. Haldor stood up fast to face a guest he already knew.',
      'prop.tower_muddy_prints.title': 'Wet Cistern-Clay Footprints',
      'prop.tower_muddy_prints.text':
        'Damp river-clay boot prints trail from the narrow north slit—matching the clay north of Alderbrook.',
      'prop.tower_vault_trapdoor.title': 'Hidden Cistern Trapdoor',
      'prop.smithy_int_hearth.title': 'Roaring Smithy Hearth',
      'prop.smithy_int_hearth.text':
        'White-hot oak coals keep Bram\'s quenching oil warm day and night.',
      'prop.smithy_int_anvil.title': 'Bram\'s Rune & Reforging Bench',
      'prop.smithy_int_rack.title': 'Tempered Blades',
      'prop.smithy_int_rack.text':
        'Bram\'s finest Vault-steel work—every fuller etched to hold a rune cleanly.',
      'prop.inn_hearth.title': 'The Copper Kettle Hearth',
      'prop.inn_hearth.text': 'Rosemary stew simmers over crackling applewood.',
      'prop.inn_ledger.title': 'Mirella\'s Guest Ledger',
      'prop.inn_ledger.text':
        'Last night\'s entry: "Hooded traveler -- The Crow\'s Alcove. Paid in copper. Left before dawn, asked about the cedar ridge."',
      'prop.inn_cask.title': 'Spiced Apple Cider Cask',
      'prop.inn_cask.text':
        'You pour a warm mug of clove-spiced cider—steady warmth returns to your limbs.',
      'prop.inn_table_1.title': 'Tavern Table',
      'prop.inn_table_1.text':
        'A half-finished game of bone dice sits beside two pewter tankards.',
      'prop.inn_table_2.title': 'Hearthside Table',
      'prop.inn_table_2.text':
        'Warm applewood embers cast long amber shadows across the scarred oak.',
      'prop.inn_table_3.title': 'Corner Table',
      'prop.inn_table_3.text':
        'Someone scratched five tiny stars into the tabletop—one crossed out.',
      'prop.inn_crow_alcove_door.title': 'The Crow\'s Alcove',
      'prop.inn_hearth_bunk_door.title': 'The Hearth Bunk',
    },

    it: {
      // Maps
      'map.alderbrook.name': 'Alderbrook',
      'map.alderbrook_hills.name': 'Colli di Alderbrook',
      'map.alderbrook_tower_int.name': 'Torre di Sir Haldor',
      'map.alderbrook_smithy_int.name': 'Bottega di Ironfoot',
      'map.alderbrook_inn_int.name': 'Locanda del Paiolo di Rame',
      'map.alderbrook_inn_upstairs_int.name': 'Paiolo di Rame -- Piano Superiore',
      'map.alderbrook_inn_upstairs_int.subtitle': 'Corridoio e Stanze degli Ospiti',
      'portal.inn_stairs_up': 'Sali alle Stanze degli Ospiti',
      'portal.inn_stairs_down': 'Scendi in Locanda',

      // NPC Role Subtitles, Locations & Bios
      'npc.npc_sera.title': 'Cacciatrice di Reliquie',
      'npc.npc_sera.loc': 'Alderbrook · Piazza del Villaggio',
      'npc.npc_sera.bio':
        'Arguta cacciatrice elfica con una moneta d\'argento raschiata. Dice di essere qui solo per l\'oro.',
      'npc.npc_rowan.title': 'Scudiero Giurato',
      'npc.npc_rowan.loc': 'Alderbrook · Gradini della Torre',
      'npc.npc_rowan.bio':
        'Fedele scudiero di Sir Haldor per sei anni. Diviso tra la lealtà al mentore e il segreto della torre.',
      'npc.npc_maren.title': 'Runomante Errante',
      'npc.npc_maren.loc': 'Alderbrook · Ruscello Orientale',
      'npc.npc_maren.bio':
        'Acuta runomante tiefling che studia la risonanza dei Vault lungo il ruscello. Calorosa e curiosa.',
      'npc.npc_bram.title': 'Maestro Fabbro',
      'npc.npc_bram.loc': 'Alderbrook · Fucina e Incudine',
      'npc.npc_bram.bio':
        'Burbero maestro fabbro nano. Riforgia l\'acciaio fino a +5 e salda rune elementali sulle lame.',
      'npc.npc_mirella.title': 'Ostessa del Paiolo di Rame',
      'npc.npc_mirella.loc': 'Alderbrook · Il Paiolo di Rame',
      'npc.npc_mirella.bio':
        'Ostessa affabile ma dalla lingua pronta. Nulla entra ad Alderbrook senza passare dal suo registro.',
      'npc.npc_pip.title': 'Bardo della Locanda',
      'npc.npc_pip.loc': 'Alderbrook · Fontana del Villaggio',
      'npc.npc_pip.bio':
        'Menestrello biondo che conosce una vecchia, proibita sesta strofa della ballata dei Cinque Giuramenti.',
      'npc.npc_corin.title': 'Sarto e Tintore',
      'npc.npc_corin.loc': 'Alderbrook · Banco del Sarto',
      'npc.npc_corin.bio':
        'Sarto e tintore errante che vende cappelli, mantelli, lame e tinte pregiate accanto al carro dei fiori.',
      'npc.npc_tamsin.title': 'Mercante Ambulante',
      'npc.npc_tamsin.loc': 'Alderbrook · Il Paiolo di Rame',
      'npc.npc_tamsin.bio':
        'Mercante errante dalla lingua tagliente, dadi d\'osso in tasca e orecchio fine sui guai a est.',

      // NPC Ambient Overhead Barks
      'npc.npc_sera.bark.0': 'Una torre chiusa da dentro... bel trucco.',
      'npc.npc_sera.bark.1': 'Occhio alla borsa nella corsa all\'oro.',
      'npc.npc_sera.bark.2': 'Le vecchie reliquie sanno di vecchie bugie.',
      'npc.npc_rowan.bark.0': 'Stanotte nessuno ha salito quelle scale.',
      'npc.npc_rowan.bark.1': 'Quarant\'anni di pace, scossi.',
      'npc.npc_rowan.bark.2': 'Sir Haldor ha tenuto fede ai Giuramenti.',
      'npc.npc_maren.bark.0': 'Senti? Il letto del fiume vibra.',
      'npc.npc_maren.bark.1': 'Le vecchie rune non mentono mai.',
      'npc.npc_maren.bark.2': 'Il gelo lega, il fuoco risveglia...',
      'npc.npc_bram.bark.0': 'Portami Schegge: farò cantare l\'acciaio.',
      'npc.npc_bram.bark.1': 'Il fuoco onesto doma le rune.',
      'npc.npc_bram.bark.2': 'Una buona lama è equilibrata quando serve.',
      'npc.npc_mirella.bark.0': 'Stufato caldo, dicerie gratis.',
      'npc.npc_mirella.bark.1': 'Stivali puliti, segreti sporchi oggi.',
      'npc.npc_mirella.bark.2': 'Gratta il mento a Cenere per fortuna.',
      'npc.npc_pip.bark.0': '♪ Cinque eroi marciarono in luce d\'argento... ♪',
      'npc.npc_pip.bark.1': '♪ Quattro chiavi restano al calar della sera... ♪',
      'npc.npc_pip.bark.2': 'Fare rima con "delitto" è dura...',
      'npc.npc_corin.bark.0': 'Mantelli nuovi e tinta indaco!',
      'npc.npc_corin.bark.1': 'Cappelli a punta, archi e cappucci!',
      'npc.npc_corin.bark.2': 'Ti serve una tinta fresca?',
      'npc.npc_tamsin.bark.0': 'I dadi d\'osso non mentono: solo chi li tira.',
      'bark.bram.day_coal': 'Ancora quercia umida. Mezzo fumo, mezzo broncio.',
      'bark.bram.dusk_pint': 'Incudine fredda. Un sidro prima che Mirella chiuda.',
      'bark.pip.day_string': 'Terza corda rotta da martedi. Brutto segno.',
      'bark.pip.dusk_crowd': 'La folla di sera paga meglio dopo la seconda strofa.',
      'bark.corin.day_indigo': 'L\'indaco mi tinge le dita fino al raccolto.',
      'bark.corin.dusk_brother': 'Chissa se Toma litiga ancora coi gabbiani a sud.',
      'bark.mirella.day_cinder': 'Cenere ha rubato un\'altra salsiccia dal davanzale.',
      'bark.mirella.dusk_gossip': 'Lanterne accese, lingue sciolte. L\'ora migliore per le voci.',
      'bark.maren.alderbrook_hum': 'Il ruscello oggi romba. Sembra ferro sotto il fango.',
      'bark.maren.harbor_salt': 'Sale nell\'inchiostro, sale negli stivali. Meraviglia.',
      'bark.inn.pip_song_1': '♪ Cinque eroi marciarono in luce d\'argento--ma chi pagò il conto al convento? ♪',
      'bark.inn.pip_tune': 'Quattro corde rimaste, ma copro ancora la pioggia sui tetti.',
      'bark.inn.bram_pint': 'La polvere di carbone va giù solo con la scura di Mirella.',
      'bark.inn.sera_coin': 'Mezza sala è armata. Strana notte per un borgo tranquillo.',
      'bark.inn.tamsin_1': 'I dadi d\'osso non mentono: solo chi li tira.',

      // Prologue Beat 1 (Dusk Arrival -> Living Copper Kettle -> Paid Bed Sleep)
      'prologue.caption.dusk': 'Alderbrook al tramonto. Fumo di melo, ciottoli umidi e una torre silenziosa.',
      'prologue.obj.dusk': 'Cerca una stanza al Paiolo di Rame',
      'prologue.obj.dusk_sleep': {
        m: 'Vai a dormire nella Stanza d\'Ambra quando sei pronto',
        f: 'Vai a dormire nella Stanza d\'Ambra quando sei pronta',
      },
      'prologue.mirella.checkin_1': 'Stivali impolverati e strada lunga. Sono Mirella: stufato o un letto? La Stanza d\'Ambra costa tre monete.',
      'prologue.choice.checkin_pay': 'Paga 3g -- "Solo un letto e una notte quieta."',
      'prologue.choice.checkin_dry': 'Paga 3g -- "Bel via vai per un borgo piccolo."',
      'prologue.choice.checkin_tab': '"Ho le tasche leggere: regoliamo domattina?"',
      'prologue.mirella.checkin_2': 'Pieno da quando le colline hanno tremato martedì: mezzo mondo cerca argento vecchio a nord. La tua stanza è su per le scale.',

      // Prologue Beat 2 (Midnight Break-In & Bridge Chase)
      'prologue.caption.night': 'Oltre mezzanotte. Vetri in frantumi oltre la piazza.',
      'prologue.obj.night_step_out': 'Esci in piazza a vedere cos\'è successo',
      'prologue.obj.night_chase': 'Insegui la figura incappucciata verso il ponte',
      'prologue.runner.bridge': { m: 'Notte sbagliata per restare sveglio.', f: 'Notte sbagliata per restare sveglia.' },
      'prologue.rowan.midnight': 'Ehi, tu! Qualcuno è sceso dalla torre? La porta di Ser Haldor è sbarrata da dentro... non risponde!',
      'prologue.night.stay_square': 'La figura incappucciata è corsa verso il ponte sul ruscello: non perderla.',

      // Prologue Beat 2C, Beat 3 (Dawn Aftermath) & Progressive Main Quest Discovery
      'quest.mq_ironbound_silence.title.dusk': 'Una Stanza ad Alderbrook',
      'quest.mq_ironbound_silence.summary.dusk': {
        m: 'Appena arrivato ad Alderbrook al tramonto. Cerca un pasto caldo e un letto al Paiolo di Rame.',
        f: 'Appena arrivata ad Alderbrook al tramonto. Cerca un pasto caldo e un letto al Paiolo di Rame.',
      },
      'quest.mq_ironbound_silence.title.night': 'L\'Ombra di Mezzanotte',
      'quest.mq_ironbound_silence.summary.night': 'Oltre mezzanotte sono andati in frantumi dei vetri in piazza. Qualcuno è sceso dalla torre ed è fuggito a est.',
      'quest.mq_ironbound_silence.stage.dusk_arrival': 'Cerca una stanza al Paiolo di Rame',
      'quest.mq_ironbound_silence.stage.night_pursuit': 'Insegui la figura incappucciata attraverso Alderbrook',
      'prologue.obj.night_tower': 'Raggiungi Rowan davanti alla torre',
      'prologue.rowan.tower_bolted': 'Rowan spinge la porta di quercia con la spalla. "Sbarrata da dentro! Resta qui, suono la campana di guardia!"',
      'prologue.caption.dawn': 'All\'alba hanno sfondato la sbarra. Ser Haldor era morto dentro, senza la sua Chiave.',
      'prologue.mirella.dawn': 'La guardia l\'ha trovato all\'alba. Strano: l\'ospite silenzioso dell\'Alcova del Corvo è sparito prima del sole.',

      // The Copper Kettle Tavern Actions, Rooms & Regulars
      'mirella.rent_room': 'Affitta la Stanza d\'Ambra per la notte (3g)',
      'mirella.rent_room_ok': 'La Stanza d\'Ambra è arieggiata, chiave nella toppa. Buona notte.',
      'inn.drink.toast': 'Sidro caldo ai chiodi di garofano: scende a meraviglia. Ti senti subito meglio.',
      'inn.drink.tipsy': 'Il secondo boccale va dritto alle ginocchia: la luce del fuoco ondeggia piano.',
      'inn.drink.broke': 'Mirella picchietta la botte. "Due monete a boccale: niente giri gratis."',
      'inn.drink.closed_night': 'La botte di sidro è tappata per la notte.',
      'inn.bed.title': 'La Stanza d\'Ambra -- Letto di Quercia',
      'inn.bed.unrented': 'Coperte di lana pulite. Paga Mirella al bancone prima di prenderti la Stanza d\'Ambra.',
      'inn.bed.sleep_now': 'Dormi fino all\'alba',
      'inn.bed.stay_up': {
        m: 'Resta ancora un po\' sveglio',
        f: 'Resta ancora un po\' sveglia',
      },
      'inn.crow_alcove.dusk': 'L\'Alcova del Corvo: chiusa a catenaccio da dentro. Un filo di fumo di cedro passa sotto la soglia.',
      'inn.crow_alcove.dawn': 'L\'Alcova del Corvo è socchiusa. Coperte intatte: solo cenere di cedro sul davanzale.',
      'inn.hearth_bunk.locked': 'La Stanza del Focolare: un russare sonoro fa vibrare il chiavistello. Meglio lasciarlo dormire.',
      'inn.ledger.dusk': 'Voce di stasera: "Viandante incappucciato -- L\'Alcova del Corvo. Pagato in rame. Ha chiesto silenzio."',
      'dlg.tamsin.chat': 'Tamsin agita i dadi d\'osso nel bicchiere. "Faccia nuova ad Alderbrook! Ti va un tiro da cinque monete o sgranchisci solo le gambe?"',
      'dlg.tamsin.roll_dice': 'Tira i dadi d\'osso (posta 5g)',
      'dlg.tamsin.roll_again': 'Rilancia (posta 5g)',
      'dlg.tamsin.ask_coast': '"Che aria tira verso la costa?"',
      'dlg.tamsin.leave': 'Magari più tardi',
      'dlg.tamsin.dice_win': 'Fa scivolare le monete con un sorriso. "Fortuna da principiante, o polso truccato. Un altro tiro?"',
      'dlg.tamsin.dice_tie': 'I dadi segnano pari. "Parità secca: tieni le tue monete. Rilanci?"',
      'dlg.tamsin.dice_lose': 'Raccoglie le tue cinque monete con grazia. "L\'osso sa chi gli dà da mangiare. Rivincita?"',
      'dlg.tamsin.east_road': '"I corsari di Saltwood bloccano l\'arco sulla strada della scogliera. Porta argento o una lama svelta se vai a est."',
      'dlg.tamsin.east_leave': '"Buono a sapersi."',
      'dlg.pip.inn_entry': 'Un menestrello biondo accorda il liuto vicino al fuoco. "Buonasera! Lancia due monete e suono qualcosa di allegro."',
      'dlg.pip.inn_tip': 'Lancia 2g -- "Suona qualcosa di allegro."',
      'dlg.pip.inn_leave': 'Ascolto soltanto',
      'dlg.pip.inn_sixth_verse': 'Sorride e attacca un accordo allegro. "Sono Pip! Ai focolari caldi, alle borse piene e alle strade senza briganti!"',
      'dlg.pip.inn_sixth_leave': '"Alla salute, Pip."',

      // Evening Shop Hours & Off-Duty Routines
      'door.smithy.closed_evening': 'Sbarrata per la sera. Le braci sono spente: Bram sarà al Paiolo di Rame.',
      'dlg.bram.inn_offduty': 'Un nano dalle spalle larghe sorseggia una scura. "Giornata lunga all\'incudine. Se non offri, lasciami bere."',
      'dlg.bram.inn_buy_ale': 'Offrigli una birra scura (2g)',
      'dlg.bram.inn_ask_early': '"Cos\'è che vale la pena vedere qui attorno?"',
      'dlg.bram.inn_offduty.leave': 'Lascialo alla sua pinta',
      'dlg.bram.inn_ale_story': 'Alza il boccale pieno. "Sono Bram. Se domani ti serve una lama affilata, passa alla fucina a sud: ma non prima dell\'alba."',
      'dlg.bram.inn_ask_oath': '"Si lavora buon acciaio qui?"',
      'dlg.bram.inn_ale_leave': '"Me lo segno. Notte, Bram."',
      'dlg.bram.inn_oath_reply': '"Il migliore della valle, quando le colline non mi smuovono il camino. Bevi pure, viandante."',
      'dlg.bram.inn_oath_leave': 'Saluta e fai un passo indietro',
      'dlg.bram.inn_closed_early': '"Buon sidro di mele, un vecchio guardiano testardo in quella torre di pietra e boschi quieti... almeno fino a martedì."',
      'dlg.bram.inn_early_leave': '"Sembra un posto tranquillo."',
      'dlg.corin.closed_evening': 'Corin chiude i teli di tintura. "Bottega chiusa fino a domattina: anche i sarti posano l\'ago al tramonto."',
      'dlg.corin.closed_evening.leave': 'Torna domani',
      'dlg.sera.inn_offduty': 'Un\'elfa al tavolo d\'angolo ti squadra gli stivali. "Locanda quieta, passo pesante. Di passaggio o dietro alle voci del nord?"',
      'dlg.sera.inn_buy_cider': 'Offrile un sidro (2g)',
      'dlg.sera.inn_call_coin': '"Solo di passaggio. Tu?"',
      'dlg.sera.inn_offduty.leave': 'Lasciala in pace',
      'dlg.sera.inn_cider_lead': {
        m: 'Sorride sopra il boccale. "Attento a offrire da bere agli sconosciuti: sono Sera. Occhio alla borsa, qui dormono con un occhio solo."',
        f: 'Sorride sopra il boccale. "Attenta a offrire da bere agli sconosciuti: sono Sera. Occhio alla borsa, qui dormono con un occhio solo."',
      },
      'dlg.sera.inn_cider_leave': '"Buon consiglio. Ci si vede, Sera."',
      'dlg.sera.inn_coin_spar': '"Idem. Però una locanda così piccola non si riempie per niente. Sono Sera: cerca di non pestare piedi stasera."',
      'dlg.sera.inn_coin_leave': '"Segnato, Sera."',

      // -----------------------------------------------------------------------
      // DIALOGUES — ROWAN HALE
      // -----------------------------------------------------------------------
      'dlg.rowan.intro': {
        m: '"Fermo, signore—la torre è sigillata. Ho vegliato Sir Haldor sei anni e stanotte nessuno ha salito le scale."',
        f: '"Ferma, signora—la torre è sigillata. Ho vegliato Sir Haldor sei anni e stanotte nessuno ha salito le scale."',
      },
      'dlg.rowan.intro.c0': 'Apri la porta, Rowan. Se nessuno ha usato le scale, la verità è dentro.',
      'dlg.rowan.intro.c1': 'Non dormi dall\'alba. Lasciami guardare dentro, non devi reggere tutto da solo.',
      'dlg.rowan.intro.c2': 'Ti lascio alla tua veglia per ora.',
      'dlg.rowan.intro_shinobi': {
        m: '"Calma con quel volto coperto--siamo tesi dopo la morte di Haldor. Nessuno è passato di qui."',
        f: '"Calma con quel volto coperto--siamo tesi dopo la morte di Haldor. Nessuno è passato di qui."',
      },
      'dlg.rowan.intro_shinobi.c0': 'Togli la sbarra, Rowan. Un occhio furtivo nota ciò che sfugge alle guardie.',
      'dlg.rowan.intro_shinobi.c1': 'Non dormi dall\'alba. Lascia che ti aiuti a portare questo peso.',
      'dlg.rowan.intro_spellsword': {
        m: '"Lama d\'argento e imbrago da cacciatore—bene. Sir Haldor è morto dietro questa porta sbarrata, senza intrusi."',
        f: '"Lama d\'argento e imbrago da cacciatrice—bene. Sir Haldor è morto dietro questa porta sbarrata, senza intrusi."',
      },
      'dlg.rowan.intro_spellsword.c0': {
        m: 'Apri la porta, Rowan. Lascia che un segugio legga la stanza.',
        f: 'Apri la porta, Rowan. Lascia che una cercatrice legga la stanza.',
      },
      'dlg.rowan.unbar_door':
        'Spezza il sigillo di cera con volto cupo. "Ho udito Haldor sussurrare di Giuramenti infranti e sentito cenere di cedro. Entra."',
      'dlg.rowan.unbar_door.c0': 'Controllo subito lo studio.',
      'dlg.rowan.unbar_soft':
        'Le spalle tese si rilassano mentre sfila la sbarra. "Grazie, {playerName}. C\'era odore di cenere di cedro—controlla lo studio."',
      'dlg.rowan.unbar_soft.c0': 'Aspettami qui. Ti dirò cosa trovo.',
      'dlg.rowan.waiting_tower':
        '"La porta della torre è aperta, {playerName}. Controlla il tavolo di Haldor e il pavimento vicino alla feritoia a nord."',
      'dlg.rowan.waiting_tower.c0': 'Entro subito.',
      'dlg.rowan.react_prints':
        '"Impronte di argilla di fiume dentro una torre chiusa? Quel fango viene solo dai Colli di Alderbrook—a nord oltre l\'Arco."',
      'dlg.rowan.react_prints.c0': 'Vado subito a nord verso i Colli di Alderbrook.',
      'dlg.rowan.after_prints': {
        m: '"Resta vigile oltre l\'Arco Nord, {playerName}. Appena arriva il magistrato ti raggiungo sulla pista della Cisterna."',
        f: '"Resta vigile oltre l\'Arco Nord, {playerName}. Appena arriva il magistrato ti raggiungo sulla pista della Cisterna."',
      },
      'dlg.rowan.after_prints.c0': 'Ci vediamo sul crinale, Rowan.',

      // -----------------------------------------------------------------------
      // DIALOGUES — SERA VANCE
      // -----------------------------------------------------------------------
      'dlg.sera.first_meet': {
        m: 'Fa roteare una moneta d\'argento. "Stivali nuovi, occhio sveglio—non sei qui per caso ad Alderbrook, vero ragazzo?"',
        f: 'Fa roteare una moneta d\'argento. "Stivali nuovi, occhio sveglio—non sei qui per caso ad Alderbrook, vero ragazza?"',
      },
      'dlg.sera.first_meet.c0': 'Lo stemma su quella moneta d\'argento è stato scalpellato via.',
      'dlg.sera.first_meet.c1': 'Attenta—con questi complimenti potrei pensare che cerchi compagnia.',
      'dlg.sera.first_meet.c2': 'Basta chiacchiere. Che sai della torre di Haldor?',
      'dlg.sera.coin_caught':
        'Le sue dita si bloccano. "Occhio fino. Acqua in bocca: parla con Rowan alla torre, poi controlla il carro rovesciato sui Colli."',
      'dlg.sera.coin_caught.c0': 'Affare fatto. Non sparire prima che confrontiamo le piste.',
      'dlg.sera.flirt_reply': {
        m: 'Una risata sincera rompe la sua guardia. "Audace, {playerName}. Convinci Rowan ad aprire la torre, poi mi offri un sidro."',
        f: 'Una risata sincera rompe la sua guardia. "Audace, {playerName}. Convinci Rowan ad aprire la torre, poi mi offri un sidro."',
      },
      'dlg.sera.flirt_reply.c0': 'Ci sto, Sera.',
      'dlg.sera.blunt_reply':
        '"Chiave del Vault rubata e una moneta senza stemma sulla lingua. Parla col suo scudiero Rowan: sta di guardia alla porta."',
      'dlg.sera.blunt_reply.c0': 'Parlerò con Rowan.',
      'dlg.sera.after_tower':
        '"Trovate impronte fangose nella torre? Te l\'avevo detto che il vero guaio è a nord oltre l\'Arco. Cerca di non morire prima di me."',
      'dlg.sera.after_tower.c0': 'Ci vediamo sui Colli di Alderbrook.',
      'dlg.sera.return_flirt':
        '"Mi devi ancora quel sidro, {playerName}. Dai un\'occhiata alla torre di Haldor prima del tramonto—presto vado a nord."',
      'dlg.sera.return_flirt.c0': 'Non bruciarti tutta la mia fortuna.',
      'dlg.sera.return_chat':
        '"Rowan è ancora piantato sui gradini di Haldor. Entra in quella torre, poi vedremo chi arriva prima sui Colli."',
      'dlg.sera.return_chat.c0': 'A dopo, Sera.',

      // -----------------------------------------------------------------------
      // DIALOGUES — MAREN KAEL
      // -----------------------------------------------------------------------
      'dlg.maren.intro':
        'Luce gelida brilla sul suo bastone. "Senti il fiume vibrare? Tocca la chiave di volta dell\'Arco Nord e dimmi se è calda."',
      'dlg.maren.intro.c0': 'Controllerò la chiave di volta dell\'Arco Nord e tornerò da te.',
      'dlg.maren.intro.c1': 'Difficile ascoltare le pietre quando una runomante affascinante mi sorride.',
      'dlg.maren.flirt_reply':
        'La coda le guizza divertita. "Lusinghe e ricerca sul campo? Tocca quella pietra a nord, {playerName}, e ti dovrò una scheggia."',
      'dlg.maren.flirt_reply.c0': 'Vado subito, Maren.',
      'dlg.maren.waiting_arch':
        '"L\'Arco Nord si trova tra la locanda e la torre di Haldor. Tocca la chiave di volta e fammi sapere."',
      'dlg.maren.waiting_arch.c0': 'Vado a controllare.',
      'dlg.maren.arch_report':
        '"Pulsa di calore?! Ah—il Vault I non è una gabbia rotta, è un faro che si risveglia! Prendi quest\'oro e una Scheggia per Bram."',
      'dlg.maren.arch_report.c0': 'Grazie, Maren. Tieni pronta una runa di Gelo per il Vault I.',
      'dlg.maren.after_reward': {
        m: '"La Pietra del Giuramento sui Colli vibra ancora più forte. Controlla la fenditura lassù quando sei pronto."',
        f: '"La Pietra del Giuramento sui Colli vibra ancora più forte. Controlla la fenditura lassù quando sei pronta."',
      },
      'dlg.maren.after_reward.c0': 'Lo farò, Maren.',

      // -----------------------------------------------------------------------
      // DIALOGUES — BRAM IRONFOOT
      // -----------------------------------------------------------------------
      'dlg.bram.intro': {
        m: '"Buone spalle per il ferro, ragazzo! Portami Schegge dai colli: riforgio fino a +5 e saldo rune elementali."',
        f: '"Occhio fermo per il ferro, ragazza! Portami Schegge dai colli: riforgio fino a +5 e saldo rune elementali."',
      },
      'dlg.bram.intro.c0': 'Usiamo subito la forgia.',
      'dlg.bram.intro.c1': 'Lavoro onesto—mi spieghi come le Schegge dei Vault temprino l\'acciaio?',
      'dlg.bram.intro.c2': 'Tornerò con delle Schegge.',
      'dlg.bram.grant_discount':
        'Sorride sotto la barba ramata. "Finalmente qualcuno che rispetta l\'acciaio! Entra pure in bottega: hai il 20% di sconto."',
      'dlg.bram.grant_discount.c0': 'Apri la Forgia (sconto 20% attivo)',
      'dlg.bram.grant_discount.c1': 'Molto obbligato, Bram.',
      'dlg.bram.return_discount':
        '"La fucina è rovente e il tuo sconto del 20% è segnato, {playerName}. Vuoi temprare l\'acciaio?"',
      'dlg.bram.return_discount.c1': 'Non ancora.',
      'dlg.bram.return_plain': '"Hai portato Schegge fresche dai colli? Avvicinati all\'incudine."',
      'dlg.bram.return_plain.c1': 'A dopo, Bram.',
      'dlg.bram.open_forge': 'Apri la Forgia',

      // -----------------------------------------------------------------------
      // DIALOGUES — MIRELLA
      // -----------------------------------------------------------------------
      'dlg.mirella.intro': {
        m: '"Benvenuto al Paiolo di Rame. Lo stufato è caldo dentro e le dicerie sono gratis se chiedi bene."',
        f: '"Benvenuta al Paiolo di Rame. Lo stufato è caldo dentro e le dicerie sono gratis se chiedi bene."',
      },
      'dlg.mirella.intro.c0': 'Chi ha preso stanza poco prima della morte di Sir Haldor?',
      'dlg.mirella.intro.c1': 'Chi ha l\'atto del cottage vuoto in Via degli Aceri?',
      'dlg.mirella.intro.c2': 'Lascia perdere le dicerie—a che ora finisce il turno l\'ostessa?',
      'dlg.mirella.ledger_tip':
        '"Uno sconosciuto incappucciato ha preso L\'Alcova del Corvo ed è sparito prima dell\'alba. Entra e leggi il Registro Ospiti sul bancone."',
      'dlg.mirella.ledger_tip.c0': 'Entro a controllare il registro.',
      'dlg.mirella.cottage_reply':
        '"La casa del vecchio mugnaio! 200 monete—o meno quando aiuterai Alderbrook. Un bel focolare da condividere, un giorno."',
      'dlg.mirella.cottage_reply.c0': 'Mi guadagnerò quell\'atto.',
      'dlg.mirella.flirt_reply': {
        m: 'I suoi occhi smeraldo brillano. "Audace e affascinante. Offro io un sidro speziato—e controlla il Registro Ospiti dentro."',
        f: 'I suoi occhi smeraldo brillano. "Audace e affascinante. Offro io un sidro speziato—e controlla il Registro Ospiti dentro."',
      },
      'dlg.mirella.flirt_reply.c0': 'Grazie, Mirella. Farò un salto dentro.',
      'dlg.mirella.after_ledger':
        '"Hai visto L\'Alcova del Corvo sul registro? Il crinale dei cedri è a nord oltre l\'Arco—occhio agli stivali."',
      'dlg.mirella.after_ledger.c0': 'Ottimo occhio, Mirella.',
      'dlg.mirella.after_flirt': {
        m: '"La lanterna sul retro resta accesa dopo il tramonto, caro. Serviti pure dalla botte di sidro dentro se sei ammaccato."',
        f: '"La lanterna sul retro resta accesa dopo il tramonto, cara. Serviti pure dalla botte di sidro dentro se sei ammaccata."',
      },
      'dlg.mirella.after_flirt.c0': 'Me lo ricorderò.',
      'dlg.mirella.return_plain':
        '"La porta è aperta—entra in locanda per del sidro caldo o per dare un\'occhiata al Registro Ospiti."',
      'dlg.mirella.return_plain.c0': 'Grazie, Mirella.',

      // -----------------------------------------------------------------------
      // DIALOGUES — PIP OF WILLOWFEN
      // -----------------------------------------------------------------------
      'dlg.pip.intro':
        'Pizzica un accordo minore. "Tutti cantano dei Cinque Giurati—nessuno canta la quieta sesta strofa di mia nonna."',
      'dlg.pip.intro.c0': 'Suonami la sesta strofa.',
      'dlg.pip.intro.c1': 'Continua a suonare—rallegra la piazza.',
      'dlg.pip.sixth_verse':
        '"In cinque scesero con lame d\'argento, / In sei tornarono in lume d\'imprestito— / Uno sepolto sotto la pietra." Da brividi, no?',
      'dlg.pip.sixth_verse.c0': '"In sei tornarono..." Me lo ricorderò.',
      'dlg.pip.after_verse':
        '"♪ Se trovi il sesto nome a nord dell\'arco, tienimi una rima in serbo! ♪"',
      'dlg.pip.after_verse.c0': 'Contaci, Pip.',

      // -----------------------------------------------------------------------
      // DIALOGUES — CORIN WEAVER (Benvenuto/Benvenuta + ALL choices translated!)
      // -----------------------------------------------------------------------
      'dlg.corin.intro': {
        m: '"Cerchi un cappuccio shinobi, un mantello o una tinta nuova? Benvenuto—prova tutto allo specchio!"',
        f: '"Cerchi un cappuccio shinobi, un mantello o una tinta nuova? Benvenuta—prova tutto allo specchio!"',
      },
      'dlg.corin.intro.c0': 'Mostrami i tuoi abiti e la tinozza delle tinte.',
      'dlg.corin.intro_shinobi': {
        m: '"Oh, mascherato e agile! Avanti—ho sciarpe svolazzanti, tuniche d\'ombra e tinte scure per quel profilo."',
        f: '"Oh, mascherata e agile! Avanti—ho sciarpe svolazzanti, tuniche d\'ombra e tinte scure per quel profilo."',
      },
      'dlg.corin.intro_shinobi.c0': 'Proviamo i tuoi abiti d\'ombra e le tinte.',
      'dlg.corin.intro_spellsword': {
        m: '"Che bel cappotto da cacciatore di mostri! Vuoi provare un mantello da spalla scuro allo specchio?"',
        f: '"Che bel cappotto da cacciatrice di mostri! Vuoi provare un mantello da spalla scuro allo specchio?"',
      },
      'dlg.corin.intro_spellsword.c0': 'Apri lo specchio e mostrami cosa vendi.',
      'dlg.corin.ask_north': 'Hai notizie dei cacciatori di reliquie diretti a nord?',
      'dlg.corin.tip':
        '"Un branco di tipi loschi si è accampato a ovest sui Colli—hanno persino spezzato una ruota scappando. Porta del sidro!"',
      'dlg.corin.tip.c0': 'Fammi vedere i tuoi abiti e il sidro.',
      'dlg.corin.tip.c1': 'Buono a sapersi, Corin.',
      'dlg.corin.return_shop': {
        m: '"La tinozza è calda e gli scaffali sono pieni. Benvenuto—vuoi dare un\'occhiata?"',
        f: '"La tinozza è calda e gli scaffali sono pieni. Benvenuta—vuoi dare un\'occhiata?"',
      },
      'dlg.corin.open_shop': 'Apri Sartoria e Tintoria',
      'dlg.corin.return_shop.c1': 'Ero solo di passaggio.',

      // -----------------------------------------------------------------------
      // BUILDINGS, PROPS & CHESTS — ALDERBROOK + HILLS + INTERIORS
      // -----------------------------------------------------------------------
      'bldg.copper_kettle_inn.name': 'Locanda del Paiolo di Rame',
      'bldg.haldor_tower.name': 'Torre di Sir Haldor',
      'bldg.haldor_tower.locked':
        'Sigillata con cera cremisi della Guardia. Parla con Rowan Hale sui gradini per entrare.',
      'bldg.bram_smithy.name': 'Fucina e Incudine di Ironfoot',
      'bldg.maple_cottage.name': 'Cottage di Via degli Aceri',
      'bldg.maple_cottage.examine':
        'Chiuso e sprangato. Chiedi a Mirella al Paiolo di Rame dell\'atto di proprietà.',

      'prop.north_stone_arch.title': 'Antico Arco Settentrionale',
      'prop.north_stone_arch.text':
        'La chiave di volta muschiosa pulsa tiepida sotto la mano—come ferro vicino a una fucina accesa.',
      'prop.north_trail_sign.title': 'Cartello del Sentiero Nord',
      'prop.north_trail_sign.text':
        'NORD: Colli di Alderbrook → Bosco del Vecchio Mulino → il Vault I. Gesso fresco avverte: "SCOSSE AVANTI."',
      'prop.north_mud_trail_1.title': 'Impronte Fangose Fresche',
      'prop.north_mud_trail_1.text':
        'Pesanti orme di argilla identiche a quelle della torre—dirette svelte a nord oltre l\'Arco.',
      'prop.square_fountain.title': 'Fontana dei Cinque Giuramenti',
      'prop.square_fountain.text':
        'Cinque stelle di bronzo circondano la vasca di calcare—ma la quinta è stata raschiata via.',
      'prop.notice_board.title': 'Bacheca di Alderbrook',
      'prop.notice_board.text':
        'TAGLIA: Predoni sui colli • DECRETO: Torre di Haldor sigillata • VENDESI: Cottage di Via degli Aceri (chiedi a Mirella).',
      'prop.bram_forge.title': 'Forgia e Incudine di Bram',
      'prop.smith_quench.title': 'Secchio di Tempra',
      'prop.smith_quench.text':
        'Acqua fresca velata di scorie di fucina—le tenaglie poggiano sull\'orlo cerchiato di ferro.',
      'prop.smith_woodpile.title': 'Catasta di Quercia',
      'prop.smith_woodpile.text':
        'Quercia stagionata accatastata con cura sotto la gronda per alimentare il focolare di Bram.',
      'prop.smith_rack.title': 'Rastrelliera di Lame',
      'prop.smith_rack.text':
        'Spade lunghe appena temprate poggiano ordinate contro la parete della fucina.',
      'prop.cottage_sign.title': 'Cottage in Vendita — Via degli Aceri',
      'prop.cottage_sign.text':
        'Dipinto su pino consunto: "FOCOLARE E GIARDINO — Chiedi a Mirella al Paiolo di Rame."',
      'prop.south_signpost.title': 'Cartello del Crocevia',
      'prop.south_signpost.text':
        'NORD: Colli di Alderbrook • OVEST: Fucina Ironfoot • EST: Ponte di Via degli Aceri.',
      'prop.east_coastal_sign.title': 'Cippo della Strada Costiera',
      'prop.east_coastal_sign.text':
        'EST: Strada sulle Falesie di Saltwood -> Porto di Saltwood. Segui la cresta di arenaria.',
      'prop.flower_cart.title': 'Carro dei Fiori e Tinte di Corin',
      'prop.flower_cart.text':
        'Calendule dorate, vasi di tinta indaco e rotoli di lana fresca profumano l\'aria.',
      'prop.market_stall_sq.title': 'Banco del Mercato',
      'prop.market_stall_sq.text':
        'Rotoli di lana tinta, mele di valle e vasetti di spezie sotto il tendone a righe.',
      'prop.tavern_patio_table.title': 'Tavolo Esterno del Paiolo',
      'prop.tavern_patio_table.text':
        'Boccali di peltro tiepidi e una ciotola di nocciole salate al sole.',
      'prop.cottage_laundry.title': 'Filo dei Panni al Sole',
      'prop.cottage_laundry.text':
        'Tuniche e grembiuli appena lavati ondeggiano nella brezza accanto al giardino.',
      'prop.planter_square.title': 'Fioriera di Calendule',
      'prop.planter_square.text': 'Timo e calendule piantati lungo le lastre della piazza.',
      'prop.bench_east.title': 'Panchina al Sole',
      'prop.bench_east.text': 'Generazioni di iniziali incise solcano il bracciolo di quercia.',
      'prop.bench_brook.title': 'Panchina sul Ruscello',
      'prop.bench_brook.text': 'Un angolo quieto per guardare le canne ondeggiare sull\'ansa del fiume.',
      'prop.barrel_inn1.title': 'Botte di Sidro Speziato',
      'prop.barrel_inn1.text': 'Profuma di mele d\'autunno e chiodi di garofano.',
      'prop.planter_cottage.title': 'Cassetta d\'Erbe del Cottage',
      'prop.planter_cottage.text': 'Rosmarino selvatico cresce tenace accanto alla soglia vuota.',

      // Alderbrook Hills props & chests
      'prop.old_mill_open_arch.title': 'Passo del Vecchio Mulino',
      'prop.old_mill_open_arch.text':
        'Le pietre cadute sono state spostate. Impronte fresche d\'argilla portano a nord nel Bosco del Vecchio Mulino e verso il Vault I.',
      'prop.old_mill_sign.title': 'Segnale del Passo del Mulino',
      'prop.old_mill_sign.text':
        'NORD: Bosco del Vecchio Mulino → il Vault I (La Cisterna Sommersa). Occhio ai predoni e alle chiuse allagate.',
      'prop.hills_mud_1.title': 'Orme d\'Argilla sul Sentiero',
      'prop.hills_mud_1.text':
        'Le impronte della torre proseguono dritte sul crinale verso il Passo del Vecchio Mulino.',
      'prop.hills_broken_cart.title': 'Carro Rovesciato dei Predoni',
      'prop.hills_broken_cart.text':
        'Asse spezzato e piedi di porco sparsi—abbandonato nel panico quando la scossa ha spaccato il colle tre notti fa.',
      'prop.hills_sign.title': 'Sentiero di Confine',
      'prop.hills_sign.text':
        'SUD: Alderbrook • OVEST: Campo dei Predoni • EST: Belvedere • NORD: Bosco del Vecchio Mulino e il Vault I.',
      'prop.hills_oath_stone.title': 'Pietra del Giuramento Spaccata',
      'prop.hills_oath_stone.text':
        'Un antico cippo di confine spaccato a metà—le sue rune dorate vibrano piano sotto il palmo.',
      'prop.hills_fissure.title': 'Fenditura della Scossa',
      'prop.hills_fissure.text':
        'Una cicatrice fresca nel prato. Aria calda sotterranea sale dalla spaccatura oscura.',
      'prop.hills_camp_tent.title': 'Campo dei Cacciatori di Reliquie',
      'prop.hills_camp_tent.text':
        'Braci fredde, una mappa strappata delle chiuse della Cisterna e stivali fangosi—chi era qui è fuggito di corsa.',
      'chest.chest_hills_east.text':
        'Nel forziere cerchiato di ferro trovi 35 Oro, 2 Schegge di Runa e una Runa d\'Ombra vibrante!',

      // Alderbrook Interiors props
      'prop.tower_hearth.title': 'Focolare di Cenere di Cedro',
      'prop.tower_hearth.text':
        'Cenere grigia di cedro ancora acre e resinosa—bruciata di fresco intorno a mezzanotte.',
      'prop.tower_study_table.title': 'Tavolo di Studio di Haldor',
      'prop.tower_study_table.text':
        'Cera rossa fresca reca l\'impronta nitida di una moneta senza stemma—il sigillo reale scalpellato via.',
      'prop.tower_tipped_chair.title': 'Sedia di Quercia Rovesciata',
      'prop.tower_tipped_chair.text':
        'Caduta verso il focolare, non verso la porta sbarrata. Haldor si è alzato di scatto per un ospite che conosceva.',
      'prop.tower_muddy_prints.title': 'Impronte d\'Argilla della Cisterna',
      'prop.tower_muddy_prints.text':
        'Orme umide d\'argilla di fiume partono dalla feritoia nord—identiche al fango a nord di Alderbrook.',
      'prop.tower_vault_trapdoor.title': 'Botola Nascosta della Cisterna',
      'prop.smithy_int_hearth.title': 'Focolare Ruggente della Fucina',
      'prop.smithy_int_hearth.text':
        'Carboni di quercia incandescenti tengono caldo l\'olio di tempra di Bram giorno e notte.',
      'prop.smithy_int_anvil.title': 'Banco di Riforgia e Rune di Bram',
      'prop.smithy_int_rack.title': 'Lame Temprate',
      'prop.smithy_int_rack.text':
        'Il miglior acciaio dei Vault di Bram—ogni sguscio inciso per accogliere una runa.',
      'prop.inn_hearth.title': 'Focolare del Paiolo di Rame',
      'prop.inn_hearth.text': 'Stufato al rosmarino sobbolle su legna di melo scoppiettante.',
      'prop.inn_ledger.title': 'Registro Ospiti di Mirella',
      'prop.inn_ledger.text':
        'Voce di stanotte: "Viandante incappucciato -- L\'Alcova del Corvo. Pagato in rame. Partito prima dell\'alba, chiedeva del crinale dei cedri."',
      'prop.inn_cask.title': 'Botte di Sidro di Mele Speziato',
      'prop.inn_cask.text':
        'Versi un boccale caldo di sidro ai chiodi di garofano—un tepore franco ti ridona vigore.',
      'prop.inn_table_1.title': 'Tavolo della Locanda',
      'prop.inn_table_1.text':
        'Una partita a dadi d\'osso lasciata a metà accanto a due boccali di peltro.',
      'prop.inn_table_2.title': 'Tavolo del Focolare',
      'prop.inn_table_2.text':
        'Braci calde di melo proiettano lunghe ombre d\'ambra sulla quercia segnata.',
      'prop.inn_table_3.title': 'Tavolo d\'Angolo',
      'prop.inn_table_3.text':
        'Qualcuno ha inciso cinque stelline sul legno—una cancellata con una croce.',
      'prop.inn_crow_alcove_door.title': 'L\'Alcova del Corvo',
      'prop.inn_hearth_bunk_door.title': 'La Stanza del Focolare',
    },
} satisfies LocaleSlice;
