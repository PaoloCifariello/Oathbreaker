import type { GroundTileType, MapDefinition } from '@/types/game';

const W = 38;
const H = 28;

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

  // Sparkling eastern brook curving gently down from the north hills
  for (let y = 0; y < H; y++) {
    const cx = y < 10 ? 26 : y < 19 ? 25 : 26;
    fill(cx, y, 3, 1, 'water');
  }

  // Sunlit central stone market plaza around the fountain
  fill(12, 10, 10, 9, 'stone_plaza');
  // Main cobble roads: North (to Arch), South (entrance), West (to Smithy), East (to Bridge)
  fill(16, 2, 3, 25, 'cobble');
  fill(6, 13, 20, 3, 'cobble');
  // Wooden footbridge spanning the eastern brook toward Maple Lane
  fill(25, 13, 3, 3, 'bridge');
  // Winding dirt lane on Maple Lane (east side of brook) leading to the modest cottage
  fill(28, 13, 6, 2, 'dirt');
  fill(30, 10, 2, 5, 'dirt');
  // Cobble apron in front of the Inn & Watchtower
  fill(6, 9, 7, 2, 'cobble');
  fill(19, 9, 6, 2, 'cobble');
  // Dirt smithy yard
  fill(4, 15, 7, 5, 'dirt');

  // Wildflower meadows & rustling tall grass pockets (RDR2-style tactile foliage!)
  fill(2, 20, 8, 5, 'tall_grass');
  fill(11, 21, 4, 4, 'flowers');
  fill(20, 20, 4, 5, 'tall_grass');
  fill(29, 17, 7, 6, 'flowers');
  fill(29, 22, 6, 4, 'tall_grass');
  fill(29, 3, 6, 4, 'tall_grass');
  fill(2, 3, 4, 5, 'tall_grass');
  fill(20, 3, 4, 3, 'flowers');

  return grid;
}

