import type { GroundTileType, MapDefinition } from '@/types/game';

const W = 46;
const H = 30;

function buildHillsGround(): GroundTileType[][] {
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

  // Hillside brook running east-west near the northern pass
  for (let x = 0; x < W; x++) {
    const cy = x < 12 ? 9 : x < 22 ? 8 : 9;
    fill(x, cy, 1, 2, 'water');
  }

  // Winding dirt trailhead from Alderbrook's north arch up toward Old Mill Woods
  fill(15, 11, 3, 19, 'dirt');
  fill(15, 8, 3, 3, 'bridge'); // wooden bridge over hill brook
  fill(15, 0, 3, 8, 'dirt');
  // West clearing trail (Relic-hunter camp)
  fill(6, 15, 10, 2, 'dirt');
  // East wildflower ridge trail (Secret Chest clearing)
  fill(18, 16, 10, 2, 'dirt');
  // Ancient mossy stone forecourt in front of the open Old Mill pass
  fill(12, 2, 9, 4, 'stone_plaza');

  // Lush tall grass & wildflowers
  fill(2, 18, 10, 6, 'tall_grass');
  fill(20, 19, 11, 5, 'flowers');
  fill(21, 11, 9, 4, 'tall_grass');
  fill(3, 11, 8, 3, 'flowers');
  fill(3, 2, 7, 5, 'tall_grass');
  fill(23, 2, 8, 5, 'flowers');

  return grid;
}

