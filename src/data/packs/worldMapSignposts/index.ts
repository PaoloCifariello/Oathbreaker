import { registerLocaleSlice } from '@/i18n';
import { registerAssetPack } from '@/systems/assets';
import {
  createDefaultWorldMapSaveState,
  registerRoadVignette,
  registerSignpostBinding,
  registerWorldMapNode,
  WORLD_MAP_PACK_ID,
} from '@/systems/worldMap';
import type { PackDefinition } from '@/types/game';
import { WORLD_MAP_LOCALES } from './locales';
import { SIGNPOST_BINDINGS, WORLD_MAP_NODES } from './nodes';
import { ROAD_VIGNETTES } from './vignettes';

// Register EN + IT locales, World Map parchment PNG/JSON manifest, nodes, bindings, and vignettes
registerLocaleSlice(WORLD_MAP_PACK_ID, WORLD_MAP_LOCALES);
registerAssetPack(WORLD_MAP_PACK_ID, ['manifests/aurelia_parchment.json'], 'worldMapSignposts');
for (const node of WORLD_MAP_NODES) {
  registerWorldMapNode(WORLD_MAP_PACK_ID, node);
}
for (const binding of SIGNPOST_BINDINGS) {
  registerSignpostBinding(WORLD_MAP_PACK_ID, binding);
}
for (const vignette of ROAD_VIGNETTES) {
  registerRoadVignette(WORLD_MAP_PACK_ID, vignette);
}

/**
 * Self-contained Expansion Pack: World Map Parchment & Crossroads Signposts (Pass A).
 * Connects discovered Aurelian landmarks with 3 optional, 1-click skippable roadside vignettes.
 */
export const WORLD_MAP_SIGNPOSTS_PACK: PackDefinition = {
  id: WORLD_MAP_PACK_ID,
  name: 'World Map & Crossroads Signposts',
  defaultSaveState: () => createDefaultWorldMapSaveState(),
};
