import type { GroundTileType, MapDefinition } from '@/types/game';

function buildRoomGrid(
  w: number,
  h: number,
  floor: GroundTileType,
  doorX: number,
  rugRect?: { x: number; y: number; w: number; h: number },
): GroundTileType[][] {
  const grid: GroundTileType[][] = Array.from({ length: h }, (_, y) =>
    Array.from({ length: w }, (_, x) => {
      const isEdge = x === 0 || y <= 1 || x === w - 1 || y === h - 1;
      if (isEdge) {
        if (y === h - 1 && (x === doorX || x === doorX + 1)) return floor;
        return 'int_wall';
      }
      if (
        rugRect &&
        x >= rugRect.x &&
        x < rugRect.x + rugRect.w &&
        y >= rugRect.y &&
        y < rugRect.y + rugRect.h
      ) {
        return 'rug';
      }
      return floor;
    }),
  );
  return grid;
}

/**
 * 1. Sir Haldor's Watchtower Interior — Story centerpiece with physical visual clues.
 * Accessible once Rowan lifts the crimson watch-wax seal.
 */
export const HALDOR_TOWER_INTERIOR: MapDefinition = {
  id: 'alderbrook_tower_int',
  name: 'Sir Haldor\'s Watchtower',
  subtitle: 'Lower Study Chamber',
  region: 'Region I — Alderbrook',
  isSafeZone: true,
  isInterior: true,
  width: 14,
  height: 11,
  lightingPreset: 'interior_warm',
  spawnPoints: {
    entry: { tileX: 6, tileY: 9, facing: 'up' },
    from_vault_tunnel: { tileX: 10, tileY: 6, facing: 'down' },
  },
  ground: buildRoomGrid(14, 11, 'stone_floor', 6, { x: 5, y: 5, w: 4, h: 3 }),
  buildings: [],
  props: [
    {
      id: 'tower_hearth',
      kind: 'hearth_fire',
      tileX: 6,
      tileY: 2,
      solid: true,
      lightRadius: 48,
      examineTitle: 'Cold Cedar-Ash Hearth',
      examineText:
        'Grey cedar ash still smells sharp and resinous—burned fresh around midnight.',
    },
    {
      id: 'tower_study_table',
      kind: 'table_clues',
      tileX: 3,
      tileY: 4,
      solid: true,
      examineTitle: 'Haldor\'s Study Table',
      examineText:
        'Fresh red wax bears the crisp imprint of an unmarked coin—its royal crest chiselled clean off.',
      onExamineFlag: 'clue_tower_coin_wax',
      onExamineEffects: [
        { type: 'unlockClue', clueId: 'clue_tower_wax', region: 'Alderbrook' },
        { type: 'advanceQuest', questId: 'mq_ironbound_silence', stageId: 'follow_north_trail' },
      ],
    },
    {
      id: 'tower_tipped_chair',
      kind: 'tipped_chair',
      tileX: 5,
      tileY: 4,
      solid: true,
      examineTitle: 'Overturned Oak Chair',
      examineText:
        'Toppled toward the hearth, not the barred door. Haldor stood up fast to face a guest he already knew.',
      onExamineFlag: 'inspected_tower_chair',
    },
    {
      id: 'tower_muddy_prints',
      kind: 'muddy_prints',
      tileX: 9,
      tileY: 4,
      solid: false,
      examineTitle: 'Wet Cistern-Clay Footprints',
      examineText:
        'Damp river-clay boot prints trail from the narrow north slit—matching the clay north of Alderbrook.',
      onExamineFlag: 'clue_tower_prints',
      onExamineEffects: [
        { type: 'unlockClue', clueId: 'clue_tower_mud', region: 'Alderbrook' },
        { type: 'advanceQuest', questId: 'mq_ironbound_silence', stageId: 'follow_north_trail' },
      ],
    },
    {
      id: 'tower_vault_trapdoor',
      kind: 'watchtower_trapdoor',
      tileX: 10,
      tileY: 5,
      solid: false,
      examineTitle: 'Hidden Cistern Trapdoor',
      portalOnInteract: {
        targetMapId: 'vault1_cistern',
        targetSpawnId: 'from_watchtower',
        actionHint: 'Descend',
        revealWhenFlag: 'vault1_twist_witnessed',
      },
    },
    { id: 'tower_shelf', kind: 'wall_shelf', tileX: 10, tileY: 2, solid: true },
    { id: 'tower_barrel', kind: 'barrel', tileX: 2, tileY: 8, solid: true },
    { id: 'tower_mat', kind: 'door_mat', tileX: 6, tileY: 10, solid: false },
  ],
  npcs: [],
  wildlife: [],
  portals: [
    {
      id: 'exit_tower',
      tileX: 6,
      tileY: 10,
      tileW: 2,
      tileH: 1,
      label: 'Step outside to Alderbrook',
      targetMapId: 'alderbrook',
      targetSpawnId: 'from_tower',
    },
  ],
};

