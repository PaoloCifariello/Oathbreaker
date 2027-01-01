import type { LocaleSlice } from '@/i18n';

/**
 * Pure declarative EN + IT localization dictionary for pack-region1-vault1.
 * Keeps Italian Vault I terminology consistent: "il Vault I", "del Vault I", "nel Vault I".
 */
export const VAULT1_LOCALES = {
    en: {
      'hud.prompt.Climb': 'Climb',
      'hud.prompt.Descend': 'Descend',
      'map.old_mill_woods.name': 'Old Mill Woods',
      'map.vault1_cistern.name': 'Vault I: The Sunken Cistern',

      // Main Quest Stages
      'quest.mq_ironbound_silence.stage.gather_threads': 'Ask Rowan to unbar Haldor\'s tower',
      'quest.mq_ironbound_silence.stage.inspect_tower': 'Search inside Sir Haldor\'s watchtower',
      'quest.mq_ironbound_silence.stage.follow_north_trail': 'Follow clay tracks north to Vault I',
      'quest.mq_ironbound_silence.stage.uncover_sanctum':
        'Drain Vault I\'s atrium and search its Sanctum',

      // Clues
      'clue.clue_erased_sixth.title': 'The Chiselled Sixth',
      'clue.clue_erased_sixth.text':
        'Six figures once stood on Vault I\'s relief—the sixth was chiselled away.',
      'clue.clue_vault1_twist.title': 'The Watchtower Shaft',
      'clue.clue_vault1_twist.text':
        'Vault I\'s warm sanctum climbs straight up into Sir Haldor\'s Watchtower.',

      // Vault I Epilogue Dialogue Lines & Choices
      'dlg.rowan.epilogue_vault1':
        '"A ladder shaft straight from Vault I into Haldor\'s floor? Forty years he wasn\'t guarding a beast—he was hiding someone."',
      'dlg.rowan.epilogue_vault1.c0': 'And whoever lived down there finally walked out.',
      'dlg.sera.epilogue_vault1':
        'Her grin fades. "Warm tea, chiselled silver coins, and a snapped key clasp? {playerName}... I know who the sixth name is."',
      'dlg.sera.epilogue_vault1.c0': 'Save that confession for our next fire, Sera.',
      'dlg.maren.epilogue_vault1':
        '"A lived-in Sanctum and a hidden Watchtower shaft... If Vault I sheltered a person, what are the other four hiding?"',
      'dlg.maren.epilogue_vault1.c0': 'We\'ll find out together, Maren.',

      // Old Mill Woods Props, Pedestal & Chest
      'prop.vault1_outer_arch.title': 'Vault I — The Sunken Cistern',
      'prop.vault1_outer_arch.text':
        'A cracked bronze seal hangs broken above descending stone stairs. Cold, rushing water echoes below.',
      'prop.woods_entry_sign.title': 'Old Mill Woods',
      'prop.woods_entry_sign.text':
        'WEST: Ruined Watermill & Ember Pedestal • NORTH: Vault I (The Sunken Cistern) • SOUTH: Alderbrook Hills.',
      'prop.woods_mud_prints.title': 'Fresh Cistern Clay',
      'prop.woods_mud_prints.text':
        'The same damp river-clay tracks lead straight across the mill bridge toward Vault I.',
      'prop.woods_mill_wheel.title': 'Ruined Watermill Wheel',
      'prop.woods_mill_wheel.text':
        'Moss-choked oak paddles frozen above the brook. Its stone race once fed the Cistern aqueducts.',
      'chest.chest_old_mill_blade.text':
        'Hidden behind the millstones: 40 Gold, Hearth Honey Bread, and the Cistern Oathblade!',
      'pedestal.pedestal_woods_fire.title': 'Ember Rune Pedestal',
      'pedestal.pedestal_woods_fire.text':
        'Warm amber fire coils up your palm! Press [Q] or Right-Click to cast Fire Runes at foes or cold braziers.',

      // Vault I Props, Pedestals, Valve & Chest
      'prop.vault1_oath_relief.title': 'Bas-Relief of the First Oath',
      'prop.vault1_oath_relief.text':
        'Five knights stand carved in limestone. Beside them, a sixth figure has been violently chiselled out—only empty gouges remain.',
      'prop.v1_atrium_plaque.title': 'Flooded Atrium Causeway',
      'prop.v1_atrium_plaque.text':
        'Dark cistern water submerges the north bridge. The main bronze sluice wheel lies across the West Millrace.',
      'prop.v1_frost_viewport.title': 'Iron-Barred Alcove Grate',
      'prop.v1_frost_viewport.text':
        'A pale cyan Frost pedestal glows beyond the bars—reachable from the East Brazier Gallery.',
      'prop.v1_crypt_sign.title': 'Sanctum Counterweight Plate',
      'prop.v1_crypt_sign.text':
        'The iron portcullis only stays raised while weight holds down the violet rune plate. Cast Shadow Rune [Q] on the plate!',
      'prop.v1_sanctum_hearth.title': 'Warm Cedar Hearth',
      'prop.v1_sanctum_hearth.text':
        'Still-glowing cedar logs crackle softly—the exact resinous ash from Sir Haldor\'s barred watchtower.',
      'prop.v1_sanctum_chair.title': 'Worn Velvet Armchair',
      'prop.v1_sanctum_chair.text':
        'No monster cage, no treasure hoard—someone lived quietly beside this hearth for decades.',
      'prop.v1_sanctum_keepsakes.title': 'Warm Teacup & Snapped Key Clasp',
      'prop.v1_sanctum_keepsakes.text':
        'A steaming teacup sits beside a snapped bronze key clasp and a blank wax-stamped seal—the stolen Vault-Key is gone.',
      'prop.v1_sanctum_coins.title': 'Freshly Chiselled Silver Coins',
      'prop.v1_sanctum_coins.text':
        'Dozens of silver coins with the royal crest scraped cleanly off—matching the coin left on Haldor\'s tongue.',
      'prop.v1_sanctum_tunnel.title': 'Ajar Stone Tunnel Shaft',
      'prop.v1_sanctum_tunnel.text':
        'Decades of tally marks scratch the stone beside a worn Watchtower crest; cool night air drifts down from above.',
      'chest.chest_vault1_west.text':
        'Beside the sluice mechanism: 35 Gold, a Raw Runeshard, and Hearth Honey Bread.',
      'valve.valve_main_sluice.label': 'Main Cistern Sluice Wheel',
      'pedestal.pedestal_vault_frost.title': 'Frost Rune Pedestal',
      'pedestal.pedestal_vault_frost.text':
        'Crystalline frost coats your knuckles! Press [R] to cycle to Frost, then [Q] to chill foes or freeze rushing waterfalls.',
      'pedestal.pedestal_vault_shadow.title': 'Shadow Rune Pedestal',
      'pedestal.pedestal_vault_shadow.text':
        'A violet afterimage mirrors your stance! Cycle [R] to Shadow and cast [Q] on stone plates to leave a weighted Shadow Echo.',
      'item.wpn_oathbreaker_edge.name': 'Cistern Oathblade',
      'item.arm_cistern_signet_coat.name': 'Cistern Warden\'s Coat',
    },

    it: {
      'hud.prompt.Climb': 'Sali',
      'hud.prompt.Descend': 'Scendi',
      'map.old_mill_woods.name': 'Bosco del Vecchio Mulino',
      'map.vault1_cistern.name': 'Il Vault I: La Cisterna Sommersa',

      // Main Quest Stages
      'quest.mq_ironbound_silence.stage.gather_threads': 'Chiedi a Rowan di aprire la torre',
      'quest.mq_ironbound_silence.stage.inspect_tower': 'Esamina la torre di Sir Haldor',
      'quest.mq_ironbound_silence.stage.follow_north_trail':
        'Segui le impronte a nord verso il Vault I',
      'quest.mq_ironbound_silence.stage.uncover_sanctum':
        'Drena l\'atrio del Vault I ed esplora il Sacrario',

      // Clues
      'clue.clue_erased_sixth.title': 'Il Sesto Cancellato',
      'clue.clue_erased_sixth.text':
        'Sul rilievo del Vault I comparivano sei figure: la sesta è stata scalpellata via.',
      'clue.clue_vault1_twist.title': 'Il Cunicolo della Torre',
      'clue.clue_vault1_twist.text':
        'Il caldo sacrario nel Vault I sale dritto fino alla torre di Sir Haldor.',

      // Vault I Epilogue Dialogue Lines & Choices
      'dlg.rowan.epilogue_vault1':
        '"Un cunicolo dritto dal Vault I al pavimento di Haldor? Per quarant\'anni non ha sorvegliato un mostro: nascondeva qualcuno."',
      'dlg.rowan.epilogue_vault1.c0': 'E chiunque vivesse laggiù alla fine è uscito.',
      'dlg.sera.epilogue_vault1':
        'Il sorriso le svanisce. "Tè caldo, monete raschiate e un gancio spezzato? {playerName}... so chi è il sesto nome."',
      'dlg.sera.epilogue_vault1.c0': 'Tieni quella confessione per il nostro prossimo fuoco, Sera.',
      'dlg.maren.epilogue_vault1':
        '"Un sacrario abitato nel Vault I e un passaggio verso la torre... Cosa nascondono allora gli altri quattro Vault?"',
      'dlg.maren.epilogue_vault1.c0': 'Lo scopriremo insieme, Maren.',

      // Old Mill Woods Props, Pedestal & Chest
      'prop.vault1_outer_arch.title': 'Il Vault I — La Cisterna Sommersa',
      'prop.vault1_outer_arch.text':
        'Un sigillo di bronzo spezzato pende sopra scale di pietra che scendono. Acqua gelida riecheggia laggiù.',
      'prop.woods_entry_sign.title': 'Bosco del Vecchio Mulino',
      'prop.woods_entry_sign.text':
        'OVEST: Mulino in Rovina e Piedistallo di Brace • NORD: il Vault I (La Cisterna Sommersa) • SUD: Colli di Alderbrook.',
      'prop.woods_mud_prints.title': 'Argilla Fresca della Cisterna',
      'prop.woods_mud_prints.text':
        'Le stesse impronte d\'argilla umida attraversano il ponte del mulino dritte verso il Vault I.',
      'prop.woods_mill_wheel.title': 'Ruota del Mulino in Rovina',
      'prop.woods_mill_wheel.text':
        'Pale di quercia soffocate dal muschio sopra il ruscello. Il suo canale un tempo alimentava gli acquedotti del Vault I.',
      'chest.chest_old_mill_blade.text':
        'Nascosti dietro le macine: 40 Oro, Pane al Miele e la Lama Giurata della Cisterna!',
      'pedestal.pedestal_woods_fire.title': 'Piedistallo della Runa di Brace',
      'pedestal.pedestal_woods_fire.text':
        'Caldo fuoco d\'ambra avvolge il palmo! Premi [Q] o Tasto Destro per lanciare Rune di Fuoco su nemici o bracieri spenti.',

      // Vault I Props, Pedestals, Valve & Chest
      'prop.vault1_oath_relief.title': 'Bassorilievo del Primo Giuramento',
      'prop.vault1_oath_relief.text':
        'Cinque cavalieri scolpiti nel calcare. Accanto a loro, una sesta figura è stata scalpellata via con furia.',
      'prop.v1_atrium_plaque.title': 'Passerella dell\'Atrio Allagato',
      'prop.v1_atrium_plaque.text':
        'Acqua scura sommerge il ponte nord nel Vault I. La grande ruota della chiusa si trova oltre lo Sfioratore Ovest.',
      'prop.v1_frost_viewport.title': 'Grata dell\'Alcova Orientale',
      'prop.v1_frost_viewport.text':
        'Un piedistallo azzurro di Gelo brilla oltre le sbarre—raggiungibile dalla Galleria dei Bracieri a est.',
      'prop.v1_crypt_sign.title': 'Lastra a Contrappeso del Sacrario',
      'prop.v1_crypt_sign.text':
        'La saracinesca resta alzata solo finché un peso preme la lastra viola. Lancia la Runa d\'Ombra [Q] sulla lastra!',
      'prop.v1_sanctum_hearth.title': 'Caldo Focolare di Cedro',
      'prop.v1_sanctum_hearth.text':
        'Ceppi di cedro ancora ardenti crepitano piano—la stessa cenere resinosa della torre sbarrata di Sir Haldor.',
      'prop.v1_sanctum_chair.title': 'Poltrona di Velluto Consunta',
      'prop.v1_sanctum_chair.text':
        'Nessuna gabbia per mostri, nessun tesoro: qualcuno ha vissuto in silenzio accanto a questo focolare per decenni.',
      'prop.v1_sanctum_keepsakes.title': 'Tazza Calda e Gancio Spezzato',
      'prop.v1_sanctum_keepsakes.text':
        'Una tazza di tè fumante poggia accanto a un gancio di bronzo spezzato e a un sigillo vuoto—la Chiave del Vault è sparita.',
      'prop.v1_sanctum_coins.title': 'Monete d\'Argento Raschiate',
      'prop.v1_sanctum_coins.text':
        'Decine di monete d\'argento con lo stemma reale raschiato via—identiche a quella lasciata sulla lingua di Haldor.',
      'prop.v1_sanctum_tunnel.title': 'Cunicolo di Pietra Socchiuso',
      'prop.v1_sanctum_tunnel.text':
        'Decenni di tacche incise sulla pietra accanto a un logoro stemma della Torre; aria fresca notturna scende dall\'alto.',
      'chest.chest_vault1_west.text':
        'Accanto al meccanismo della chiusa: 35 Oro, una Scheggia di Runa e Pane al Miele.',
      'valve.valve_main_sluice.label': 'Ruota Principale della Chiusa',
      'pedestal.pedestal_vault_frost.title': 'Piedistallo della Runa di Gelo',
      'pedestal.pedestal_vault_frost.text':
        'Brina cristallina riveste le nocche! Premi [R] per selezionare il Gelo, poi [Q] per rallentare nemici o congelare cascate.',
      'pedestal.pedestal_vault_shadow.title': 'Piedistallo della Runa d\'Ombra',
      'pedestal.pedestal_vault_shadow.text':
        'Un\'ombra viola rispecchia la tua posa! Premi [R] per l\'Ombra e lancia [Q] sulle lastre per lasciare un Eco pesante.',
      'item.wpn_oathbreaker_edge.name': 'Lama Giurata della Cisterna',
      'item.arm_cistern_signet_coat.name': 'Cappotto del Custode della Cisterna',
    },
} satisfies LocaleSlice;