export const ALDERBROOK_HILLS_MAP: MapDefinition = {
  id: 'alderbrook_hills',
  name: 'Alderbrook Hills',
  subtitle: 'Borderlands Trailhead → Old Mill Woods & Vault I',
  region: 'Region I — Alderbrook Valley',
  width: W,
  height: H,
  lightingPreset: 'golden_hour',
  spawnPoints: {
    from_alderbrook: { tileX: 16, tileY: 26, facing: 'up' },
    from_old_mill: { tileX: 16, tileY: 5, facing: 'down' },
  },
  ground: buildHillsGround(),
  buildings: [],
  props: [
    // Open Stone Arch leading onward into Old Mill Woods & Vault I
    {
      id: 'old_mill_open_arch',
      kind: 'stone_arch',
      tileX: 16,
      tileY: 2,
      solid: false,
      examineTitle: 'Old Mill Pass',
      examineText:
        'Fallen stones have been dragged aside. Fresh river-clay tracks lead straight north into Old Mill Woods and Vault I.',
    },
    {
      id: 'old_mill_sign',
      kind: 'signpost',
      tileX: 13,
      tileY: 4,
      solid: true,
      examineTitle: 'Old Mill Pass Marker',
      examineText:
        'NORTH: Old Mill Woods → Vault I (The Sunken Cistern). Beware relic-looters and flooded sluices.',
    },

    // Immediate Trailhead Storytelling near South Entrance
    {
      id: 'hills_mud_1',
      kind: 'muddy_prints',
      tileX: 16,
      tileY: 24,
      solid: false,
      examineTitle: 'Clay Trail Tracks',
      examineText: 'The watchtower footprints continue straight up this ridge toward Old Mill Pass.',
    },
    {
      id: 'hills_broken_cart',
      kind: 'broken_cart',
      tileX: 19,
      tileY: 22,
      solid: true,
      examineTitle: 'Overturned Relic-Hunter Cart',
      examineText:
        'Splintered axle and spilled crowbars—abandoned in a panic when the tremor split the hill three nights ago.',
      onExamineFlag: 'inspected_broken_cart',
    },
    {
      id: 'hills_sign',
      kind: 'signpost',
      tileX: 14,
      tileY: 23,
      solid: true,
      examineTitle: 'Borderlands Trailhead',
      examineText:
        'SOUTH: Alderbrook • WEST: Relic-Hunter Camp • EAST: Ridge Overlook • NORTH: Old Mill Woods & Vault I.',
    },

    // Cracked Tremor Fissure & Ancient Oath Standing Stone beside the Brook
    {
      id: 'hills_oath_stone',
      kind: 'oath_stone',
      tileX: 13,
      tileY: 12,
      solid: true,
      examineTitle: 'Cracked Oath Standing Stone',
      examineText:
        'An ancient boundary pillar split clean down the middle—its gold Vault runes hum faintly beneath your palm.',
      onExamineFlag: 'inspected_oath_stone',
      onExamineEffects: [
        {
          type: 'addClue',
          clueId: 'clue_hills_fissure',
          title: 'Outward Tremor Crack',
          text: 'The hillside Oath Stone cracked from below—the tremor erupted directly from Vault I.',
        },
      ],
    },
    {
      id: 'hills_fissure',
      kind: 'tremor_fissure',
      tileX: 20,
      tileY: 12,
      solid: false,
      examineTitle: 'Jagged Tremor Fissure',
      examineText:
        'A fresh scar across the meadow earth. Warm subterranean air drifts upward from the dark crack.',
    },

    // Abandoned Relic-Hunter Camp in West Clearing
    {
      id: 'hills_camp_tent',
      kind: 'camp_tent',
      tileX: 6,
      tileY: 13,
      solid: true,
      examineTitle: 'Relic-Hunter Camp',
      examineText:
        'Cold embers, a torn map of the Cistern floodgates, and muddy boots—whoever camped here left in a hurry.',
    },
    { id: 'hills_barrel_1', kind: 'barrel', tileX: 8, tileY: 14, solid: true },
    { id: 'hills_crate_1', kind: 'crate', tileX: 9, tileY: 14, solid: true },

    // Trail Lanterns (stepped 2-ring pixel halos)
    { id: 'hills_lantern_1', kind: 'lantern', tileX: 14, tileY: 11, solid: true, lightRadius: 68 },
    { id: 'hills_lantern_2', kind: 'lantern', tileX: 19, tileY: 5, solid: true, lightRadius: 68 },

    // Mixed Organic Groves framing the Hills
    { id: 'h_oak_1', kind: 'oak_tree', tileX: 2, tileY: 19, solid: true },
    { id: 'h_pine_1', kind: 'pine_tree', tileX: 6, tileY: 22, solid: true },
    { id: 'h_cyp_1', kind: 'cypress_tree', tileX: 11, tileY: 19, solid: true },
    { id: 'h_birch_1', kind: 'birch_tree', tileX: 23, tileY: 21, solid: true },
    { id: 'h_oak_3', kind: 'oak_tree', tileX: 29, tileY: 20, solid: true },
    { id: 'h_pine_2', kind: 'pine_tree', tileX: 29, tileY: 12, solid: true },
    { id: 'h_cyp_3', kind: 'cypress_tree', tileX: 3, tileY: 12, solid: true },
    { id: 'h_oak_5', kind: 'oak_tree', tileX: 5, tileY: 3, solid: true },
    { id: 'h_birch_2', kind: 'birch_tree', tileX: 27, tileY: 3, solid: true },
    { id: 'h_cyp_4', kind: 'cypress_tree', tileX: 24, tileY: 5, solid: true },
    { id: 'h_reeds_1', kind: 'reeds', tileX: 11, tileY: 9, solid: false },
    { id: 'h_reeds_2', kind: 'reeds', tileX: 21, tileY: 9, solid: false },
    { id: 'h_lily_1', kind: 'lilypad', tileX: 8, tileY: 9, solid: false },
    { id: 'h_shrub_1', kind: 'shrub', tileX: 12, tileY: 14, solid: false },
    { id: 'h_shrub_2', kind: 'shrub', tileX: 21, tileY: 15, solid: false },
    // Extended eastern & southern hill woodland
    { id: 'h_oak_far1', kind: 'oak_tree', tileX: 36, tileY: 4, solid: true },
    { id: 'h_pine_far1', kind: 'pine_tree', tileX: 41, tileY: 6, solid: true },
    { id: 'h_birch_far1', kind: 'birch_tree', tileX: 35, tileY: 14, solid: true },
    { id: 'h_oak_far2', kind: 'oak_tree', tileX: 40, tileY: 18, solid: true },
    { id: 'h_pine_far2', kind: 'pine_tree', tileX: 37, tileY: 24, solid: true },
    { id: 'h_birch_far2', kind: 'birch_tree', tileX: 42, tileY: 26, solid: true },
    { id: 'h_oak_s1', kind: 'oak_tree', tileX: 9, tileY: 27, solid: true },
    { id: 'h_pine_s1', kind: 'pine_tree', tileX: 24, tileY: 27, solid: true },
  ],
  npcs: [],
  enemies: [
    { spawnId: 'hills_goblin_east', enemyId: 'enemy_moss_goblin', tileX: 24, tileY: 16, patrolRadius: 24 },
    { spawnId: 'hills_looter_west', enemyId: 'enemy_relic_looter', tileX: 9, tileY: 16, patrolRadius: 20 },
    { spawnId: 'hills_warden_north', enemyId: 'enemy_vault_sentinel', tileX: 16, tileY: 6, patrolRadius: 20 },
  ],
  chests: [
    {
      id: 'chest_hills_east',
      tileX: 28,
      tileY: 16,
      gold: 35,
      items: [
        { itemId: 'mat_runeshard', qty: 2 },
        { itemId: 'rune_shadow', qty: 1 },
      ],
      examineText:
        'Inside the weathered ironbound chest lie 35 Gold, 2 Raw Runeshards, and a humming Shadow Rune!',
    },
  ],
  wildlife: [
    { kind: 'bird', tileX: 19, tileY: 19 },
    { kind: 'bird', tileX: 11, tileY: 12 },
    { kind: 'butterfly', tileX: 24, tileY: 20 },
    { kind: 'butterfly', tileX: 26, tileY: 4 },
  ],
  portals: [
    {
      id: 'portal_to_old_mill',
      tileX: 15,
      tileY: 0,
      tileW: 3,
      tileH: 2,
      label: 'Enter Old Mill Woods',
      targetMapId: 'old_mill_woods',
      targetSpawnId: 'south_pass',
    },
    {
      id: 'portal_back_alderbrook',
      tileX: 15,
      tileY: 29,
      tileW: 3,
      tileH: 1,
      label: 'Return to Alderbrook',
      targetMapId: 'alderbrook',
      targetSpawnId: 'north_arch',
    },
  ],
};
