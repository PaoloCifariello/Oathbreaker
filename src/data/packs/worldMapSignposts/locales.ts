import type { LocaleSlice } from '@/i18n';

/**
 * Pure declarative EN + IT locale slice for `pack-world-map-signposts`.
 * Strictly straight ASCII quotes/apostrophes, <= 25 words per beat, gender-aware Italian.
 */
export const WORLD_MAP_LOCALES = {
  en: {
    // Regions
    'mapNode.region.alderbrook': 'Region I - Alderbrook Valley',
    'mapNode.region.saltwood': 'Region II - Saltwood Coast',

    // Landmarks
    'mapNode.alderbrook.name': 'Alderbrook Square',
    'mapNode.alderbrook.subtitle': 'Sunlit market town, Bram\'s forge, and Corin\'s outfitter.',
    'mapNode.old_mill_woods.name': 'Vault I: Old Mill Woods',
    'mapNode.old_mill_woods.subtitle': 'Ruined watermill trail and cracked steps down to Vault I.',
    'mapNode.saltwood_coast.name': 'Saltwood Coast',
    'mapNode.saltwood_coast.subtitle': 'Sun-bleached cliff road, fishing harbor, and sea-cave ruins.',
    'mapNode.saltwood_coast.locked': 'Coastal cliff road and Saltwood Harbor open next in Region II (Pass B).',
    'mapNode.saltwood_quay.name': 'Saltwood Quay Alley',
    'mapNode.saltwood_quay.subtitle': 'Rain-damp under-dock piers hiding Brack\'s stall and the Shadow Cellar.',

    // Shared Vignette Label
    'vig.common.keepRiding': 'Keep riding',

    // Vignette 1: Wandering Dye Peddler
    'vig.dye_peddler.title': 'Wandering Dye Peddler',
    'vig.dye_peddler.body': 'A salt-dusted mule cart smelling of indigo and saffron rests beside a milestone. "Fresh road cider and a harbor dye chit?"',
    'vig.dye_peddler.c0': 'Buy cider and harbor dye chit',
    'vig.dye_peddler.r0': 'The peddler hands over warm Spiced Cider and a wax token for discounted coastal dyes in Saltwood Harbor.',
    'vig.dye_peddler.c1': 'Ask what waits in Saltwood',
    'vig.dye_peddler.r1': '"Indigo roofs by the beacon. Ask for Magister Orla if you carry Vault iron, {playerName}."',

    // Vignette 2: Salt-Worn Wayfarer Shrine
    'vig.wayfarer_shrine.title': 'Salt-Worn Wayfarer Shrine',
    'vig.wayfarer_shrine.body': 'A mossy pre-kingdom milestone holds a dry stone bowl ringed by six faint carved circles.',
    'vig.wayfarer_shrine.c0': 'Drop a silver coin in the bowl',
    'vig.wayfarer_shrine.r0': 'Warmth climbs your sleeves, restoring full health. A loose Raw Runeshard rolls from the cracked stone lip.',

    // Vignette 3: Smugglers' Cooling Campfire
    'vig.rumor_campfire.title': 'Smugglers\' Cooling Campfire',
    'vig.rumor_campfire.body': 'Two off-duty harbor couriers roast mackerel by dying embers, trading quiet whispers about under-dock blades.',
    'vig.rumor_campfire.c0': 'Warm your hands and listen',
    'vig.rumor_campfire.r0': '"Check the dark pier bulkhead with a crescent scratch," one mutters. "Snuff the lantern first if you like your ribs."',
  },

  it: {
    // Regions
    'mapNode.region.alderbrook': 'Regione I - Valle di Alderbrook',
    'mapNode.region.saltwood': 'Regione II - Costa di Saltwood',

    // Landmarks
    'mapNode.alderbrook.name': 'Piazza di Alderbrook',
    'mapNode.alderbrook.subtitle': 'Borgo assolato, fucina di Bram e bottega di Corin.',
    'mapNode.old_mill_woods.name': 'Il Vault I: Bosco del Mulino',
    'mapNode.old_mill_woods.subtitle': 'Sentiero del vecchio mulino e scalinata verso il Vault I.',
    'mapNode.saltwood_coast.name': 'Costa di Saltwood',
    'mapNode.saltwood_coast.subtitle': 'Strada sulle falesie, porto peschereccio e grotta marina.',
    'mapNode.saltwood_coast.locked': 'La strada costiera e il Porto di Saltwood si aprono nella Regione II (Pass B).',
    'mapNode.saltwood_quay.name': 'Vicolo del Molo Saltwood',
    'mapNode.saltwood_quay.subtitle': 'Moli umidi sotto il porto che celano Brack e la Cantina d\'Ombra.',

    // Shared Vignette Label
    'vig.common.keepRiding': 'Prosegui senza fermarti',

    // Vignette 1: Wandering Dye Peddler
    'vig.dye_peddler.title': 'Venditore di Tinture',
    'vig.dye_peddler.body': {
      m: 'Un carretto profumato d\'indaco e zafferano sosta al cippo. "Sidro caldo e uno sconto tinture per il porto, viaggiatore?"',
      f: 'Un carretto profumato d\'indaco e zafferano sosta al cippo. "Sidro caldo e uno sconto tinture per il porto, viaggiatrice?"',
    },
    'vig.dye_peddler.c0': 'Compra sidro e buono tinture',
    'vig.dye_peddler.r0': 'Ricevi un Sidro Speziato caldo e un gettone di cera per tinture scontate al Porto di Saltwood.',
    'vig.dye_peddler.c1': 'Chiedi notizie di Saltwood',
    'vig.dye_peddler.r1': '"Tetti indaco presso il faro. Cerca Magister Orla se porti ferro dei Vault, {playerName}."',

    // Vignette 2: Salt-Worn Wayfarer Shrine
    'vig.wayfarer_shrine.title': 'Edicola del Viandante',
    'vig.wayfarer_shrine.body': 'Un cippo antico regge una coppa di pietra asciutta circondata da sei cerchi sbiaditi.',
    'vig.wayfarer_shrine.c0': 'Lascia una moneta nella coppa',
    'vig.wayfarer_shrine.r0': 'Un tepore ti ristora tutta la salute. Una Scheggia di Runa scivola fuori dalla fessura di pietra.',

    // Vignette 3: Smugglers' Cooling Campfire
    'vig.rumor_campfire.title': 'Fuoco dei Contrabbandieri',
    'vig.rumor_campfire.body': 'Due corrieri del porto arrostiscono sgombri sulle braci, sussurrando di lame nascoste sotto i moli.',
    'vig.rumor_campfire.c0': 'Avvicinati e ascolta',
    'vig.rumor_campfire.r0': {
      m: '"Cerca la paratia con la mezzaluna incisa," mormora uno. "Spegni la lanterna prima, se sei furbo."',
      f: '"Cerca la paratia con la mezzaluna incisa," mormora uno. "Spegni la lanterna prima, se sei furba."',
    },
  },
} satisfies LocaleSlice;
