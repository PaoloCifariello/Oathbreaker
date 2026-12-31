import type { GroundTileType, MapDefinition } from '@/types/game';

export const VAULT1_PACK_ID = 'pack-region1-vault1';

// =============================================================================
// MAP 1: OLD MILL WOODS (44×28 — Sunlit Forest, Ruined Watermill & Vault I Steps)
// =============================================================================
function buildOldMillWoodsGround(): GroundTileType[][] {
  const W = 44;
  const H = 28;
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

  // Winding woodland millstream cutting east-west across the grove
  for (let x = 0; x < W; x++) {
    const cy = x < 14 ? 13 : x < 26 ? 12 : 13;
    fill(x, cy, 1, 2, 'water');
  }

  // Main trail from Alderbrook Hills north pass -> wooden mill bridge -> Vault I forecourt
  fill(19, 14, 3, 14, 'dirt');
  fill(19, 12, 3, 3, 'bridge');
  fill(19, 5, 3, 7, 'dirt');

  // Side path west to Ruined Watermill & Fire Rune Pedestal
  fill(10, 16, 10, 2, 'dirt');
  fill(9, 14, 8, 5, 'stone_plaza');
  // Hidden footpath behind mill to secret Oathblade chest
  fill(7, 17, 4, 4, 'dirt');

  // Ancient mossy stone forecourt in front of Vault I entrance
  fill(16, 2, 9, 5, 'stone_plaza');

  // Woodland wildflowers & rustling tall grass
  fill(4, 20, 12, 5, 'tall_grass');
  fill(24, 17, 12, 6, 'flowers');
  fill(25, 6, 11, 5, 'tall_grass');
  fill(5, 5, 10, 5, 'flowers');

  return grid;
}

