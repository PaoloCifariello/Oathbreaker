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

  // Hillside brook running east-west near the north ruins
  for (let x = 0; x < W; x++) {
    const cy = x < 12 ? 9 : x < 22 ? 8 : 9;
    fill(x, cy, 1, 2, 'water');
  }

  // Winding dirt road from Alderbrook's south arch up through the hills
  fill(15, 11, 3, 19, 'dirt');
  fill(15, 8, 3, 3, 'bridge'); // wooden bridge over hill brook
  fill(15, 3, 3, 5, 'dirt');
  // West clearing trail (Bandit camp)
  fill(6, 15, 10, 2, 'dirt');
  // East wildflower ridge trail (Chest & Goblin clearing)
  fill(18, 16, 10, 2, 'dirt');
  // Ancient mossy stone forecourt in front of Vault I outer seal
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
  subtitle: 'Old Mill Trail toward Vault I',
  region: 'Region I — Alderbrook Valley',
  width: W,
  height: H,
  lightingPreset: 'golden_hour',
  spawnPoints: {
    from_alderbrook: { tileX: 16, tileY: 27, facing: 'up' },
  },
  ground: buildHillsGround(),
  buildings: [],
  props: [
    // Vault I outer stone arch (Milestone 3 dungeon gate!)
    {
      id: 'vault1_arch',
      kind: 'stone_arch',
      tileX: 15,
      tileY: 2,
      solid: false,
      examineTitle: 'Outer Seal of Vault I — The Sunken Cistern',
      examineText:
        'A jagged fissure splits the ancient limestone seal. Cold river-air rises from below, carrying the faint chime of awakened runes. (Vault I Dungeon delves open in Milestone 3!)',
    },
    {
      id: 'hills_sign',
      kind: 'signpost',
      tileX: 14,
      tileY: 21,
      solid: true,
      examineTitle: 'Trailhead Marker',
      examineText:
        'SOUTH: Alderbrook Village • NORTH: Sunken Cistern Ridge • Watch out for opportunistic looters & Briar Goblins!',
    },
    { id: 'hills_lantern_1', kind: 'lantern', tileX: 14, tileY: 11, solid: true, lightRadius: 72 },
    { id: 'hills_lantern_2', kind: 'lantern', tileX: 18, tileY: 5, solid: true, lightRadius: 74 },
    { id: 'hills_barrel_1', kind: 'barrel', tileX: 7, tileY: 14, solid: true, examineTitle: 'Looter’s Stash', examineText: 'Stamped with mud and hastily pried nails—relic-hunters camped here last night.' },
    { id: 'hills_crate_1', kind: 'crate', tileX: 8, tileY: 14, solid: true },
    // Trees framing the sunlit hills (natural mixed groves)
    { id: 'h_oak_1', kind: 'oak_tree', tileX: 2, tileY: 19, solid: true },
    { id: 'h_pine_1', kind: 'pine_tree', tileX: 6, tileY: 22, solid: true },
    { id: 'h_cyp_1', kind: 'cypress_tree', tileX: 11, tileY: 19, solid: true },
    { id: 'h_birch_1', kind: 'birch_tree', tileX: 22, tileY: 21, solid: true },
    { id: 'h_oak_3', kind: 'oak_tree', tileX: 29, tileY: 20, solid: true },
    { id: 'h_pine_2', kind: 'pine_tree', tileX: 29, tileY: 12, solid: true },
    { id: 'h_cyp_3', kind: 'cypress_tree', tileX: 3, tileY: 12, solid: true },
    { id: 'h_oak_5', kind: 'oak_tree', tileX: 5, tileY: 3, solid: true },
    { id: 'h_birch_2', kind: 'birch_tree', tileX: 27, tileY: 3, solid: true },
    { id: 'h_cyp_4', kind: 'cypress_tree', tileX: 24, tileY: 5, solid: true },
    { id: 'h_reeds_1', kind: 'reeds', tileX: 11, tileY: 10, solid: false },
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
    { spawnId: 'hills_warden_north', enemyId: 'enemy_vault_sentinel', tileX: 16, tileY: 5, patrolRadius: 22 },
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
      examineText: 'Inside the weathered ironbound chest lie 35 Gold, 2 Raw Runeshards, and a humming Shadow Rune!',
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
