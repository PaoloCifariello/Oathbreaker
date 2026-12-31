import type { NarrativeEffect } from '@/systems/narrative/types';

export const WORLD_MAP_PACK_ID = 'pack-world-map-signposts';

export type WorldMapMode = 'travel' | 'view';

export interface WorldMapNodeDef {
  id: string;
  packId: string;
  nameKey: string;
  subtitleKey: string;
  regionKey: string;
  /** 1 node = 1 map + 1 spawnId (omit only when lockedStub is true) */
  targetMapId?: string;
  targetSpawnId?: string;
  /** Additional mapIds belonging to this landmark for auto-discovery & current-location pin */
  linkedMapIds?: string[];
  /** Parchment map coordinates (0..100 percent) */
  mapX: number;
  mapY: number;
  /** Connected node IDs for inked road trails */
  connectedTo?: string[];
  /** Visible unbuilt future road stub (e.g. Saltwood Coast before Pass B) */
  lockedStub?: boolean;
  lockedHintKey?: string;
  /** Auto-discovered on brand-new saves */
  discoveredByDefault?: boolean;
}

export interface SignpostBindingDef {
  mapId: string;
  propId: string;
  nodeId: string;
  packId: string;
}

export interface PortalOverrideDef {
  mapId: string;
  propId: string;
  packId: string;
  targetMapId: string;
  targetSpawnId: string;
  actionHint?: string;
  requiredFlag?: string;
  lockedText?: string;
}

export interface RoadVignetteChoiceDef {
  id: string;
  labelKey: string;
  resultKey?: string;
  /** Strictly checked against gold >= goldCost before allowing selection */
  goldCost?: number;
  /** True for the skip / keep-riding choice */
  isSkip?: boolean;
  /** Restores player to full HP when chosen */
  fullHeal?: boolean;
  effects?: NarrativeEffect[];
}

export interface RoadVignetteDef {
  id: string;
  packId: string;
  titleKey: string;
  bodyKey: string;
  /** Triggers if travelling to or from any of these node IDs (omit = any inter-region route) */
  routeNodeIds?: string[];
  choices: RoadVignetteChoiceDef[];
}

export interface WorldMapPackSaveState {
  discoveredNodes: string[];
  seenVignettes: string[];
  lastVisitedNode: string;
  harborDiscovered: boolean;
  harborDyeDiscount: boolean;
  [key: string]: unknown;
}

export function createDefaultWorldMapSaveState(): WorldMapPackSaveState {
  return {
    discoveredNodes: ['node_alderbrook'],
    seenVignettes: [],
    lastVisitedNode: 'node_alderbrook',
    harborDiscovered: false,
    harborDyeDiscount: false,
  };
}
