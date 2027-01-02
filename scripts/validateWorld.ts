import { MAP_REGISTRY } from '@/data/registries';
import { evaluateWhen } from '@/systems/narrative';
import type { FactBlackboard, FactPredicate } from '@/systems/narrative/types';
import { getAllSceneSequences } from '@/systems/sceneDirector';
import type { GroundTileType, MapDefinition } from '@/types/game';

const PRESENCE_TIME_PHASES = ['afternoon', 'golden_hour', 'dusk', 'night'] as const;
const PRESENCE_PROLOGUE_STAGES = [
  'dusk_arrival',
  'night_pursuit',
  'dawn_wakeup',
  'complete',
] as const;
const PRESENCE_TWIST_STATES = [false, true] as const;

function matchesSpawnPredicates(
  entry: { when?: FactPredicate[]; whenAny?: FactPredicate[][] },
  facts: FactBlackboard,
): boolean {
  if (entry.when && !evaluateWhen(entry.when, facts)) return false;
  if (entry.whenAny && !entry.whenAny.some((group) => evaluateWhen(group, facts))) {
    return false;
  }
  return true;
}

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
  presenceStatesChecked: number;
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

    const checkWaypointPath = (
      labelPrefix: string,
      anchorX: number,
      anchorY: number,
      waypoints: Array<{ x: number; y: number }> | undefined,
    ) => {
      if (!waypoints || waypoints.length === 0) return;
      const checkedTiles = new Set<string>();
      const checkUnique = (label: string, tx: number, ty: number) => {
        const key = `${tx},${ty}`;
        if (checkedTiles.has(key)) return;
        checkedTiles.add(key);
        checkPoint('npc', label, tx, ty);
      };
      const checkSegment = (label: string, x0: number, y0: number, x1: number, y1: number) => {
        // Matches NpcSystem cardinal X-then-Y stroll stepping
        const stepX = Math.sign(x1 - x0);
        for (let x = x0; x !== x1; x += stepX) {
          checkUnique(label, x, y0);
        }
        const stepY = Math.sign(y1 - y0);
        for (let y = y0; y !== y1; y += stepY) {
          checkUnique(label, x1, y);
        }
        checkUnique(label, x1, y1);
      };

      waypoints.forEach((wp, idx) => {
        checkUnique(`${labelPrefix}.wp[${idx}]`, wp.x, wp.y);
      });
      checkSegment(`${labelPrefix}.path(anchor->0)`, anchorX, anchorY, waypoints[0]!.x, waypoints[0]!.y);
      for (let i = 0; i < waypoints.length; i++) {
        const cur = waypoints[i]!;
        const next = waypoints[(i + 1) % waypoints.length]!;
        checkSegment(`${labelPrefix}.path(${i}->${(i + 1) % waypoints.length})`, cur.x, cur.y, next.x, next.y);
      }
    };

    for (const [spawnId, sp] of Object.entries(map.spawnPoints)) {
      checkPoint('spawn', spawnId, sp.tileX, sp.tileY);
    }
    for (const npc of map.npcs) {
      checkPoint('npc', npc.npcId, npc.tileX, npc.tileY);
      if (npc.timeAnchors?.day) {
        checkPoint('npc', `${npc.npcId}@day`, npc.timeAnchors.day.x, npc.timeAnchors.day.y);
        checkWaypointPath(
          `${npc.npcId}@day`,
          npc.timeAnchors.day.x,
          npc.timeAnchors.day.y,
          npc.timeAnchors.day.waypoints,
        );
      }
      if (npc.timeAnchors?.dusk) {
        checkPoint('npc', `${npc.npcId}@dusk`, npc.timeAnchors.dusk.x, npc.timeAnchors.dusk.y);
        checkWaypointPath(
          `${npc.npcId}@dusk`,
          npc.timeAnchors.dusk.x,
          npc.timeAnchors.dusk.y,
          npc.timeAnchors.dusk.waypoints,
        );
      }
      checkWaypointPath(npc.npcId, npc.tileX, npc.tileY, npc.waypoints);
      for (const pt of npc.patrolPoints ?? []) {
        checkPoint('npc', `${npc.npcId}.patrol`, pt.tileX, pt.tileY);
      }
    }
    for (const w of map.wildlife) {
      if (w.kind !== 'cat') continue;
      const catLabel = `wildlife(${w.name ?? 'cat'})`;
      checkPoint('npc', catLabel, w.tileX, w.tileY);
      if (w.waypoints && w.waypoints.length > 0) {
        checkWaypointPath(
          catLabel,
          w.tileX,
          w.tileY,
          w.waypoints.map((wp) => ({ x: wp.tileX, y: wp.tileY })),
        );
      }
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

  // Validate SceneDirector actor spawns & waypoint movement paths against map walkability
  for (const seq of getAllSceneSequences()) {
    const actorState = new Map<string, { mapId: string; x: number; y: number }>();
    let activeMapId: string | undefined;

    for (const step of seq.steps) {
      if (step.type === 'transitionMap') {
        activeMapId = step.mapId;
      } else if (step.type === 'awaitTrigger' && step.onMapId) {
        activeMapId = step.onMapId;
      } else if (step.type === 'spawnActor') {
        const mapId = step.mapId ?? activeMapId;
        if (!mapId) continue;
        const map = maps[mapId];
        if (!map) {
          errors.push(`[SCENE_ACTOR_MAP] Scene "${seq.id}" actor "${step.actorId}" references unknown map "${mapId}".`);
          continue;
        }
        actorState.set(step.actorId, { mapId, x: step.tileX, y: step.tileY });
        const checkSceneTile = (label: string, tx: number, ty: number) => {
          entitiesChecked += 1;
          if (!isInBounds(map, tx, ty)) {
            errors.push(`[OUT_OF_BOUNDS] Scene "${seq.id}" ${label} at (${tx},${ty}) on "${mapId}" is out of bounds.`);
            return;
          }
          const tile = tileAt(map, tx, ty);
          if (tile && IMPASSABLE_TILES.has(tile)) {
            errors.push(`[IMPASSABLE_TILE] Scene "${seq.id}" ${label} at (${tx},${ty}) on "${mapId}" sits on impassable tile "${tile}".`);
          }
          for (const pr of map.props) {
            if (pr.solid && pr.tileX === tx && pr.tileY === ty) {
              errors.push(`[PROP_COLLISION] Scene "${seq.id}" ${label} at (${tx},${ty}) on "${mapId}" overlaps solid prop "${pr.id}".`);
            }
          }
          for (const b of map.buildings) {
            if (tx >= b.tileX && tx < b.tileX + b.tileW && ty >= b.tileY && ty < b.tileY + b.tileH) {
              errors.push(`[BUILDING_OVERLAP] Scene "${seq.id}" ${label} at (${tx},${ty}) on "${mapId}" sits inside building "${b.id}".`);
            }
          }
        };
        checkSceneTile(`actor "${step.actorId}" spawn`, step.tileX, step.tileY);
      } else if (step.type === 'moveActor') {
        const st = actorState.get(step.actorId);
        if (!st) continue;
        const map = maps[st.mapId];
        if (!map) continue;
        let curX = st.x;
        let curY = st.y;
        const checkSegTile = (tx: number, ty: number) => {
          entitiesChecked += 1;
          if (!isInBounds(map, tx, ty)) {
            errors.push(`[OUT_OF_BOUNDS] Scene "${seq.id}" actor "${step.actorId}" path (${tx},${ty}) on "${st.mapId}" is out of bounds.`);
            return;
          }
          const tile = tileAt(map, tx, ty);
          if (tile && IMPASSABLE_TILES.has(tile)) {
            errors.push(`[IMPASSABLE_TILE] Scene "${seq.id}" actor "${step.actorId}" path (${tx},${ty}) on "${st.mapId}" clips impassable tile "${tile}".`);
          }
          for (const pr of map.props) {
            if (pr.solid && pr.tileX === tx && pr.tileY === ty) {
              errors.push(`[PROP_COLLISION] Scene "${seq.id}" actor "${step.actorId}" path (${tx},${ty}) on "${st.mapId}" clips solid prop "${pr.id}".`);
            }
          }
          for (const b of map.buildings) {
            if (tx >= b.tileX && tx < b.tileX + b.tileW && ty >= b.tileY && ty < b.tileY + b.tileH) {
              errors.push(`[BUILDING_OVERLAP] Scene "${seq.id}" actor "${step.actorId}" path (${tx},${ty}) on "${st.mapId}" clips building "${b.id}".`);
            }
          }
        };
        for (const wp of step.waypoints) {
          const stepsCount = Math.max(Math.abs(wp.tileX - curX), Math.abs(wp.tileY - curY));
          for (let s = 1; s <= stepsCount; s++) {
            const tx = Math.round(curX + ((wp.tileX - curX) * s) / stepsCount);
            const ty = Math.round(curY + ((wp.tileY - curY) * s) / stepsCount);
            checkSegTile(tx, ty);
          }
          curX = wp.tileX;
          curY = wp.tileY;
        }
        st.x = curX;
        st.y = curY;
      } else if (step.type === 'despawnActor') {
        actorState.delete(step.actorId);
      }
    }
  }

  // Enforce single-location continuity across all maps over the 32-state world matrix
  let presenceStatesChecked = 0;
  const allMaps = Object.values(maps);
  for (const timePhase of PRESENCE_TIME_PHASES) {
    for (const prologueStage of PRESENCE_PROLOGUE_STAGES) {
      for (const twistWitnessed of PRESENCE_TWIST_STATES) {
        presenceStatesChecked += 1;
        const facts: FactBlackboard = {
          'core.timePhase': timePhase,
          'prologue.stage': prologueStage,
          'vault1.twistWitnessed': twistWitnessed,
        };
        const stateLabel = `(core.timePhase=${timePhase}, prologue.stage=${prologueStage}, vault1.twistWitnessed=${String(twistWitnessed)})`;
        const npcActiveMaps = new Map<string, Set<string>>();
        const namedWildlifeActiveMaps = new Map<string, Set<string>>();

        for (const map of allMaps) {
          for (const npc of map.npcs) {
            if (!matchesSpawnPredicates(npc, facts)) continue;
            let mapSet = npcActiveMaps.get(npc.npcId);
            if (!mapSet) {
              mapSet = new Set<string>();
              npcActiveMaps.set(npc.npcId, mapSet);
            }
            mapSet.add(map.id);
          }
          for (const w of map.wildlife) {
            if (!w.name) continue;
            if (!matchesSpawnPredicates(w, facts)) continue;
            let mapSet = namedWildlifeActiveMaps.get(w.name);
            if (!mapSet) {
              mapSet = new Set<string>();
              namedWildlifeActiveMaps.set(w.name, mapSet);
            }
            mapSet.add(map.id);
          }
        }

        for (const [npcId, mapSet] of npcActiveMaps) {
          if (mapSet.size >= 2) {
            errors.push(
              `[CLONED_NPC_PRESENCE] NPC "${npcId}" is active on multiple maps [${[...mapSet].sort().join(', ')}] in state ${stateLabel}.`,
            );
          }
        }
        for (const [wildlifeName, mapSet] of namedWildlifeActiveMaps) {
          if (mapSet.size >= 2) {
            errors.push(
              `[CLONED_NPC_PRESENCE] Named wildlife "${wildlifeName}" is active on multiple maps [${[...mapSet].sort().join(', ')}] in state ${stateLabel}.`,
            );
          }
        }
      }
    }
  }

  return {
    errors,
    warnings,
    mapsScanned: Object.keys(maps).length,
    entitiesChecked,
    portalsChecked,
    presenceStatesChecked,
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
  console.log(`Presence states:  ${res.presenceStatesChecked}`);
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