/**
 * 2. Ironfoot's Hearth & Anvil Interior — Warm forge workshop with rune/upgrade bench.
 */
export const SMITHY_INTERIOR: MapDefinition = {
  id: 'alderbrook_smithy_int',
  name: 'Ironfoot\'s Workshop',
  subtitle: 'Forge & Rune Bench',
  region: 'Region I — Alderbrook',
  isSafeZone: true,
  isInterior: true,
  width: 14,
  height: 11,
  lightingPreset: 'interior_warm',
  spawnPoints: {
    entry: { tileX: 6, tileY: 9, facing: 'up' },
    from_vault_tunnel: { tileX: 9, tileY: 6, facing: 'down' },
  },
  ground: buildRoomGrid(14, 11, 'stone_floor', 6),
  buildings: [],
  props: [
    {
      id: 'smithy_int_hearth',
      kind: 'hearth_fire',
      tileX: 3,
      tileY: 2,
      solid: true,
      lightRadius: 68,
      examineTitle: 'Roaring Smithy Hearth',
      examineText: 'White-hot oak coals keep Bram\'s quenching oil warm day and night.',
    },
    {
      id: 'smithy_int_anvil',
      kind: 'anvil_forge',
      tileX: 7,
      tileY: 4,
      solid: true,
      lightRadius: 48,
      examineTitle: 'Bram\'s Rune & Reforging Bench',
      openModal: 'forge',
    },
    {
      id: 'smithy_int_rack',
      kind: 'weapon_rack',
      tileX: 10,
      tileY: 3,
      solid: true,
      examineTitle: 'Tempered Blades',
      examineText: 'Bram\'s finest Vault-steel work—every fuller etched to hold a rune cleanly.',
    },
    { id: 'smithy_int_quench', kind: 'quench_bucket', tileX: 10, tileY: 6, solid: true },
    { id: 'smithy_int_wood', kind: 'woodpile', tileX: 2, tileY: 6, solid: true },
    { id: 'smithy_int_shelf', kind: 'wall_shelf', tileX: 9, tileY: 2, solid: true },
    { id: 'smithy_int_mat', kind: 'door_mat', tileX: 6, tileY: 10, solid: false },
  ],
  npcs: [],
  wildlife: [],
  portals: [
    {
      id: 'exit_smithy',
      tileX: 6,
      tileY: 10,
      tileW: 2,
      tileH: 1,
      label: 'Step outside to Alderbrook',
      targetMapId: 'alderbrook',
      targetSpawnId: 'from_smithy',
    },
  ],
};

/**
 * Builds the 22x14 Copper Kettle Ground Floor Taproom:
 * - Wide, wall-to-wall open social hall with zero bedroom partitions
 * - West/center hearthside bard rug & south exit doorway at x=10..11
 */
