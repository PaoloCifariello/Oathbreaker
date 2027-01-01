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

    'npc.npc_toma.title': 'Harbor Outfitter',
    'npc.npc_toma.bio': 'Sun-weathered harbor tailor trading bright ochre wool, turquoise dyes, and scholar coats.',
    'npc.npc_toma.loc': 'Saltwood Harbor - Outfitter Stall',
    'npc.npc_toma.bark.0': 'Fresh ochre wool and turquoise dye--straight off the sun-racks.',
    'npc.npc_toma.bark.1': 'Scholars pay in copper wire; sailors pay in salt.',

    'npc.npc_bess.title': 'The Salt & Lantern Innkeeper',
    'npc.npc_bess.bio': 'Warm dockside host who pours rosemary broth for every wayfarer off the cliff road.',
    'npc.npc_bess.loc': 'Saltwood Harbor - The Salt & Lantern',
    'npc.npc_bess.bark.0': 'Broth is on the hob--step out of the salt wind.',
    'npc.npc_bess.bark.1': 'Watch the under-dock steps past sundown.',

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
    'prop.harbor_enclave_brazier.text': 'Copper-lined basin crackling with pale turquoise rune embers for Runesmith drills.',
    'prop.harbor_quay_tunnel_arch.title': 'Under-Dock Tide Tunnel',
    'prop.harbor_quay_tunnel_arch.text': 'Covered limestone stairs descending beneath the piers toward Saltwood Quay Back Alley.',
    'prop.harbor_dye_cart.title': 'Toma\'s Coastal Dye Rack',
    'prop.harbor_dye_cart.text': 'Clay jars of Adriatic turquoise and sun-bleached ochre pigment warming in the sun.',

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

    // Magister Orla Dialogue (<= 25 words per box)
    'dlg.orla.introPostVault1.text': 'Maren sent word of the snapped Vault-Key clasp. Six rings--never five. Step closer, {playerName}; you will need copper-grounded Runes before that tide drops.',
    'dlg.orla.introEarly.text': 'An early traveler off the cliff road! I am Magister Orla. If you carry live Runes, I can teach you how to shape them.',
    'dlg.orla.sixthNote.text': 'The Sixth Oathkeeper built Saltwood\'s tide-vault to outlast crown decrees. Whoever snapped Haldor\'s clasp wanted the sea-sluice left shut.',
    'dlg.orla.lesson1Grant.text': 'Take this Ashwood Focus Staff. Copper wire grounds the surge--every second cast trims your Rune cooldowns and stretches your reach.',
    'dlg.orla.lesson2Grant.text': 'Good stance. Now compress a Rune along the shaft: Rune Lance pierces shields and lights distant braziers across water.',
    'dlg.orla.lesson3Grant.text': 'Last drill for today: Aegis Ward. Weave a stepped hex barrier before a corsair swings--when it breaks, it throws them clear.',
    'dlg.orla.hubTraining.text': 'The salt breeze is steady today, {playerName}. Ready for your next Runesmith drill?',
    'dlg.orla.idleTrained.text': 'Your ward and lance hold true. Rest at Bess\'s hearth or trade with Toma while we watch the cove tide.',
    'dlg.orla.choice.beginLesson1': 'Teach me Focus Pulse (Lesson 1)',
    'dlg.orla.choice.readyLesson2': 'Teach me Rune Lance (Lesson 2)',
    'dlg.orla.choice.readyLesson3': 'Teach me Aegis Ward (Lesson 3)',
    'dlg.orla.choice.askSixth': 'What do you know of the Sixth Oathkeeper?',

    // Toma Dialogue
    'dlg.toma.intro.text': 'Welcome to Saltwood Harbor! Need a copper-lined Runesmith coat, a witch hat, or bright Adriatic dye?',
    'dlg.toma.discount.text': 'Aha--the road peddler\'s wax chit! I honor my brother\'s word: coastal dyes are 8g today, {playerName}.',
    'dlg.toma.choice.shop': 'Browse outfitter & dye vat',

    // Bess Dialogue
    'dlg.bess.intro.text': 'Step out of the glare, {playerName}. Rosemary broth is hot on the hearth, and the harbor gossip is free.',
    'dlg.bess.rested.text': 'Color is back in your cheeks. Come back whenever the cliff road roughs you up.',
    'dlg.bess.rumor.text': 'Corsairs prowl the old smuggler ruin up the bluff, and hooded couriers slip through the SE under-dock stairs after dusk.',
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

    'npc.npc_toma.title': 'Sarto del Porto',
    'npc.npc_toma.bio': 'Sarto di mare che commercia lana ocra solare, tinte turchesi e soprabiti da studioso.',
    'npc.npc_toma.loc': 'Porto di Saltwood - Bottega Costiera',
    'npc.npc_toma.bark.0': 'Lana ocra fresca e tinta turchese, appena asciugate al sole.',
    'npc.npc_toma.bark.1': 'Gli studiosi pagano in filo di rame; i marinai in sale.',

    'npc.npc_bess.title': 'Locandiera del Sale e della Lanterna',
    'npc.npc_bess.bio': 'Oste cordiale che serve brodo al rosmarino a chi arriva dalla strada sulle falesie.',
    'npc.npc_bess.loc': 'Porto di Saltwood - Sale e Lanterna',
    'npc.npc_bess.bark.0': 'Il brodo bolle sul fuoco: riparati dal vento salmastro.',
    'npc.npc_bess.bark.1': 'Occhio alle scale sotto i moli dopo il tramonto.',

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
    'prop.harbor_enclave_brazier.text': 'Bacino foderato in rame che crepita di braci runiche turchesi per gli esercizi.',
    'prop.harbor_quay_tunnel_arch.title': 'Tunnel sotto i Moli',
    'prop.harbor_quay_tunnel_arch.text': 'Scale coperte di calcare che scendono sotto i moli verso il Vicolo del Molo Saltwood.',
    'prop.harbor_dye_cart.title': 'Banco delle Tinte di Toma',
    'prop.harbor_dye_cart.text': 'Giare di pigmento turchese adriatico e ocra solare al caldo del porto.',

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

    // Magister Orla Dialogue
    'dlg.orla.introPostVault1.text': 'Maren mi ha avvisata del fermaglio spezzato. Sei anelli, mai cinque. Avvicinati, {playerName}: ti serviranno Rune ben salde prima che scenda la marea.',
    'dlg.orla.introEarly.text': {
      m: 'Un viaggiatore in anticipo dalle falesie! Sono Magister Orla. Se porti Rune vive, posso insegnarti a plasmarle.',
      f: 'Una viaggiatrice in anticipo dalle falesie! Sono Magister Orla. Se porti Rune vive, posso insegnarti a plasmarle.',
    },
    'dlg.orla.sixthNote.text': 'Il Sesto Giurato scolpi il Vault marino per resistere ai decreti reali. Chi ha spezzato il fermaglio di Haldor voleva la chiusa serrata.',
    'dlg.orla.lesson1Grant.text': 'Prendi questo Bastone Focale di Frassino. Il filo di rame scarica la scossa: ogni secondo lancio accorcia le ricariche e allunga le Rune.',
    'dlg.orla.lesson2Grant.text': 'Buona postura. Ora comprimi una Runa lungo l\'asta: la Lancia Runica trapassa gli scudi e accende bracieri oltre l\'acqua.',
    'dlg.orla.lesson3Grant.text': 'Ultimo esercizio per oggi: Scudo Egida. Tessi un esagono prima del colpo nemico: quando si spezza, lo respinge via.',
    'dlg.orla.hubTraining.text': {
      m: 'La brezza salmastra e limpida oggi, {playerName}. Pronto per la prossima lezione da Runomante?',
      f: 'La brezza salmastra e limpida oggi, {playerName}. Pronta per la prossima lezione da Runomante?',
    },
    'dlg.orla.idleTrained.text': 'La tua egida e la tua lancia reggono bene. Riposa da Bess o passa da Toma mentre seguiamo la marea.',
    'dlg.orla.choice.beginLesson1': 'Insegnami Impulso Focale (Lezione 1)',
    'dlg.orla.choice.readyLesson2': 'Insegnami Lancia Runica (Lezione 2)',
    'dlg.orla.choice.readyLesson3': 'Insegnami Scudo Egida (Lezione 3)',
    'dlg.orla.choice.askSixth': 'Cosa sai del Sesto Giurato?',

    // Toma Dialogue
    'dlg.toma.intro.text': {
      m: 'Benvenuto al Porto di Saltwood! Cerchi un soprabito da Runomante, un cappello a tesa larga o tinte adriatiche?',
      f: 'Benvenuta al Porto di Saltwood! Cerchi un soprabito da Runomante, un cappello a tesa larga o tinte adriatiche?',
    },
    'dlg.toma.discount.text': 'Ah, il gettone di cera di mio fratello! Parola mantenuta: le tinte costiere oggi vengono solo 8g, {playerName}.',
    'dlg.toma.choice.shop': 'Guarda bottega e tino delle tinte',

    // Bess Dialogue
    'dlg.bess.intro.text': 'Riparati dal sole, {playerName}. Il brodo al rosmarino bolle sul focolare, e le voci del porto non costano nulla.',
    'dlg.bess.rested.text': 'Ti e tornato il colore in viso. Ripassa quando la strada costiera ti mette alla prova.',
    'dlg.bess.rumor.text': 'I corsari girano fra le rovine sulla falesia, e corrieri incappucciati scendono le scale a sud-est dopo il tramonto.',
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
