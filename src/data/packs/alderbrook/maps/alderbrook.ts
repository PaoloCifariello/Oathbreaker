import type { GroundTileType, MapDefinition } from '@/types/game';

const W = 48;
const H = 32;

function buildAlderbrookGround(): GroundTileType[][] {
  const grid: GroundTileType[][] = Array.from({ length: H }, () =>
    Array.from({ length: W }, () => 'grass' as GroundTileType),
  );

  const fill = (x0: number, y0: number, w: number, h: number, t: GroundTileType) => {
    for (let y = Math.max(0, y0); y < Math.min(H, y0 + h); y++) {
      for (let x = Math.max(0, x0); x < Math.min(W, x0 + w); x++) {
        grid[y]![x] = t;
      }
    }
  };

  // Organic meandering S-curve Alderbrook stream flowing from north hills through the bridge to the southeast valley
  const riverProfile: Array<[number, number]> = [
    [28, 3], [27, 4], [27, 3], [26, 3], [25, 3], [25, 3],
    [25, 3], [25, 3], [25, 3], [24, 3], [24, 3], [24, 4],
    [25, 3], [25, 3], [25, 3], [25, 3], [26, 3], [26, 4],
    [27, 4], [28, 3], [28, 4], [29, 3], [29, 3], [28, 4],
    [28, 3], [27, 4], [26, 4], [26, 3], [25, 4], [25, 4],
    [25, 4], [26, 4],
  ];
  for (let y = 0; y < H; y++) {
    const [rx, rw] = riverProfile[y] ?? [25, 3];
    fill(rx, y, rw, 1, 'water');
  }

  // Sunlit central limestone market plaza around the fountain (tapered corners so it reads organic, never boxy!)
  fill(12, 10, 10, 9, 'stone_plaza');
  grid[10]![12] = 'dirt';
  grid[10]![21] = 'dirt';
  grid[18]![12] = 'dirt';
  grid[18]![21] = 'dirt';
  grid[10]![13] = 'cobble';
  grid[18]![20] = 'cobble';

  // Main village cobble avenues: North (to Arch), South (entrance), East (to Bridge)
  fill(16, 2, 3, 29, 'cobble');
  fill(11, 13, 14, 3, 'cobble');

  // Scatter worn dirt & cobble transition shoulders along road edges to break straight ruler strips
  const dirtShoulders: Array<[number, number]> = [
    [15, 4], [19, 6], [15, 8], [19, 8],
    [15, 19], [19, 20], [15, 21], [19, 23], [15, 24], [19, 26], [15, 27], [19, 29],
    [12, 12], [22, 12], [23, 12], [11, 16], [22, 16], [23, 16], [24, 16],
    [29, 12], [33, 12], [36, 12], [30, 16], [35, 16], [40, 12], [42, 16],
  ];
  for (const [sx, sy] of dirtShoulders) {
    if (grid[sy]?.[sx] === 'grass') grid[sy]![sx] = 'dirt';
  }
  const cobbleSteppers: Array<[number, number]> = [
    [15, 6], [19, 21], [15, 23], [29, 14], [32, 14], [35, 13], [39, 14],
  ];
  for (const [cx, cy] of cobbleSteppers) {
    if (grid[cy]?.[cx] === 'grass' || grid[cy]?.[cx] === 'dirt') {
      grid[cy]![cx] = 'cobble';
    }
  }

  // Organic packed-dirt wear paths & patios leading cleanly up to every building doorway!
  fill(4, 9, 8, 3, 'dirt'); // Copper Kettle Inn patio & threshold
  fill(11, 10, 2, 3, 'dirt'); // Inn side path into square
  fill(19, 9, 5, 2, 'dirt'); // Sir Haldor's Watchtower threshold
  fill(5, 18, 8, 3, 'dirt'); // Bram's Smithy workyard & approach
  fill(10, 15, 3, 4, 'dirt'); // Smithy connecting path to square

  // Crafted wooden bridge spanning the brook toward Maple Lane & East Coastal Road
  fill(25, 13, 3, 3, 'bridge');
  // Winding dirt country lane on Maple Lane with gentle east meadow bend toward Saltwood Cliff Road
  fill(28, 13, 20, 3, 'dirt');
  fill(35, 14, 7, 2, 'dirt');
  fill(31, 10, 2, 4, 'dirt');
  fill(30, 10, 4, 2, 'dirt'); // Cottage garden doorstep apron

  // Lush meadow pockets (flowers & rustling tall grass + eastern woodland meadow)
  fill(2, 20, 7, 5, 'tall_grass');
  fill(10, 21, 5, 4, 'flowers');
  fill(20, 20, 4, 5, 'tall_grass');
  fill(32, 17, 6, 4, 'flowers');
  fill(32, 22, 6, 4, 'tall_grass');
  fill(35, 9, 3, 3, 'flowers');
  fill(2, 3, 3, 5, 'tall_grass');
  fill(20, 2, 4, 2, 'flowers');
  fill(38, 4, 8, 8, 'tall_grass');
  fill(39, 16, 7, 6, 'flowers');
  fill(38, 23, 8, 7, 'tall_grass');
  fill(3, 27, 11, 4, 'flowers');
  fill(20, 27, 4, 4, 'tall_grass');

  return grid;
}