function buildCopperKettleGrid(): GroundTileType[][] {
  const w = 22;
  const h = 14;
  return Array.from({ length: h }, (_, y) =>
    Array.from({ length: w }, (_, x) => {
      // Outer perimeter walls (2-tile upper wall band + bottom exit doorway at x=10..11)
      if (x === 0 || x === w - 1 || y <= 1 || y === h - 1) {
        if (y === h - 1 && (x === 10 || x === 11)) return 'wood_floor';
        return 'int_wall';
      }
      // Cozy hearthside bard rug on west/center floor
      if (x >= 2 && x <= 7 && y >= 4 && y <= 6) {
        return 'rug';
      }
      return 'wood_floor';
    }),
  );
}

/**
 * Builds the 20x12 Copper Kettle Second Floor:
 * - West stair landing & central carpeted guest hallway (x: 1..12, y: 2..10)
 * - East open-doorway suite: The Amber Room (x: 14..18, y: 2..10), doorway at (13, 5..6)
 */
function buildCopperKettleUpstairsGrid(): GroundTileType[][] {
  const w = 20;
  const h = 12;
  return Array.from({ length: h }, (_, y) =>
    Array.from({ length: w }, (_, x) => {
      if (x === 0 || x === w - 1 || y <= 1 || y === h - 1) {
        return 'int_wall';
      }
      // Partition wall separating central hallway from The Amber Room (2-tile doorway at y=5..6)
      if (x === 13 && y !== 5 && y !== 6) {
        return 'int_wall';
      }
      // Warm carpeted hallway runner leading from stair landing to The Amber Room
      if (x >= 4 && x <= 12 && (y === 5 || y === 6)) {
        return 'rug';
      }
      // Cozy bedroom rug inside The Amber Room
      if (x >= 14 && x <= 17 && y >= 5 && y <= 8) {
        return 'rug';
      }
      return 'wood_floor';
    }),
  );
}

/**
 * 3. The Copper Kettle Inn — Ground Floor Taproom (22x14 open hall, staircase to 2nd floor).
 */
