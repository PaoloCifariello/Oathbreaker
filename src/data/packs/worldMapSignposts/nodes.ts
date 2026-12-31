import type { SignpostBindingDef, WorldMapNodeDef } from '@/systems/worldMap';

export const WORLD_MAP_NODES: Array<Omit<WorldMapNodeDef, 'packId'>> = [
  {
    id: 'node_alderbrook',
    nameKey: 'mapNode.alderbrook.name',
    subtitleKey: 'mapNode.alderbrook.subtitle',
    regionKey: 'mapNode.region.alderbrook',
    targetMapId: 'alderbrook',
    targetSpawnId: 'south_gate',
    linkedMapIds: [
      'alderbrook',
      'alderbrook_hills',
      'alderbrook_inn_int',
      'alderbrook_smithy_int',
      'alderbrook_tower_int',
    ],
    mapX: 28,
    mapY: 56,
    connectedTo: ['node_old_mill_woods', 'node_saltwood_coast', 'node_saltwood_quay'],
    discoveredByDefault: true,
  },
  {
    id: 'node_old_mill_woods',
    nameKey: 'mapNode.old_mill_woods.name',
    subtitleKey: 'mapNode.old_mill_woods.subtitle',
    regionKey: 'mapNode.region.alderbrook',
    targetMapId: 'old_mill_woods',
    targetSpawnId: 'south_pass',
    linkedMapIds: ['old_mill_woods', 'vault1_cistern'],
    mapX: 30,
    mapY: 22,
    connectedTo: ['node_alderbrook'],
  },
  {
    id: 'node_saltwood_coast',
    nameKey: 'mapNode.saltwood_coast.name',
    subtitleKey: 'mapNode.saltwood_coast.subtitle',
    regionKey: 'mapNode.region.saltwood',
    mapX: 68,
    mapY: 42,
    connectedTo: ['node_alderbrook', 'node_saltwood_quay'],
    lockedStub: true,
    lockedHintKey: 'mapNode.saltwood_coast.locked',
  },
  {
    id: 'node_saltwood_quay',
    nameKey: 'mapNode.saltwood_quay.name',
    subtitleKey: 'mapNode.saltwood_quay.subtitle',
    regionKey: 'mapNode.region.saltwood',
    targetMapId: 'saltwood_quay_alley',
    targetSpawnId: 'west_harbor_arch',
    linkedMapIds: ['saltwood_quay_alley', 'shadow_cellar'],
    mapX: 74,
    mapY: 66,
    connectedTo: ['node_alderbrook', 'node_saltwood_coast'],
  },
];

export const SIGNPOST_BINDINGS: Array<Omit<SignpostBindingDef, 'packId'>> = [
  { mapId: 'alderbrook', propId: 'south_signpost', nodeId: 'node_alderbrook' },
  { mapId: 'old_mill_woods', propId: 'woods_entry_sign', nodeId: 'node_old_mill_woods' },
  { mapId: 'saltwood_quay_alley', propId: 'quay_dock_signpost', nodeId: 'node_saltwood_quay' },
];
