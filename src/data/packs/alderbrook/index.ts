import { registerLocaleSlice } from '@/i18n';
import { registerAssetPack } from '@/systems/assets';
import { registerDialogueRules } from '@/systems/narrative';
import type { PackDefinition } from '@/types/game';
import { ALDERBROOK_DIALOGUE_RULES } from './dialogues';
import { ALDERBROOK_ENEMIES } from './enemies';
import { ALDERBROOK_LOCALES } from './locales';
import { ALDERBROOK_MAPS } from './maps';
import { ALDERBROOK_NPCS } from './npcs';
import { REGION1_QUESTS } from './quests';

export const ALDERBROOK_PACK_ID = 'alderbrook';

export const ALDERBROOK_ASSET_MANIFESTS: string[] = [
  ...ALDERBROOK_NPCS.map((n) => `manifests/${n.id}.json`),
  ...ALDERBROOK_ENEMIES.map((e) => `manifests/${e.id}.json`),
];

// Register Alderbrook's declarative EN/IT dictionary, dialogue rules, and PNG/JSON sprite pack
registerLocaleSlice(ALDERBROOK_PACK_ID, ALDERBROOK_LOCALES);
registerDialogueRules(ALDERBROOK_PACK_ID, ALDERBROOK_DIALOGUE_RULES);
registerAssetPack(ALDERBROOK_PACK_ID, ALDERBROOK_ASSET_MANIFESTS, 'alderbrook');

/**
 * Base Region I Pack: Alderbrook Village, Alderbrook Hills & Enterable Interiors.
 * Follows the exact same self-contained pack shape as every expansion pack under src/data/packs/.
 */
export const ALDERBROOK_PACK: PackDefinition = {
  id: ALDERBROOK_PACK_ID,
  name: 'Region I: Alderbrook Valley',
  defaultSaveState: () => ({}),
  maps: ALDERBROOK_MAPS,
  npcs: ALDERBROOK_NPCS,
  quests: REGION1_QUESTS,
  enemies: ALDERBROOK_ENEMIES,
  dialogueRules: ALDERBROOK_DIALOGUE_RULES,
};
