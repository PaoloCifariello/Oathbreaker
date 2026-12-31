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
  name: 'Sir Haldor’s Watchtower',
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
      examineTitle: 'Haldor’s Study Table',
      examineText:
        'Fresh red wax bears the crisp imprint of an unmarked coin—its royal crest chiselled clean off.',
      onExamineFlag: 'clue_tower_coin_wax',
      onExamineEffects: [
        {
          type: 'addClue',
          clueId: 'clue_tower_wax',
          title: 'Unmarked Coin Seal',
          text: 'Wax on Haldor’s desk holds the imprint of a chiselled-off forty-year-old silver coin.',
        },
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
        {
          type: 'addClue',
          clueId: 'clue_tower_mud',
          title: 'Cistern-Clay Footprints',
          text: 'Wet river-clay footprints inside Haldor’s locked tower point north toward Alderbrook Hills.',
        },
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
  name: 'Ironfoot’s Workshop',
  subtitle: 'Forge & Rune Bench',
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
      examineText: 'White-hot oak coals keep Bram’s quenching oil warm day and night.',
    },
    {
      id: 'smithy_int_anvil',
      kind: 'anvil_forge',
      tileX: 7,
      tileY: 4,
      solid: true,
      lightRadius: 48,
      examineTitle: 'Bram’s Rune & Reforging Bench',
      openModal: 'forge',
    },
    {
      id: 'smithy_int_rack',
      kind: 'weapon_rack',
      tileX: 10,
      tileY: 3,
      solid: true,
      examineTitle: 'Tempered Blades',
      examineText: 'Bram’s finest Vault-steel work—every fuller etched to hold a rune cleanly.',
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
 * 3. The Copper Kettle Inn Interior — Cozy village tavern with guest ledger clue & spiced cider.
 */
export const INN_INTERIOR: MapDefinition = {
  id: 'alderbrook_inn_int',
  name: 'The Copper Kettle Inn',
  subtitle: 'Common Room & Hearth',
  region: 'Region I — Alderbrook',
  isSafeZone: true,
  isInterior: true,
  width: 16,
  height: 11,
  lightingPreset: 'interior_warm',
  spawnPoints: {
    entry: { tileX: 7, tileY: 9, facing: 'up' },
  },
  ground: buildRoomGrid(16, 11, 'wood_floor', 7, { x: 5, y: 5, w: 6, h: 3 }),
  buildings: [],
  props: [
    {
      id: 'inn_hearth',
      kind: 'hearth_fire',
      tileX: 7,
      tileY: 2,
      solid: true,
      lightRadius: 72,
      examineTitle: 'The Copper Kettle Hearth',
      examineText: 'Rosemary stew simmers over crackling applewood.',
    },
    {
      id: 'inn_ledger',
      kind: 'ledger_desk',
      tileX: 11,
      tileY: 3,
      solid: true,
      examineTitle: 'Mirella’s Guest Ledger',
      examineText:
        'Last night’s entry: "Cloaked guest — Room 2. Paid copper. Left before dawn, asked about the cedar ridge."',
      onExamineFlag: 'mirella_ledger_seen',
      onExamineEffects: [
        {
          type: 'addClue',
          clueId: 'clue_inn_ledger',
          title: 'The Dawn Checkout',
          text: 'Mirella’s ledger logs a cloaked guest asking about the cedar ridge who vanished before dawn.',
        },
      ],
    },
    {
      id: 'inn_cask',
      kind: 'cider_cask',
      tileX: 3,
      tileY: 3,
      solid: true,
      examineTitle: 'Spiced Apple Cider Cask',
      examineText: 'You pour a warm mug of clove-spiced cider—steady warmth returns to your limbs.',
      onExamineEffects: [{ type: 'setFlag', flag: 'sipped_inn_cider', value: true }],
    },
    { id: 'inn_table_1', kind: 'inn_table', tileX: 4, tileY: 6, solid: true, examineTitle: 'Tavern Table', examineText: 'A half-finished game of bone dice sits beside two pewter tankards.' },
    { id: 'inn_table_2', kind: 'inn_table', tileX: 11, tileY: 7, solid: true, examineTitle: 'Corner Table', examineText: 'Someone scratched five tiny stars into the tabletop—one crossed out.' },
    { id: 'inn_shelf_1', kind: 'wall_shelf', tileX: 3, tileY: 2, solid: true },
    { id: 'inn_shelf_2', kind: 'wall_shelf', tileX: 12, tileY: 2, solid: true },
    { id: 'inn_mat', kind: 'door_mat', tileX: 7, tileY: 10, solid: false },
  ],
  npcs: [],
  wildlife: [],
  portals: [
    {
      id: 'exit_inn',
      tileX: 7,
      tileY: 10,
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
