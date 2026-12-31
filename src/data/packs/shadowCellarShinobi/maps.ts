import type { GroundTileType, MapDefinition } from '@/types/game';
import { SHADOW_CELLAR_PACK_ID } from './track';

function makeGrid(w: number, h: number, fillTile: GroundTileType): GroundTileType[][] {
  return Array.from({ length: h }, () => Array.from({ length: w }, () => fillTile));
}

function paintRect(
  grid: GroundTileType[][],
  x0: number,
  y0: number,
  w: number,
  h: number,
  t: GroundTileType,
): void {
  const H = grid.length;
  const W = grid[0]?.length ?? 0;
  for (let y = Math.max(0, y0); y < Math.min(H, y0 + h); y++) {
    for (let x = Math.max(0, x0); x < Math.min(W, x0 + w); x++) {
      grid[y]![x] = t;
    }
  }
}

// =============================================================================
// MAP 1: SALTWOOD QUAY — BACK ALLEY (32x22, Teal Sea-Mist Night)
// =============================================================================
function buildSaltwoodQuayGround(): GroundTileType[][] {
  const grid = makeGrid(32, 22, 'wet_cobble');
  // North warehouse backs & side alley walls
  paintRect(grid, 0, 0, 32, 3, 'int_wall');
  paintRect(grid, 0, 3, 1, 15, 'int_wall');
  paintRect(grid, 31, 3, 1, 15, 'int_wall');
  // Warehouse dividing spurs carving out shadow alcoves & shortcut recess
  paintRect(grid, 1, 3, 5, 5, 'int_wall');
  paintRect(grid, 13, 3, 10, 5, 'int_wall');
  // Weathered timber pier edge along southern quay
  paintRect(grid, 1, 15, 30, 3, 'dock_plank');
  // Dark animated harbor water lapping below the pier
  paintRect(grid, 0, 18, 32, 4, 'deep_sea_water');
  // Stone steps at hidden NE cellar bulkhead
  paintRect(grid, 25, 3, 5, 4, 'stone_plaza');
  // Quiet SW fence alcove stone pad
  paintRect(grid, 2, 13, 7, 3, 'stone_floor');
  return grid;
}