export const OLD_MILL_WOODS_MAP: MapDefinition = {
  id: 'old_mill_woods',
  name: 'Old Mill Woods',
  subtitle: 'Ruined Watermill & Cracked Steps to Vault I',
  region: 'Region I — Alderbrook Valley',
  width: 44,
  height: 28,
  lightingPreset: 'golden_hour',
  spawnPoints: {
    south_pass: { tileX: 20, tileY: 25, facing: 'up' },
    from_vault1: { tileX: 20, tileY: 5, facing: 'down' },
  },
  ground: buildOldMillWoodsGround(),
  buildings: [],
  props: [
    // Cracked Vault I Stone Archway leading into The Sunken Cistern
    {
      id: 'vault1_outer_arch',
      kind: 'stone_arch',
      tileX: 20,
      tileY: 3,
      solid: false,
      examineTitle: 'Vault I — The Sunken Cistern',
      examineText:
        'A cracked bronze seal hangs broken above descending stone stairs. Cold, rushing water echoes below.',
    },
    {
      id: 'woods_entry_sign',
      kind: 'signpost',
      tileX: 18,
      tileY: 24,
      solid: true,
      examineTitle: 'Old Mill Woods',
      examineText:
        'WEST: Ruined Watermill & Ember Pedestal • NORTH: Vault I (The Sunken Cistern) • SOUTH: Alderbrook Hills.',
    },
    {
      id: 'woods_mud_prints',
      kind: 'muddy_prints',
      tileX: 20,
      tileY: 21,
      solid: false,
      examineTitle: 'Fresh Cistern Clay',
      examineText: 'The same damp river-clay tracks lead straight across the mill bridge toward Vault I.',
    },
    // Ruined Watermill landmark
    {
      id: 'woods_mill_wheel',
      kind: 'mill_wheel',
      tileX: 11,
      tileY: 14,
      solid: true,
      examineTitle: 'Ruined Watermill Wheel',
      examineText:
        'Moss-choked oak paddles frozen above the brook. Its stone race once fed the Cistern aqueducts.',
    },
    { id: 'woods_mill_barrel', kind: 'barrel', tileX: 15, tileY: 15, solid: true },
    { id: 'woods_mill_crate', kind: 'crate', tileX: 16, tileY: 15, solid: true },
    { id: 'woods_fissure', kind: 'tremor_fissure', tileX: 24, tileY: 9, solid: false },

    // Warm Trail Lanterns (stepped pixel halos)
    { id: 'woods_lantern_1', kind: 'lantern', tileX: 18, tileY: 14, solid: true, lightRadius: 68 },
    { id: 'woods_lantern_2', kind: 'lantern', tileX: 17, tileY: 5, solid: true, lightRadius: 68 },
    { id: 'woods_lantern_3', kind: 'lantern', tileX: 23, tileY: 5, solid: true, lightRadius: 68 },

    // Organic Forest Framing (all 4 silhouettes)
    { id: 'w_oak_1', kind: 'oak_tree', tileX: 4, tileY: 19, solid: true },
    { id: 'w_pine_1', kind: 'pine_tree', tileX: 8, tileY: 23, solid: true },
    { id: 'w_birch_1', kind: 'birch_tree', tileX: 14, tileY: 22, solid: true },
    { id: 'w_cyp_1', kind: 'cypress_tree', tileX: 25, tileY: 21, solid: true },
    { id: 'w_oak_2', kind: 'oak_tree', tileX: 30, tileY: 19, solid: true },
    { id: 'w_pine_2', kind: 'pine_tree', tileX: 36, tileY: 22, solid: true },
    { id: 'w_birch_2', kind: 'birch_tree', tileX: 39, tileY: 16, solid: true },
    { id: 'w_oak_3', kind: 'oak_tree', tileX: 6, tileY: 7, solid: true },
    { id: 'w_pine_3', kind: 'pine_tree', tileX: 11, tileY: 4, solid: true },
    { id: 'w_cyp_2', kind: 'cypress_tree', tileX: 14, tileY: 8, solid: true },
    { id: 'w_birch_3', kind: 'birch_tree', tileX: 27, tileY: 6, solid: true },
    { id: 'w_oak_4', kind: 'oak_tree', tileX: 33, tileY: 4, solid: true },
    { id: 'w_pine_4', kind: 'pine_tree', tileX: 38, tileY: 8, solid: true },
    { id: 'w_oak_5', kind: 'oak_tree', tileX: 3, tileY: 3, solid: true },
    { id: 'w_reeds_1', kind: 'reeds', tileX: 16, tileY: 13, solid: false },
    { id: 'w_reeds_2', kind: 'reeds', tileX: 25, tileY: 13, solid: false },
    { id: 'w_lily_1', kind: 'lilypad', tileX: 28, tileY: 13, solid: false },
    { id: 'w_lily_2', kind: 'lilypad', tileX: 8, tileY: 13, solid: false },
  ],
  npcs: [],
  // Encounter 1 of 4: Two relic-looters guarding the Vault I steps
  enemies: [
    { spawnId: 'woods_looter_1', enemyId: 'enemy_relic_looter', tileX: 18, tileY: 8, patrolRadius: 18 },
    { spawnId: 'woods_looter_2', enemyId: 'enemy_moss_goblin', tileX: 23, tileY: 9, patrolRadius: 18 },
  ],
  chests: [
    {
      id: 'chest_old_mill_blade',
      tileX: 8,
      tileY: 19,
      gold: 40,
      items: [
        { itemId: 'wpn_oathbreaker_edge', qty: 1 },
        { itemId: 'cons_bread', qty: 1 },
      ],
      examineText:
        'Hidden behind the millstones: 40 Gold, Hearth Honey Bread, and the Cistern Oathblade!',
    },
  ],
  puzzles: {
    packId: VAULT1_PACK_ID,
    pedestals: [
      {
        id: 'pedestal_woods_fire',
        tileX: 13,
        tileY: 16,
        element: 'fire',
        title: 'Ember Rune Pedestal',
        examineText:
          'Warm amber fire coils up your palm! Press [Q] or Right-Click to cast Fire Runes at foes or cold braziers.',
      },
    ],
  },
  wildlife: [
    { kind: 'bird', tileX: 16, tileY: 20 },
    { kind: 'bird', tileX: 28, tileY: 9 },
    { kind: 'butterfly', tileX: 27, tileY: 19 },
    { kind: 'butterfly', tileX: 9, tileY: 8 },
  ],
  portals: [
    {
      id: 'portal_woods_south',
      tileX: 19,
      tileY: 27,
      tileW: 3,
      tileH: 1,
      label: 'Return to Alderbrook Hills',
      targetMapId: 'alderbrook_hills',
      targetSpawnId: 'from_old_mill',
    },
    {
      id: 'portal_enter_vault1',
      tileX: 19,
      tileY: 1,
      tileW: 3,
      tileH: 2,
      label: 'Enter Vault I: The Sunken Cistern',
      targetMapId: 'vault1_cistern',
      targetSpawnId: 'vault_entry',
    },
  ],
};