export const INN_INTERIOR: MapDefinition = {
  id: 'alderbrook_inn_int',
  name: 'The Copper Kettle Inn',
  subtitle: 'Taproom & Hearth',
  region: 'Region I — Alderbrook',
  isSafeZone: true,
  isInterior: true,
  hideNpcBadges: true,
  width: 22,
  height: 14,
  lightingPreset: 'interior_warm',
  spawnPoints: {
    entry: { tileX: 10, tileY: 11, facing: 'up' },
    from_upstairs: { tileX: 18, tileY: 4, facing: 'down' },
  },
  ground: buildCopperKettleGrid(),
  buildings: [],
  props: [
    // West/Center Hearthside focal point
    { id: 'inn_woodpile', kind: 'woodpile', tileX: 2, tileY: 2, solid: true },
    {
      id: 'inn_hearth',
      kind: 'hearth_fire',
      tileX: 4,
      tileY: 2,
      solid: true,
      lightRadius: 92,
      examineTitle: 'The Copper Kettle Hearth',
      examineText: 'Rosemary stew simmers over crackling applewood.',
    },
    {
      id: 'inn_hearth_candle',
      kind: 'inn_candle',
      tileX: 6,
      tileY: 2,
      solid: true,
      lightRadius: 52,
    },

    // North-Center back-bar tall oak casks & stocked bottle shelf
    { id: 'inn_back_cask_1', kind: 'tall_oak_cask', tileX: 9, tileY: 2, solid: true },
    { id: 'inn_bottles_1', kind: 'bottle_shelf', tileX: 11, tileY: 2, solid: true },
    { id: 'inn_back_cask_2', kind: 'tall_oak_cask', tileX: 13, tileY: 2, solid: true },

    // North-East wooden staircase ascending to the 2nd floor guest rooms
    {
      id: 'inn_stairs_up',
      kind: 'inn_stairs_up',
      tileX: 19,
      tileY: 2,
      solid: false,
      examineTitleKey: 'portal.inn_stairs_up',
      portalOnInteract: {
        targetMapId: 'alderbrook_inn_upstairs_int',
        targetSpawnId: 'from_downstairs',
        actionHint: 'Climb',
      },
    },

    // Modular U-shaped oak bar counter framing Mirella + west cider tap (2g) & east guest ledger
    {
      id: 'inn_cask',
      kind: 'cider_cask',
      tileX: 8,
      tileY: 4,
      solid: true,
      examineTitle: 'Spiced Apple Cider Cask',
      innAction: {
        kind: 'drink_tap',
        goldCost: 2,
        healHp: 20,
        toastKey: 'inn.drink.toast',
        tipsyKey: 'inn.drink.tipsy',
        brokeKey: 'inn.drink.broke',
        closedNightKey: 'inn.drink.closed_night',
        flagToSet: 'flag.sipped_inn_cider',
      },
    },
    { id: 'inn_bar_left_v', kind: 'bar_counter_v', tileX: 9, tileY: 3, solid: true },
    { id: 'inn_bar_corner_bl', kind: 'bar_counter_corner_bl', tileX: 9, tileY: 4, solid: true },
    { id: 'inn_bar_front_l', kind: 'bar_counter_h', tileX: 10, tileY: 4, solid: true },
    { id: 'inn_bar_front_mid', kind: 'bar_counter_h', tileX: 11, tileY: 4, solid: true },
    { id: 'inn_bar_front_r', kind: 'bar_counter_h', tileX: 12, tileY: 4, solid: true },
    { id: 'inn_bar_corner_br', kind: 'bar_counter_corner_br', tileX: 13, tileY: 4, solid: true },
    { id: 'inn_bar_right_v', kind: 'bar_counter_v', tileX: 13, tileY: 3, solid: true },
    {
      id: 'inn_ledger',
      kind: 'ledger_desk',
      tileX: 15,
      tileY: 4,
      solid: true,
      examineTitle: 'Mirella\'s Guest Ledger',
      examineText:
        'Last night\'s entry: "Hooded traveler -- The Crow\'s Alcove. Paid in copper. Left before dawn, asked about the cedar ridge."',
      conditionalExamine: {
        when: [{ fact: 'prologue.stage', op: 'in', value: ['dusk_arrival', 'night_pursuit'] }],
        textKey: 'inn.ledger.dusk',
        skipEffects: true,
      },
      onExamineFlag: 'mirella_ledger_seen',
      onExamineEffects: [{ type: 'unlockClue', clueId: 'clue_inn_ledger', region: 'Alderbrook' }],
    },
    { id: 'inn_bar_stool_1', kind: 'wood_stool', tileX: 10, tileY: 5, solid: true },
    { id: 'inn_bar_stool_2', kind: 'wood_stool', tileX: 12, tileY: 5, solid: true },

    // Spacious seating zones: four dressed tavern tables with neatly tucked stools
    {
      id: 'inn_table_1',
      kind: 'inn_table_cards',
      tileX: 4,
      tileY: 9,
      solid: true,
      examineTitle: 'Tavern Table',
      examineText: 'A half-finished game of bone dice sits beside two pewter tankards.',
    },
    { id: 'inn_stool_1', kind: 'wood_stool', tileX: 2, tileY: 9, solid: true },
    { id: 'inn_stool_1b', kind: 'wood_stool', tileX: 4, tileY: 11, solid: true },
    {
      id: 'inn_table_2',
      kind: 'inn_table_cloth',
      tileX: 9,
      tileY: 9,
      solid: true,
      examineTitle: 'Hearthside Table',
      examineText: 'Warm applewood embers cast long amber shadows across the scarred oak.',
    },
    { id: 'inn_stool_2', kind: 'wood_stool', tileX: 8, tileY: 11, solid: true },
    { id: 'inn_stool_2b', kind: 'wood_stool', tileX: 10, tileY: 8, solid: true },
    {
      id: 'inn_table_4',
      kind: 'inn_table_cloth',
      tileX: 15,
      tileY: 7,
      solid: true,
      examineTitleKey: 'prop.inn_table_2.title',
      examineTextKey: 'prop.inn_table_2.text',
    },
    { id: 'inn_stool_4', kind: 'wood_stool', tileX: 14, tileY: 8, solid: true },
    { id: 'inn_stool_4b', kind: 'wood_stool', tileX: 16, tileY: 6, solid: true },
    {
      id: 'inn_table_3',
      kind: 'inn_table_maps',
      tileX: 17,
      tileY: 10,
      solid: true,
      examineTitle: 'Corner Table',
      examineText: 'Someone scratched five tiny stars into the tabletop—one crossed out.',
    },
    { id: 'inn_stool_3', kind: 'wood_stool', tileX: 16, tileY: 12, solid: true },
    {
      id: 'inn_east_candle',
      kind: 'inn_candle',
      tileX: 20,
      tileY: 9,
      solid: true,
      lightRadius: 56,
    },
    { id: 'inn_mat', kind: 'door_mat', tileX: 10, tileY: 13, solid: false },
  ],
  npcs: [
    // Mirella paces behind the U-shaped bar between taps, center bar, and ledger side
    // (awake afternoon/golden_hour/dusk/dusk_arrival; asleep during night & night_pursuit)
    {
      npcId: 'npc_mirella',
      tileX: 11,
      tileY: 3,
      facing: 'down',
      activity: 'bar_tend',
      interactRadius: 42,
      waypoints: [
        { x: 11, y: 3, facing: 'down', pauseMs: 4000 },
        { x: 10, y: 3, facing: 'left', pauseMs: 3200 },
        { x: 12, y: 3, facing: 'right', pauseMs: 3400 },
        { x: 10, y: 3, facing: 'down', pauseMs: 3600 },
      ],
      when: [{ fact: 'prologue.stage', op: 'neq', value: 'night_pursuit' }],
      whenAny: [
        [{ fact: 'core.timePhase', op: 'neq', value: 'night' }],
        [{ fact: 'prologue.stage', op: 'eq', value: 'dusk_arrival' }],
      ],
    },
    // Permanent tavern regulars (gone to bed during midnight pursuit)
    {
      npcId: 'npc_tamsin',
      tileX: 6,
      tileY: 9,
      facing: 'left',
      activity: 'dice',
      waypoints: [
        { x: 6, y: 9, facing: 'left', pauseMs: 4600 },
        { x: 6, y: 8, facing: 'left', pauseMs: 3600 },
        { x: 5, y: 8, facing: 'down', pauseMs: 4200 },
        { x: 6, y: 10, facing: 'left', pauseMs: 3800 },
      ],
      when: [{ fact: 'prologue.stage', op: 'neq', value: 'night_pursuit' }],
    },
    // Dusk patrons (spawn when timePhase === 'dusk' OR prologue.stage === 'dusk_arrival'; absent at midnight)
    {
      npcId: 'npc_pip',
      tileX: 4,
      tileY: 4,
      facing: 'down',
      activity: 'bard',
      waypoints: [
        { x: 4, y: 4, facing: 'down', pauseMs: 4200 },
        { x: 3, y: 4, facing: 'down', pauseMs: 3600 },
        { x: 5, y: 4, facing: 'down', pauseMs: 3800 },
      ],
      when: [{ fact: 'prologue.stage', op: 'neq', value: 'night_pursuit' }],
      whenAny: [
        [{ fact: 'core.timePhase', op: 'eq', value: 'dusk' }],
        [{ fact: 'prologue.stage', op: 'eq', value: 'dusk_arrival' }],
      ],
    },
    {
      npcId: 'npc_bram',
      tileX: 7,
      tileY: 5,
      facing: 'left',
      activity: 'drink',
      waypoints: [
        { x: 7, y: 5, facing: 'left', pauseMs: 4600 },
        { x: 7, y: 7, facing: 'right', pauseMs: 4000 },
        { x: 12, y: 7, facing: 'up', pauseMs: 4200 },
        { x: 12, y: 6, facing: 'up', pauseMs: 3600 },
      ],
      when: [{ fact: 'prologue.stage', op: 'neq', value: 'night_pursuit' }],
      whenAny: [
        [{ fact: 'core.timePhase', op: 'eq', value: 'dusk' }],
        [{ fact: 'prologue.stage', op: 'eq', value: 'dusk_arrival' }],
      ],
    },
    {
      npcId: 'npc_sera',
      tileX: 19,
      tileY: 10,
      facing: 'left',
      activity: 'drink',
      waypoints: [
        { x: 19, y: 10, facing: 'left', pauseMs: 4800 },
        { x: 19, y: 11, facing: 'left', pauseMs: 4200 },
        { x: 18, y: 12, facing: 'up', pauseMs: 4000 },
      ],
      when: [{ fact: 'prologue.stage', op: 'neq', value: 'night_pursuit' }],
      whenAny: [
        [{ fact: 'core.timePhase', op: 'eq', value: 'dusk' }],
        [{ fact: 'prologue.stage', op: 'eq', value: 'dusk_arrival' }],
      ],
    },
  ],
  wildlife: [
    // Cinder pads lazily between the hearthside rug and taproom tables at dusk (never cloned outdoors!)
    {
      kind: 'cat',
      tileX: 3,
      tileY: 5,
      name: 'Cinder',
      when: [{ fact: 'prologue.stage', op: 'neq', value: 'night_pursuit' }],
      whenAny: [
        [{ fact: 'core.timePhase', op: 'eq', value: 'dusk' }],
        [{ fact: 'prologue.stage', op: 'eq', value: 'dusk_arrival' }],
      ],
      waypoints: [
        { tileX: 3, tileY: 5, restMs: 7600 },
        { tileX: 3, tileY: 7, restMs: 6200 },
        { tileX: 7, tileY: 7, restMs: 6600 },
        { tileX: 7, tileY: 5, restMs: 6400 },
      ],
    },
  ],
  portals: [
    {
      id: 'inn_stairs_up',
      tileX: 19,
      tileY: 2,
      tileW: 2,
      tileH: 1,
      label: 'Upstairs to Guest Rooms',
      targetMapId: 'alderbrook_inn_upstairs_int',
      targetSpawnId: 'from_downstairs',
    },
    {
      id: 'exit_inn',
      tileX: 10,
      tileY: 13,
      tileW: 2,
      tileH: 1,
      label: 'Step outside to Alderbrook',
      targetMapId: 'alderbrook',
      targetSpawnId: 'from_inn',
    },
  ],
};