export const SALTWOOD_QUAY_ALLEY_MAP: MapDefinition = {
  id: 'saltwood_quay_alley',
  name: 'Saltwood Quay — Back Alley',
  subtitle: 'Rain-Damp Piers & Under-Dock Shadow Alcoves',
  region: 'Region II — Saltwood Coast',
  isSafeZone: false,
  isInterior: false,
  width: 32,
  height: 22,
  lightingPreset: 'coastal_night',
  spawnPoints: {
    west_harbor_arch: { tileX: 3, tileY: 11, facing: 'right' },
    from_cellar: { tileX: 27, tileY: 6, facing: 'down' },
    from_grate: { tileX: 9, tileY: 6, facing: 'down' },
  },
  ground: buildSaltwoodQuayGround(),
  buildings: [],
  props: [
    // Locked West Harbor Arch Stub (reserved portal hook for future pack-region2-saltwood-coast)
    {
      id: 'quay_harbor_arch',
      kind: 'harbor_arch_stub',
      tileX: 2,
      tileY: 9,
      solid: true,
      examineTitle: 'Saltwood Harbor Gate',
      examineText: 'Iron tide-gate barred from the harbor road. The coastal route opens in Region II.',
    },
    // Dedicated Crossroads Signpost (strictly separate from quay_harbor_arch so [E] never conflicts!)
    {
      id: 'quay_dock_signpost',
      kind: 'signpost',
      tileX: 6,
      tileY: 9,
      solid: true,
      examineTitle: 'Quay Crossroads Post',
      examineText: 'Weathered harbor mileage boards pointing inland toward Alderbrook Valley.',
    },
    // Visual breadcrumb trail (wet bootprints & dockside shadow crates)
    { id: 'quay_prints_1', kind: 'muddy_prints', tileX: 7, tileY: 11 },
    { id: 'quay_prints_2', kind: 'muddy_prints', tileX: 14, tileY: 11 },
    { id: 'quay_prints_3', kind: 'muddy_prints', tileX: 25, tileY: 8 },
    {
      id: 'quay_scarf_crate',
      kind: 'crate',
      tileX: 11,
      tileY: 10,
      solid: true,
      examineTitle: 'Snagged Scarf Thread',
      examineText: 'A torn thread of crimson shinobi cloth hangs on a nail pointing northeast.',
    },
    { id: 'quay_crate_2', kind: 'crate', tileX: 11, tileY: 11, solid: true },
    { id: 'quay_crate_3', kind: 'crate', tileX: 21, tileY: 12, solid: true },
    { id: 'quay_crate_4', kind: 'crate', tileX: 22, tileY: 12, solid: true },
    { id: 'quay_barrel_1', kind: 'barrel', tileX: 3, tileY: 14, solid: true },
    { id: 'quay_barrel_2', kind: 'barrel', tileX: 7, tileY: 14, solid: true },
    // Swaying timber mooring posts along harbor edge
    { id: 'quay_mooring_1', kind: 'mooring_post', tileX: 10, tileY: 17, solid: true },
    { id: 'quay_mooring_2', kind: 'mooring_post', tileX: 18, tileY: 17, solid: true },
    { id: 'quay_mooring_3', kind: 'mooring_post', tileX: 26, tileY: 17, solid: true },
    // Map-prefixed snuffable hanging lantern illuminating the pier crossing!
    {
      id: 'quay_lantern_1',
      kind: 'hanging_lantern',
      tileX: 18,
      tileY: 9,
      lightId: 'quay_L1',
      lightRadius: 58,
      lanternSnuffable: true,
      lanternPackId: SHADOW_CELLAR_PACK_ID,
      examineTitle: 'Quay Hanging Lantern',
    },
    // Dim non-snuffable bracket candle beside Brack's stall so his silhouette reads cleanly
    {
      id: 'quay_brack_lantern',
      kind: 'lantern',
      tileX: 4,
      tileY: 14,
      lightRadius: 36,
    },
    // Lockable North Alley Shortcut Grate (unlatched from inside Shadow Cellar!)
    {
      id: 'quay_shortcut_grate',
      kind: 'alley_grate',
      tileX: 9,
      tileY: 4,
      solid: true,
      grateFlag: 'shadow_alley_grate_open',
      examineTitle: 'Under-Dock Shortcut Grate',
      examineText: 'Heavy iron bars latched from inside the cellar drainage tunnel.',
      portalOnInteract: {
        targetMapId: 'shadow_cellar',
        targetSpawnId: 'grate_shortcut',
        actionHint: 'Enter',
        requiredFlag: 'shadow_alley_grate_open',
        lockedText: 'Latched from the cellar side.',
      },
    },
    // Hidden NE Cellar Bulkhead Entrance (scratched crescent blade mark)
    {
      id: 'quay_cellar_bulkhead',
      kind: 'tunnel_grille',
      tileX: 27,
      tileY: 4,
      solid: true,
      examineTitle: 'The Shadow Cellar',
      examineText: 'A crescent blade mark is scratched into the timber bulkhead. Candle smoke drifts below.',
      portalOnInteract: {
        targetMapId: 'shadow_cellar',
        targetSpawnId: 'entry_steps',
        actionHint: 'Enter',
      },
    },
  ],
  npcs: [
    { npcId: 'npc_brack', tileX: 5, tileY: 15, facing: 'right' },
  ],
  enemies: [
    {
      spawnId: 'quay_lookout_1',
      enemyId: 'enemy_cellar_watch',
      tileX: 18,
      tileY: 11,
      facing: 'left',
      patrolWaypoints: [
        { tileX: 17, tileY: 11, waitMs: 1600, scanFacing: 'down' },
        { tileX: 24, tileY: 11, waitMs: 1500, scanFacing: 'up' },
        { tileX: 24, tileY: 14, waitMs: 1600, scanFacing: 'left' },
        { tileX: 16, tileY: 14, waitMs: 1500, scanFacing: 'up' },
      ],
    },
  ],
  wildlife: [],
  portals: [],
};

