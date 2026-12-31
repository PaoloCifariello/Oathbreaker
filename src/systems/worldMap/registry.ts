import {
  createDefaultWorldMapSaveState,
  WORLD_MAP_PACK_ID,
  type PortalOverrideDef,
  type RoadVignetteDef,
  type SignpostBindingDef,
  type WorldMapNodeDef,
  type WorldMapPackSaveState,
} from './types';

const nodeMap = new Map<string, WorldMapNodeDef>();
const signpostMap = new Map<string, SignpostBindingDef>();
const portalOverrideMap = new Map<string, PortalOverrideDef>();
const vignetteMap = new Map<string, RoadVignetteDef>();

function makePropKey(mapId: string, propId: string): string {
  return `${mapId}::${propId}`;
}

export function registerWorldMapNode(
  packId: string,
  node: Omit<WorldMapNodeDef, 'packId'>,
): void {
  nodeMap.set(node.id, { ...node, packId });
}

export function getWorldMapNodes(): WorldMapNodeDef[] {
  return Array.from(nodeMap.values());
}

export function getWorldMapNodeById(nodeId: string): WorldMapNodeDef | undefined {
  return nodeMap.get(nodeId);
}

export function getWorldMapNodeForMapId(mapId: string): WorldMapNodeDef | undefined {
  for (const node of nodeMap.values()) {
    if (node.targetMapId === mapId) return node;
    if (node.linkedMapIds?.includes(mapId)) return node;
  }
  return undefined;
}

export function registerSignpostBinding(
  packId: string,
  binding: Omit<SignpostBindingDef, 'packId'>,
): void {
  signpostMap.set(makePropKey(binding.mapId, binding.propId), { ...binding, packId });
}

export function getSignpostBinding(mapId: string, propId: string): SignpostBindingDef | undefined {
  return signpostMap.get(makePropKey(mapId, propId));
}

export function getAllSignpostBindings(): SignpostBindingDef[] {
  return Array.from(signpostMap.values());
}

export function registerPortalOverride(
  packId: string,
  override: Omit<PortalOverrideDef, 'packId'>,
): void {
  portalOverrideMap.set(makePropKey(override.mapId, override.propId), { ...override, packId });
}

export function getPortalOverride(mapId: string, propId: string): PortalOverrideDef | undefined {
  return portalOverrideMap.get(makePropKey(mapId, propId));
}

export function getAllPortalOverrides(): PortalOverrideDef[] {
  return Array.from(portalOverrideMap.values());
}

export function registerRoadVignette(
  packId: string,
  vignette: Omit<RoadVignetteDef, 'packId'>,
): void {
  vignetteMap.set(vignette.id, { ...vignette, packId });
}

export function getAllRoadVignettes(): RoadVignetteDef[] {
  return Array.from(vignetteMap.values());
}

/**
 * Picks the first unseen roadside vignette matching an inter-region travel route.
 * Prefers route-specific vignettes (e.g. coastal-bound) before generic road vignettes.
 */
export function selectMatchingRoadVignette(
  fromNodeId: string | null,
  toNodeId: string,
  seenVignettes: readonly string[],
): RoadVignetteDef | null {
  if (fromNodeId && fromNodeId === toNodeId) return null;
  const seenSet = new Set(seenVignettes);
  const all = Array.from(vignetteMap.values()).filter((v) => !seenSet.has(v.id));

  // Route-specific vignettes first
  for (const v of all) {
    if (!v.routeNodeIds || v.routeNodeIds.length === 0) continue;
    if (
      v.routeNodeIds.includes(toNodeId) ||
      (fromNodeId !== null && v.routeNodeIds.includes(fromNodeId))
    ) {
      return v;
    }
  }
  // Generic inter-region vignettes next
  for (const v of all) {
    if (!v.routeNodeIds || v.routeNodeIds.length === 0) {
      return v;
    }
  }
  return null;
}

