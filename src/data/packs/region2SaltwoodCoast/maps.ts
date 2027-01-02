import { paintRect, parseTerrainGrid } from '@/data/mapBuilder';
import type { GroundTileType, MapDefinition } from '@/types/game';

const COASTAL_LEGEND: Readonly<Record<string, GroundTileType>> = {
  '.': 'grass',
  ',': 'tall_grass',
  '*': 'flowers',
  R: 'sandstone_road',
  P: 'stone_plaza',
  C: 'cobble',
  W: 'wet_cobble',
  D: 'dock_plank',
  S: 'coastal_sand',
  '#': 'cliff_rock',
  '~': 'turquoise_sea',
  '=': 'deep_sea_water',
};

// =============================================================================
// MAP 1: SALTWOOD CLIFF ROAD (56x36, Sun-Bleached Coastal Ridge)
// =============================================================================
function buildCliffRoadGround(): GroundTileType[][] {
  // Base 56x36 coastal bluff topology built via validated parseTerrainGrid + regional paintRect
  const baseRows = Array.from({ length: 36 }, (_, y) => {
    if (y <= 3) return '#'.repeat(56);
    if (y === 4) return '############..########..##########.......###############';
    if (y >= 29) return '~'.repeat(56);
    if (y === 28) return '####~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~';
    if (y === 27) return '###########~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~##########';
    if (y === 26) return '######################~~~~~~~~~~~~~~####################';
    return '.'.repeat(56);
  });

  const grid = parseTerrainGrid(baseRows, COASTAL_LEGEND);

  // Sweeping sun-bleached sandstone coastal highway (West Alderbrook Pass -> East Harbor Arch)
  paintRect(grid, 0, 17, 19, 3, 'sandstone_road');
  paintRect(grid, 17, 18, 16, 3, 'sandstone_road');
  paintRect(grid, 31, 17, 25, 3, 'sandstone_road');

  // North Smuggler Ruin Alcove & spur track
  paintRect(grid, 15, 11, 3, 7, 'sandstone_road');
  paintRect(grid, 13, 6, 9, 6, 'stone_plaza');
  paintRect(grid, 12, 5, 1, 7, 'cliff_rock');
  paintRect(grid, 22, 5, 1, 5, 'cliff_rock');

  // Scenic Sea Overlook Terrace jutting over the turquoise cliffs
  paintRect(grid, 24, 20, 4, 3, 'sandstone_road');
  paintRect(grid, 22, 22, 9, 4, 'stone_plaza');

  // North Tide-Cove Detour descending onto coastal sand toward Vault II Sea-Cave Arch
  paintRect(grid, 37, 11, 3, 7, 'sandstone_road');
  paintRect(grid, 34, 5, 9, 7, 'coastal_sand');
  paintRect(grid, 33, 4, 1, 7, 'cliff_rock');

  // Sealed Cliff-Cut Toll Chokepoint (x=42..44): impassable cliff rock edge-to-edge north & south
  // of the 3-tile sandstone highway (y=17..19) so there is zero open-grass bypass!
  paintRect(grid, 43, 4, 2, 13, 'cliff_rock'); // North bluff wall (y=4..16)
  paintRect(grid, 42, 14, 1, 3, 'cliff_rock'); // Tight north pier shoulder against arch (y=14..16)
  paintRect(grid, 42, 20, 3, 8, 'cliff_rock'); // South retaining cliff wall straight into sea bluff (y=20..27)

  // Coastal cliff-edge meadow pockets (tall grass & sunlit coastal wildflowers)
  paintRect(grid, 3, 9, 7, 5, 'tall_grass');
  paintRect(grid, 5, 22, 9, 3, 'flowers');
  paintRect(grid, 24, 9, 7, 5, 'flowers');
  paintRect(grid, 34, 22, 8, 3, 'tall_grass');
  paintRect(grid, 46, 9, 6, 5, 'tall_grass');
  paintRect(grid, 46, 22, 6, 3, 'flowers');

  // Small southern sandy shelf visible below the bluff (strictly west of the retaining wall)
  paintRect(grid, 14, 26, 7, 1, 'coastal_sand');
  paintRect(grid, 36, 26, 5, 1, 'coastal_sand');

  return grid;
}

