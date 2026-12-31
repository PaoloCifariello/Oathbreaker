import { registerLocaleSlice } from '@/i18n';
import { VAULT1_PACK_ID } from './maps';

/**
 * Self-contained EN + IT localization slice for pack-region1-vault1.
 * Keeps Italian Vault I terminology consistent: "il Vault I", "del Vault I", "nel Vault I".
 */
export function registerVault1Locales(): void {
  registerLocaleSlice(VAULT1_PACK_ID, {
    en: {
      'hud.prompt.Climb': 'Climb',
      'hud.prompt.Descend': 'Descend',
      'map.old_mill_woods.name': 'Old Mill Woods',
      'map.vault1_cistern.name': 'Vault I: The Sunken Cistern',
      'quest.mq_ironbound_silence.stage.gather_threads': 'Ask Rowan to unbar Haldor’s tower',
      'quest.mq_ironbound_silence.stage.inspect_tower': 'Search inside Sir Haldor’s watchtower',
      'quest.mq_ironbound_silence.stage.follow_north_trail': 'Follow clay tracks north to Vault I',
      'quest.mq_ironbound_silence.stage.uncover_sanctum':
        'Drain Vault I’s atrium and search its Sanctum',
      'clue.clue_erased_sixth.title': 'The Chiselled Sixth',
      'clue.clue_erased_sixth.text': 'Six figures once stood on Vault I’s relief—the sixth was chiselled away.',
      'clue.clue_vault1_twist.title': 'The Watchtower Shaft',
      'clue.clue_vault1_twist.text': 'Vault I’s warm sanctum climbs straight up into Sir Haldor’s Watchtower.',
      'dlg.rowan.epilogue_vault1':
        '"A ladder shaft straight from Vault I into Haldor’s floor? Forty years he wasn’t guarding a beast—he was hiding someone."',
      'dlg.sera.epilogue_vault1':
        'Her grin fades. "Warm tea, chiselled silver coins, and a snapped key clasp? {playerName}... I know who the sixth name is."',
      'dlg.maren.epilogue_vault1':
        '"A lived-in Sanctum and a hidden Watchtower shaft... If Vault I sheltered a person, what are the other four hiding?"',
    },
    it: {
      'hud.prompt.Climb': 'Sali',
      'hud.prompt.Descend': 'Scendi',
      'map.old_mill_woods.name': 'Bosco del Vecchio Mulino',
      'map.vault1_cistern.name': 'Il Vault I: La Cisterna Sommersa',
      'quest.mq_ironbound_silence.stage.gather_threads': 'Chiedi a Rowan di aprire la torre',
      'quest.mq_ironbound_silence.stage.inspect_tower': 'Esamina la torre di Sir Haldor',
      'quest.mq_ironbound_silence.stage.follow_north_trail':
        'Segui le impronte a nord verso il Vault I',
      'quest.mq_ironbound_silence.stage.uncover_sanctum':
        'Drena l’atrio del Vault I ed esplora il Sacrario',
      'clue.clue_erased_sixth.title': 'Il Sesto Cancellato',
      'clue.clue_erased_sixth.text':
        'Sul rilievo del Vault I comparivano sei figure: la sesta è stata scalpellata via.',
      'clue.clue_vault1_twist.title': 'Il Cunicolo della Torre',
      'clue.clue_vault1_twist.text':
        'Il caldo sacrario nel Vault I sale dritto fino alla torre di Sir Haldor.',
      'dlg.rowan.epilogue_vault1':
        '"Un cunicolo dritto dal Vault I al pavimento di Haldor? Per quarant’anni non ha sorvegliato un mostro: nascondeva qualcuno."',
      'dlg.sera.epilogue_vault1':
        'Il sorriso le svanisce. "Tè caldo, monete raschiate e un gancio spezzato? {playerName}... so chi è il sesto nome."',
      'dlg.maren.epilogue_vault1':
        '"Un sacrario abitato nel Vault I e un passaggio verso la torre... Cosa nascondono allora gli altri quattro Vault?"',
    },
  });
}
