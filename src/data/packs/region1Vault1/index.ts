import type { PackDefinition } from '@/types/game';
import { VAULT1_ENEMIES } from './enemies';
import { VAULT1_ITEMS } from './items';
import { registerVault1Locales } from './locales';
import { OLD_MILL_WOODS_MAP, VAULT1_CISTERN_MAP, VAULT1_PACK_ID } from './maps';

// Register pack-scoped EN + IT translations cleanly via the modular i18n hook
registerVault1Locales();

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
};