export const SALTWOOD_CLIFF_ROAD_MAP: MapDefinition = {
  id: 'saltwood_cliff_road',
  name: 'Saltwood Cliff Road',
  subtitle: 'Sun-Bleached Bluffs & Turquoise Sea Overlooks',
  region: 'Region II — Saltwood Coast',
  isSafeZone: false,
  isInterior: false,
  width: 56,
  height: 36,
  lightingPreset: 'coastal_day',
  spawnPoints: {
    west_crossroads: { tileX: 3, tileY: 18, facing: 'right' },
    from_harbor: { tileX: 52, tileY: 18, facing: 'left' },
  },
  ground: buildCliffRoadGround(),
  buildings: [],
  props: [
    // Crossroads Signpost bound to node_saltwood_coast (World Map fast travel once reached!)
    {
      id: 'cliff_crossroads_sign',
      kind: 'signpost',
      tileX: 6,
      tileY: 16,
      solid: true,
      examineTitle: 'Saltwood Cliff Signpost',
      examineText: 'WEST: Alderbrook Valley • EAST: Saltwood Harbor • NORTH COVE: Tide-Sunken Sanctum.',
    },
    // Scenic Spyglass Plinth overlooking Saltwood Bay
    {
      id: 'cliff_spyglass',
      kind: 'spyglass_plinth',
      tileX: 26,
      tileY: 24,
      solid: true,
      examineTitle: 'Brass Coast Spyglass',
      examineText: 'Saltwood Beacon glints east above terracotta roofs; far below, tidewater swirls inside a sea arch.',
    },
    // Smuggler Ruin Props (chest lives in `chests` array below)
    { id: 'cliff_ruin_crate1', kind: 'crate', tileX: 14, tileY: 9, solid: true },
    { id: 'cliff_ruin_barrel1', kind: 'barrel', tileX: 20, tileY: 8, solid: true },
    {
      id: 'cliff_ruin_brazier',
      kind: 'hearth_fire',
      tileX: 19,
      tileY: 7,
      solid: true,
      lightRadius: 56,
      examineTitle: 'Salt-Crusted Watch Brazier',
      examineText: 'Still faintly warm from corsair driftwood embers.',
    },
    // Vault II Exterior Sea-Cave Arch Stub (opens in Pass C when tide recedes)
    {
      id: 'cliff_sea_cave_arch',
      kind: 'sea_cave_arch',
      tileX: 38,
      tileY: 5,
      solid: true,
      examineTitle: 'Tide-Sunken Sanctum Arch',
      examineText: 'High surf foams across six carved Oath rings. The sea-sluice holds the vault sealed until low tide.',
    },
    {
      id: 'cliff_cove_skiff',
      kind: 'boat_skiff',
      tileX: 35,
      tileY: 9,
      solid: true,
      examineTitle: 'Beached Scholar Skiff',
      examineText: 'Chalk tally marks line the gunwale--someone measured the cove tide hours ago.',
    },
    // Warm Road Lanterns guiding eye from west pass to east harbor approach
    { id: 'cliff_lantern_w', kind: 'lantern', tileX: 8, tileY: 16, solid: true, lightRadius: 62 },
    { id: 'cliff_lantern_mid', kind: 'lantern', tileX: 26, tileY: 21, solid: true, lightRadius: 62 },
    { id: 'cliff_lantern_cove', kind: 'lantern', tileX: 36, tileY: 16, solid: true, lightRadius: 62 },
    // Ruined sandstone toll arch framing the cliff-cut chokepoint (x=43, y=17)
    {
      id: 'cliff_toll_arch',
      kind: 'stone_arch',
      tileX: 43,
      tileY: 17,
      solid: false,
      examineTitle: 'Ruined Cliff Toll Arch',
      examineText: 'Old harbor customs stones--corsairs have strung rope across the sandstone pillars.',
    },
    { id: 'cliff_lantern_e', kind: 'lantern', tileX: 50, tileY: 16, solid: true, lightRadius: 64 },
    { id: 'cliff_bench', kind: 'bench', tileX: 24, tileY: 24, solid: true },
    // Silent road micro-details (reusing existing props, zero new art)
    {
      id: 'cliff_smuggler_fire',
      kind: 'woodpile',
      tileX: 14,
      tileY: 14,
      solid: true,
      examineTitle: 'Cooling Smuggler Campfire',
      examineText:
        'Gray driftwood ash and cracked mussel shells sit cold beside a circle of soot-blackened stones.',
    },
    {
      id: 'cliff_warning_ribbon',
      kind: 'signpost',
      tileX: 21,
      tileY: 25,
      solid: true,
      examineTitle: 'Faded Cliff Warning Post',
      examineText:
        'A salt-faded red ribbon snaps in the gale where loose sandstone drops straight to foam.',
    },
    {
      id: 'cliff_toll_boot',
      kind: 'muddy_prints',
      tileX: 39,
      tileY: 19,
      solid: false,
      examineTitle: 'Scuffed Prints & Lost Boot',
      examineText:
        'A split leather boot lies tossed beside dragged heel marks just short of the toll arch.',
    },
    // Mediterranean coastal cypress & pine framing
    { id: 'cliff_cypress_1', kind: 'cypress_tree', tileX: 4, tileY: 7, solid: true },
    { id: 'cliff_cypress_2', kind: 'cypress_tree', tileX: 9, tileY: 11, solid: true },
    { id: 'cliff_pine_1', kind: 'pine_tree', tileX: 7, tileY: 21, solid: true },
    { id: 'cliff_cypress_3', kind: 'cypress_tree', tileX: 25, tileY: 7, solid: true },
    { id: 'cliff_oak_1', kind: 'oak_tree', tileX: 29, tileY: 11, solid: true },
    { id: 'cliff_cypress_4', kind: 'cypress_tree', tileX: 46, tileY: 7, solid: true },
    { id: 'cliff_pine_2', kind: 'pine_tree', tileX: 51, tileY: 11, solid: true },
    { id: 'cliff_cypress_5', kind: 'cypress_tree', tileX: 48, tileY: 22, solid: true },
    { id: 'cliff_shrub_1', kind: 'shrub', tileX: 11, tileY: 21, solid: false },
    { id: 'cliff_shrub_2', kind: 'shrub', tileX: 33, tileY: 21, solid: false },
  ],
  npcs: [],
  chests: [
    {
      id: 'chest_cliff_ruin',
      tileX: 15,
      tileY: 8,
      gold: 45,
      items: [
        { itemId: 'mat_runeshard', qty: 2 },
        { itemId: 'cons_salt_flatbread', qty: 1 },
      ],
      examineText:
        'Inside the weathered smuggler chest lie 45 Gold, 2 Raw Runeshards, and a Saltwood Rosemary Flatbread!',
    },
  ],
  enemies: [
    // Two wary toll-arch corsairs placed cleanly east of the 52x40 arch lintel on open sandstone_road
    // (zero arch-lintel clipping; center lane y=18 opens cleanly once toll is paid!)
    {
      spawnId: 'corsair_toll_north',
      enemyId: 'enemy_salt_corsair',
      tileX: 46,
      tileY: 17,
      facing: 'left',
      patrolRadius: 14,
      hostileWhenFact: 'saltwood.cliffTollHostile',
      peacefulWhenFact: 'saltwood.cliffTollResolved',
    },
    {
      spawnId: 'corsair_toll_south',
      enemyId: 'enemy_salt_corsair',
      tileX: 46,
      tileY: 19,
      facing: 'left',
      patrolRadius: 14,
      hostileWhenFact: 'saltwood.cliffTollHostile',
      peacefulWhenFact: 'saltwood.cliffTollResolved',
    },
  ],
  triggers: [
    {
      id: 'trig_cliff_toll_shakedown',
      tileX: 41,
      tileY: 16,
      tileW: 5,
      tileH: 5,
      speakerId: 'npc_corsair_leader',
      requireLivingHostileFact: 'saltwood.cliffTollHostile',
      when: [
        { fact: 'saltwood.cliffTollResolved', op: 'neq', value: true },
        { fact: 'saltwood.cliffTollHostile', op: 'neq', value: true },
      ],
    },
  ],
  wildlife: [
    { kind: 'gull', tileX: 14, tileY: 24 },
    { kind: 'gull', tileX: 28, tileY: 26 },
    { kind: 'gull', tileX: 42, tileY: 25 },
    { kind: 'gull', tileX: 39, tileY: 10 },
    { kind: 'butterfly', tileX: 8, tileY: 22 },
  ],
  portals: [
    {
      id: 'portal_west_alderbrook',
      tileX: 0,
      tileY: 17,
      tileW: 2,
      tileH: 3,
      label: 'Alderbrook Valley (East Road)',
      targetMapId: 'alderbrook',
      targetSpawnId: 'east_road',
    },
    {
      id: 'portal_east_harbor',
      tileX: 54,
      tileY: 17,
      tileW: 2,
      tileH: 3,
      label: 'Saltwood Harbor',
      targetMapId: 'saltwood_harbor',
      targetSpawnId: 'harbor_west_gate',
    },
  ],
};

