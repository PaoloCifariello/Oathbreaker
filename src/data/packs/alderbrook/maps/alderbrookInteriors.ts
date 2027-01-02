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
 * Builds the 26x16 Copper Kettle layout:
 * - West/Center Taproom (x: 1..15, y: 1..14) with hearthside bard rug & south exit mat
 * - East Guest Wing (x: 16..24, y: 1..14) with north corridor (The Crow's Alcove & The Hearth Bunk)
 *   and south open-doorway suite (The Amber Room)
 */
function buildCopperKettleGrid(): GroundTileType[][] {
  const w = 26;
  const h = 16;
  return Array.from({ length: h }, (_, y) =>
    Array.from({ length: w }, (_, x) => {
      // Outer perimeter walls (2-tile upper wall band + bottom exit doorway at x=7..8)
      if (x === 0 || x === w - 1 || y <= 1 || y === h - 1) {
        if (y === h - 1 && (x === 7 || x === 8)) return 'wood_floor';
        return 'int_wall';
      }
      // Interior wall separating taproom (x: 1..15) from east guest wing (x: 17..24),
      // with a clean 2-tile archway at y=4..5
      if (x === 16 && y !== 4 && y !== 5) {
        return 'int_wall';
      }
      // Interior wall separating guest corridor (y: 2..5) from The Amber Room (y: 7..14),
      // with a clean 2-tile open doorway at x=19..20
      if (y === 6 && x >= 17 && x <= 24 && x !== 19 && x !== 20) {
        return 'int_wall';
      }
      // Hearthside bard rug in taproom
      if (x >= 8 && x <= 12 && y >= 4 && y <= 6) {
        return 'rug';
      }
      // East guest hallway runner rug
      if (x >= 17 && x <= 23 && y === 4) {
        return 'rug';
      }
      // Cozy rug inside The Amber Room
      if (x >= 19 && x <= 22 && y >= 9 && y <= 12) {
        return 'rug';
      }
      return 'wood_floor';
    }),
  );
}

/**
 * 3. The Copper Kettle Inn Interior — Lively 26x16 taproom + east guest wing with 3 named rooms.
 */
export const INN_INTERIOR: MapDefinition = {
  id: 'alderbrook_inn_int',
  name: 'The Copper Kettle Inn',
  subtitle: 'Taproom & East Guest Wing',
  region: 'Region I — Alderbrook',
  isSafeZone: true,
  isInterior: true,
  hideNpcBadges: true,
  width: 26,
  height: 16,
  lightingPreset: 'interior_warm',
  spawnPoints: {
    entry: { tileX: 7, tileY: 13, facing: 'up' },
    amber_bed: { tileX: 20, tileY: 10, facing: 'left' },
  },
  ground: buildCopperKettleGrid(),
  buildings: [],
  props: [
    // Back-bar tall oak casks, stocked bottle shelf, grand hearth & staircase to future 2nd floor
    { id: 'inn_back_cask_1', kind: 'tall_oak_cask', tileX: 2, tileY: 2, solid: true },
    { id: 'inn_bottles_1', kind: 'bottle_shelf', tileX: 4, tileY: 2, solid: true },
    { id: 'inn_back_cask_2', kind: 'tall_oak_cask', tileX: 6, tileY: 2, solid: true },
    {
      id: 'inn_hearth',
      kind: 'hearth_fire',
      tileX: 10,
      tileY: 2,
      solid: true,
      lightRadius: 92,
      examineTitle: 'The Copper Kettle Hearth',
      examineText: 'Rosemary stew simmers over crackling applewood.',
    },
    { id: 'inn_stairs_up', kind: 'inn_stairs_up', tileX: 14, tileY: 2, solid: true },

    // Modular U-shaped oak bar counter framing Mirella + drinkable cider tap (2g) & guest ledger
    {
      id: 'inn_cask',
      kind: 'cider_cask',
      tileX: 1,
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
    { id: 'inn_bar_left_v', kind: 'bar_counter_v', tileX: 2, tileY: 3, solid: true },
    { id: 'inn_bar_corner_bl', kind: 'bar_counter_corner_bl', tileX: 2, tileY: 4, solid: true },
    { id: 'inn_bar_front_l', kind: 'bar_counter_h', tileX: 3, tileY: 4, solid: true },
    { id: 'inn_bar_front_mid', kind: 'bar_counter_h', tileX: 4, tileY: 4, solid: true },
    { id: 'inn_bar_corner_br', kind: 'bar_counter_corner_br', tileX: 5, tileY: 4, solid: true },
    { id: 'inn_bar_right_v', kind: 'bar_counter_v', tileX: 5, tileY: 3, solid: true },
    {
      id: 'inn_ledger',
      kind: 'ledger_desk',
      tileX: 7,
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
    { id: 'inn_bar_stool_1', kind: 'wood_stool', tileX: 5, tileY: 5, solid: true },

    // Three dressed tavern tables (cards, linen cloth & plates, scout maps) with clustered stools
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
      tileX: 10,
      tileY: 9,
      solid: true,
      examineTitle: 'Hearthside Table',
      examineText: 'Warm applewood embers cast long amber shadows across the scarred oak.',
    },
    { id: 'inn_stool_2', kind: 'wood_stool', tileX: 9, tileY: 11, solid: true },
    { id: 'inn_stool_2b', kind: 'wood_stool', tileX: 11, tileY: 8, solid: true },
    {
      id: 'inn_table_3',
      kind: 'inn_table_maps',
      tileX: 12,
      tileY: 12,
      solid: true,
      examineTitle: 'Corner Table',
      examineText: 'Someone scratched five tiny stars into the tabletop—one crossed out.',
    },
    { id: 'inn_mat', kind: 'door_mat', tileX: 7, tileY: 15, solid: false },

    // East Guest Wing — Corridor doors (The Crow's Alcove & The Hearth Bunk)
    {
      id: 'inn_crow_alcove_door',
      kind: 'inn_door',
      tileX: 19,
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
      id: 'inn_hearth_bunk_door',
      kind: 'inn_door',
      tileX: 23,
      tileY: 2,
      solid: true,
      examineTitleKey: 'prop.inn_hearth_bunk_door.title',
      examineTextKey: 'inn.hearth_bunk.locked',
    },

    // East Guest Wing — The Amber Room (player's rentable room & upgraded full-size oak bed)
    {
      id: 'inn_bed',
      kind: 'inn_bed',
      tileX: 22,
      tileY: 10,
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
        wakeMapId: 'alderbrook_inn_int',
        wakeSpawnId: 'amber_bed',
      },
    },
    {
      id: 'inn_amber_candle',
      kind: 'inn_candle',
      tileX: 24,
      tileY: 9,
      solid: true,
      lightRadius: 56,
    },
    { id: 'inn_amber_shelf', kind: 'wall_shelf', tileX: 22, tileY: 7, solid: true },
    { id: 'inn_amber_stool', kind: 'wood_stool', tileX: 18, tileY: 12, solid: true },
  ],
  npcs: [
    // Mirella paces behind the U-shaped bar between taps, center bar, and ledger side
    // (awake afternoon/golden_hour/dusk/dusk_arrival; asleep during night & night_pursuit)
    {
      npcId: 'npc_mirella',
      tileX: 4,
      tileY: 3,
      facing: 'down',
      activity: 'bar_tend',
      interactRadius: 42,
      waypoints: [
        { x: 4, y: 3, facing: 'down', pauseMs: 4000 },
        { x: 3, y: 3, facing: 'left', pauseMs: 3200 },
        { x: 4, y: 3, facing: 'right', pauseMs: 3400 },
        { x: 3, y: 3, facing: 'down', pauseMs: 3600 },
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
      tileX: 10,
      tileY: 4,
      facing: 'down',
      activity: 'bard',
      waypoints: [
        { x: 10, y: 4, facing: 'down', pauseMs: 4200 },
        { x: 9, y: 4, facing: 'down', pauseMs: 3600 },
        { x: 11, y: 4, facing: 'down', pauseMs: 3800 },
      ],
      when: [{ fact: 'prologue.stage', op: 'neq', value: 'night_pursuit' }],
      whenAny: [
        [{ fact: 'core.timePhase', op: 'eq', value: 'dusk' }],
        [{ fact: 'prologue.stage', op: 'eq', value: 'dusk_arrival' }],
      ],
    },
    {
      npcId: 'npc_bram',
      tileX: 12,
      tileY: 5,
      facing: 'left',
      activity: 'drink',
      waypoints: [
        { x: 12, y: 5, facing: 'left', pauseMs: 4800 },
        { x: 12, y: 7, facing: 'left', pauseMs: 4200 },
        { x: 7, y: 7, facing: 'up', pauseMs: 4400 },
        { x: 7, y: 6, facing: 'left', pauseMs: 3600 },
      ],
      when: [{ fact: 'prologue.stage', op: 'neq', value: 'night_pursuit' }],
      whenAny: [
        [{ fact: 'core.timePhase', op: 'eq', value: 'dusk' }],
        [{ fact: 'prologue.stage', op: 'eq', value: 'dusk_arrival' }],
      ],
    },
    {
      npcId: 'npc_sera',
      tileX: 14,
      tileY: 11,
      facing: 'left',
      activity: 'drink',
      waypoints: [
        { x: 14, y: 11, facing: 'left', pauseMs: 4800 },
        { x: 14, y: 13, facing: 'left', pauseMs: 4200 },
        { x: 13, y: 14, facing: 'up', pauseMs: 4000 },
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
      tileX: 9,
      tileY: 5,
      name: 'Cinder',
      when: [{ fact: 'prologue.stage', op: 'neq', value: 'night_pursuit' }],
      whenAny: [
        [{ fact: 'core.timePhase', op: 'eq', value: 'dusk' }],
        [{ fact: 'prologue.stage', op: 'eq', value: 'dusk_arrival' }],
      ],
      waypoints: [
        { tileX: 9, tileY: 5, restMs: 7600 },
        { tileX: 8, tileY: 10, restMs: 6400 },
        { tileX: 12, tileY: 10, restMs: 6800 },
        { tileX: 12, tileY: 6, restMs: 6600 },
      ],
    },
  ],
  portals: [
    {
      id: 'exit_inn',
      tileX: 7,
      tileY: 15,
      tileW: 2,
      tileH: 1,
      label: 'Step outside to Alderbrook',
      targetMapId: 'alderbrook',
      targetSpawnId: 'from_inn',
    },
  ],
};

export const ALDERBROOK_INTERIORS: MapDefinition[] = [
  HALDOR_TOWER_INTERIOR,
  SMITHY_INTERIOR,
  INN_INTERIOR,
];