/**
 * 4. The Copper Kettle Inn — Second Floor Guest Hallway & 3 Named Rooms (20x12).
 * Houses The Amber Room (player's paid bed), The Crow's Alcove, and The Hearth Bunk.
 */
export const INN_UPSTAIRS_INTERIOR: MapDefinition = {
  id: 'alderbrook_inn_upstairs_int',
  name: 'The Copper Kettle -- Upstairs',
  subtitle: 'Guest Hallway & Rooms',
  region: 'Region I — Alderbrook',
  isSafeZone: true,
  isInterior: true,
  hideNpcBadges: true,
  width: 20,
  height: 12,
  lightingPreset: 'interior_warm',
  spawnPoints: {
    from_downstairs: { tileX: 4, tileY: 5, facing: 'right' },
    amber_bed: { tileX: 15, tileY: 6, facing: 'left' },
  },
  ground: buildCopperKettleUpstairsGrid(),
  buildings: [],
  props: [
    // West Landing descending stairwell back to ground-floor taproom
    {
      id: 'inn_stairs_down',
      kind: 'inn_stairs_down',
      tileX: 2,
      tileY: 5,
      solid: false,
      examineTitleKey: 'portal.inn_stairs_down',
      portalOnInteract: {
        targetMapId: 'alderbrook_inn_int',
        targetSpawnId: 'from_upstairs',
        actionHint: 'Descend',
      },
    },

    // Central Hallway candles, doors (The Crow's Alcove & The Hearth Bunk) & cozy details
    {
      id: 'inn_up_candle_west',
      kind: 'inn_candle',
      tileX: 4,
      tileY: 2,
      solid: true,
      lightRadius: 56,
    },
    {
      id: 'inn_crow_alcove_door',
      kind: 'inn_door',
      tileX: 6,
      tileY: 2,
      solid: true,
      examineTitleKey: 'prop.inn_crow_alcove_door.title',
      examineTextKey: 'inn.crow_alcove.dawn',
      conditionalExamine: {
        when: [{ fact: 'prologue.stage', op: 'eq', value: 'dusk_arrival' }],
        textKey: 'inn.crow_alcove.dusk',
      },
    },
    {
      id: 'inn_up_candle_mid',
      kind: 'inn_candle',
      tileX: 8,
      tileY: 2,
      solid: true,
      lightRadius: 56,
    },
    {
      id: 'inn_hearth_bunk_door',
      kind: 'inn_door',
      tileX: 10,
      tileY: 2,
      solid: true,
      examineTitleKey: 'prop.inn_hearth_bunk_door.title',
      examineTextKey: 'inn.hearth_bunk.locked',
    },
    { id: 'inn_up_shelf_hall', kind: 'wall_shelf', tileX: 12, tileY: 2, solid: true },
    { id: 'inn_up_bench', kind: 'bench', tileX: 7, tileY: 9, solid: true },
    { id: 'inn_up_barrel', kind: 'barrel', tileX: 2, tileY: 9, solid: true },

    // The Amber Room (open east guest suite with player's rentable oak bed)
    {
      id: 'inn_bed',
      kind: 'inn_bed',
      tileX: 16,
      tileY: 5,
      solid: true,
      examineTitleKey: 'inn.bed.title',
      innAction: {
        kind: 'paid_bed',
        paidFact: 'flag.inn_room_paid',
        titleKey: 'inn.bed.title',
        unrentedKey: 'inn.bed.unrented',
        sleepLabelKey: 'inn.bed.sleep_now',
        stayLabelKey: 'inn.bed.stay_up',
        prologueStageFact: 'prologue.stage',
        prologueStageValue: 'dusk_arrival',
        prologueSleepFact: 'prologue.slept_dusk',
        wakeMapId: 'alderbrook_inn_upstairs_int',
        wakeSpawnId: 'amber_bed',
      },
    },
    {
      id: 'inn_amber_candle',
      kind: 'inn_candle',
      tileX: 18,
      tileY: 4,
      solid: true,
      lightRadius: 56,
    },
    { id: 'inn_amber_shelf', kind: 'wall_shelf', tileX: 16, tileY: 2, solid: true },
    { id: 'inn_amber_stool', kind: 'wood_stool', tileX: 15, tileY: 9, solid: true },
  ],
  npcs: [],
  wildlife: [],
  portals: [
    {
      id: 'inn_stairs_down',
      tileX: 1,
      tileY: 5,
      tileW: 2,
      tileH: 2,
      label: 'Downstairs to Taproom',
      targetMapId: 'alderbrook_inn_int',
      targetSpawnId: 'from_upstairs',
    },
  ],
};

export const ALDERBROOK_INTERIORS: MapDefinition[] = [
  HALDOR_TOWER_INTERIOR,
  SMITHY_INTERIOR,
  INN_INTERIOR,
  INN_UPSTAIRS_INTERIOR,
];