// =============================================================================
// MAP 2: THE SHADOW CELLAR (36x28, Candlelit Undercroft Multi-Route Sandbox)
// =============================================================================
function buildShadowCellarGround(): GroundTileType[][] {
  const grid = makeGrid(36, 28, 'stone_floor');
  // Outer perimeter stone walls
  paintRect(grid, 0, 0, 36, 2, 'int_wall');
  paintRect(grid, 0, 26, 36, 2, 'int_wall');
  paintRect(grid, 0, 2, 2, 24, 'int_wall');
  paintRect(grid, 34, 2, 2, 24, 'int_wall');

  // West Mentor Alcove & Training Room (x=2..11, y=12..25)
  paintRect(grid, 3, 15, 7, 6, 'wood_floor');
  paintRect(grid, 4, 17, 4, 3, 'rug');
  // Separating wall between Mentor Alcove and Central Undercroft (2 doorways: mid y=15..16 & south y=22..23)
  paintRect(grid, 12, 11, 1, 4, 'int_wall');
  paintRect(grid, 12, 17, 1, 5, 'int_wall');
  paintRect(grid, 12, 24, 1, 2, 'int_wall');
  // Separating wall north of Mentor Alcove (doorway up to shortcut/catwalk at x=6..8)
  paintRect(grid, 2, 11, 4, 1, 'int_wall');
  paintRect(grid, 9, 11, 3, 1, 'int_wall');

  // Upper Catwalk Loop & Hidden Grate Alcove (y=2..9)
  paintRect(grid, 9, 5, 14, 3, 'catwalk_wood');
  // Partition framing the hidden Shadow-Strap chest alcove at x=14..18, y=2..4
  paintRect(grid, 12, 2, 2, 3, 'int_wall');
  paintRect(grid, 19, 2, 2, 3, 'int_wall');

  // South Flooded Drain Bypass Rim (dark wet cobble along y=22..25)
  paintRect(grid, 13, 22, 20, 3, 'wet_cobble');

  // NE Final Stealth-Duel Trial Pit (x=24..33, y=2..9)
  paintRect(grid, 24, 2, 10, 8, 'stone_plaza');
  // Trial pit walls with TWO flank entries: West catwalk gate (x=23, y=5..6) & SE arch (x=29..31, y=10)
  paintRect(grid, 23, 2, 1, 3, 'int_wall');
  paintRect(grid, 23, 7, 1, 4, 'int_wall');
  paintRect(grid, 24, 10, 5, 1, 'int_wall');
  paintRect(grid, 32, 10, 2, 1, 'int_wall');

  return grid;
}