// =============================================================================
// MAP 2: VAULT I — THE SUNKEN CISTERN (42×36 — 6 Interconnected Rooms, 3 Puzzles)
// =============================================================================
function buildVault1Ground(): GroundTileType[][] {
  const W = 42;
  const H = 36;
  // Solid Vault masonry everywhere by default, then carve each of the 6 rooms cleanly!
  const grid: GroundTileType[][] = Array.from({ length: H }, () =>
    Array.from({ length: W }, () => 'int_wall' as GroundTileType),
  );

  const fill = (x0: number, y0: number, w: number, h: number, t: GroundTileType) => {
    for (let y = Math.max(0, y0); y < Math.min(H, y0 + h); y++) {
      for (let x = Math.max(0, x0); x < Math.min(W, x0 + w); x++) {
        grid[y]![x] = t;
      }
    }
  };

  // Room 1: South Entry Vestibule (x=15..26, y=27..33) + South Exit Stairway (x=19..22, y=34..35)
  fill(15, 27, 12, 7, 'stone_floor');
  fill(19, 34, 4, 2, 'stone_plaza');
  // Open archway north into Central Atrium
  fill(19, 25, 4, 2, 'stone_plaza');
  // Corridor east into East Brazier Gallery
  fill(27, 29, 3, 3, 'stone_floor');

  // Room 2: Central Flooded Atrium (x=13..28, y=14..24)
  fill(13, 14, 16, 11, 'stone_plaza');
  // Permanent deep flanking cistern canals separating South Rim (y=22..24) from North Rim (y=14..15)
  fill(13, 16, 5, 6, 'water');
  fill(24, 16, 5, 6, 'water');
  // Center sunken causeway (x=18..23, y=16..21) stays stone_plaza underneath; flooded by Sluice Valve cover until drained!

  // Shortcut Gate #1 passage connecting Central Atrium <-> East Brazier Gallery
  fill(29, 22, 1, 2, 'stone_plaza');
  // West archway into West Millrace
  fill(12, 22, 1, 2, 'stone_plaza');

  // Room 3: East Brazier Gallery (x=30..38, y=17..32)
  fill(30, 22, 9, 11, 'stone_floor');
  // Frost Pedestal Alcove at north end of East Gallery (gated at y=21 until both braziers are lit!)
  fill(30, 17, 9, 4, 'stone_plaza');
  fill(33, 21, 3, 1, 'stone_plaza');

  // Room 4: West Millrace (x=3..11, y=15..25)
  fill(3, 15, 9, 11, 'stone_floor');
  // Rushing millrace canal cutting across y=19..20 (center x=6..8 is stone_floor covered by Frost Freeze-Gate!)
  fill(3, 19, 3, 2, 'water');
  fill(9, 19, 3, 2, 'water');
  fill(6, 19, 3, 2, 'stone_plaza');

  // Room 5: Lower Sunken Crypt (x=13..28, y=10..15)
  fill(13, 10, 16, 4, 'stone_floor');
  // Iron Portcullis passage at x=19..22, y=9 into Sanctum of the First Oath
  fill(19, 9, 4, 1, 'stone_plaza');

  // Room 6: Sanctum of the First Oath (x=13..28, y=2..8) — Intimate Living Chamber Twist!
  fill(13, 2, 16, 7, 'stone_floor');
  // Warm velvet living rug around the fireplace & armchair (stark visual contrast to cold dungeon!)
  fill(17, 3, 8, 3, 'rug');

  return grid;
}