/**
 * Save-safe v2-v6 -> v7 hydrator for `packs['pack-world-map-signposts']`.
 * Preserves existing discovered nodes/vignettes and auto-seeds visited Vault I / Shadow Cellar
 * landmarks for players migrating from earlier saves.
 */
export function hydrateWorldMapSaveState(opts: {
  savedPackSlice: Record<string, unknown> | undefined;
  facts?: Record<string, unknown>;
  defeatedSpawns?: Record<string, boolean>;
  currentMapId?: string;
  allPacks?: Record<string, Record<string, unknown>>;
}): WorldMapPackSaveState {
  const defaults = createDefaultWorldMapSaveState();
  const raw = opts.savedPackSlice ?? {};

  const discovered = new Set<string>(defaults.discoveredNodes);
  if (Array.isArray(raw.discoveredNodes)) {
    for (const id of raw.discoveredNodes) {
      if (typeof id === 'string') discovered.add(id);
    }
  }
  for (const node of nodeMap.values()) {
    if (node.discoveredByDefault) discovered.add(node.id);
  }

  const facts = opts.facts ?? {};
  const defeated = opts.defeatedSpawns ?? {};
  const currentMap = opts.currentMapId ?? 'alderbrook';
  const vault1Pack = opts.allPacks?.['pack-region1-vault1'] ?? {};
  const shadowPack = opts.allPacks?.['pack-shadow-cellar-shinobi'] ?? {};

  const visitedVault1 =
    currentMap === 'old_mill_woods' ||
    currentMap === 'vault1_cistern' ||
    Boolean(vault1Pack.bossDefeated) ||
    Boolean(vault1Pack.twistWitnessed) ||
    vault1Pack.waterLevel === 'low' ||
    (Array.isArray(vault1Pack.braziersLit) && vault1Pack.braziersLit.length > 0) ||
    Object.keys(facts).some((k) => k.startsWith('vault1.') && Boolean(facts[k])) ||
    Object.keys(defeated).some(
      (k) =>
        defeated[k] &&
        (k.startsWith('old_mill_woods:') ||
          k.startsWith('vault1_cistern:') ||
          k.includes('woods_') ||
          k.includes('vault1_')),
    );
  if (visitedVault1) {
    discovered.add('node_old_mill_woods');
  }

  const visitedQuay =
    currentMap === 'saltwood_quay_alley' ||
    currentMap === 'shadow_cellar' ||
    Boolean(shadowPack.lesson1Done) ||
    Boolean(shadowPack.trialCleared) ||
    Boolean(shadowPack.alleyGrateOpen) ||
    (Array.isArray(shadowPack.snuffedLanternIds) && shadowPack.snuffedLanternIds.length > 0) ||
    Object.keys(facts).some((k) => k.startsWith('shadow_cellar.') && Boolean(facts[k])) ||
    Object.keys(defeated).some(
      (k) =>
        defeated[k] &&
        (k.startsWith('saltwood_quay_alley:') ||
          k.startsWith('shadow_cellar:') ||
          k.includes('quay_') ||
          k.includes('cellar_')),
    );
  if (visitedQuay) {
    discovered.add('node_saltwood_quay');
  }

  const currentNode = getWorldMapNodeForMapId(currentMap);
  if (currentNode && !currentNode.lockedStub) {
    discovered.add(currentNode.id);
  }

  const seenVignettes = Array.isArray(raw.seenVignettes)
    ? Array.from(new Set(raw.seenVignettes.filter((x): x is string => typeof x === 'string')))
    : [];

  const lastVisitedNode =
    typeof raw.lastVisitedNode === 'string' && raw.lastVisitedNode.length > 0
      ? raw.lastVisitedNode
      : (currentNode?.id ?? defaults.lastVisitedNode);

  return {
    discoveredNodes: Array.from(discovered),
    seenVignettes,
    lastVisitedNode,
    harborDiscovered: Boolean(raw.harborDiscovered),
    harborDyeDiscount: Boolean(raw.harborDyeDiscount),
  };
}

export { WORLD_MAP_PACK_ID };
