import { registerShop } from '@/data/shops';
import { registerLocaleSlice } from '@/i18n';
import { registerDisciplineTrack } from '@/systems/abilities';
import { registerAssetPack } from '@/systems/assets';
import { registerDialogueRules } from '@/systems/narrative';
import {
  registerPortalOverride,
  registerSignpostBinding,
  registerWorldMapNode,
} from '@/systems/worldMap';
import type { PackDefinition } from '@/types/game';
import { SALTWOOD_COAST_DIALOGUE_RULES } from './dialogueRules';
import { SALTWOOD_COAST_ENEMIES } from './enemies';
import { SALTWOOD_COAST_ITEMS } from './items';
import { SALTWOOD_COAST_LOCALES } from './locales';
import { SALTWOOD_CLIFF_ROAD_MAP, SALTWOOD_HARBOR_MAP } from './maps';
import { SALTWOOD_COAST_NPCS } from './npcs';
import { SALTWOOD_COAST_QUESTS } from './quests';
import { ARCANE_RUNE_TRACK, REGION2_SALTWOOD_PACK_ID } from './track';

export const SALTWOOD_COAST_ASSET_MANIFESTS: string[] = [
  ...SALTWOOD_COAST_NPCS.map((n) => `manifests/${n.id}.json`),
  ...SALTWOOD_COAST_ENEMIES.map((e) => `manifests/${e.id}.json`),
  'manifests/fx_rune_lance.json',
  'manifests/fx_aegis_ward.json',
];

// Register pack-scoped EN+IT locales, dialogue rules, Arcane track, Toma's Outfitter & assets
registerLocaleSlice(REGION2_SALTWOOD_PACK_ID, SALTWOOD_COAST_LOCALES);
registerDialogueRules(REGION2_SALTWOOD_PACK_ID, SALTWOOD_COAST_DIALOGUE_RULES);
registerDisciplineTrack(REGION2_SALTWOOD_PACK_ID, ARCANE_RUNE_TRACK);
registerAssetPack(REGION2_SALTWOOD_PACK_ID, SALTWOOD_COAST_ASSET_MANIFESTS, 'region2SaltwoodCoast');

// Anti-bloat Harbor Outfitter (Toma): strictly 2 gear pieces (1 hat + 1 coat) + 2 supplies + 2 bright dyes!
registerShop(REGION2_SALTWOOD_PACK_ID, {
  id: 'saltwood_outfitter',
  titleKey: 'shop.toma.title',
  greetingKey: 'shop.toma.greeting',
  stockIds: ['hat_wanderer', 'arm_scholar_coat', 'cons_salt_flatbread', 'cons_tide_draught'],
  enableDyeVat: true,
  dyeCost: 14,
  dyeDiscountFact: 'world_map.harborDyeDiscount',
  discountedDyeCost: 8,
  allowedOutfitDyeIndices: [10, 11], // Sun-Bleached Ochre, Adriatic Turquoise
  allowedCloakDyeIndices: [6, 7], // Sun-Bleached Ochre, Adriatic Turquoise
});

// World Map node for Saltwood Harbor (organically discovered when walking in — never pre-unlocked!)
registerWorldMapNode(REGION2_SALTWOOD_PACK_ID, {
  id: 'node_saltwood_harbor',
  nameKey: 'mapNode.saltwood_harbor.name',
  subtitleKey: 'mapNode.saltwood_harbor.subtitle',
  regionKey: 'mapNode.region.saltwood',
  targetMapId: 'saltwood_harbor',
  targetSpawnId: 'harbor_west_gate',
  linkedMapIds: ['saltwood_harbor'],
  mapX: 73,
  mapY: 39,
  connectedTo: ['node_saltwood_coast', 'node_saltwood_quay'],
});

// Bind regional Crossroads Signposts to their World Map nodes
registerSignpostBinding(REGION2_SALTWOOD_PACK_ID, {
  mapId: 'saltwood_cliff_road',
  propId: 'cliff_crossroads_sign',
  nodeId: 'node_saltwood_coast',
});
registerSignpostBinding(REGION2_SALTWOOD_PACK_ID, {
  mapId: 'saltwood_harbor',
  propId: 'harbor_pier_sign',
  nodeId: 'node_saltwood_harbor',
});

// Seamlessly unlock Saltwood Quay Alley's west harbor tide-gate back up into Saltwood Harbor
// (zero edits to pack-shadow-cellar-shinobi internals!)
registerPortalOverride(REGION2_SALTWOOD_PACK_ID, {
  mapId: 'saltwood_quay_alley',
  propId: 'quay_harbor_arch',
  targetMapId: 'saltwood_harbor',
  targetSpawnId: 'from_quay_alley',
  actionHint: 'Enter',
});

/**
 * Self-contained Region II Expansion Pack: Saltwood Cliff Road, Saltwood Harbor & Arcane Runesmith Track.
 * Registered centrally via PACK_REGISTRY in src/data/registries.ts with save-safe default hydration.
 */
export const REGION2_SALTWOOD_COAST_PACK: PackDefinition = {
  id: REGION2_SALTWOOD_PACK_ID,
  name: 'Region II: Saltwood Coast & Arcane Enclave',
  defaultSaveState: () => ({
    cliffTollResolved: false,
    cliffTollHostile: false,
    metOrla: false,
    metToma: false,
    metBess: false,
    enclaveBrazierLit: false,
    staffDummyHits: 0,
    lesson1Done: false,
    lesson2Done: false,
    lesson3Done: false,
    vault2RevealWitnessed: false,
  }),
  maps: [SALTWOOD_CLIFF_ROAD_MAP, SALTWOOD_HARBOR_MAP],
  npcs: SALTWOOD_COAST_NPCS,
  enemies: SALTWOOD_COAST_ENEMIES,
  items: SALTWOOD_COAST_ITEMS,
  quests: SALTWOOD_COAST_QUESTS,
  dialogueRules: SALTWOOD_COAST_DIALOGUE_RULES,
};