export const ALDERBROOK_MAP: MapDefinition = {
  id: 'alderbrook',
  name: 'Alderbrook',
  subtitle: 'Sunlit Crossroads of the First Oath',
  region: 'Region I — Alderbrook Valley',
  width: W,
  height: H,
  lightingPreset: 'golden_hour',
  spawnPoints: {
    south_gate: { tileX: 17, tileY: 23, facing: 'up' },
    north_arch: { tileX: 17, tileY: 4, facing: 'down' },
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
      doorExamineText:
        'Warm laughter, clinking tankards, and the rich scent of roasted rosemary drift through the timber door of The Copper Kettle.',
    },
    {
      id: 'haldor_tower',
      kind: 'tower',
      name: 'Sir Haldor’s Watchtower',
      tileX: 19,
      tileY: 3,
      tileW: 5,
      tileH: 6,
      roofTone: 'slate',
      chimney: false,
      doorExamineText:
        'Crimson watch-wax seals the iron-bound oak door. Beneath the cool scent of rain-washed stone, you catch a faint trace of burnt cedar.',
    },
    {
      id: 'bram_smithy',
      kind: 'smithy',
      name: 'Ironfoot’s Hearth & Anvil',
      tileX: 4,
      tileY: 14,
      tileW: 6,
      tileH: 5,
      roofTone: 'moss',
      chimney: true,
      doorExamineText:
        'Racks of half-tempered blades gleam inside. A chalk note reads: "Runeshard reforging opens once the Cistern road clears."',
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
        'Through the dusty glass you glimpse a modest stone hearth, solid oak floorboards, and room enough for a weapon rack and two chairs by the fire.',
    },
  ],
  props: [
    // Northern Trail Archway toward Vault I Hills
    {
      id: 'north_stone_arch',
      kind: 'stone_arch',
      tileX: 16,
      tileY: 1,
      solid: false,
      examineTitle: 'Ancient Northern Archway',
      examineText:
        'Pressing your palm to the mossy keystone, you feel a surprising, steady warmth—like sun-baked iron pulsing to a slow heartbeat. Something north in the hills is awake.',
      onExamineFlag: 'inspected_arch_keystone',
    },
    // Central Village Stone Fountain
    {
      id: 'square_fountain',
      kind: 'fountain',
      tileX: 16,
      tileY: 13,
      solid: true,
      examineTitle: 'Fountain of the Five Oaths',
      examineText:
        'Clear mountain water spills over worn limestone. Five bronze stars ring the rim—though one star has been deliberately scratched almost smooth.',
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
        'Fresh parchment flutters beneath red wax seals: "BOUNTY: Strange constructs sighted near Old Mill Woods." — "MAGISTRATE DECREE: Sir Haldor’s Tower remains sealed pending inquiry." — "COTTAGE FOR SALE: Maple Lane, inquire with Mirella."',
    },
    // Blacksmith glowing forge + anvil
    {
      id: 'bram_forge',
      kind: 'anvil_forge',
      tileX: 10,
      tileY: 17,
      solid: true,
      lightRadius: 72,
      examineTitle: 'Bram’s Coal Forge',
      examineText:
        'White-hot embers crackle merrily in the hearth. Once you recover Vault Runeshards, Bram can temper your weapons to +5 and bind Fire, Frost, or Shadow runes.',
    },
    // Modest Fable-style For Sale Sign outside Maple Lane Cottage
    {
      id: 'cottage_sign',
      kind: 'for_sale_sign',
      tileX: 29,
      tileY: 11,
      solid: true,
      examineTitle: 'Cottage For Sale — Maple Lane',
      examineText:
        'Painted neatly on weathered pine: "MODEST HEARTH & GARDEN — 200 Gold (or town service). Speak to Mirella at The Copper Kettle." A quiet life—or a home to return to between delves.',
    },
    // Town entrance signpost
    {
      id: 'south_signpost',
      kind: 'signpost',
      tileX: 15,
      tileY: 22,
      solid: true,
      examineTitle: 'Weathered Crossroads Sign',
      examineText:
        'NORTH: The Sunken Cistern & Alderbrook Hills • WEST: Ironfoot Smithy • EAST: Maple Lane & Brookside.',
    },
    // Flower cart & benches & barrels
    {
      id: 'flower_cart',
      kind: 'flower_cart',
      tileX: 20,
      tileY: 17,
      solid: true,
      examineTitle: 'Sunlit Flower Cart',
      examineText:
        'Baskets of golden marigold, lavender, and wild thyme perfume the entire southern edge of the square.',
    },
    { id: 'bench_west', kind: 'bench', tileX: 13, tileY: 17, solid: true, examineTitle: 'Sun-Warmed Bench', examineText: 'Carved initials line the armrest—generations of travelers resting their boots.' },
    { id: 'bench_east', kind: 'bench', tileX: 20, tileY: 11, solid: true },
    { id: 'barrel_inn1', kind: 'barrel', tileX: 12, tileY: 8, solid: true, examineTitle: 'Spiced Cider Cask', examineText: 'Smells of crisp autumn apples and clove. Mirella keeps a sharp eye on the tap.' },
    { id: 'crate_inn1', kind: 'crate', tileX: 4, tileY: 8, solid: true },
    { id: 'barrel_smith', kind: 'barrel', tileX: 3, tileY: 18, solid: true, examineTitle: 'Quench Barrel', examineText: 'Oily water slick with soot and tiny cooled flecks of hammered iron.' },

    // Warm wrought-iron street lanterns (cast flickering golden light!)
    { id: 'lantern_inn', kind: 'lantern', tileX: 12, tileY: 10, solid: true, lightRadius: 76 },
    { id: 'lantern_tower', kind: 'lantern', tileX: 19, tileY: 10, solid: true, lightRadius: 76 },
    { id: 'lantern_south_w', kind: 'lantern', tileX: 15, tileY: 19, solid: true, lightRadius: 70 },
    { id: 'lantern_bridge', kind: 'lantern', tileX: 24, tileY: 12, solid: true, lightRadius: 72 },
    { id: 'lantern_cottage', kind: 'lantern', tileX: 34, tileY: 10, solid: true, lightRadius: 68 },

    // Lush Mediterranean Cypress & Oak framing the village perimeter
    { id: 'oak_nw1', kind: 'oak_tree', tileX: 1, tileY: 2, solid: true },
    { id: 'oak_nw2', kind: 'oak_tree', tileX: 2, tileY: 9, solid: true },
    { id: 'cypress_1', kind: 'cypress_tree', tileX: 13, tileY: 3, solid: true },
    { id: 'cypress_2', kind: 'cypress_tree', tileX: 14, tileY: 6, solid: true },
    { id: 'cypress_3', kind: 'cypress_tree', tileX: 24, tileY: 4, solid: true },
    { id: 'oak_sw1', kind: 'oak_tree', tileX: 2, tileY: 23, solid: true },
    { id: 'oak_sw2', kind: 'oak_tree', tileX: 8, tileY: 23, solid: true },
    { id: 'oak_se1', kind: 'oak_tree', tileX: 21, tileY: 23, solid: true },
    { id: 'oak_ne1', kind: 'oak_tree', tileX: 34, tileY: 2, solid: true },
    { id: 'cypress_e1', kind: 'cypress_tree', tileX: 35, tileY: 8, solid: true },
    { id: 'oak_e2', kind: 'oak_tree', tileX: 34, tileY: 19, solid: true },
    { id: 'oak_e3', kind: 'oak_tree', tileX: 29, tileY: 23, solid: true },

    // Flowering shrubs
    { id: 'shrub_1', kind: 'shrub', tileX: 5, tileY: 10, solid: false },
    { id: 'shrub_2', kind: 'shrub', tileX: 23, tileY: 9, solid: false },
    { id: 'shrub_3', kind: 'shrub', tileX: 31, tileY: 16, solid: false },
    { id: 'shrub_4', kind: 'shrub', tileX: 12, tileY: 23, solid: false },
  ],
  npcs: [
    { npcId: 'npc_sera', tileX: 15, tileY: 15, facing: 'right' },
    { npcId: 'npc_rowan', tileX: 21, tileY: 9, facing: 'down' },
    { npcId: 'npc_maren', tileX: 29, tileY: 16, facing: 'left' },
    { npcId: 'npc_bram', tileX: 9, tileY: 18, facing: 'right' },
    { npcId: 'npc_mirella', tileX: 8, tileY: 9, facing: 'down' },
    { npcId: 'npc_pip', tileX: 10, tileY: 9, facing: 'down' },
    { npcId: 'npc_corin', tileX: 20, tileY: 16, facing: 'left' },
  ],
  wildlife: [
    { kind: 'cat', tileX: 6, tileY: 9, name: 'Cinder' },
    { kind: 'bird', tileX: 18, tileY: 11 },
    { kind: 'bird', tileX: 25, tileY: 15 },
    { kind: 'bird', tileX: 14, tileY: 20 },
    { kind: 'butterfly', tileX: 31, tileY: 19 },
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
      label: 'Alderbrook Hills & Vault I',
      lockedText:
        'Beyond the mossy archway lies the hill road to Vault I (The Sunken Cistern). That region opens in Milestone 3—for now, gather clues from Sera, Rowan, Maren, and Mirella in Alderbrook!',
    },
  ],
};
