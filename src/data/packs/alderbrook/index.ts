import { registerLocaleSlice } from '@/i18n';
import { registerDialogueRules } from '@/systems/narrative';
import type { PackDefinition } from '@/types/game';
import { ALDERBROOK_DIALOGUE_RULES } from './dialogues';
import { ALDERBROOK_ENEMIES } from './enemies';
import { ALDERBROOK_LOCALES } from './locales';
import { ALDERBROOK_MAPS } from './maps';
import { ALDERBROOK_NPCS } from './npcs';
import { REGION1_QUESTS } from './quests';

export const ALDERBROOK_PACK_ID = 'alderbrook';

// Register Alderbrook's declarative EN/IT dictionary and dialogue rules via the standard pack hooks
registerLocaleSlice(ALDERBROOK_PACK_ID, ALDERBROOK_LOCALES);
registerDialogueRules(ALDERBROOK_PACK_ID, ALDERBROOK_DIALOGUE_RULES);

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
