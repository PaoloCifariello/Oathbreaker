import type { LocaleSlice } from '@/i18n';

/**
 * Pure declarative EN + IT locale slice for `pack-region2-saltwood-coast`.
 * Strictly straight ASCII quotes/apostrophes, <= 25 words per dialogue box, gender-aware IT.
 */
export const SALTWOOD_COAST_LOCALES = {
  en: {
    // World Map Node
    'mapNode.saltwood_harbor.name': 'Saltwood Harbor',
    'mapNode.saltwood_harbor.subtitle': 'Saltwood Beacon, Scholar Enclave, Toma\'s dyes, and the under-dock stairs.',

    // Arcane Discipline Track & Techniques
    'track.arcane_rune.name': 'Arcane Runesmith',
    'track.arcane_rune.tagline': 'Copper-grounded staves, piercing Rune Lances, and stepped Aegis Wards.',

    'tech.staff_focus.name': 'Focus Pulse',
    'tech.staff_focus.desc': 'Every 2nd staff cast or Q Rune trims cooldowns by 0.5s and extends Rune reach.',
    'tech.staff_focus.t1': 'Staff & Q Rune casts trim active cooldowns (-0.5s) and add +24px Rune reach.',
    'tech.staff_focus.t2': 'Sharper turquoise staff sparks with steady cooldown flow.',
    'tech.staff_focus.t3': 'Full copper-wire resonance across staff volleys and elemental casts.',

    'tech.rune_lance.name': 'Rune Lance',
    'tech.rune_lance.desc': 'Hurl a piercing elemental spear that scales with RUNE and triggers Rune puzzles.',
    'tech.rune_lance.t1': 'Piercing elemental lance matching your active Rune; interacts with braziers & sluices.',
    'tech.rune_lance.t2': 'Chains an elemental spark to 1 nearby foe on hit.',
    'tech.rune_lance.t3': 'Longer range lance chaining elemental sparks to 2 nearby foes.',

    'tech.aegis_ward.name': 'Aegis Ward',
    'tech.aegis_ward.desc': 'Raise a stepped pixel hex ward that absorbs an incoming hit and shatters back.',
    'tech.aegis_ward.t1': 'Absorbs 1 hit for 6s and pushes attackers back with a frost shatter.',
    'tech.aegis_ward.t2': 'Heavy posture break on shatter wave when the ward absorbs a strike.',
    'tech.aegis_ward.t3': 'Holds 2 ward charges for 7.5s before dissipating.',

    'tech.resonance_burst.name': 'Resonance Burst',
    'tech.resonance_burst.desc': 'Detonate an elemental nova around you for heavy bonus damage vs chilled or marked foes.',
    'tech.resonance_burst.t1': '60px elemental nova scaling strongly with RUNE (+35% vs chilled/marked foes).',
    'tech.resonance_burst.t2': 'Breaks enemy guard and knocks flankers clear of staff range.',
    'tech.resonance_burst.t3': 'Wider 74px stepped sigil nova with peak Arcane potency.',

    // Shop
    'shop.toma.title': 'Toma\'s Coastal Outfitter',
    'shop.toma.greeting': 'Sun-bleached wool, scholar coats, and fresh turquoise dyes.',

    // Maps & Buildings
    'map.saltwood_cliff_road.name': 'Saltwood Cliff Road',
    'map.saltwood_harbor.name': 'Saltwood Harbor',
    'bldg.salt_lantern_inn.name': 'The Salt & Lantern Inn',
    'bldg.salt_lantern_inn.examine': 'Warm rosemary broth scents the doorway. Speak with Bess on the sunlit terrace.',
    'bldg.scholar_enclave.name': 'Saltwood Scholar Enclave',
    'bldg.scholar_enclave.examine': 'Copper wire and chalk diagrams line the archive windows. Magister Orla holds court outside.',
    'bldg.toma_outfitter.name': 'Toma\'s Coastal Outfitter',
    'bldg.toma_outfitter.examine': 'Bolts of sun-bleached ochre and turquoise wool dry beneath the eaves. Talk to Toma.',

    // NPCs
    'npc.npc_orla.title': 'Arcane Runesmith',
    'npc.npc_orla.bio': 'Quiet scholar-artisan keeping copper-bound Rune lore alive beside Saltwood Beacon.',
    'npc.npc_orla.loc': 'Saltwood Harbor - Scholar Enclave',
    'npc.npc_orla.bark.0': 'Copper grounds the spark; breath aims the seal.',
    'npc.npc_orla.bark.1': 'The tide vault keeps what kings tried to chisel off.',
    'bark.orla.day_chalk': 'Salt eats chalk notes faster than I write them.',
    'bark.orla.dusk_tide': 'Lanterns lit on the reef. Low tide\'s still shy.',

    'npc.npc_toma.title': 'Harbor Outfitter',
    'npc.npc_toma.bio': 'Sun-weathered harbor tailor trading bright ochre wool, turquoise dyes, and scholar coats.',
    'npc.npc_toma.loc': 'Saltwood Harbor - Outfitter Stall',
    'npc.npc_toma.bark.0': 'Fresh ochre wool and turquoise dye--straight off the sun-racks.',
    'npc.npc_toma.bark.1': 'Scholars pay in copper wire; sailors pay in salt.',
    'bark.toma.day_crate': 'Three bolts shorted on the manifest. Typical carters.',
    'bark.toma.dusk_gulls': 'Shoo! That\'s ochre wool, not fish scraps.',

    'npc.npc_bess.title': 'The Salt & Lantern Innkeeper',
    'npc.npc_bess.bio': 'Warm dockside host who pours rosemary broth for every wayfarer off the cliff road.',
    'npc.npc_bess.loc': 'Saltwood Harbor - The Salt & Lantern',
    'npc.npc_bess.bark.0': 'Broth is on the hob--step out of the salt wind.',
    'npc.npc_bess.bark.1': 'Watch the under-dock steps past sundown.',
    'bark.bess.day_salt': 'Sea breeze dries the wash, ruins my rosemary.',
    'bark.bess.dusk_steps': 'Shutters tight soon. Funny boots creep down those steps.',

    'npc.npc_corsair_leader.title': 'Cliff Toll Reaver',
    'npc.npc_corsair_leader.bio': 'Opportunistic coastal brigand collecting silver tolls beneath the ruined sandstone arch.',
    'npc.npc_corsair_leader.loc': 'Saltwood Cliff Road - Ruined Toll Arch',
    'npc.npc_corsair_leader.bark.0': 'Toll road now. Pay silver or turn around.',

    // Quest
    'quest.mq_saltwood_tide.title': 'Salt and the Sixth Seal',
    'quest.mq_saltwood_tide.summary': 'Follow the sandstone cliff road to Saltwood Harbor and seek Magister Orla at the Scholar Enclave.',
    'quest.mq_saltwood_tide.stage.reach_harbor': 'Follow Saltwood Cliff Road east to Saltwood Harbor.',
    'quest.mq_saltwood_tide.stage.meet_orla': 'Speak with Magister Orla in the Scholar Enclave courtyard.',
    'quest.mq_saltwood_tide.stage.train_arcane': 'Complete Orla\'s Runesmith lessons to attune Arcane techniques.',
    'quest.mq_saltwood_tide.stage.seek_tide_vault': 'Await low tide at the north sea-cave arch toward Vault II.',

    // Props
    'prop.cliff_crossroads_sign.title': 'Saltwood Cliff Signpost',
    'prop.cliff_crossroads_sign.text': 'WEST: Alderbrook Valley • EAST: Saltwood Harbor • NORTH COVE: Tide-Sunken Sanctum.',
    'prop.cliff_spyglass.title': 'Brass Coast Spyglass',
    'prop.cliff_spyglass.text': 'Saltwood Beacon glints east above terracotta roofs; far below, tidewater swirls inside a sea arch.',
    'chest.chest_cliff_ruin.text': 'Inside the weathered smuggler chest lie 45 Gold, 2 Raw Runeshards, and a Saltwood Rosemary Flatbread!',
    'prop.cliff_ruin_brazier.title': 'Salt-Crusted Watch Brazier',
    'prop.cliff_ruin_brazier.text': 'Still faintly warm from corsair driftwood embers.',
    'prop.cliff_sea_cave_arch.title': 'Tide-Sunken Sanctum Arch',
    'prop.cliff_sea_cave_arch.text': 'High surf foams across six carved Oath rings. The sea-sluice holds the vault sealed until low tide.',
    'prop.cliff_cove_skiff.title': 'Beached Scholar Skiff',
    'prop.cliff_cove_skiff.text': 'Chalk tally marks line the gunwale--someone measured the cove tide hours ago.',
    'prop.cliff_toll_arch.title': 'Ruined Cliff Toll Arch',
    'prop.cliff_toll_arch.text': 'Old harbor customs stones--corsairs have strung rope across the sandstone pillars.',
    'prop.harbor_pier_sign.title': 'Saltwood Harbor Signpost',
    'prop.harbor_pier_sign.text': 'WEST: Saltwood Cliff Road • SOUTH: Beacon Pier • SE ARCH: Under-Dock Quay Alley.',
    'prop.harbor_beacon.title': 'Saltwood Lighthouse Beacon',
    'prop.harbor_beacon.text': 'A tall salt-white sandstone beacon guiding fishing skiffs clear of the Vault II reefs.',
    'prop.harbor_enclave_brazier.title': 'Enclave Resonance Brazier',
    'prop.harbor_enclave_brazier.text': 'Copper-lined basin ready for a live Fire Rune spark.',
    'prop.harbor_enclave_dummy.title': 'Enclave Focus Target',
    'prop.harbor_enclave_dummy.text': 'Copper-banded practice post set out in the courtyard for Focus Pulse staff drills.',
    'prop.harbor_quay_tunnel_arch.title': 'Under-Dock Tide Tunnel',
    'prop.harbor_quay_tunnel_arch.text': 'Covered limestone stairs descending beneath the piers toward Saltwood Quay Back Alley.',
    'prop.harbor_dye_cart.title': 'Toma\'s Coastal Dye Rack',
    'prop.harbor_dye_cart.text': 'Clay jars of Adriatic turquoise and sun-bleached ochre pigment warming in the sun.',
    'prop.cliff_smuggler_fire.title': 'Cooling Smuggler Campfire',
    'prop.cliff_smuggler_fire.text': 'Gray driftwood ash and cracked mussel shells sit cold beside a circle of soot-blackened stones.',
    'prop.cliff_warning_ribbon.title': 'Faded Cliff Warning Post',
    'prop.cliff_warning_ribbon.text': 'A salt-faded red ribbon snaps in the gale where loose sandstone drops straight to foam.',
    'prop.cliff_toll_boot.title': 'Scuffed Prints & Lost Boot',
    'prop.cliff_toll_boot.text': 'A split leather boot lies tossed beside dragged heel marks just short of the toll arch.',
    'prop.harbor_mooring_3.title': 'Soaked Debt Tally',
    'prop.harbor_mooring_3.text': 'A salt-swollen debt tally hangs nailed to the piling, three names crossed out in tar.',
    'prop.harbor_crescent_crate.title': 'Scratched Harbor Crate',
    'prop.harbor_crescent_crate.text': 'Dragged across wet stone toward the under-dock stairs, its lid gouged with a crescent mark.',

    // Shared Dialogue Choices
    'dlg.common.later': 'Another time.',
    'dlg.common.understood': 'Understood.',
    'dlg.common.thanks': 'Thank you.',
    'dlg.common.testFirst': 'I will test this first.',

    // Saltwood Corsair Toll Shakedown (<= 22 words)
    'dlg.corsair.toll.text': 'Toll road now, traveler. Fifteen silver to pass the arch--or drop your pack.',
    'dlg.corsair.toll.pay': 'Pay the toll',
    'dlg.corsair.toll.refuse': 'Refuse and draw your weapon',
    'dlg.corsair.toll.backOff': 'Back off quietly',
    'dlg.corsair.paid.text': 'Smart choice. Keep moving east, and we have no quarrel.',

    // Magister Orla Dialogue (<= 25 words/box; earned in-world proofs; zero meta labels!)
    'toast.orlaBrazierLit': 'The Enclave brazier flares bright--Magister Orla is watching.',
    'toast.orlaDummyComplete': 'Focus Pulse drill complete (3/3)--return to Magister Orla.',
    'dlg.orla.introPostVault1.text': 'Inland boots, Alderbrook dust... You the courier Maren wrote about, or just another curious traveler?',
    'dlg.orla.introEarly.text': 'The Enclave is not an inn, traveler. State your business.',
    'dlg.orla.assignBrazier.text': 'Before I trust you with Enclave craft, {playerName}, light the copper brazier outside with a Fire Rune.',
    'dlg.orla.awaitBrazier.text': 'The courtyard brazier still sits cold, {playerName}. Ignite it with a Fire Rune--no spark yet, seek Old Mill Woods first.',
    'dlg.orla.brazierProved.text': 'Clean flame on the copper basin, {playerName}. You hold a steady spark--ready for your first Enclave tool?',
    'dlg.orla.lesson1Grant.text': 'Take this Ashwood Focus Staff. Equip it and land three Focus Pulses on the courtyard target dummy.',
    'dlg.orla.awaitDummy.text': 'Equip the Ashwood Focus Staff and land three Focus Pulses on the courtyard target dummy, {playerName}.',
    'dlg.orla.dummyProved.text': 'Sharp pulse cadence on that target, {playerName}. Now you are ready to compress a Rune into a lance.',
    'dlg.orla.lesson2Grant.text': 'Rune Lance pierces shields and lights distant braziers. Bring two Raw Runeshards from coastal ruins or Vault chests for the ward.',
    'dlg.orla.reagentWard.text': 'An Aegis Ward needs real anchoring, {playerName}. Bring two Raw Runeshards from the cliff ruin chest or Vault I.',
    'dlg.orla.lesson3Grant.text': 'The shards hold cleanly. Raise Aegis Ward before a corsair swings--when it shatters, it throws them clear.',
    'dlg.orla.sixthNote.text': 'The Sixth Oathkeeper built Saltwood\'s tide-vault to outlast crown decrees. Whoever snapped Haldor\'s clasp wanted the sea-sluice left shut.',
    'dlg.orla.idleTrained.text': 'Your ward and lance hold true. Rest at Bess\'s hearth or trade with Toma while we watch the cove tide.',
    'dlg.orla.choice.confirmCourier': 'Give your name and mention Maren\'s letter',
    'dlg.orla.choice.justLooking': 'Just looking around.',
    'dlg.orla.choice.stateBusiness': 'Give your name and ask to learn Rune craft',
    'dlg.orla.choice.stepBack': 'Step back quietly.',
    'dlg.orla.choice.willLightBrazier': 'I will light the courtyard brazier.',
    'dlg.orla.choice.claimStaff': 'Accept the Ashwood Focus Staff',
    'dlg.orla.choice.goTestDummy': 'I will test the staff on the target.',
    'dlg.orla.choice.learnRuneLance': 'Shape my spark into Rune Lance',
    'dlg.orla.choice.willBringShards': 'I will bring two Raw Runeshards.',
    'dlg.orla.choice.offerShards': 'Hand over two Raw Runeshards for Aegis Ward',
    'dlg.orla.choice.gatherMoreShards': 'I need to find more Runeshards first.',
    'dlg.orla.choice.askSixth': 'What do you know of the Sixth Oathkeeper?',

    // Toma Dialogue (zero {playerName} before metToma!)
    'dlg.toma.firstStranger.text': 'Inland wool on a sunlit pier--you are new to Saltwood. Looking for coastal coats or fresh dye, traveler?',
    'dlg.toma.firstDiscount.text': 'Hold on--that wax chit is my brother\'s! Welcome to Saltwood, newcomer. Coastal dyes are 8g with that mark.',
    'dlg.toma.intro.text': 'Good drying sun today, {playerName}. Care to look over the scholar coats or Adriatic dye?',
    'dlg.toma.discount.text': 'Good to see you back, {playerName}. My brother\'s 8g coastal dye rate still holds.',
    'dlg.toma.choice.introAndShop': 'Introduce yourself and browse wares',
    'dlg.toma.choice.justLooking': 'Just taking in the harbor.',
    'dlg.toma.choice.shop': 'Browse outfitter & dye vat',
    'dlg.toma.closed_evening': 'Toma lids his dye vat. "Harbor stall\'s shut till sunrise--salt mist ruins fresh wool at dusk."',

    // Bess Dialogue (zero {playerName} before metBess; rumors earned after intro/rest!)
    'dlg.bess.firstStranger.text': 'Dusty boots off the cliff road. Pull up a stool, traveler--rosemary broth is hot on the hob.',
    'dlg.bess.intro.text': 'Step out of the glare, {playerName}. Rosemary broth is hot, and the harbor talk is steady.',
    'dlg.bess.rested.text': 'Color is back in your cheeks, {playerName}. Come back whenever the cliff road roughs you up.',
    'dlg.bess.rumor.text': 'Corsairs set a rope toll by the cliff arch, and hooded couriers slip down the SE under-dock stairs after dusk.',
    'dlg.bess.choice.introAndRest': 'Introduce yourself and rest by the hearth (Restore HP)',
    'dlg.bess.choice.passingThrough': 'Just passing through.',
    'dlg.bess.choice.hearthRest': 'Rest by the hearth (Restore HP)',
    'dlg.bess.choice.rumors': 'Any coastal rumors?',

    // Maren Kael (Saltwood Harbor Chapter 2)
    'dlg.maren.saltwoodArrival.text': 'You made the coast! Orla matched the snapped clasp from Vault I to the sea-cave north of the cliff road.',
    'dlg.maren.saltwoodClasp.text': 'Five names sit on Alderbrook\'s fountain, yet six rings frame the tide-arch. Train with Orla while I chart the sluice tide.',
    'dlg.maren.saltwood.askClasp': 'What did Orla find on the clasp?',
  },

  it: {
    // World Map Node
    'mapNode.saltwood_harbor.name': 'Porto di Saltwood',
    'mapNode.saltwood_harbor.subtitle': 'Faro di Saltwood, Enclave degli Studiosi, tinte di Toma e scale sotto i moli.',

    // Arcane Discipline Track & Techniques
    'track.arcane_rune.name': 'Runomante Arcano',
    'track.arcane_rune.tagline': 'Bastoni in rame, Lance Runiche perforanti e Scudi Egida a pixel.',

    'tech.staff_focus.name': 'Impulso Focale',
    'tech.staff_focus.desc': 'Ogni secondo colpo di bastone o Runa Q accorcia le ricariche di 0.5s e allunga la gittata.',
    'tech.staff_focus.t1': 'Bastone e Rune Q riducono le ricariche (-0.5s) e aggiungono +24px di gittata.',
    'tech.staff_focus.t2': 'Scintille turchesi piu nitide con flusso di ricarica costante.',
    'tech.staff_focus.t3': 'Piena risonanza del filo di rame su raffiche di bastone e lanci runici.',

    'tech.rune_lance.name': 'Lancia Runica',
    'tech.rune_lance.desc': 'Scaglia una lancia elementale perforante che scala con RUNA e attiva enigmi runici.',
    'tech.rune_lance.t1': 'Lancia perforante legata alla Runa attiva; interagisce con bracieri e chiuse.',
    'tech.rune_lance.t2': 'Propaga una scintilla elementale a 1 nemico vicino all\'impatto.',
    'tech.rune_lance.t3': 'Gittata estesa che propaga scintille elementali a 2 nemici vicini.',

    'tech.aegis_ward.name': 'Scudo Egida',
    'tech.aegis_ward.desc': 'Erige una barriera esagonale che assorbe un colpo e respinge gli assalitori.',
    'tech.aegis_ward.t1': 'Assorbe 1 colpo per 6s e respinge i nemici con un\'onda di gelo.',
    'tech.aegis_ward.t2': 'Forte rottura della guardia quando la barriera si infrange.',
    'tech.aegis_ward.t3': 'Regge 2 cariche di barriera per 7.5s prima di dissolversi.',

    'tech.resonance_burst.name': 'Esplosione di Risonanza',
    'tech.resonance_burst.desc': 'Scatena una nova elementale con forti danni bonus contro nemici gelati o marchiati.',
    'tech.resonance_burst.t1': 'Nova elementale da 60px che scala con RUNA (+35% su gelati/marchiati).',
    'tech.resonance_burst.t2': 'Spezza la guardia nemica e allontana gli assalitori dal bastone.',
    'tech.resonance_burst.t3': 'Ampia nova sigillata da 74px alla massima potenza arcana.',

    // Shop
    'shop.toma.title': 'Bottega Costiera di Toma',
    'shop.toma.greeting': 'Lana scolorita dal sole, soprabiti da studioso e tinte turchesi fresche.',

    // Maps & Buildings
    'map.saltwood_cliff_road.name': 'Strada sulle Falesie di Saltwood',
    'map.saltwood_harbor.name': 'Porto di Saltwood',
    'bldg.salt_lantern_inn.name': 'Locanda del Sale e della Lanterna',
    'bldg.salt_lantern_inn.examine': 'Profumo di brodo al rosmarino sulla soglia. Parla con Bess sulla terrazza.',
    'bldg.scholar_enclave.name': 'Enclave degli Studiosi di Saltwood',
    'bldg.scholar_enclave.examine': 'Fili di rame e schemi a gesso alle finestre. Magister Orla ti attende nel cortile.',
    'bldg.toma_outfitter.name': 'Bottega Costiera di Toma',
    'bldg.toma_outfitter.examine': 'Rotoli di lana ocra e turchese asciugano al sole. Parla con Toma.',

    // NPCs
    'npc.npc_orla.title': 'Runomante Arcana',
    'npc.npc_orla.bio': 'Studiosa riservata che custodisce la sapienza delle Rune in rame presso il Faro di Saltwood.',
    'npc.npc_orla.loc': 'Porto di Saltwood - Enclave degli Studiosi',
    'npc.npc_orla.bark.0': 'Il rame placa la scintilla; il respiro guida il sigillo.',
    'npc.npc_orla.bark.1': 'Il Vault marino custodisce cio che i re scalpellarono via.',
    'bark.orla.day_chalk': 'La salsedine mangia gli appunti a gesso in un\'ora.',
    'bark.orla.dusk_tide': 'Lanterne accese sugli scogli. La bassa marea tarda.',

    'npc.npc_toma.title': 'Sarto del Porto',
    'npc.npc_toma.bio': 'Sarto di mare che commercia lana ocra solare, tinte turchesi e soprabiti da studioso.',
    'npc.npc_toma.loc': 'Porto di Saltwood - Bottega Costiera',
    'npc.npc_toma.bark.0': 'Lana ocra fresca e tinta turchese, appena asciugate al sole.',
    'npc.npc_toma.bark.1': 'Gli studiosi pagano in filo di rame; i marinai in sale.',
    'bark.toma.day_crate': 'Mancano tre pezze dal registro. Soliti carrettieri.',
    'bark.toma.dusk_gulls': 'Scio! Quella e lana ocra, mica scarti di pesce.',

    'npc.npc_bess.title': 'Locandiera del Sale e della Lanterna',
    'npc.npc_bess.bio': 'Oste cordiale che serve brodo al rosmarino a chi arriva dalla strada sulle falesie.',
    'npc.npc_bess.loc': 'Porto di Saltwood - Sale e Lanterna',
    'npc.npc_bess.bark.0': 'Il brodo bolle sul fuoco: riparati dal vento salmastro.',
    'npc.npc_bess.bark.1': 'Occhio alle scale sotto i moli dopo il tramonto.',
    'bark.bess.day_salt': 'La brezza asciuga i panni ma brucia il rosmarino.',
    'bark.bess.dusk_steps': 'Scuri chiusi presto. Strani stivali scendono quelle scale.',

    'npc.npc_corsair_leader.title': 'Predone del Pedaggio',
    'npc.npc_corsair_leader.bio': 'Brigante costiero che riscuote pedaggi d\'argento sotto il vecchio arco di arenaria.',
    'npc.npc_corsair_leader.loc': 'Strada sulle Falesie - Arco del Pedaggio',
    'npc.npc_corsair_leader.bark.0': 'Strada a pedaggio. Paga o torna indietro.',

    // Quest
    'quest.mq_saltwood_tide.title': 'Il Sale e il Sesto Sigillo',
    'quest.mq_saltwood_tide.summary': 'Segui la strada sulle falesie verso il Porto di Saltwood e cerca Magister Orla all\'Enclave.',
    'quest.mq_saltwood_tide.stage.reach_harbor': 'Segui la Strada sulle Falesie verso est fino al Porto di Saltwood.',
    'quest.mq_saltwood_tide.stage.meet_orla': 'Parla con Magister Orla nel cortile dell\'Enclave degli Studiosi.',
    'quest.mq_saltwood_tide.stage.train_arcane': 'Completa le lezioni di Orla per apprendere le tecniche Arcane.',
    'quest.mq_saltwood_tide.stage.seek_tide_vault': 'Attendi la bassa marea presso l\'arco marino verso il Vault II.',

    // Props
    'prop.cliff_crossroads_sign.title': 'Cartello delle Falesie',
    'prop.cliff_crossroads_sign.text': 'OVEST: Valle di Alderbrook • EST: Porto di Saltwood • BAIA NORD: Santuario della Marea.',
    'prop.cliff_spyglass.title': 'Cannocchiale di Ottone',
    'prop.cliff_spyglass.text': 'Il Faro di Saltwood brilla a est sui tetti in terracotta; sotto, la marea ribolle in un arco marino.',
    'chest.chest_cliff_ruin.text': 'Nel forziere dei contrabbandieri trovi 45 Monete d\'oro, 2 Schegge di Runa e una Focaccia al Rosmarino!',
    'prop.cliff_ruin_brazier.title': 'Braciere Salmastro',
    'prop.cliff_ruin_brazier.text': 'Ancora tiepido per le braci di legna portata dal mare.',
    'prop.cliff_sea_cave_arch.title': 'Arco del Santuario Sommerso',
    'prop.cliff_sea_cave_arch.text': 'La risacca schiuma su sei anelli del Giuramento. La chiusa tiene sigillato il Vault fino alla bassa marea.',
    'prop.cliff_cove_skiff.title': 'Barchetta Arenata',
    'prop.cliff_cove_skiff.text': 'Tacche di gesso segnano la fiancata: qualcuno ha misurato la marea ore fa.',
    'prop.cliff_toll_arch.title': 'Arco del Pedaggio in Rovina',
    'prop.cliff_toll_arch.text': 'Antiche pietre doganali del porto: i corsari hanno teso una corda tra i pilastri.',
    'prop.harbor_pier_sign.title': 'Cartello del Porto di Saltwood',
    'prop.harbor_pier_sign.text': 'OVEST: Strada sulle Falesie • SUD: Molo del Faro • ARCO SE: Vicolo sotto i Moli.',
    'prop.harbor_beacon.title': 'Faro di Saltwood',
    'prop.harbor_beacon.text': 'Un alto faro di arenaria chiara che guida le barche lontano dagli scogli del Vault II.',
    'prop.harbor_enclave_brazier.title': 'Braciere di Risonanza',
    'prop.harbor_enclave_brazier.text': 'Bacino foderato in rame pronto per una Runa del Fuoco.',
    'prop.harbor_enclave_dummy.title': 'Bersaglio Focale dell\'Enclave',
    'prop.harbor_enclave_dummy.text': 'Palo d\'addestramento fasciato in rame per le prove d\'Impulso Focale con il bastone.',
    'prop.harbor_quay_tunnel_arch.title': 'Tunnel sotto i Moli',
    'prop.harbor_quay_tunnel_arch.text': 'Scale coperte di calcare che scendono sotto i moli verso il Vicolo del Molo Saltwood.',
    'prop.harbor_dye_cart.title': 'Banco delle Tinte di Toma',
    'prop.harbor_dye_cart.text': 'Giare di pigmento turchese adriatico e ocra solare al caldo del porto.',
    'prop.cliff_smuggler_fire.title': 'Bivacco Quasi Spento',
    'prop.cliff_smuggler_fire.text': 'Cenere grigia di legna marina e gusci di cozze raffreddano tra pietre annerite dal fumo.',
    'prop.cliff_warning_ribbon.title': 'Palo d\'Avviso Sbiadito',
    'prop.cliff_warning_ribbon.text': 'Un nastro rosso scolorito dal sale schiocca nel vento dove la roccia crolla sul mare.',
    'prop.cliff_toll_boot.title': 'Orme e Stivale Perduto',
    'prop.cliff_toll_boot.text': 'Uno stivale sfondato giace accanto a strisciate di tacchi, pochi passi prima dell\'arco del pedaggio.',
    'prop.harbor_mooring_3.title': 'Conto Inzuppato',
    'prop.harbor_mooring_3.text': 'Un conto gonfio di salsedine pende dal palo del molo, tre nomi cancellati col catrame.',
    'prop.harbor_crescent_crate.title': 'Cassa Graffiata',
    'prop.harbor_crescent_crate.text': 'Trascinata sulla pietra umida verso le scale sotto i moli, con una mezzaluna incisa sopra.',

    // Shared Dialogue Choices
    'dlg.common.later': 'Un\'altra volta.',
    'dlg.common.understood': 'Capito.',
    'dlg.common.thanks': 'Grazie.',
    'dlg.common.testFirst': 'Lo provo prima.',

    // Saltwood Corsair Toll Shakedown (<= 22 words, gender-aware IT)
    'dlg.corsair.toll.text': {
      m: 'Strada a pedaggio, forestiero. Quindici monete per passare l\'arco, o lasci qui lo zaino.',
      f: 'Strada a pedaggio, forestiera. Quindici monete per passare l\'arco, o lasci qui lo zaino.',
    },
    'dlg.corsair.toll.pay': 'Paga il pedaggio',
    'dlg.corsair.toll.refuse': 'Rifiuta e sguaina l\'arma',
    'dlg.corsair.toll.backOff': 'Arretra con calma',
    'dlg.corsair.paid.text': {
      m: 'Scelta saggia. Prosegui verso est e non avremo problemi.',
      f: 'Scelta saggia. Prosegui verso est e non avremo problemi.',
    },

    // Magister Orla Dialogue (zero {playerName} before metOrla; earned proofs; zero meta labels!)
    'toast.orlaBrazierLit': 'Il braciere dell\'Enclave divampa: Magister Orla sta osservando.',
    'toast.orlaDummyComplete': 'Prova d\'Impulso Focale riuscita (3/3): torna da Magister Orla.',
    'dlg.orla.introPostVault1.text': {
      m: 'Stivali da strada, polvere di Alderbrook... Sei il corriere di cui mi ha scritto Maren, o un semplice curioso?',
      f: 'Stivali da strada, polvere di Alderbrook... Sei la corriera di cui mi ha scritto Maren, o una semplice curiosa?',
    },
    'dlg.orla.introEarly.text': {
      m: 'L\'Enclave non e una locanda, forestiero. Di\' cosa cerchi.',
      f: 'L\'Enclave non e una locanda, forestiera. Di\' cosa cerchi.',
    },
    'dlg.orla.assignBrazier.text': 'Prima che ti affidi l\'arte dell\'Enclave, {playerName}, accendi il braciere di rame fuori con una Runa del Fuoco.',
    'dlg.orla.awaitBrazier.text': 'Il braciere nel cortile e ancora spento, {playerName}. Accendilo con una Runa del Fuoco: senza scintilla, cerca prima il Bosco del Mulino.',
    'dlg.orla.brazierProved.text': {
      m: 'Fiamma pulita sul rame, {playerName}. Hai mano ferma: pronto per il tuo primo strumento dell\'Enclave?',
      f: 'Fiamma pulita sul rame, {playerName}. Hai mano ferma: pronta per il tuo primo strumento dell\'Enclave?',
    },
    'dlg.orla.lesson1Grant.text': 'Prendi questo Bastone Focale di Frassino. Equipaggialo e manda a segno tre Impulsi Focali sul bersaglio nel cortile.',
    'dlg.orla.awaitDummy.text': 'Equipaggia il Bastone Focale di Frassino e colpisci il bersaglio nel cortile con tre Impulsi Focali, {playerName}.',
    'dlg.orla.dummyProved.text': {
      m: 'Ottimo ritmo sul bersaglio, {playerName}. Ora sei pronto a comprimere una Runa in una lancia perforante.',
      f: 'Ottimo ritmo sul bersaglio, {playerName}. Ora sei pronta a comprimere una Runa in una lancia perforante.',
    },
    'dlg.orla.lesson2Grant.text': 'La Lancia Runica trapassa gli scudi e accende bracieri lontani. Portami due Schegge di Runa dalle rovine costiere o dai Vault per lo scudo.',
    'dlg.orla.reagentWard.text': 'Lo Scudo Egida richiede un\'ancora vera, {playerName}. Portami due Schegge di Runa dal forziere sulle falesie o dal Vault I.',
    'dlg.orla.lesson3Grant.text': 'Le schegge reggono pulite. Alza lo Scudo Egida prima del colpo nemico: quando si infrange, lo respinge via.',
    'dlg.orla.sixthNote.text': 'Il Sesto Giurato scolpi il Vault marino per resistere ai decreti reali. Chi ha spezzato il fermaglio di Haldor voleva la chiusa serrata.',
    'dlg.orla.idleTrained.text': 'La tua egida e la tua lancia reggono bene. Riposa da Bess o passa da Toma mentre seguiamo la marea.',
    'dlg.orla.choice.confirmCourier': 'Presentati e cita la lettera di Maren',
    'dlg.orla.choice.justLooking': 'Davo solo un\'occhiata.',
    'dlg.orla.choice.stateBusiness': 'Presentati e chiedi di imparare le Rune',
    'dlg.orla.choice.stepBack': 'Arretra in silenzio.',
    'dlg.orla.choice.willLightBrazier': 'Accendero il braciere nel cortile.',
    'dlg.orla.choice.claimStaff': 'Accetta il Bastone Focale di Frassino',
    'dlg.orla.choice.goTestDummy': 'Provero il bastone sul bersaglio.',
    'dlg.orla.choice.learnRuneLance': 'Plasma la scintilla in Lancia Runica',
    'dlg.orla.choice.willBringShards': 'Ti portero due Schegge di Runa.',
    'dlg.orla.choice.offerShards': 'Consegna due Schegge di Runa per lo Scudo Egida',
    'dlg.orla.choice.gatherMoreShards': 'Devo prima trovare altre Schegge di Runa.',
    'dlg.orla.choice.askSixth': 'Cosa sai del Sesto Giurato?',

    // Toma Dialogue (zero {playerName} before metToma!)
    'dlg.toma.firstStranger.text': {
      m: 'Lana dell\'entroterra su un molo assolato: sei nuovo a Saltwood, forestiero. Cerchi soprabiti o tinte costiere?',
      f: 'Lana dell\'entroterra su un molo assolato: sei nuova a Saltwood, forestiera. Cerchi soprabiti o tinte costiere?',
    },
    'dlg.toma.firstDiscount.text': {
      m: 'Aspetta: quel gettone di cera e di mio fratello! Benvenuto, forestiero. Con quello le tinte costiere vengono 8g.',
      f: 'Aspetta: quel gettone di cera e di mio fratello! Benvenuta, forestiera. Con quello le tinte costiere vengono 8g.',
    },
    'dlg.toma.intro.text': 'Buon sole per asciugare l\'indaco oggi, {playerName}. Vuoi vedere soprabiti o tinte adriatiche?',
    'dlg.toma.discount.text': {
      m: 'Ben rivisto al banco, {playerName}. Lo sconto di mio fratello a 8g per le tinte vale ancora.',
      f: 'Ben rivista al banco, {playerName}. Lo sconto di mio fratello a 8g per le tinte vale ancora.',
    },
    'dlg.toma.choice.introAndShop': 'Presentati e guarda la merce',
    'dlg.toma.choice.justLooking': 'Giro solo per il porto.',
    'dlg.toma.choice.shop': 'Guarda bottega e tino delle tinte',
    'dlg.toma.closed_evening': 'Toma chiude il tino. "Bottega chiusa fino all\'alba: la brezza salmastra rovina la lana al tramonto."',

    // Bess Dialogue (zero {playerName} before metBess!)
    'dlg.bess.firstStranger.text': {
      m: 'Stivali polverosi dalla falesia. Siediti pure, viaggiatore: il brodo al rosmarino bolle sul fuoco.',
      f: 'Stivali polverosi dalla falesia. Siediti pure, viaggiatrice: il brodo al rosmarino bolle sul fuoco.',
    },
    'dlg.bess.intro.text': 'Riparati dal sole, {playerName}. Il brodo al rosmarino e caldo, e le voci del porto non mancano.',
    'dlg.bess.rested.text': 'Ti e tornato il colore in viso, {playerName}. Ripassa quando la strada sulle falesie ti stanca.',
    'dlg.bess.rumor.text': 'I corsari chiedono un pedaggio sotto l\'arco della falesia, e corrieri incappucciati scendono le scale a sud-est di sera.',
    'dlg.bess.choice.introAndRest': 'Presentati e riposa al focolare (Ripristina PV)',
    'dlg.bess.choice.passingThrough': 'Sono solo di passaggio.',
    'dlg.bess.choice.hearthRest': 'Riposa al focolare (Ripristina PV)',
    'dlg.bess.choice.rumors': 'Qualche voce lungo la costa?',

    // Maren Kael (Saltwood Harbor Chapter 2)
    'dlg.maren.saltwoodArrival.text': {
      m: 'Sei arrivato alla costa! Orla ha collegato il fermaglio spezzato del Vault I alla grotta a nord della strada sulle falesie.',
      f: 'Sei arrivata alla costa! Orla ha collegato il fermaglio spezzato del Vault I alla grotta a nord della strada sulle falesie.',
    },
    'dlg.maren.saltwoodClasp.text': 'Cinque nomi sulla fontana di Alderbrook, ma sei anelli sull\'arco marino. Allenati con Orla mentre calcolo la bassa marea.',
    'dlg.maren.saltwood.askClasp': 'Cosa ha scoperto Orla sul fermaglio?',
  },
} satisfies LocaleSlice;
