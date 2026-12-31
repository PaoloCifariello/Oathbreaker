import { registerShop } from '@/data/shops';
import { registerLocaleSlice } from '@/i18n';
import { registerDisciplineTrack } from '@/systems/abilities';
import { registerAssetPack } from '@/systems/assets';
import { registerDialogueRules } from '@/systems/narrative';
import type { PackDefinition } from '@/types/game';
import { SHADOW_CELLAR_DIALOGUE_RULES } from './dialogueRules';
import { SHADOW_CELLAR_ENEMIES } from './enemies';
import { SHADOW_CELLAR_ITEMS } from './items';
import { SHADOW_CELLAR_LOCALES } from './locales';
import { SALTWOOD_QUAY_ALLEY_MAP, SHADOW_CELLAR_MAP } from './maps';
import { SHADOW_CELLAR_NPCS } from './npcs';
import { SHADOW_CELLAR_QUESTS } from './quests';
import { SHADOW_CELLAR_PACK_ID, SHADOW_SHINOBI_TRACK } from './track';

export const SHADOW_CELLAR_ASSET_MANIFESTS: string[] = [
  ...SHADOW_CELLAR_NPCS.map((n) => `manifests/${n.id}.json`),
  ...SHADOW_CELLAR_ENEMIES.map((e) => `manifests/${e.id}.json`),
  'manifests/fx_smoke_cloud.json',
  'manifests/fx_kunai.json',
  'manifests/fx_stealth_eye.json',
];

// Register pack-scoped EN+IT locales, dialogue rules, Shadow discipline track, Fence shop & assets
registerLocaleSlice(SHADOW_CELLAR_PACK_ID, SHADOW_CELLAR_LOCALES);
registerDialogueRules(SHADOW_CELLAR_PACK_ID, SHADOW_CELLAR_DIALOGUE_RULES);
registerDisciplineTrack(SHADOW_CELLAR_PACK_ID, SHADOW_SHINOBI_TRACK);
registerAssetPack(SHADOW_CELLAR_PACK_ID, SHADOW_CELLAR_ASSET_MANIFESTS, 'shadowCellarShinobi');

// Anti-bloat Under-Dock Fence: max 2 gear pieces + 2 coastal supplies + 2 dark coastal dyes!
registerShop(SHADOW_CELLAR_PACK_ID, {
  id: 'shadow_fence',
  titleKey: 'shop.brack.title',
  greetingKey: 'shop.brack.greeting',
  stockIds: ['hat_shinobi', 'clk_flutter_scarf', 'cons_brine_tonic', 'cons_ash_vial'],
  enableDyeVat: true,
  dyeCost: 14,
  allowedOutfitDyeIndices: [8, 9], // Sea-Mist Teal, Abyssal Ink
  allowedCloakDyeIndices: [4, 5], // Sea-Mist Teal, Abyssal Ink
});

/**
 * Self-contained Expansion Pack: Saltwood Quay Back Alley, The Shadow Cellar & Shinobi Mentorship.
 * Registered centrally via PACK_REGISTRY in src/data/registries.ts with save-safe default hydration.
 */
export const SHADOW_CELLAR_PACK: PackDefinition = {
  id: SHADOW_CELLAR_PACK_ID,
  name: 'Saltwood Quay: The Shadow Cellar (Shinobi Track)',
  defaultSaveState: () => ({
    alleyGrateOpen: false,
    snuffedLanternIds: [],
    lesson1Done: false,
    lesson2Done: false,
    lesson3Done: false,
    trialCleared: false,
  }),
  maps: [SALTWOOD_QUAY_ALLEY_MAP, SHADOW_CELLAR_MAP],
  npcs: SHADOW_CELLAR_NPCS,
  enemies: SHADOW_CELLAR_ENEMIES,
  items: SHADOW_CELLAR_ITEMS,
  quests: SHADOW_CELLAR_QUESTS,
  dialogueRules: SHADOW_CELLAR_DIALOGUE_RULES,
};
