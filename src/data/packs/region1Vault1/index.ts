import { registerLocaleSlice } from '@/i18n';
import { registerDialogueRules } from '@/systems/narrative';
import type { PackDefinition } from '@/types/game';
import { VAULT1_DIALOGUE_RULES } from './dialogueRules';
import { VAULT1_ENEMIES } from './enemies';
import { VAULT1_ITEMS } from './items';
import { VAULT1_LOCALES } from './locales';
import { OLD_MILL_WOODS_MAP, VAULT1_CISTERN_MAP, VAULT1_PACK_ID } from './maps';

// Register pack-scoped EN + IT dictionary and declarative dialogue rules cleanly
registerLocaleSlice(VAULT1_PACK_ID, VAULT1_LOCALES);
registerDialogueRules(VAULT1_PACK_ID, VAULT1_DIALOGUE_RULES);

/**
 * Self-contained Expansion Pack: Region I — Old Mill Woods & Vault I: The Sunken Cistern.
 * Registered centrally via PACK_REGISTRY in src/data/registries.ts with save-safe default state hydration.
 */
export const REGION1_VAULT1_PACK: PackDefinition = {
  id: VAULT1_PACK_ID,
  name: 'Region I: Old Mill Woods & Vault I (The Sunken Cistern)',
  defaultSaveState: () => ({
    waterLevel: 'high',
    braziersLit: [],
    shortcutGatesOpen: [],
    bossDefeated: false,
    twistWitnessed: false,
    watchtowerShortcutOpen: false,
  }),
  maps: [OLD_MILL_WOODS_MAP, VAULT1_CISTERN_MAP],
  enemies: VAULT1_ENEMIES,
  items: VAULT1_ITEMS,
  dialogueRules: VAULT1_DIALOGUE_RULES,
};
