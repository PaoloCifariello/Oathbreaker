import { registerLocaleSlice } from '@/i18n';
import { registerAssetPack } from '@/systems/assets';
import { registerDialogueRules } from '@/systems/narrative';
import { registerSceneSequence } from '@/systems/sceneDirector';
import type { PackDefinition } from '@/types/game';
import { ALDERBROOK_DIALOGUE_RULES } from './dialogues';
import { ALDERBROOK_ENEMIES } from './enemies';
import { ALDERBROOK_LOCALES } from './locales';
import { ALDERBROOK_MAPS } from './maps';
import { ALDERBROOK_NPCS } from './npcs';
import { ALDERBROOK_PROLOGUE_SEQUENCE } from './prologueSequence';
import { REGION1_QUESTS } from './quests';

export const ALDERBROOK_PACK_ID = 'alderbrook';

export const ALDERBROOK_ASSET_MANIFESTS: string[] = [
  ...ALDERBROOK_NPCS.map((n) => `manifests/${n.id}.json`),
  ...ALDERBROOK_ENEMIES.map((e) => `manifests/${e.id}.json`),
];

// Register Alderbrook's declarative EN/IT dictionary, dialogue rules, prologue sequence, and PNG/JSON sprite pack
registerLocaleSlice(ALDERBROOK_PACK_ID, ALDERBROOK_LOCALES);
registerDialogueRules(ALDERBROOK_PACK_ID, ALDERBROOK_DIALOGUE_RULES);
registerSceneSequence(ALDERBROOK_PROLOGUE_SEQUENCE);
registerAssetPack(ALDERBROOK_PACK_ID, ALDERBROOK_ASSET_MANIFESTS, 'alderbrook');

// Preserve live locale slice during Vite HMR edits to locales.ts
if (import.meta.hot) {
  import.meta.hot.accept('./locales', (mod) => {
    const next = (mod as { ALDERBROOK_LOCALES?: typeof ALDERBROOK_LOCALES } | undefined)
      ?.ALDERBROOK_LOCALES;
    if (next) registerLocaleSlice(ALDERBROOK_PACK_ID, next);
  });
}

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