export const ALDERBROOK_MAP: MapDefinition = {
  id: 'alderbrook',
  name: 'Alderbrook',
  subtitle: 'Sunlit Crossroads of the First Oath',
  region: 'Region I — Alderbrook Valley',
  isSafeZone: true,
  width: W,
  height: H,
  lightingPreset: 'golden_hour',
  spawnPoints: {
    south_gate: { tileX: 17, tileY: 23, facing: 'up' },
    north_arch: { tileX: 17, tileY: 4, facing: 'down' },
    east_road: { tileX: 44, tileY: 14, facing: 'left' },
    from_inn: { tileX: 8, tileY: 10, facing: 'down' },
    from_tower: { tileX: 21, tileY: 10, facing: 'down' },
    from_smithy: { tileX: 7, tileY: 19, facing: 'down' },
  },
  ground: buildAlderbrookGround(),
  buildings: [
    {
      id: 'copper_kettle_inn',
      kind: 'tavern',
      name: 'The Copper Kettle Inn',
      tileX: 5,
      tileY: 3,
      tileW: 7,
      tileH: 6,
      roofTone: 'terracotta',
      chimney: true,
      doorPortal: {
        targetMapId: 'alderbrook_inn_int',
        targetSpawnId: 'entry',
        blockedWhen: [{ fact: 'prologue.stage', op: 'eq', value: 'night_pursuit' }],
        blockedTextKey: 'prologue.night.stay_square',
      },
    },
    {
      id: 'haldor_tower',
      kind: 'tower',
      name: 'Sir Haldor\'s Watchtower',
      tileX: 19,
      tileY: 3,
      tileW: 5,
      tileH: 6,
      roofTone: 'slate',
      chimney: false,
      doorPortal: {
        targetMapId: 'alderbrook_tower_int',
        targetSpawnId: 'entry',
        requiredFlag: 'tower_unbarred',
        lockedText:
          'Sealed by crimson Watch wax. Speak with Rowan Hale by the steps to get inside.',
      },
    },
    {
      id: 'bram_smithy',
      kind: 'smithy',
      name: 'Ironfoot\'s Hearth & Anvil',
      tileX: 4,
      tileY: 13,
      tileW: 6,
      tileH: 5,
      roofTone: 'moss',
      chimney: true,
      doorPortal: {
        targetMapId: 'alderbrook_smithy_int',
        targetSpawnId: 'entry',
        closedDuringPhases: ['dusk', 'night'],
        closedTextKey: 'door.smithy.closed_evening',
      },
    },
    {
      id: 'maple_cottage',
      kind: 'cottage_forsale',
      name: 'Maple Lane Cottage',
      tileX: 29,
      tileY: 5,
      tileW: 6,
      tileH: 5,
      roofTone: 'terracotta',
      chimney: true,
      doorExamineText:
        'Locked and shuttered. Ask Mirella at The Copper Kettle about the cottage deed.',
    },
  ],
  props: [
    // Northern Trail Archway toward Alderbrook Hills & Vault I
    {
      id: 'north_stone_arch',
      kind: 'stone_arch',
      tileX: 16,
      tileY: 1,
      solid: false,
      examineTitle: 'Ancient Northern Archway',
      examineText:
        'The mossy keystone pulses warm beneath your hand—like iron left near a live furnace.',
      onExamineFlag: 'inspected_arch_keystone',
    },
    {
      id: 'north_trail_sign',
      kind: 'signpost',
      tileX: 15,
      tileY: 5,
      solid: true,
      examineTitle: 'Northern Trailhead Sign',
      examineText:
        'NORTH: Alderbrook Hills → Old Mill Woods → Vault I (The Sunken Cistern). Fresh chalk reads: "TREMOR AHEAD."',
    },
    {
      id: 'north_mud_trail_1',
      kind: 'muddy_prints',
      tileX: 17,
      tileY: 5,
      solid: false,
      examineTitle: 'Fresh Muddy Boot Prints',
      examineText:
        'Heavy clay-caked tracks matching the watchtower—striding briskly north through the Stone Arch.',
    },
    {
      id: 'north_mud_trail_2',
      kind: 'muddy_prints',
      tileX: 17,
      tileY: 3,
      solid: false,
    },
    // Larger Crafted Central Fountain
    {
      id: 'square_fountain',
      kind: 'fountain',
      tileX: 16,
      tileY: 13,
      solid: true,
      examineTitle: 'Fountain of the Five Oaths',
      examineText:
        'Five bronze stars ring the weathered limestone basin—yet the fifth star has been scratched smooth.',
    },
    // Notice Board
    {
      id: 'notice_board',
      kind: 'notice_board',
      tileX: 13,
      tileY: 11,
      solid: true,
      examineTitle: 'Alderbrook Notice Board',
      examineText:
        'BOUNTY: Hill road prowlers • DECREE: Haldor\'s Tower sealed • FOR SALE: Maple Lane Cottage (ask Mirella).',
    },

    // Unmistakable Blacksmith Exterior Yard (tightly grouped beside/under Bram's lean-to!)
    {
      id: 'bram_forge',
      kind: 'anvil_forge',
      tileX: 11,
      tileY: 16,
      solid: true,
      lightRadius: 44,
      examineTitle: 'Bram\'s Forge & Rune Anvil',
      openModal: 'forge',
      closedDuringPhases: ['dusk', 'night'],
      closedTextKey: 'door.smithy.closed_evening',
    },
    {
      id: 'smith_quench',
      kind: 'quench_bucket',
      tileX: 11,
      tileY: 18,
      solid: true,
      examineTitle: 'Quench Bucket',
      examineText: 'Cool water slick with forge scale—tongs rest across the iron-banded rim.',
    },
    {
      id: 'smith_woodpile',
      kind: 'woodpile',
      tileX: 12,
      tileY: 18,
      solid: true,
      examineTitle: 'Split Oak Firewood',
      examineText: 'Dry seasoned oak stacked neatly under the eaves to feed Bram\'s hearth.',
    },
    {
      id: 'smith_rack',
      kind: 'weapon_rack',
      tileX: 5,
      tileY: 18,
      solid: true,
      examineTitle: 'Forged Blade Rack',
      examineText: 'Freshly quenched longswords rest snugly against the smithy timber wall.',
    },
    { id: 'smith_barrel_1', kind: 'barrel', tileX: 4, tileY: 18, solid: true },
    { id: 'smith_barrel_2', kind: 'barrel', tileX: 3, tileY: 16, solid: true },
    { id: 'smith_crate_1', kind: 'crate', tileX: 11, tileY: 19, solid: true },
    { id: 'smith_woodpile_2', kind: 'woodpile', tileX: 4, tileY: 20, solid: true },

    // Cozy Outdoor Tavern Patio by The Copper Kettle (table, stools, cider casks & flowerboxes)
    {
      id: 'tavern_patio_table',
      kind: 'inn_table',
      tileX: 5,
      tileY: 10,
      solid: true,
      examineTitle: 'Copper Kettle Patio Table',
      examineText: 'Warm pewter tankards and a forgotten bowl of salted hazelnuts catch the sun.',
    },
    { id: 'tavern_stool_w', kind: 'wood_stool', tileX: 4, tileY: 10, solid: true },
    { id: 'tavern_stool_s', kind: 'wood_stool', tileX: 5, tileY: 11, solid: true },
    { id: 'tavern_cask_w', kind: 'cider_cask', tileX: 4, tileY: 8, solid: true },
    { id: 'tavern_planter_w', kind: 'planter', tileX: 6, tileY: 9, solid: true },

    // Modest Fable-style For Sale Sign & Lived-In Garden Details outside Maple Lane Cottage
    {
      id: 'cottage_sign',
      kind: 'for_sale_sign',
      tileX: 29,
      tileY: 11,
      solid: true,
      examineTitle: 'Cottage For Sale — Maple Lane',
      examineText:
        'Painted on weathered pine: "MODEST HEARTH & GARDEN — Ask Mirella at The Copper Kettle."',
    },
    {
      id: 'cottage_laundry',
      kind: 'laundry_line',
      tileX: 36,
      tileY: 8,
      solid: true,
      examineTitle: 'Sun-Dried Linen Line',
      examineText: 'Freshly aired tunics and aprons sway in the valley breeze beside the garden.',
    },
    { id: 'cottage_planter_w', kind: 'planter', tileX: 30, tileY: 10, solid: true },
    { id: 'cottage_fence_1', kind: 'wood_fence', tileX: 29, tileY: 12, solid: true },
    { id: 'cottage_fence_2', kind: 'wood_fence', tileX: 30, tileY: 12, solid: true },
    { id: 'cottage_fence_3', kind: 'wood_fence', tileX: 33, tileY: 12, solid: true },
    { id: 'cottage_fence_4', kind: 'wood_fence', tileX: 34, tileY: 12, solid: true },
    { id: 'cottage_fence_5', kind: 'wood_fence', tileX: 35, tileY: 12, solid: true },
    {
      id: 'south_signpost',
      kind: 'signpost',
      tileX: 15,
      tileY: 22,
      solid: true,
      examineTitle: 'Crossroads Signpost',
      examineText:
        'NORTH: Alderbrook Hills • WEST: Ironfoot Smithy • EAST: Maple Lane Bridge.',
    },

    // Organic Asymmetric Square, Market Stall & Storefront Clusters (no sterile mirroring!)
    {
      id: 'market_stall_sq',
      kind: 'market_stall',
      tileX: 22,
      tileY: 17,
      solid: true,
      examineTitle: 'Village Market Stall',
      examineText: 'Bolts of dyed wool, valley apples, and parchment jars wait under striped cloth.',
    },
    { id: 'market_crate_1', kind: 'crate', tileX: 24, tileY: 18, solid: true },
    { id: 'market_barrel_1', kind: 'barrel', tileX: 20, tileY: 18, solid: true },
    {
      id: 'flower_cart',
      kind: 'flower_cart',
      tileX: 21,
      tileY: 19,
      solid: true,
      examineTitle: 'Corin\'s Flower & Dye Cart',
      examineText: 'Golden marigolds, indigo dye pots, and bolts of fresh wool scent the breeze.',
    },
    { id: 'planter_square', kind: 'planter', tileX: 13, tileY: 17, solid: true, examineTitle: 'Marigold Planter', examineText: 'Warm thyme and marigolds planted beside the plaza stones.' },
    { id: 'bench_east', kind: 'bench', tileX: 20, tileY: 11, solid: true, examineTitle: 'Sun-Warmed Bench', examineText: 'Generations of carved initials line the weathered oak armrest.' },
    { id: 'bench_brook', kind: 'bench', tileX: 24, tileY: 16, solid: true, examineTitle: 'Brookside Bench', examineText: 'A quiet spot to watch reeds sway along the bend of the river.' },
    { id: 'barrel_inn1', kind: 'barrel', tileX: 12, tileY: 8, solid: true, examineTitle: 'Spiced Cider Cask', examineText: 'Smells of crisp autumn apples and clove.' },
    { id: 'barrel_inn2', kind: 'barrel', tileX: 13, tileY: 9, solid: true },
    { id: 'crate_inn1', kind: 'crate', tileX: 13, tileY: 8, solid: true },
    { id: 'planter_cottage', kind: 'planter', tileX: 33, tileY: 10, solid: true, examineTitle: 'Cottage Herb Box', examineText: 'Wild rosemary still grows bravely beside the empty doorstep.' },

    // Low Stone & Wood Valley Fences framing the south road, pasture & east coastal lane
    { id: 'south_wall_w1', kind: 'stone_wall_low', tileX: 14, tileY: 25, solid: true },
    { id: 'south_wall_w2', kind: 'stone_wall_low', tileX: 15, tileY: 26, solid: true },
    { id: 'south_wall_w3', kind: 'stone_wall_low', tileX: 15, tileY: 27, solid: true },
    { id: 'south_wall_e1', kind: 'stone_wall_low', tileX: 19, tileY: 25, solid: true },
    { id: 'south_wall_e2', kind: 'stone_wall_low', tileX: 19, tileY: 26, solid: true },
    { id: 'south_wall_e3', kind: 'stone_wall_low', tileX: 19, tileY: 27, solid: true },
    { id: 'sw_fence_1', kind: 'wood_fence', tileX: 6, tileY: 22, solid: true },
    { id: 'sw_fence_2', kind: 'wood_fence', tileX: 7, tileY: 22, solid: true },
    { id: 'sw_fence_3', kind: 'wood_fence', tileX: 8, tileY: 22, solid: true },
    { id: 'east_wall_n1', kind: 'stone_wall_low', tileX: 38, tileY: 12, solid: true },
    { id: 'east_wall_n2', kind: 'stone_wall_low', tileX: 39, tileY: 12, solid: true },
    { id: 'east_fence_s1', kind: 'wood_fence', tileX: 38, tileY: 16, solid: true },
    { id: 'east_fence_s2', kind: 'wood_fence', tileX: 39, tileY: 16, solid: true },

    // Winding Curved Brook Reeds, Lilypads & River Boulders seated on the curved shoreline!
    { id: 'reeds_1', kind: 'reeds', tileX: 25, tileY: 6, solid: false },
    { id: 'reeds_2', kind: 'reeds', tileX: 24, tileY: 10, solid: false },
    { id: 'reeds_3', kind: 'reeds', tileX: 26, tileY: 17, solid: false },
    { id: 'reeds_4', kind: 'reeds', tileX: 31, tileY: 21, solid: false },
    { id: 'reeds_5', kind: 'reeds', tileX: 27, tileY: 25, solid: false },
    { id: 'reeds_6', kind: 'reeds', tileX: 27, tileY: 3, solid: false },
    { id: 'lily_1', kind: 'lilypad', tileX: 26, tileY: 5, solid: false },
    { id: 'lily_2', kind: 'lilypad', tileX: 25, tileY: 10, solid: false },
    { id: 'lily_3', kind: 'lilypad', tileX: 28, tileY: 18, solid: false },
    { id: 'lily_4', kind: 'lilypad', tileX: 30, tileY: 22, solid: false },
    { id: 'lily_5', kind: 'lilypad', tileX: 27, tileY: 26, solid: false },
    { id: 'rock_river_1', kind: 'river_rock', tileX: 27, tileY: 7, solid: false },
    { id: 'rock_river_2', kind: 'river_rock', tileX: 29, tileY: 20, solid: false },

    // Warm Wrought-Iron Street Lanterns (stepped pixel light halos!)
    { id: 'lantern_inn', kind: 'lantern', tileX: 12, tileY: 10, solid: true, lightRadius: 68 },
    { id: 'lantern_tower', kind: 'lantern', tileX: 19, tileY: 10, solid: true, lightRadius: 68 },
    { id: 'lantern_south_w', kind: 'lantern', tileX: 15, tileY: 19, solid: true, lightRadius: 64 },
    { id: 'lantern_bridge', kind: 'lantern', tileX: 24, tileY: 12, solid: true, lightRadius: 68 },
    { id: 'lantern_cottage', kind: 'lantern', tileX: 34, tileY: 11, solid: true, lightRadius: 64 },
    { id: 'lantern_east_road', kind: 'lantern', tileX: 43, tileY: 12, solid: true, lightRadius: 64 },
    {
      id: 'east_coastal_sign',
      kind: 'signpost',
      tileX: 41,
      tileY: 12,
      solid: true,
      examineTitle: 'Eastern Coastal Milestone',
      examineText: 'EAST: Saltwood Cliff Road -> Saltwood Harbor. Keep to the sandstone ridge.',
    },

    // Dense Overlapping Valley Perimeter Tree Clusters Mixing All 4 Organic Silhouettes!
    // West valley margin belt (Oak + Pine + Birch + Cypress)
    { id: 'oak_nw1', kind: 'oak_tree', tileX: 2, tileY: 2, solid: true },
    { id: 'pine_nw0', kind: 'pine_tree', tileX: 4, tileY: 1, solid: true },
    { id: 'pine_nw1', kind: 'pine_tree', tileX: 1, tileY: 5, solid: true },
    { id: 'oak_nw2', kind: 'oak_tree', tileX: 2, tileY: 8, solid: true },
    { id: 'birch_nw1', kind: 'birch_tree', tileX: 2, tileY: 11, solid: true },
    { id: 'pine_w1', kind: 'pine_tree', tileX: 1, tileY: 14, solid: true },
    { id: 'oak_w1', kind: 'oak_tree', tileX: 1, tileY: 18, solid: true },
    // North valley ridge framing the Stone Arch & buildings
    { id: 'oak_n0', kind: 'oak_tree', tileX: 7, tileY: 1, solid: true },
    { id: 'birch_n0', kind: 'birch_tree', tileX: 11, tileY: 1, solid: true },
    { id: 'cypress_1', kind: 'cypress_tree', tileX: 13, tileY: 3, solid: true },
    { id: 'pine_n1', kind: 'pine_tree', tileX: 14, tileY: 1, solid: true },
    { id: 'cypress_2', kind: 'cypress_tree', tileX: 14, tileY: 6, solid: true },
    { id: 'oak_n2', kind: 'oak_tree', tileX: 20, tileY: 1, solid: true },
    { id: 'birch_n1', kind: 'birch_tree', tileX: 23, tileY: 2, solid: true },
    { id: 'pine_n2', kind: 'pine_tree', tileX: 25, tileY: 1, solid: true },
    // Southwest wooded meadow clump (Oak + Pine + Birch)
    { id: 'oak_sw1', kind: 'oak_tree', tileX: 2, tileY: 22, solid: true },
    { id: 'pine_sw0', kind: 'pine_tree', tileX: 1, tileY: 26, solid: true },
    { id: 'pine_sw1', kind: 'pine_tree', tileX: 5, tileY: 25, solid: true },
    { id: 'birch_sw1', kind: 'birch_tree', tileX: 9, tileY: 24, solid: true },
    { id: 'oak_sw2', kind: 'oak_tree', tileX: 12, tileY: 25, solid: true },
    // South-center brook bend clump
    { id: 'oak_se1', kind: 'oak_tree', tileX: 21, tileY: 23, solid: true },
    { id: 'cypress_s1', kind: 'cypress_tree', tileX: 23, tileY: 25, solid: true },
    { id: 'birch_se0', kind: 'birch_tree', tileX: 24, tileY: 21, solid: true },
    // Northeast Maple Lane grove (Oak + Birch + Cypress)
    { id: 'birch_ne1', kind: 'birch_tree', tileX: 31, tileY: 2, solid: true },
    { id: 'pine_ne0', kind: 'pine_tree', tileX: 33, tileY: 1, solid: true },
    { id: 'oak_ne1', kind: 'oak_tree', tileX: 36, tileY: 3, solid: true },
    { id: 'cypress_e1', kind: 'cypress_tree', tileX: 37, tileY: 6, solid: true },
    // Southeast wildflower woods clump (Pine + Oak + Birch)
    { id: 'pine_e1', kind: 'pine_tree', tileX: 36, tileY: 18, solid: true },
    { id: 'oak_e2', kind: 'oak_tree', tileX: 33, tileY: 22, solid: true },
    { id: 'birch_e2', kind: 'birch_tree', tileX: 35, tileY: 25, solid: true },
    // Extended eastern & southern valley woodland framing (nestles the hamlet in trees!)
    { id: 'oak_far_e1', kind: 'oak_tree', tileX: 40, tileY: 3, solid: true },
    { id: 'birch_far_e0', kind: 'birch_tree', tileX: 43, tileY: 2, solid: true },
    { id: 'pine_far_e1', kind: 'pine_tree', tileX: 45, tileY: 6, solid: true },
    { id: 'birch_far_e1', kind: 'birch_tree', tileX: 39, tileY: 10, solid: true },
    { id: 'oak_far_e2', kind: 'oak_tree', tileX: 43, tileY: 9, solid: true },
    { id: 'pine_far_e3', kind: 'pine_tree', tileX: 46, tileY: 10, solid: true },
    { id: 'cypress_far_e1', kind: 'cypress_tree', tileX: 40, tileY: 19, solid: true },
    { id: 'oak_far_e4', kind: 'oak_tree', tileX: 43, tileY: 18, solid: true },
    { id: 'pine_far_e2', kind: 'pine_tree', tileX: 45, tileY: 21, solid: true },
    { id: 'oak_far_e3', kind: 'oak_tree', tileX: 41, tileY: 26, solid: true },
    { id: 'birch_far_e2', kind: 'birch_tree', tileX: 45, tileY: 28, solid: true },
    { id: 'oak_far_s0', kind: 'oak_tree', tileX: 3, tileY: 29, solid: true },
    { id: 'pine_far_s1', kind: 'pine_tree', tileX: 6, tileY: 29, solid: true },
    { id: 'birch_far_s0', kind: 'birch_tree', tileX: 9, tileY: 28, solid: true },
    { id: 'oak_far_s1', kind: 'oak_tree', tileX: 12, tileY: 29, solid: true },
    { id: 'birch_far_s1', kind: 'birch_tree', tileX: 22, tileY: 29, solid: true },
    { id: 'pine_far_s2', kind: 'pine_tree', tileX: 30, tileY: 29, solid: true },
    { id: 'oak_far_s2', kind: 'oak_tree', tileX: 34, tileY: 29, solid: true },
    { id: 'pine_far_s3', kind: 'pine_tree', tileX: 38, tileY: 29, solid: true },

    // Clustered Flowering Shrubs tucked near cottage walls, fences & trees
    { id: 'shrub_1', kind: 'shrub', tileX: 4, tileY: 11, solid: false },
    { id: 'shrub_2', kind: 'shrub', tileX: 23, tileY: 9, solid: false },
    { id: 'shrub_3', kind: 'shrub', tileX: 33, tileY: 17, solid: false },
    { id: 'shrub_4', kind: 'shrub', tileX: 12, tileY: 23, solid: false },
    { id: 'shrub_5', kind: 'shrub', tileX: 4, tileY: 22, solid: false },
    { id: 'shrub_6', kind: 'shrub', tileX: 26, tileY: 21, solid: false },
    { id: 'shrub_7', kind: 'shrub', tileX: 28, tileY: 9, solid: false },
    { id: 'shrub_8', kind: 'shrub', tileX: 35, tileY: 10, solid: false },
    { id: 'shrub_9', kind: 'shrub', tileX: 35, tileY: 7, solid: false },
    { id: 'shrub_10', kind: 'shrub', tileX: 14, tileY: 24, solid: false },
  ],
  npcs: [
    {
      npcId: 'npc_sera',
      tileX: 14,
      tileY: 15,
      facing: 'right',
      when: [
        { fact: 'prologue.stage', op: 'neq', value: 'dusk_arrival' },
        { fact: 'prologue.stage', op: 'neq', value: 'night_pursuit' },
        { fact: 'core.timePhase', op: 'neq', value: 'dusk' },
        { fact: 'core.timePhase', op: 'neq', value: 'night' },
      ],
      timeAnchors: {
        day: {
          x: 14,
          y: 15,
          facing: 'right',
          waypoints: [
            { x: 14, y: 15, facing: 'right', pauseMs: 3200 },
            { x: 23, y: 15, facing: 'right', pauseMs: 3400 },
            { x: 20, y: 12, facing: 'down', pauseMs: 2800 },
            { x: 11, y: 12, facing: 'up', pauseMs: 3000 },
            { x: 14, y: 12, facing: 'down', pauseMs: 2600 },
          ],
        },
        dusk: { x: 15, y: 15, facing: 'right' },
      },
    },
    {
      npcId: 'npc_rowan',
      tileX: 22,
      tileY: 10,
      facing: 'down',
      activity: 'watch',
      when: [
        { fact: 'prologue.stage', op: 'neq', value: 'night_pursuit' },
        { fact: 'core.timePhase', op: 'neq', value: 'night' },
      ],
      timeAnchors: {
        day: {
          x: 22,
          y: 10,
          facing: 'down',
          waypoints: [
            { x: 22, y: 10, facing: 'down', pauseMs: 4200 },
            { x: 23, y: 10, facing: 'right', pauseMs: 3200 },
            { x: 21, y: 10, facing: 'down', pauseMs: 3600 },
          ],
        },
        dusk: { x: 22, y: 10, facing: 'down' },
      },
    },
    {
      npcId: 'npc_maren',
      tileX: 31,
      tileY: 16,
      facing: 'left',
      when: [
        { fact: 'vault1.twistWitnessed', op: 'neq', value: true },
        { fact: 'prologue.stage', op: 'neq', value: 'night_pursuit' },
        { fact: 'core.timePhase', op: 'neq', value: 'night' },
      ],
      timeAnchors: {
        day: {
          x: 31,
          y: 16,
          facing: 'left',
          waypoints: [
            { x: 31, y: 16, facing: 'left', pauseMs: 3800 },
            { x: 32, y: 18, facing: 'left', pauseMs: 3600 },
            { x: 31, y: 15, facing: 'down', pauseMs: 3000 },
          ],
        },
        dusk: { x: 17, y: 15, facing: 'left' },
      },
    },
    {
      npcId: 'npc_bram',
      tileX: 10,
      tileY: 17,
      facing: 'right',
      activity: 'smith',
      when: [
        { fact: 'prologue.stage', op: 'neq', value: 'dusk_arrival' },
        { fact: 'prologue.stage', op: 'neq', value: 'night_pursuit' },
        { fact: 'core.timePhase', op: 'neq', value: 'dusk' },
        { fact: 'core.timePhase', op: 'neq', value: 'night' },
      ],
      timeAnchors: {
        day: {
          x: 10,
          y: 17,
          facing: 'right',
          waypoints: [
            { x: 10, y: 17, facing: 'right', pauseMs: 4600 },
            { x: 10, y: 19, facing: 'right', pauseMs: 2600 },
            { x: 8, y: 19, facing: 'up', pauseMs: 3000 },
            { x: 10, y: 19, facing: 'up', pauseMs: 1400 },
          ],
        },
        dusk: { x: 11, y: 10, facing: 'left' },
      },
    },
    {
      npcId: 'npc_mirella',
      tileX: 9,
      tileY: 10,
      facing: 'down',
      activity: 'bar_tend',
      when: [
        { fact: 'prologue.stage', op: 'neq', value: 'dusk_arrival' },
        { fact: 'prologue.stage', op: 'neq', value: 'night_pursuit' },
        { fact: 'prologue.stage', op: 'neq', value: 'dawn_wakeup' },
        { fact: 'core.timePhase', op: 'neq', value: 'night' },
      ],
      timeAnchors: {
        day: {
          x: 9,
          y: 10,
          facing: 'down',
          waypoints: [
            { x: 9, y: 10, facing: 'down', pauseMs: 4200 },
            { x: 7, y: 10, facing: 'down', pauseMs: 3200 },
            { x: 11, y: 10, facing: 'down', pauseMs: 3400 },
          ],
        },
        dusk: { x: 9, y: 10, facing: 'right' },
      },
    },
    {
      npcId: 'npc_pip',
      tileX: 10,
      tileY: 11,
      facing: 'down',
      activity: 'bard',
      when: [
        { fact: 'prologue.stage', op: 'neq', value: 'dusk_arrival' },
        { fact: 'prologue.stage', op: 'neq', value: 'night_pursuit' },
        { fact: 'core.timePhase', op: 'neq', value: 'dusk' },
        { fact: 'core.timePhase', op: 'neq', value: 'night' },
      ],
      timeAnchors: {
        day: {
          x: 10,
          y: 11,
          facing: 'down',
          waypoints: [
            { x: 10, y: 11, facing: 'down', pauseMs: 3400 },
            { x: 10, y: 12, facing: 'right', pauseMs: 1200 },
            { x: 23, y: 12, facing: 'down', pauseMs: 1400 },
            { x: 23, y: 14, facing: 'right', pauseMs: 3600 },
            { x: 23, y: 12, facing: 'left', pauseMs: 1200 },
            { x: 15, y: 12, facing: 'down', pauseMs: 2800 },
            { x: 10, y: 12, facing: 'up', pauseMs: 1200 },
          ],
        },
        dusk: { x: 21, y: 14, facing: 'right' },
      },
    },
    {
      npcId: 'npc_corin',
      tileX: 20,
      tileY: 16,
      facing: 'left',
      activity: 'craft',
      when: [
        { fact: 'prologue.stage', op: 'neq', value: 'night_pursuit' },
        { fact: 'core.timePhase', op: 'neq', value: 'night' },
      ],
      timeAnchors: {
        day: {
          x: 20,
          y: 16,
          facing: 'left',
          waypoints: [
            { x: 20, y: 16, facing: 'left', pauseMs: 3800 },
            { x: 20, y: 12, facing: 'left', pauseMs: 1400 },
            { x: 13, y: 12, facing: 'up', pauseMs: 3600 },
            { x: 19, y: 12, facing: 'down', pauseMs: 1400 },
            { x: 19, y: 16, facing: 'right', pauseMs: 2200 },
          ],
        },
        dusk: { x: 23, y: 14, facing: 'left' },
      },
    },
  ],
  wildlife: [
    {
      kind: 'cat',
      tileX: 6,
      tileY: 10,
      name: 'Cinder',
      when: [
        { fact: 'prologue.stage', op: 'neq', value: 'dusk_arrival' },
        { fact: 'prologue.stage', op: 'neq', value: 'night_pursuit' },
        { fact: 'core.timePhase', op: 'neq', value: 'dusk' },
        { fact: 'core.timePhase', op: 'neq', value: 'night' },
      ],
      waypoints: [
        { tileX: 6, tileY: 10, restMs: 7800 },
        { tileX: 11, tileY: 12, restMs: 6400 },
        { tileX: 14, tileY: 16, restMs: 7600 },
        { tileX: 18, tileY: 12, restMs: 6800 },
      ],
    },
    { kind: 'bird', tileX: 18, tileY: 11 },
    { kind: 'bird', tileX: 24, tileY: 15 },
    { kind: 'bird', tileX: 13, tileY: 20 },
    { kind: 'butterfly', tileX: 33, tileY: 19 },
    { kind: 'butterfly', tileX: 12, tileY: 22 },
    { kind: 'butterfly', tileX: 21, tileY: 4 },
  ],
  portals: [
    {
      id: 'portal_north_hills',
      tileX: 16,
      tileY: 1,
      tileW: 3,
      tileH: 1,
      label: 'Alderbrook Hills (Old Mill Trail)',
      targetMapId: 'alderbrook_hills',
      targetSpawnId: 'from_alderbrook',
      blockedWhen: [{ fact: 'prologue.stage', op: 'eq', value: 'night_pursuit' }],
      blockedTextKey: 'prologue.night.stay_square',
    },
    {
      id: 'portal_east_coastal_road',
      tileX: 46,
      tileY: 13,
      tileW: 2,
      tileH: 3,
      label: 'Saltwood Cliff Road (East Coast)',
      targetMapId: 'saltwood_cliff_road',
      targetSpawnId: 'west_crossroads',
      blockedWhen: [{ fact: 'prologue.stage', op: 'eq', value: 'night_pursuit' }],
      blockedTextKey: 'prologue.night.stay_square',
    },
  ],
};