// =============================================================================
// MAP 2: SALTWOOD HARBOR (44x32, Sunlit Safe Town + Piers + Under-Dock Tunnel)
// =============================================================================
function buildSaltwoodHarborGround(): GroundTileType[][] {
  const baseRows = Array.from({ length: 32 }, (_, y) => {
    if (y <= 2) return '#'.repeat(44);
    if (y === 3) return '####....................................####';
    if (y >= 26) return '='.repeat(44);
    if (y >= 20) return '~'.repeat(44);
    return '.'.repeat(44);
  });

  const grid = parseTerrainGrid(baseRows, COASTAL_LEGEND);

  // West Sandstone Road entering from Saltwood Cliff Road
  paintRect(grid, 0, 12, 8, 3, 'sandstone_road');

  // Sunlit Limestone Harbor Plaza & Terraced Promenade
  paintRect(grid, 6, 10, 32, 9, 'stone_plaza');
  paintRect(grid, 5, 19, 36, 1, 'cobble'); // Sea-wall quay coping

  // Western Sandy Cove beside the Beacon Pier
  paintRect(grid, 1, 16, 5, 4, 'coastal_sand');
  paintRect(grid, 1, 20, 4, 2, 'coastal_sand');

  // Timber Beacon Pier (West) & Fishing Mooring Pier (Center)
  paintRect(grid, 8, 20, 6, 6, 'dock_plank');
  paintRect(grid, 20, 20, 9, 5, 'dock_plank');

  // SE Covered Under-Dock Stone Steps leading down to Saltwood Quay Alley
  paintRect(grid, 34, 19, 7, 5, 'wet_cobble');
  paintRect(grid, 41, 19, 3, 5, 'cliff_rock');

  // Sunlit coastal garden beds framing buildings
  paintRect(grid, 14, 6, 3, 4, 'flowers');
  paintRect(grid, 26, 6, 3, 4, 'flowers');
  paintRect(grid, 37, 6, 4, 4, 'flowers');

  return grid;
}

