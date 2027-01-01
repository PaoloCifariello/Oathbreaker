import { MAP_REGISTRY } from '@/data/registries';
import type { GroundTileType, MapDefinition } from '@/types/game';

const IMPASSABLE_TILES = new Set<GroundTileType>([
  'water',
  'deep_sea_water',
  'turquoise_sea',
  'cliff_rock',
  'int_wall',
]);

export interface WorldValidationResult {
  errors: string[];
  warnings: string[];
  mapsScanned: number;
  entitiesChecked: number;
  portalsChecked: number;
}

/**
 * Validates spatial integrity across all registered maps:
 * - No spawn point, NPC, enemy, or chest sits out of bounds or on an impassable tile.
 * - No spawn point, NPC, or enemy overlaps a solid prop tile, building footprint, or wide stone_arch lintel.
 * - Every map portal, building doorPortal, and prop portalOnInteract targets a valid mapId + spawnId.
 */
export function validateWorldSpatial(
  maps: Record<string, MapDefinition> = MAP_REGISTRY,
): WorldValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  let entitiesChecked = 0;
  let portalsChecked = 0;

  const isInBounds = (map: MapDefinition, tx: number, ty: number) =>
    tx >= 0 && tx < map.width && ty >= 0 && ty < map.height;

  const tileAt = (map: MapDefinition, tx: number, ty: number): GroundTileType | undefined =>
    map.ground[ty]?.[tx];

  for (const map of Object.values(maps)) {
    const ctx = `Map "${map.id}"`;

    // Verify grid dimensions match width x height
    if (map.ground.length !== map.height) {
      errors.push(
        `[GRID_HEIGHT] ${ctx}: ground has ${map.ground.length} rows, expected ${map.height}.`,
      );
    }
    for (let y = 0; y < map.ground.length; y++) {
      const row = map.ground[y]!;
      if (row.length !== map.width) {
        errors.push(`[GRID_WIDTH] ${ctx}: row ${y} has width ${row.length}, expected ${map.width}.`);
      }
    }

    const solidPropTiles = new Map<string, string>();
    const archProps: Array<{ id: string; tileX: number; tileY: number }> = [];
    for (const pr of map.props) {
      if (pr.solid) {
        solidPropTiles.set(`${pr.tileX},${pr.tileY}`, pr.id);
      }
      if (pr.kind === 'stone_arch') {
        archProps.push({ id: pr.id, tileX: pr.tileX, tileY: pr.tileY });
      }
    }

    const checkPoint = (
      kind: 'spawn' | 'npc' | 'enemy' | 'chest',
      label: string,
      tx: number,
      ty: number,
    ) => {
      entitiesChecked += 1;
      if (!isInBounds(map, tx, ty)) {
        errors.push(`[OUT_OF_BOUNDS] ${ctx} ${kind} "${label}" at (${tx},${ty}) is out of bounds.`);
        return;
      }
      const tile = tileAt(map, tx, ty);
      if (tile && IMPASSABLE_TILES.has(tile)) {
        errors.push(
          `[IMPASSABLE_TILE] ${ctx} ${kind} "${label}" at (${tx},${ty}) sits on impassable tile "${tile}".`,
        );
      }

      if (kind !== 'chest') {
        const blockingProp = solidPropTiles.get(`${tx},${ty}`);
        if (blockingProp) {
          errors.push(
            `[PROP_COLLISION] ${ctx} ${kind} "${label}" at (${tx},${ty}) overlaps solid prop "${blockingProp}".`,
          );
        }

        // Building footprint overlap
        for (const b of map.buildings) {
          if (tx >= b.tileX && tx < b.tileX + b.tileW && ty >= b.tileY && ty < b.tileY + b.tileH) {
            errors.push(
              `[BUILDING_OVERLAP] ${ctx} ${kind} "${label}" at (${tx},${ty}) sits inside building "${b.id}".`,
            );
          }
        }

        // Wide 52x40 stone_arch lintel clip check (depth py+12 obscures sprites standing in arch X±1, Y-1..Y)
        if (kind === 'npc' || kind === 'enemy') {
          for (const arch of archProps) {
            if (Math.abs(tx - arch.tileX) <= 1 && (ty === arch.tileY || ty === arch.tileY - 1)) {
              errors.push(
                `[ARCH_LINTEL_CLIP] ${ctx} ${kind} "${label}" at (${tx},${ty}) clips behind stone_arch "${arch.id}" at (${arch.tileX},${arch.tileY}).`,
              );
            }
          }
        }
      }
    };

    for (const [spawnId, sp] of Object.entries(map.spawnPoints)) {
      checkPoint('spawn', spawnId, sp.tileX, sp.tileY);
    }
    for (const npc of map.npcs) {
      checkPoint('npc', npc.npcId, npc.tileX, npc.tileY);
    }
    for (const enemy of map.enemies ?? []) {
      checkPoint('enemy', enemy.spawnId, enemy.tileX, enemy.tileY);
    }
    for (const chest of map.chests ?? []) {
      checkPoint('chest', chest.id, chest.tileX, chest.tileY);
    }

    const checkPortalDest = (label: string, targetMapId?: string, targetSpawnId?: string) => {
      if (!targetMapId) return;
      portalsChecked += 1;
      const dest = maps[targetMapId];
      if (!dest) {
        errors.push(
          `[BROKEN_PORTAL_MAP] ${ctx} ${label}: targetMapId "${targetMapId}" not found in MAP_REGISTRY.`,
        );
        return;
      }
      if (!targetSpawnId || !dest.spawnPoints[targetSpawnId]) {
        errors.push(
          `[BROKEN_PORTAL_SPAWN] ${ctx} ${label}: targetSpawnId "${targetSpawnId ?? ''}" not found on map "${targetMapId}".`,
        );
      }
    };

    for (const portal of map.portals) {
      checkPortalDest(`portal(${portal.id})`, portal.targetMapId, portal.targetSpawnId);
    }
    for (const b of map.buildings) {
      if (b.doorPortal) {
        checkPortalDest(
          `building(${b.id}).doorPortal`,
          b.doorPortal.targetMapId,
          b.doorPortal.targetSpawnId,
        );
      }
    }
    for (const pr of map.props) {
      if (pr.portalOnInteract) {
        checkPortalDest(
          `prop(${pr.id}).portalOnInteract`,
          pr.portalOnInteract.targetMapId,
          pr.portalOnInteract.targetSpawnId,
        );
      }
    }
  }

  return {
    errors,
    warnings,
    mapsScanned: Object.keys(maps).length,
    entitiesChecked,
    portalsChecked,
  };
}

// Run standalone when executed via scripts/runValidateWorld.mjs
if (process.env.OATH_VALIDATE_WORLD_STANDALONE === '1') {
  const res = validateWorldSpatial();
  console.log('============================================================');
  console.log('Oath & Vault — World Spatial Sanity Validator');
  console.log('============================================================');
  console.log(`Maps scanned:     ${res.mapsScanned}`);
  console.log(`Entities checked: ${res.entitiesChecked}`);
  console.log(`Portals checked:  ${res.portalsChecked}`);
  console.log(`Warnings:         ${res.warnings.length}`);
  console.log(`Errors:           ${res.errors.length}`);
  if (res.warnings.length > 0) {
    console.log('\nWarnings:');
    for (const w of res.warnings) console.log(`  ! ${w}`);
  }
  if (res.errors.length > 0) {
    console.error('\nErrors:');
    for (const e of res.errors) console.error(`  ✗ ${e}`);
    process.exit(1);
  }
  console.log('\n✓ All map spawns, entities, prop footprints, and portal links passed with 0 errors.');
}
