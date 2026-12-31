import type { LocaleSlice } from '@/i18n';

/**
 * Pure declarative EN + IT dictionary for pack-shadow-cellar-shinobi.
 * - Straight ASCII ' and " quotes only (zero curly quotes!)
 * - Gender-aware Italian { m, f } where player-directed
 * - Kestrel and Brack stay untranslated proper names
 * - Anti-bloat prose: <= 25 words per dialogue box, 1-line inspections
 */
export const SHADOW_CELLAR_LOCALES = {
  en: {
    // Maps
    'map.saltwood_quay_alley.name': 'Saltwood Quay - Back Alley',
    'map.shadow_cellar.name': 'The Shadow Cellar',

    // Under-Dock Fence Shop
    'shop.brack.title': 'Brack\'s Under-Dock Fence',
    'shop.brack.greeting': 'Two fine pieces, dark dyes, and harbor tonics--no ledgers.',

    // Shadow / Shinobi Discipline Track & 4 Techniques
    'track.shadow_shinobi.name': 'Shadow / Shinobi',
    'track.shadow_shinobi.tagline': 'Snuff the flame, slip the dark, and strike once.',

    'tech.shadow_crouch.name': 'Shadow Crouch & Backstab',
    'tech.shadow_crouch.desc': 'Toggle [C] for quiet steps in shadow; strike unaware foes from behind for BACKSTAB crits.',
    'tech.shadow_crouch.t1': 'Quiet crouch, shadow cover, 2.4x BACKSTAB crit.',
    'tech.shadow_crouch.t2': 'Faster crouch stride + brief shadow fade on kill.',
    'tech.shadow_crouch.t3': '2.7x BACKSTAB + crimson-violet cross-cut burst.',

    'tech.smoke_bomb.name': 'Smoke Bomb',
    'tech.smoke_bomb.desc': 'Drop a stepped smoke cloud that breaks sightlines and resets alerted guards.',
    'tech.smoke_bomb.t1': 'Dense smoke cloud breaks sight and blinds foes.',
    'tech.smoke_bomb.t2': 'Wider cloud that staggers foes caught inside.',
    'tech.smoke_bomb.t3': 'Violet-ash cloud also snuffs lanterns in radius.',

    'tech.snuff_kunai.name': 'Snuff Kunai',
    'tech.snuff_kunai.desc': 'Throw a kunai to snuff lanterns, clink-lure guards, or interrupt enemy telegraphs.',
    'tech.snuff_kunai.t1': 'Snuffs lit lanterns or lures nearby guards.',
    'tech.snuff_kunai.t2': 'Faster throw + brief stun on telegraph break.',
    'tech.snuff_kunai.t3': 'Twin-fan kunai snuffs pairs or exposes foes.',

    'tech.night_step.name': 'Night-Step Ambush',
    'tech.night_step.desc': 'Blink behind a foe for a swift cross-slash (+20% dual-dagger synergy).',
    'tech.night_step.t1': 'Shadow blink + crisp cross-slash (+20% daggers).',
    'tech.night_step.t2': 'Twin afterimages + heavy posture-cracking arc.',
    'tech.night_step.t3': 'Triple phantoms + wide violet-white ring burst.',

    // Quest
    'quest.sq_shadow_cellar_trial.title': 'The Snuffed Flame',
    'quest.sq_shadow_cellar_trial.summary': 'Follow damp prints along Saltwood Quay to Kestrel in the hidden Shadow Cellar.',
    'quest.sq_shadow_cellar_trial.stage.find_cellar': 'Follow the alley trail to the Shadow Cellar',
    'quest.sq_shadow_cellar_trial.stage.learn_basics': 'Learn Kestrel\'s shadow moves in the cellar',
    'quest.sq_shadow_cellar_trial.stage.pass_trial': 'Best the Masked Cellar Captain in the inner pit',

    // NPCs
    'npc.npc_kestrel.title': 'Cellar Blade',
    'npc.npc_kestrel.bio': 'Masked harbor night-blade training quiet couriers beneath Saltwood Quay.',
    'npc.npc_kestrel.loc': 'Saltwood Quay - The Shadow Cellar',
    'npc.npc_kestrel.bark.0': 'A lit lantern is a boast. Snuff it.',
    'npc.npc_kestrel.bark.1': 'Light feet keep sharper steel.',

    'npc.npc_brack.title': 'Under-Dock Fence',
    'npc.npc_brack.bio': 'Salt-stained dockside broker dealing quiet hoods, dark dyes, and harbor tonics.',
    'npc.npc_brack.loc': 'Saltwood Quay - Back Alley',
    'npc.npc_brack.bark.0': 'Keep your lantern low and coin dry.',
    'npc.npc_brack.bark.1': 'Two fine pieces today--no names, no ledgers.',

    // Dialogue: Kestrel
    'dlg.kestrel.intro':
      'Quiet boots. Good. Lanterns make cowards brave, {playerName}--snuff the flame and watch them blink.',
    'dlg.kestrel.intro.c0': 'Teach me how to move unseen.',
    'dlg.kestrel.lesson1_done':
      'Take this Duskwood Dirk. Press [C] to crouch in shadow and test BACKSTAB on the post.',
    'dlg.kestrel.lesson2':
      'Spotted? Never panic. Drop smoke, break their eyes, and slip behind their guard.',
    'dlg.kestrel.lesson2.c0': 'Show me the Smoke Bomb.',
    'dlg.kestrel.lesson2_done':
      'Slot Smoke Bomb on [1-3]. Ready for the trick that steals their light from afar?',
    'dlg.kestrel.lesson3':
      'A kunai snuffs hanging lanterns or clinks stone to turn a lookout. Practice on that lamp.',
    'dlg.kestrel.lesson3.c0': 'Teach me Snuff Kunai.',
    'dlg.kestrel.trial_tip':
      'Reach the northeast pit past the watch. Darken the corners and crack the Captain\'s guard.',
    'dlg.kestrel.mastery':
      'Clean work, {playerName}. The Captain never saw your blade. Take my Twin Tanto and Night-Step.',
    'dlg.kestrel.mastery_catchup':
      'Bold--clearing the pit before my drills! Take every technique, the Dirk, and my Twin Tanto.',
    'dlg.kestrel.mastery.c0': 'Accept Night-Step & Twin Tanto.',
    'dlg.kestrel.post_trial':
      'Your shadow fits well, {playerName}. Need the pit reset for another sparring run?',
    'dlg.kestrel.post_trial.spar': '[Practice Spar] Reset the Cellar Captain.',
    'dlg.kestrel.post_trial.leave': 'I\'ll roam the shadows awhile.',
    'dlg.kestrel.leave': 'Back in a moment.',

    // Dialogue: Brack
    'dlg.brack.intro':
      'Keep your hood low and coin dry. I stock two fine pieces--no questions, no receipts.',
    'dlg.brack.return': 'Back from the mist? Same two shadow pieces, plus coastal dyes and ash-vials.',
    'dlg.brack.shop': 'Show me your under-dock stock.',
    'dlg.brack.rumor': 'Who lurks in the cellar ahead?',
    'dlg.brack.rumor_reply':
      'Kestrel runs drills behind the northeast bulkhead. Hug the dark crates past the watch.',
    'dlg.brack.leave': 'Keep the dark.',

    // Props & Chests (1-line crisp inspections)
    'prop.quay_harbor_arch.title': 'Saltwood Harbor Gate',
    'prop.quay_harbor_arch.text': 'Iron tide-gate barred from the harbor road. Region II opens beyond.',
    'prop.quay_dock_signpost.title': 'Quay Crossroads Post',
    'prop.quay_dock_signpost.text': 'Weathered harbor mileage boards pointing inland toward Alderbrook Valley.',
    'prop.quay_scarf_crate.title': 'Snagged Scarf Thread',
    'prop.quay_scarf_crate.text': 'A torn crimson shinobi thread snagged on a nail pointing northeast.',
    'prop.quay_lantern_1.title': 'Quay Hanging Lantern',
    'prop.quay_shortcut_grate.title': 'Under-Dock Shortcut Grate',
    'prop.quay_shortcut_grate.text': 'Heavy iron bars latched from inside the cellar drainage tunnel.',
    'prop.quay_cellar_bulkhead.title': 'The Shadow Cellar',
    'prop.quay_cellar_bulkhead.text': 'A crescent blade mark is scratched beside the steps. Candle smoke rises below.',
    'prop.cellar_exit_steps.title': 'Steps to Saltwood Quay',
    'prop.cellar_exit_steps.text': 'Damp stone steps climbing back out to Saltwood Quay Alley.',
    'prop.cellar_shortcut_grate.title': 'Drainage Grate Latch',
    'prop.cellar_shortcut_grate.text': 'Unlatched iron shortcut straight back to Saltwood Quay.',
    'prop.cellar_training_dummy.title': 'Shinobi Training Post',
    'prop.cellar_training_dummy.text': 'Crouch [C] and strike from behind to practice BACKSTAB timing.',
    'prop.cellar_practice_lantern.title': 'Practice Lantern',
    'prop.cellar_lantern_2.title': 'Cellar Lantern',
    'prop.cellar_lantern_3.title': 'Cellar Lantern',
    'prop.cellar_lantern_4.title': 'Catwalk Lantern',
    'prop.cellar_lantern_5.title': 'Vault Lantern',
    'prop.cellar_lantern_6.title': 'Pit Corner Lantern',
    'prop.cellar_lantern_7.title': 'Pit Corner Lantern',
    'chest.chest_shadow_wrap.text': 'Beneath oilcloth lies a Shadow-Strap Shinobi Wrap and 25 gold.',
  },
  it: {
    // Maps
    'map.saltwood_quay_alley.name': 'Molo Saltwood - Vicolo',
    'map.shadow_cellar.name': 'La Cantina Ombra',

    // Under-Dock Fence Shop
    'shop.brack.title': 'Ricettatore di Brack',
    'shop.brack.greeting': 'Due pezzi buoni, tinte scure e tonici--niente registri.',

    // Shadow / Shinobi Discipline Track & 4 Techniques
    'track.shadow_shinobi.name': 'Ombra / Shinobi',
    'track.shadow_shinobi.tagline': 'Spegni la fiamma, scivola nel buio, colpisci una volta.',

    'tech.shadow_crouch.name': 'Passo d\'Ombra e Colpo alle Spalle',
    'tech.shadow_crouch.desc': 'Premi [C] per passi muti nell\'ombra; colpisci alle spalle ignari per critici ALLE SPALLE.',
    'tech.shadow_crouch.t1': 'Passo muto nell\'ombra e critico 2.4x alle spalle.',
    'tech.shadow_crouch.t2': 'Passo piu rapido + breve velo d\'ombra all\'uccisione.',
    'tech.shadow_crouch.t3': 'Critico 2.7x + lampo incrociato cremisi-viola.',

    'tech.smoke_bomb.name': 'Bomba Fumogena',
    'tech.smoke_bomb.desc': 'Lascia una nube di fumo che spezza la vista e calma le guardie in allerta.',
    'tech.smoke_bomb.t1': 'Densa nube di fumo spezza la vista e acceca.',
    'tech.smoke_bomb.t2': 'Nube piu ampia che fa barcollare i nemici.',
    'tech.smoke_bomb.t3': 'Nube viola-cenere spegne anche le lanterne vicine.',

    'tech.snuff_kunai.name': 'Kunai Spegnifiamma',
    'tech.snuff_kunai.desc': 'Lancia un kunai per spegnere lanterne, distrarre guardie o spezzare cariche.',
    'tech.snuff_kunai.t1': 'Spegne lanterne accese o attira guardie vicine.',
    'tech.snuff_kunai.t2': 'Lancio piu rapido + stordimento su carica spezzata.',
    'tech.snuff_kunai.t3': 'Doppio kunai spegne coppie o espone i nemici.',

    'tech.night_step.name': 'Passo Notturno',
    'tech.night_step.desc': 'Scatta dietro un nemico con un taglio a croce (+20% con doppi pugnali).',
    'tech.night_step.t1': 'Scatto d\'ombra + taglio a croce (+20% pugnali).',
    'tech.night_step.t2': 'Due sagome + arco che spezza la guardia.',
    'tech.night_step.t3': 'Tre fantasmi + anello viola-bianco ampio.',

    // Quest
    'quest.sq_shadow_cellar_trial.title': 'La Fiamma Spenta',
    'quest.sq_shadow_cellar_trial.summary': 'Segui le impronte sul Molo Saltwood fino a Kestrel nella Cantina Ombra.',
    'quest.sq_shadow_cellar_trial.stage.find_cellar': 'Segui il vicolo fino alla Cantina Ombra',
    'quest.sq_shadow_cellar_trial.stage.learn_basics': 'Impara le tecniche d\'ombra da Kestrel',
    'quest.sq_shadow_cellar_trial.stage.pass_trial': 'Batti il Capitano della Cantina nella fossa',

    // NPCs
    'npc.npc_kestrel.title': 'Lama della Cantina',
    'npc.npc_kestrel.bio': 'Lama mascherata che addestra corrieri silenziosi sotto il Molo Saltwood.',
    'npc.npc_kestrel.loc': 'Molo Saltwood - La Cantina Ombra',
    'npc.npc_kestrel.bark.0': 'Una lanterna accesa e un vanto. Spegnila.',
    'npc.npc_kestrel.bark.1': 'Passi leggeri tengono la lama piu affilata.',

    'npc.npc_brack.title': 'Ricettatore del Molo',
    'npc.npc_brack.bio': 'Contrabbandiere salmastro di cappucci silenziosi, tinte scure e tonici.',
    'npc.npc_brack.loc': 'Molo Saltwood - Vicolo',
    'npc.npc_brack.bark.0': 'Tieni la lanterna bassa e l\'oro asciutto.',
    'npc.npc_brack.bark.1': 'Due pezzi buoni oggi--niente nomi ne registri.',

    // Dialogue: Kestrel (gender-aware IT)
    'dlg.kestrel.intro': {
      m: 'Passi leggeri. Bene, {playerName}. Sei pronto a spegnere qualche lanterna?',
      f: 'Passi leggeri. Bene, {playerName}. Sei pronta a spegnere qualche lanterna?',
    },
    'dlg.kestrel.intro.c0': 'Insegnami a muovermi nell\'ombra.',
    'dlg.kestrel.lesson1_done':
      'Prendi questo Pugnale Crepuscolare. Premi [C] nell\'ombra e prova ALLE SPALLE sul palo.',
    'dlg.kestrel.lesson2': {
      m: 'Scoperto? Mai farti prendere dal panico. Lancia fumo e scivola dietro la guardia.',
      f: 'Scoperta? Mai farti prendere dal panico. Lancia fumo e scivola dietro la guardia.',
    },
    'dlg.kestrel.lesson2.c0': 'Mostrami la Bomba Fumogena.',
    'dlg.kestrel.lesson2_done': {
      m: 'Metti il fumo su [1-3]. Pronto per rubare loro la luce da lontano?',
      f: 'Metti il fumo su [1-3]. Pronta per rubare loro la luce da lontano?',
    },
    'dlg.kestrel.lesson3':
      'Un kunai spegne le lanterne o tintinna sulla pietra per girare le guardie. Prova su quella lampada.',
    'dlg.kestrel.lesson3.c0': 'Insegnami il Kunai Spegnifiamma.',
    'dlg.kestrel.trial_tip':
      'Raggiungi la fossa a nord-est. Spegni gli angoli e spezza la guardia del Capitano.',
    'dlg.kestrel.mastery': {
      m: 'Lavoro pulito, {playerName}. Sei degno dei miei Tanto Gemelli e del Passo Notturno.',
      f: 'Lavoro pulito, {playerName}. Sei degna dei miei Tanto Gemelli e del Passo Notturno.',
    },
    'dlg.kestrel.mastery_catchup': {
      m: 'Audace--hai vinto la fossa prima delle lezioni! Prendi tutte le tecniche, il Pugnale e i Tanto.',
      f: 'Audace--hai vinto la fossa prima delle lezioni! Prendi tutte le tecniche, il Pugnale e i Tanto.',
    },
    'dlg.kestrel.mastery.c0': 'Accetta Passo Notturno e Tanto Gemelli.',
    'dlg.kestrel.post_trial':
      'L\'ombra ti calza bene, {playerName}. Vuoi riaprire la fossa per un duello di pratica?',
    'dlg.kestrel.post_trial.spar': '[Duello di Pratica] Risfida il Capitano.',
    'dlg.kestrel.post_trial.leave': 'Torno a vagare nell\'ombra.',
    'dlg.kestrel.leave': 'Torno subito.',

    // Dialogue: Brack (gender-aware IT)
    'dlg.brack.intro': {
      m: 'Tieni il cappuccio basso, straniero. Ho solo due pezzi buoni--niente domande.',
      f: 'Tieni il cappuccio basso, straniera. Ho solo due pezzi buoni--niente domande.',
    },
    'dlg.brack.return': {
      m: 'Tornato dalla nebbia? Stessi due pezzi d\'ombra, piu tinte costiere e fiale di cenere.',
      f: 'Tornata dalla nebbia? Stessi due pezzi d\'ombra, piu tinte costiere e fiale di cenere.',
    },
    'dlg.brack.shop': 'Mostrami la merce sotto il molo.',
    'dlg.brack.rumor': 'Chi si nasconde nella cantina piu avanti?',
    'dlg.brack.rumor_reply':
      'Kestrel addestra dietro la paratia a nord-est. Resta nell\'ombra delle casse.',
    'dlg.brack.leave': 'Resta nell\'ombra.',

    // Props & Chests (1-line crisp inspections)
    'prop.quay_harbor_arch.title': 'Cancello del Porto Saltwood',
    'prop.quay_harbor_arch.text': 'Cancello di marea sbarrato verso il porto. La Regione II si apre oltre.',
    'prop.quay_dock_signpost.title': 'Cartello del Molo',
    'prop.quay_dock_signpost.text': 'Cartelli sbiaditi dal sale che indicano la strada verso Alderbrook.',
    'prop.quay_scarf_crate.title': 'Filo di Sciarpa Impigliato',
    'prop.quay_scarf_crate.text': 'Un filo cremisi strappato da una sciarpa punta verso nord-est.',
    'prop.quay_lantern_1.title': 'Lanterna del Molo',
    'prop.quay_shortcut_grate.title': 'Grata Scorciatoia del Molo',
    'prop.quay_shortcut_grate.text': 'Sbarre di ferro chiuse dal lato interno del canale della cantina.',
    'prop.quay_cellar_bulkhead.title': 'La Cantina Ombra',
    'prop.quay_cellar_bulkhead.text': 'Un segno a mezzaluna inciso sui gradini. Fumo di candela sale dal basso.',
    'prop.cellar_exit_steps.title': 'Gradini per il Molo Saltwood',
    'prop.cellar_exit_steps.text': 'Gradini umidi che risalgono al Vicolo del Molo Saltwood.',
    'prop.cellar_shortcut_grate.title': 'Chiavistello della Grata',
    'prop.cellar_shortcut_grate.text': 'Scorciatoia sbloccata che riporta al Vicolo del Molo Saltwood.',
    'prop.cellar_training_dummy.title': 'Palo d\'Addestramento Shinobi',
    'prop.cellar_training_dummy.text': 'Accovacciati [C] e colpisci alle spalle per provare il tempismo ALLE SPALLE.',
    'prop.cellar_practice_lantern.title': 'Lanterna di Pratica',
    'prop.cellar_lantern_2.title': 'Lanterna della Cantina',
    'prop.cellar_lantern_3.title': 'Lanterna della Cantina',
    'prop.cellar_lantern_4.title': 'Lanterna della Passerella',
    'prop.cellar_lantern_5.title': 'Lanterna della Volta',
    'prop.cellar_lantern_6.title': 'Lanterna della Fossa',
    'prop.cellar_lantern_7.title': 'Lanterna della Fossa',
    'chest.chest_shadow_wrap.text': 'Sotto la tela cerata trovi una Fascia Shinobi d\'Ombra e 25 oro.',
  },
} satisfies LocaleSlice;