export const SHADOW_CELLAR_MAP: MapDefinition = {
  id: 'shadow_cellar',
  name: 'The Shadow Cellar',
  subtitle: 'Candlelit Undercroft & Shinobi Training Pit',
  region: 'Region II — Saltwood Coast',
  isSafeZone: false,
  // Keep isInterior: false (like vault1_cistern) so WorldScene's follow-camera tracks across 36x28 cleanly!
  isInterior: false,
  width: 36,
  height: 28,
  lightingPreset: 'cellar_undercroft',
  spawnPoints: {
    entry_steps: { tileX: 5, tileY: 23, facing: 'up' },
    grate_shortcut: { tileX: 5, tileY: 5, facing: 'down' },
  },
  ground: buildShadowCellarGround(),
  buildings: [],
  props: [
    // SW Return Steps back up to Saltwood Quay Alley
    {
      id: 'cellar_exit_steps',
      kind: 'tunnel_grille',
      tileX: 5,
      tileY: 25,
      solid: true,
      examineTitle: 'Steps to Saltwood Quay',
      examineText: 'Damp stone steps climbing back to the sea-mist alley.',
      portalOnInteract: {
        targetMapId: 'saltwood_quay_alley',
        targetSpawnId: 'from_cellar',
        actionHint: 'Exit',
      },
    },
    // NW Shortcut Grate (unlatches shadow_alley_grate_open from inside!)
    {
      id: 'cellar_shortcut_grate',
      kind: 'alley_grate',
      tileX: 5,
      tileY: 3,
      solid: true,
      grateFlag: 'shadow_alley_grate_open',
      gratePackId: SHADOW_CELLAR_PACK_ID,
      gratePackKey: 'alleyGrateOpen',
      examineTitle: 'Drainage Grate Latch',
      examineText: 'Unlatched shortcut straight back to Saltwood Quay.',
      portalOnInteract: {
        targetMapId: 'saltwood_quay_alley',
        targetSpawnId: 'from_grate',
        actionHint: 'Exit',
        requiredFlag: 'shadow_alley_grate_open',
      },
    },
    // Quiet Mentor Alcove: Hearth Brazier, Practice Training Dummy & Harmless Relightable Practice Lantern!
    {
      id: 'cellar_alcove_hearth',
      kind: 'hearth_fire',
      tileX: 4,
      tileY: 20,
      solid: true,
      lightRadius: 42,
    },
    {
      id: 'cellar_training_dummy',
      kind: 'training_dummy',
      tileX: 9,
      tileY: 17,
      solid: true,
      examineTitle: 'Shinobi Training Post',
      examineText: 'Strike from behind while crouched [C] to practice BACKSTAB timing.',
    },
    {
      id: 'cellar_practice_lantern',
      kind: 'hanging_lantern',
      tileX: 10,
      tileY: 14,
      lightId: 'cellar_practice_L0',
      lightRadius: 44,
      lanternSnuffable: true,
      // Omit lanternPackId so practice lantern always starts lit for harmless Snuff Kunai drills!
      examineTitle: 'Practice Lantern',
    },
    // Central Undercroft Shadow Cover Crates & Barrels
    { id: 'cellar_crate_1', kind: 'crate', tileX: 16, tileY: 15, solid: true },
    { id: 'cellar_crate_2', kind: 'crate', tileX: 16, tileY: 16, solid: true },
    { id: 'cellar_crate_3', kind: 'crate', tileX: 23, tileY: 18, solid: true },
    { id: 'cellar_crate_4', kind: 'crate', tileX: 24, tileY: 18, solid: true },
    { id: 'cellar_crate_5', kind: 'crate', tileX: 29, tileY: 14, solid: true },
    { id: 'cellar_crate_6', kind: 'crate', tileX: 20, tileY: 21, solid: true },
    { id: 'cellar_barrel_1', kind: 'barrel', tileX: 15, tileY: 24, solid: true },
    // Trial Arena cover crates for shadow flanking
    { id: 'cellar_pit_crate_1', kind: 'crate', tileX: 26, tileY: 7, solid: true },
    { id: 'cellar_pit_crate_2', kind: 'crate', tileX: 31, tileY: 4, solid: true },
    // Map-prefixed Snuffable Hanging Lanterns (cellar_L2..cellar_L5 floor + cellar_L6/L7 trial pit)
    {
      id: 'cellar_lantern_2',
      kind: 'hanging_lantern',
      tileX: 15,
      tileY: 13,
      lightId: 'cellar_L2',
      lightRadius: 54,
      lanternSnuffable: true,
      lanternPackId: SHADOW_CELLAR_PACK_ID,
      examineTitle: 'Cellar Lantern',
    },
    {
      id: 'cellar_lantern_3',
      kind: 'hanging_lantern',
      tileX: 19,
      tileY: 19,
      lightId: 'cellar_L3',
      lightRadius: 54,
      lanternSnuffable: true,
      lanternPackId: SHADOW_CELLAR_PACK_ID,
      examineTitle: 'Cellar Lantern',
    },
    {
      id: 'cellar_lantern_4',
      kind: 'hanging_lantern',
      tileX: 21,
      tileY: 8,
      lightId: 'cellar_L4',
      lightRadius: 52,
      lanternSnuffable: true,
      lanternPackId: SHADOW_CELLAR_PACK_ID,
      examineTitle: 'Catwalk Lantern',
    },
    {
      id: 'cellar_lantern_5',
      kind: 'hanging_lantern',
      tileX: 28,
      tileY: 16,
      lightId: 'cellar_L5',
      lightRadius: 56,
      lanternSnuffable: true,
      lanternPackId: SHADOW_CELLAR_PACK_ID,
      examineTitle: 'Vault Lantern',
    },
    {
      id: 'cellar_lantern_6',
      kind: 'hanging_lantern',
      tileX: 25,
      tileY: 3,
      lightId: 'cellar_L6',
      lightRadius: 52,
      lanternSnuffable: true,
      lanternPackId: SHADOW_CELLAR_PACK_ID,
      examineTitle: 'Pit Corner Lantern',
    },
    {
      id: 'cellar_lantern_7',
      kind: 'hanging_lantern',
      tileX: 32,
      tileY: 8,
      lightId: 'cellar_L7',
      lightRadius: 52,
      lanternSnuffable: true,
      lanternPackId: SHADOW_CELLAR_PACK_ID,
      examineTitle: 'Pit Corner Lantern',
    },
  ],
  chests: [
    // Hidden Grate Alcove Chest (Earned Shinobi Gear #2: Shadow-Strap Shinobi Wrap)
    {
      id: 'chest_shadow_wrap',
      tileX: 16,
      tileY: 3,
      gold: 25,
      items: [{ itemId: 'arm_shadow_garb', qty: 1 }],
      examineText: 'Folded neatly beneath oilcloth: a Shadow-Strap Shinobi Wrap and 25 gold.',
    },
  ],
  npcs: [
    { npcId: 'npc_kestrel', tileX: 5, tileY: 16, facing: 'right' },
  ],
  enemies: [
    {
      spawnId: 'cellar_watch_1',
      enemyId: 'enemy_cellar_watch',
      tileX: 14,
      tileY: 14,
      facing: 'right',
      patrolWaypoints: [
        { tileX: 14, tileY: 14, waitMs: 1600, scanFacing: 'down' },
        { tileX: 19, tileY: 14, waitMs: 1600, scanFacing: 'down' },
        { tileX: 19, tileY: 20, waitMs: 1700, scanFacing: 'left' },
        { tileX: 15, tileY: 20, waitMs: 1500, scanFacing: 'up' },
      ],
    },
    {
      spawnId: 'cellar_watch_2',
      enemyId: 'enemy_cellar_watch',
      tileX: 25,
      tileY: 13,
      facing: 'right',
      patrolWaypoints: [
        { tileX: 25, tileY: 13, waitMs: 1600, scanFacing: 'down' },
        { tileX: 31, tileY: 13, waitMs: 1600, scanFacing: 'up' },
        { tileX: 31, tileY: 21, waitMs: 1700, scanFacing: 'left' },
        { tileX: 25, tileY: 21, waitMs: 1500, scanFacing: 'up' },
      ],
    },
    {
      spawnId: 'cellar_watch_3',
      enemyId: 'enemy_cellar_watch',
      tileX: 22,
      tileY: 9,
      facing: 'left',
      patrolWaypoints: [
        { tileX: 15, tileY: 9, waitMs: 1700, scanFacing: 'up' },
        { tileX: 22, tileY: 9, waitMs: 1700, scanFacing: 'down' },
      ],
    },
    {
      spawnId: 'boss_cellar_captain',
      enemyId: 'enemy_cellar_captain',
      tileX: 28,
      tileY: 5,
      facing: 'left',
      patrolWaypoints: [
        { tileX: 28, tileY: 5, waitMs: 1600, scanFacing: 'down' },
        { tileX: 30, tileY: 5, waitMs: 1500, scanFacing: 'left' },
        { tileX: 28, tileY: 7, waitMs: 1600, scanFacing: 'right' },
      ],
    },
  ],
  wildlife: [],
  portals: [],
};