function buildAtriumDrainTiles(): Array<{ tileX: number; tileY: number; drainedTile: GroundTileType }> {
  const tiles: Array<{ tileX: number; tileY: number; drainedTile: GroundTileType }> = [];
  for (let y = 16; y <= 21; y++) {
    for (let x = 18; x <= 23; x++) {
      tiles.push({ tileX: x, tileY: y, drainedTile: 'stone_plaza' });
    }
  }
  return tiles;
}

export const VAULT1_CISTERN_MAP: MapDefinition = {
  id: 'vault1_cistern',
  name: 'Vault I: The Sunken Cistern',
  subtitle: 'Flooded Atrium & Sanctum of the First Oath',
  region: 'Region I — Vault I',
  width: 42,
  height: 36,
  lightingPreset: 'dusk',
  spawnPoints: {
    vault_entry: { tileX: 20, tileY: 32, facing: 'up' },
    from_watchtower: { tileX: 25, tileY: 4, facing: 'left' },
  },
  ground: buildVault1Ground(),
  buildings: [],
  props: [
    // Room 1: Entry Vestibule — Cracked Oath Relief (5 figures + 6th chiselled away!)
    {
      id: 'vault1_oath_relief',
      kind: 'oath_relief',
      tileX: 20,
      tileY: 28,
      solid: true,
      examineTitle: 'Bas-Relief of the First Oath',
      examineText:
        'Five knights stand carved in limestone. Beside them, a sixth figure has been violently chiselled out—only empty gouges remain.',
      onExamineFlag: 'inspected_vault1_relief',
      onExamineEffects: [
        {
          type: 'addClue',
          clueId: 'clue_erased_sixth',
          title: 'The Chiselled Sixth',
          text: 'Vault I’s entry relief once showed six Oathkeepers—someone deliberately erased the sixth figure.',
        },
        {
          type: 'advanceQuest',
          questId: 'mq_ironbound_silence',
          stageId: 'uncover_sanctum',
        },
      ],
    },
    { id: 'v1_lantern_entry_l', kind: 'lantern', tileX: 17, tileY: 31, solid: true, lightRadius: 68 },
    { id: 'v1_lantern_entry_r', kind: 'lantern', tileX: 24, tileY: 31, solid: true, lightRadius: 68 },

    // Room 2: Central Atrium Warm Torches
    { id: 'v1_lantern_atr_sw', kind: 'lantern', tileX: 16, tileY: 23, solid: true, lightRadius: 64 },
    { id: 'v1_lantern_atr_se', kind: 'lantern', tileX: 25, tileY: 23, solid: true, lightRadius: 64 },
    { id: 'v1_lantern_atr_nw', kind: 'lantern', tileX: 16, tileY: 14, solid: true, lightRadius: 64 },
    { id: 'v1_lantern_atr_ne', kind: 'lantern', tileX: 25, tileY: 14, solid: true, lightRadius: 64 },
    {
      id: 'v1_atrium_plaque',
      kind: 'signpost',
      tileX: 20,
      tileY: 23,
      solid: true,
      examineTitle: 'Flooded Atrium Causeway',
      examineText:
        'Dark cistern water submerges the north bridge. The main bronze sluice wheel lies across the West Millrace.',
    },

    // Visual Signposting: Barred viewport showing glowing blue Frost Pedestal from Central Atrium!
    {
      id: 'v1_frost_viewport',
      kind: 'barred_viewport',
      tileX: 29,
      tileY: 19,
      solid: true,
      examineTitle: 'Iron-Barred Alcove Grate',
      examineText:
        'A pale cyan Frost pedestal glows beyond the bars—reachable from the East Brazier Gallery.',
    },
    // Room 3: East Gallery Lantern
    { id: 'v1_lantern_east', kind: 'lantern', tileX: 34, tileY: 30, solid: true, lightRadius: 64 },

    // Room 4: West Millrace Lantern
    { id: 'v1_lantern_west', kind: 'lantern', tileX: 10, tileY: 23, solid: true, lightRadius: 64 },

    // Room 5: Lower Sunken Crypt hint & torches
    { id: 'v1_lantern_crypt_l', kind: 'lantern', tileX: 14, tileY: 11, solid: true, lightRadius: 64 },
    { id: 'v1_lantern_crypt_r', kind: 'lantern', tileX: 27, tileY: 11, solid: true, lightRadius: 64 },
    {
      id: 'v1_crypt_sign',
      kind: 'signpost',
      tileX: 23,
      tileY: 13,
      solid: true,
      examineTitle: 'Sanctum Counterweight Plate',
      examineText:
        'The iron portcullis only stays raised while weight holds down the violet rune plate. Cast Shadow Rune [Q] on the plate!',
    },

    // Room 6: THE STARK VISUAL TWIST — Silent Lived-In Chamber + Real Two-Way Watchtower Trapdoor!
    {
      id: 'v1_sanctum_hearth',
      kind: 'hearth_fire',
      tileX: 20,
      tileY: 2,
      solid: true,
      lightRadius: 84,
      examineTitle: 'Warm Cedar Hearth',
      examineText:
        'Still-glowing cedar logs crackle softly—the exact resinous ash from Sir Haldor’s barred watchtower.',
    },
    {
      id: 'v1_sanctum_chair',
      kind: 'sanctum_chair',
      tileX: 18,
      tileY: 4,
      solid: true,
      examineTitle: 'Worn Velvet Armchair',
      examineText:
        'No monster cage, no treasure hoard—someone lived quietly beside this hearth for decades.',
    },
    {
      id: 'v1_sanctum_keepsakes',
      kind: 'sanctum_keepsakes',
      tileX: 21,
      tileY: 4,
      solid: true,
      examineTitle: 'Warm Teacup & Snapped Key Clasp',
      examineText:
        'A steaming teacup sits beside a snapped bronze key clasp and a blank wax-stamped seal—the stolen Vault-Key is gone.',
      onExamineFlag: 'inspected_sanctum_keepsakes',
    },
    {
      id: 'v1_sanctum_coins',
      kind: 'coin_stack',
      tileX: 23,
      tileY: 4,
      solid: false,
      examineTitle: 'Freshly Chiselled Silver Coins',
      examineText:
        'Dozens of silver coins with the royal crest scraped cleanly off—matching the coin left on Haldor’s tongue.',
      onExamineFlag: 'inspected_sanctum_coins',
    },
    {
      id: 'v1_sanctum_tunnel',
      kind: 'tunnel_grille',
      tileX: 26,
      tileY: 3,
      solid: true,
      examineTitle: 'Ajar Stone Tunnel Shaft',
      examineText:
        'Decades of tally marks scratch the stone beside a worn Watchtower crest; cool night air drifts down from above.',
      onExamineFlag: 'vault1_twist_witnessed',
      onExamineEffects: [
        {
          type: 'addClue',
          clueId: 'clue_vault1_twist',
          title: 'The Watchtower Shaft',
          text: 'Vault I’s warm sanctum connects via a hidden ladder shaft straight up into Sir Haldor’s Watchtower.',
        },
        { type: 'completeQuest', questId: 'mq_ironbound_silence' },
        { type: 'addGold', amount: 60 },
        { type: 'giveItem', itemId: 'mat_runeshard', qty: 1 },
      ],
      portalOnInteract: {
        targetMapId: 'alderbrook_tower_int',
        targetSpawnId: 'from_vault_tunnel',
        actionHint: 'Climb',
      },
    },
    { id: 'v1_sanctum_shelf', kind: 'wall_shelf', tileX: 15, tileY: 2, solid: true },
  ],
  npcs: [],
  // Encounters 2, 3, and 4 (Boss) — scarce, deliberate, zero respawning hallway mobs!
  enemies: [
    {
      spawnId: 'vault1_east_construct',
      enemyId: 'enemy_cistern_construct',
      tileX: 34,
      tileY: 24,
      patrolRadius: 20,
    },
    {
      spawnId: 'vault1_west_warden',
      enemyId: 'enemy_vault_sentinel',
      tileX: 7,
      tileY: 23,
      patrolRadius: 12,
    },
    {
      spawnId: 'vault1_boss_automaton',
      enemyId: 'enemy_ironbound_automaton',
      tileX: 20,
      tileY: 6,
      patrolRadius: 24,
    },
  ],
  chests: [
    {
      id: 'chest_vault1_west',
      tileX: 4,
      tileY: 16,
      gold: 35,
      items: [
        { itemId: 'mat_runeshard', qty: 1 },
        { itemId: 'cons_bread', qty: 1 },
      ],
      examineText: 'Beside the sluice mechanism: 35 Gold, a Raw Runeshard, and Hearth Honey Bread.',
    },
  ],
  puzzles: {
    packId: VAULT1_PACK_ID,
    // Puzzle 1: Two Fire Braziers open Shortcut Gate #1 + Frost Pedestal Alcove
    braziers: [
      { id: 'brazier_east_1', tileX: 32, tileY: 26, groupId: 'east_braziers' },
      { id: 'brazier_east_2', tileX: 36, tileY: 26, groupId: 'east_braziers' },
    ],
    gates: [
      {
        id: 'gate_east_shortcut',
        openedByGroupId: 'east_braziers',
        tiles: [
          { tileX: 29, tileY: 22 },
          { tileX: 29, tileY: 23 },
        ],
      },
      {
        id: 'gate_frost_alcove',
        openedByGroupId: 'east_braziers',
        tiles: [
          { tileX: 33, tileY: 21 },
          { tileX: 34, tileY: 21 },
          { tileX: 35, tileY: 21 },
        ],
      },
    ],
    // Puzzle 2: Frost Freeze-Gate across West Millrace + Main Sluice Valve draining Central Atrium
    freezeGates: [
      {
        id: 'freeze_west_millrace',
        waterfallTileX: 7,
        waterfallTileY: 18,
        durationMs: 8500,
        bridgeTiles: [
          { tileX: 6, tileY: 19 },
          { tileX: 7, tileY: 19 },
          { tileX: 8, tileY: 19 },
          { tileX: 6, tileY: 20 },
          { tileX: 7, tileY: 20 },
          { tileX: 8, tileY: 20 },
        ],
      },
    ],
    valves: [
      {
        id: 'valve_main_sluice',
        tileX: 7,
        tileY: 16,
        packId: VAULT1_PACK_ID,
        label: 'Main Cistern Sluice Wheel',
        drainsTiles: buildAtriumDrainTiles(),
        calmsFreezeGateIds: ['freeze_west_millrace'],
      },
    ],
    // Puzzle 3: Shadow Echo Pressure Plate opening Sanctum Portcullis (+ far-side permanent latch!)
    pressureGates: [
      {
        id: 'gate_sanctum_portcullis',
        plateTileX: 25,
        plateTileY: 12,
        gateTiles: [
          { tileX: 19, tileY: 9 },
          { tileX: 20, tileY: 9 },
          { tileX: 21, tileY: 9 },
          { tileX: 22, tileY: 9 },
        ],
        latchLeverTile: { tileX: 24, tileY: 8 },
      },
    ],
    // Guaranteed Rune Pedestals inside Vault I (zero soft-locks!)
    pedestals: [
      {
        id: 'pedestal_vault_frost',
        tileX: 34,
        tileY: 18,
        element: 'frost',
        title: 'Frost Rune Pedestal',
        examineText:
          'Crystalline frost coats your knuckles! Press [R] to cycle to Frost, then [Q] to chill foes or freeze rushing waterfalls.',
      },
      {
        id: 'pedestal_vault_shadow',
        tileX: 15,
        tileY: 12,
        element: 'shadow',
        title: 'Shadow Rune Pedestal',
        examineText:
          'A violet afterimage mirrors your stance! Cycle [R] to Shadow and cast [Q] on stone plates to leave a weighted Shadow Echo.',
      },
    ],
  },
  wildlife: [],
  portals: [
    {
      id: 'portal_vault1_exit',
      tileX: 19,
      tileY: 35,
      tileW: 4,
      tileH: 1,
      label: 'Ascend to Old Mill Woods',
      targetMapId: 'old_mill_woods',
      targetSpawnId: 'from_vault1',
    },
  ],
};