export const SALTWOOD_HARBOR_MAP: MapDefinition = {
  id: 'saltwood_harbor',
  name: 'Saltwood Harbor',
  subtitle: 'Limestone Quays, Saltwood Beacon & Scholar Enclave',
  region: 'Region II — Saltwood Coast',
  isSafeZone: true,
  isInterior: false,
  width: 44,
  height: 32,
  lightingPreset: 'coastal_day',
  spawnPoints: {
    harbor_west_gate: { tileX: 3, tileY: 13, facing: 'right' },
    from_quay_alley: { tileX: 37, tileY: 22, facing: 'left' },
  },
  ground: buildSaltwoodHarborGround(),
  buildings: [
    {
      id: 'salt_lantern_inn',
      kind: 'tavern',
      name: 'The Salt & Lantern Inn',
      tileX: 6,
      tileY: 4,
      tileW: 7,
      tileH: 6,
      roofTone: 'terracotta',
      chimney: true,
      doorExamineText: 'Warm rosemary broth scents the doorway. Speak with Bess on the sunlit terrace.',
    },
    {
      id: 'scholar_enclave',
      kind: 'tower',
      name: 'Saltwood Scholar Enclave',
      tileX: 18,
      tileY: 4,
      tileW: 7,
      tileH: 6,
      roofTone: 'slate',
      chimney: false,
      doorExamineText: 'Copper wire and chalk diagrams line the archive windows. Magister Orla holds court outside.',
    },
    {
      id: 'toma_outfitter',
      kind: 'cottage_forsale',
      name: 'Toma\'s Coastal Outfitter',
      tileX: 30,
      tileY: 5,
      tileW: 6,
      tileH: 5,
      roofTone: 'terracotta',
      chimney: false,
      doorExamineText: 'Bolts of sun-bleached ochre and turquoise wool dry beneath the eaves. Talk to Toma.',
    },
  ],
  props: [
    // Harbor Signpost bound to node_saltwood_harbor
    {
      id: 'harbor_pier_sign',
      kind: 'signpost',
      tileX: 5,
      tileY: 15,
      solid: true,
      examineTitle: 'Saltwood Harbor Signpost',
      examineText: 'WEST: Saltwood Cliff Road • SOUTH: Beacon Pier • SE ARCH: Under-Dock Quay Alley.',
    },
    // Towering Saltwood Lighthouse Beacon on the West Pier
    {
      id: 'harbor_beacon',
      kind: 'lighthouse_beacon',
      tileX: 10,
      tileY: 22,
      solid: true,
      lightRadius: 88,
      examineTitle: 'Saltwood Lighthouse Beacon',
      examineText: 'A tall salt-white sandstone beacon guiding fishing skiffs clear of the Vault II reefs.',
    },
    // Scholar Enclave Practice Brazier (casting Fire Rune Q here completes Orla's Tier 1 proof!)
    {
      id: 'harbor_enclave_brazier',
      kind: 'hearth_fire',
      tileX: 18,
      tileY: 12,
      solid: true,
      lightRadius: 56,
      onRuneHitElement: 'fire',
      onRuneHitFact: 'saltwood.enclaveBrazierLit',
      onRuneHitToastKey: 'toast.orlaBrazierLit',
      examineTitle: 'Enclave Resonance Brazier',
      examineText: 'Copper-lined basin ready for a live Fire Rune spark.',
    },
    // Scholar Enclave Target Dummy (landing 3 Focus Pulse staff hits completes Orla's Tier 2 drill!)
    {
      id: 'harbor_enclave_dummy',
      kind: 'training_dummy',
      tileX: 19,
      tileY: 15,
      solid: true,
      dummyDrill: {
        fact: 'saltwood.staffDummyHits',
        targetCount: 3,
        requireAnimStyle: 'staff',
        requireFocusPulse: true,
        completeToastKey: 'toast.orlaDummyComplete',
      },
      examineTitle: 'Enclave Focus Target',
      examineText: 'Copper-banded practice post set out in the courtyard for Focus Pulse staff drills.',
    },
    // Covered Under-Dock Tide-Gate descending directly into Saltwood Quay Alley!
    {
      id: 'harbor_quay_tunnel_arch',
      kind: 'harbor_arch_stub',
      tileX: 39,
      tileY: 21,
      solid: true,
      examineTitle: 'Under-Dock Tide Tunnel',
      examineText: 'Covered limestone stairs descending beneath the piers toward Saltwood Quay Back Alley.',
      portalOnInteract: {
        targetMapId: 'saltwood_quay_alley',
        targetSpawnId: 'west_harbor_arch',
        actionHint: 'Enter',
      },
    },
    // Toma's Coastal Dye Cart & Harbor Dressing
    {
      id: 'harbor_dye_cart',
      kind: 'flower_cart',
      tileX: 35,
      tileY: 12,
      solid: true,
      examineTitle: 'Toma\'s Coastal Dye Rack',
      examineText: 'Clay jars of Adriatic turquoise and sun-bleached ochre pigment warming in the sun.',
    },
    { id: 'harbor_bench_1', kind: 'bench', tileX: 14, tileY: 15, solid: true },
    { id: 'harbor_bench_2', kind: 'bench', tileX: 27, tileY: 15, solid: true },
    { id: 'harbor_barrel_inn', kind: 'barrel', tileX: 13, tileY: 10, solid: true },
    { id: 'harbor_crate_toma', kind: 'crate', tileX: 29, tileY: 11, solid: true },
    { id: 'harbor_mooring_1', kind: 'mooring_post', tileX: 8, tileY: 25, solid: true },
    { id: 'harbor_mooring_2', kind: 'mooring_post', tileX: 13, tileY: 25, solid: true },
    {
      id: 'harbor_mooring_3',
      kind: 'mooring_post',
      tileX: 20,
      tileY: 24,
      solid: true,
      examineTitle: 'Soaked Debt Tally',
      examineText:
        'A salt-swollen debt tally hangs nailed to the piling, three names crossed out in tar.',
    },
    { id: 'harbor_mooring_4', kind: 'mooring_post', tileX: 28, tileY: 24, solid: true },
    {
      id: 'harbor_crescent_crate',
      kind: 'crate',
      tileX: 34,
      tileY: 21,
      solid: true,
      examineTitle: 'Scratched Harbor Crate',
      examineText:
        'Dragged across wet stone toward the under-dock stairs, its lid gouged with a crescent mark.',
    },
    { id: 'harbor_skiff_1', kind: 'boat_skiff', tileX: 16, tileY: 22, solid: false },
    { id: 'harbor_skiff_2', kind: 'boat_skiff', tileX: 31, tileY: 23, solid: false },
    // Harbor Dusk Lanterns
    { id: 'harbor_lantern_inn', kind: 'lantern', tileX: 12, tileY: 11, solid: true, lightRadius: 68 },
    { id: 'harbor_lantern_enclave', kind: 'lantern', tileX: 24, tileY: 11, solid: true, lightRadius: 68 },
    { id: 'harbor_lantern_pier', kind: 'lantern', tileX: 24, tileY: 20, solid: true, lightRadius: 66 },
    { id: 'harbor_lantern_tunnel', kind: 'lantern', tileX: 36, tileY: 20, solid: true, lightRadius: 64 },
    // Coastal Cypress Trees
    { id: 'harbor_cypress_w1', kind: 'cypress_tree', tileX: 3, tileY: 6, solid: true },
    { id: 'harbor_cypress_m1', kind: 'cypress_tree', tileX: 15, tileY: 5, solid: true },
    { id: 'harbor_cypress_m2', kind: 'cypress_tree', tileX: 27, tileY: 5, solid: true },
    { id: 'harbor_cypress_e1', kind: 'cypress_tree', tileX: 39, tileY: 6, solid: true },
    { id: 'harbor_planter_1', kind: 'planter', tileX: 17, tileY: 11, solid: true },
    { id: 'harbor_planter_2', kind: 'planter', tileX: 25, tileY: 11, solid: true },
  ],
  npcs: [
    {
      npcId: 'npc_bess',
      tileX: 9,
      tileY: 11,
      facing: 'down',
      activity: 'bar_tend',
      timeAnchors: {
        day: {
          x: 9,
          y: 11,
          facing: 'down',
          waypoints: [
            { x: 9, y: 11, facing: 'down', pauseMs: 4300 },
            { x: 7, y: 11, facing: 'down', pauseMs: 3500 },
          ],
        },
        dusk: {
          x: 11,
          y: 20,
          facing: 'down',
          waypoints: [
            { x: 11, y: 20, facing: 'down', pauseMs: 4500 },
            { x: 9, y: 20, facing: 'down', pauseMs: 3800 },
          ],
        },
      },
    },
    {
      npcId: 'npc_orla',
      tileX: 21,
      tileY: 11,
      facing: 'down',
      activity: 'craft',
      timeAnchors: {
        day: {
          x: 21,
          y: 11,
          facing: 'down',
          waypoints: [
            { x: 21, y: 11, facing: 'down', pauseMs: 4600 },
            { x: 21, y: 13, facing: 'left', pauseMs: 3600 },
          ],
        },
        dusk: { x: 23, y: 22, facing: 'down' },
      },
    },
    {
      npcId: 'npc_maren',
      tileX: 23,
      tileY: 12,
      facing: 'left',
      when: [{ fact: 'vault1.twistWitnessed', op: 'eq', value: true }],
    },
    {
      npcId: 'npc_toma',
      tileX: 33,
      tileY: 11,
      facing: 'down',
      activity: 'craft',
      timeAnchors: {
        day: {
          x: 33,
          y: 11,
          facing: 'down',
          waypoints: [
            { x: 33, y: 11, facing: 'down', pauseMs: 4200 },
            { x: 30, y: 11, facing: 'left', pauseMs: 3500 },
          ],
        },
        dusk: { x: 33, y: 13, facing: 'down' },
      },
    },
  ],
  wildlife: [
    { kind: 'gull', tileX: 12, tileY: 26 },
    { kind: 'gull', tileX: 24, tileY: 25 },
    { kind: 'gull', tileX: 34, tileY: 26 },
    { kind: 'bird', tileX: 16, tileY: 14 },
  ],
  portals: [
    {
      id: 'portal_harbor_to_cliff',
      tileX: 0,
      tileY: 12,
      tileW: 2,
      tileH: 3,
      label: 'Saltwood Cliff Road',
      targetMapId: 'saltwood_cliff_road',
      targetSpawnId: 'from_harbor',
    },
  ],
};
