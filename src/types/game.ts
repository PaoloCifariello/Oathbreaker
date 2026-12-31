export type Direction = 'down' | 'left' | 'right' | 'up';

export type BodyFrame = 'male' | 'female';
export type PronounSet = 'he' | 'she';
export type StyleTag = 'wanderer' | 'shinobi' | 'warrior' | 'spellsword';
export type OutfitStyle = 'tunic' | 'shinobi_wrap' | 'brigandine' | 'hunter_coat';
export type CloakStyle = 'cape' | 'long_scarf' | 'fur_mantle' | 'shoulder_cape';
export type EyeStyle = 'calm' | 'sharp' | 'hunter';

/** Visual anatomies supported by the pixel compositor (used for heroes and diverse world NPCs) */
export type AncestryId =
  | 'human'
  | 'elf'
  | 'dwarf'
  | 'orc'
  | 'goblin'
  | 'dragonkin'
  | 'tiefling';

export type HairStyleId =
  | 'tousled'
  | 'long'
  | 'braided'
  | 'spiky'
  | 'bob'
  | 'ponytail'
  | 'topknot'
  | 'wild'
  | 'buzzed'
  | 'bald';

export type AccessoryId =
  | 'none'
  | 'wanderer_hat'
  | 'scarf'
  | 'circlet'
  | 'hood'
  | 'shinobi_mask'
  | 'half_helm'
  | 'headband'
  | 'hunter_cowl'
  | 'eyepatch';

export type WeaponVisualId =
  | 'none'
  | 'sword'
  | 'dagger'
  | 'dual_daggers'
  | 'greatsword'
  | 'silver_sword'
  | 'staff'
  | 'bow'
  | 'hammer'
  | 'lute';

export type WeaponAnimStyle = 'longsword' | 'daggers_dual' | 'greatsword' | 'staff' | 'bow';
export type BladeTipShape = 'straight' | 'curved' | 'katana' | 'broad' | 'focus' | 'bow';
export type CrossguardShape = 'minimal' | 'winged' | 'wide' | 'ringed';
export type AbilityVfxTier = 1 | 2 | 3;
export type EnemyDuelArchetype = 'flanker' | 'shielded' | 'charger';

export interface BladeProfile {
  length: number;
  width: number;
  tip: BladeTipShape;
  guard: CrossguardShape;
  primaryHex: string;
  edgeHex: string;
  highlightHex: string;
  guardHex: string;
  glint?: boolean;
  sheathOffset?: { x: number; y: number };
}

export type RuneElement = 'none' | 'fire' | 'frost' | 'shadow';

export interface ColorRamp {
  name: string;
  outline: string;
  shadow: string;
  base: string;
  highlight: string;
}

export interface CharacterAppearance {
  ancestry: AncestryId;
  bodyFrame?: BodyFrame;
  skinIndex: number;
  hairStyle: HairStyleId;
  hairColorIndex: number;
  eyeColorIndex: number;
  eyeStyle?: EyeStyle;
  faceScar?: boolean;
  outfitColorIndex: number;
  outfitStyle?: OutfitStyle;
  cloakColorIndex: number; // -1 means no cloak
  cloakStyle?: CloakStyle;
  accessory: AccessoryId;
  weapon: WeaponVisualId;
  hasPauldrons?: boolean;
  weaponTier?: number; // 0..5 visual upgrade tier
  weaponRune?: RuneElement;
}

export interface AncestryDefinition {
  id: AncestryId;
  name: string;
  tagline: string;
  perkName: string;
  perkDescription: string;
  skinRamps: ColorRamp[];
  hasPointedEars?: boolean;
  hasWideEars?: boolean;
  hasBeardByDefault?: boolean;
  hasTusks?: boolean;
  hasHorns?: 'dragon' | 'tiefling';
  hasTail?: 'dragon' | 'tiefling';
}

export type GearSlot = 'weapon' | 'armor' | 'headgear' | 'cloak';

export interface ItemDefinition {
  id: string;
  name: string;
  slot: GearSlot | 'consumable' | 'material' | 'rune' | 'quest';
  description: string;
  rarity: 'common' | 'uncommon' | 'rare' | 'relic';
  visualWeapon?: WeaponVisualId;
  animStyle?: WeaponAnimStyle;
  bladeProfile?: BladeProfile;
  visualAccessory?: AccessoryId;
  visualOutfitColorIndex?: number;
  visualOutfitStyle?: OutfitStyle;
  visualCloakColorIndex?: number;
  visualCloakStyle?: CloakStyle;
  visualPauldrons?: boolean;
  styleTag?: StyleTag;
  skillName?: string;
  skillDescription?: string;
  attackBonus?: number;
  defenseBonus?: number;
  healAmount?: number;
  runeElement?: RuneElement;
  value: number;
}

export interface InventoryItemInstance {
  instanceId: string;
  itemId: string;
  qty: number;
  upgradeLevel: number;
  rune: RuneElement;
}

export type ActiveModal = null | 'journal' | 'inventory' | 'tailor' | 'forge';

export type NpcRole = 'villager' | 'companion' | 'merchant' | 'romance' | 'guard';
export type NpcBehavior = 'idle' | 'smith' | 'bard' | 'patrol' | 'watch' | 'cat';

export interface NpcDefinition {
  id: string;
  name: string;
  title: string;
  role: NpcRole;
  appearance: CharacterAppearance;
  behavior: NpcBehavior;
  defaultDialogueId: string;
  ambientLines: string[];
  isCompanion?: boolean;
  isRomanceable?: boolean;
  region?: string;
  lastKnownLocation?: string;
  bio?: string;
}

export type DialogueCondition =
  | { type: 'hasFlag'; flag: string }
  | { type: 'notFlag'; flag: string }
  | { type: 'ancestryIs'; ancestry: AncestryId }
  | { type: 'bodyFrameIs'; frame: BodyFrame }
  | { type: 'styleTagIs'; style: StyleTag }
  | { type: 'questActive'; questId: string }
  | { type: 'questStage'; questId: string; stageId: string }
  | { type: 'affinityAtLeast'; npcId: string; min: number };

export type DialogueEffect =
  | { type: 'setFlag'; flag: string; value: boolean }
  | { type: 'startQuest'; questId: string; stageId: string }
  | { type: 'advanceQuest'; questId: string; stageId: string }
  | { type: 'completeQuest'; questId: string }
  | { type: 'changeAffinity'; npcId: string; delta: number }
  | { type: 'addGold'; amount: number }
  | { type: 'addClue'; clueId: string; title: string; text: string }
  | { type: 'openModal'; modal: ActiveModal }
  | { type: 'giveItem'; itemId: string; qty?: number }
  | { type: 'unlockRune'; element: Exclude<RuneElement, 'none'> }
  | { type: 'petCat' };

export type ChoiceTag = 'quest' | 'insight' | 'flirt' | 'blunt' | 'oath' | 'origin';

export interface DialogueChoice {
  text: string;
  nextNodeId: string | null;
  tag?: ChoiceTag;
  condition?: DialogueCondition;
  effects?: DialogueEffect[];
}

export interface DialogueNode {
  id: string;
  speakerName: string;
  speakerTitle?: string;
  speakerNpcId?: string;
  text: string;
  choices: DialogueChoice[];
}

export interface DialogueScript {
  id: string;
  entryNodeId: string;
  /** Optional conditional overrides checked in order before entryNodeId */
  conditionalEntries?: Array<{
    condition: DialogueCondition;
    nodeId: string;
  }>;
  nodes: Record<string, DialogueNode>;
}

export type QuestCategory = 'main' | 'side' | 'companion' | 'contract';

export interface QuestStage {
  id: string;
  text: string;
}

export interface QuestDefinition {
  id: string;
  title: string;
  category: QuestCategory;
  region: string;
  summary: string;
  stages: QuestStage[];
}

export interface ActiveQuestState {
  questId: string;
  currentStageId: string;
  completed: boolean;
  completedStageIds: string[];
}

export interface ClueEntry {
  id: string;
  title: string;
  text: string;
  discoveredAt: string;
}

export type GroundTileType =
  | 'grass'
  | 'cobble'
  | 'dirt'
  | 'water'
  | 'bridge'
  | 'flowers'
  | 'tall_grass'
  | 'stone_plaza'
  | 'wood_floor'
  | 'stone_floor'
  | 'rug'
  | 'int_wall';

export type BuildingKind = 'cottage' | 'tavern' | 'smithy' | 'tower' | 'cottage_forsale';

export interface DoorPortalDef {
  targetMapId: string;
  targetSpawnId: string;
  requiredFlag?: string;
  lockedText?: string;
}

export interface BuildingDef {
  id: string;
  kind: BuildingKind;
  name: string;
  tileX: number;
  tileY: number;
  tileW: number;
  tileH: number;
  roofTone: 'terracotta' | 'slate' | 'moss' | 'indigo';
  chimney?: boolean;
  doorExamineText?: string;
  doorDialogueId?: string;
  doorPortal?: DoorPortalDef;
  signText?: string;
}

export type PropKind =
  | 'oak_tree'
  | 'cypress_tree'
  | 'pine_tree'
  | 'birch_tree'
  | 'lantern'
  | 'fountain'
  | 'notice_board'
  | 'signpost'
  | 'barrel'
  | 'crate'
  | 'flower_cart'
  | 'anvil_forge'
  | 'quench_bucket'
  | 'woodpile'
  | 'weapon_rack'
  | 'planter'
  | 'reeds'
  | 'lilypad'
  | 'river_rock'
  | 'bench'
  | 'for_sale_sign'
  | 'well'
  | 'shrub'
  | 'stone_arch'
  | 'hearth_fire'
  | 'table_clues'
  | 'tipped_chair'
  | 'muddy_prints'
  | 'wall_shelf'
  | 'inn_table'
  | 'cider_cask'
  | 'ledger_desk'
  | 'door_mat'
  | 'broken_cart'
  | 'oath_stone'
  | 'tremor_fissure'
  | 'camp_tent'
  | 'sealed_gate'
  | 'oath_relief'
  | 'sanctum_chair'
  | 'coin_stack'
  | 'tunnel_grille'
  | 'sanctum_keepsakes'
  | 'watchtower_trapdoor'
  | 'barred_viewport'
  | 'mill_wheel';

export interface PropDef {
  id: string;
  kind: PropKind;
  tileX: number;
  tileY: number;
  solid?: boolean;
  lightRadius?: number;
  examineTitle?: string;
  examineText?: string;
  dialogueId?: string;
  openModal?: ActiveModal;
  onExamineFlag?: string;
  onExamineEffects?: DialogueEffect[];
  clueOnExamine?: { id: string; title: string; text: string };
  portalOnInteract?: {
    targetMapId: string;
    targetSpawnId: string;
    actionHint?: string;
    requiredFlag?: string;
    lockedText?: string;
    revealWhenFlag?: string;
  };
}

export interface MapNpcSpawn {
  npcId: string;
  tileX: number;
  tileY: number;
  facing: Direction;
  patrolPoints?: Array<{ tileX: number; tileY: number }>;
  condition?: DialogueCondition;
}

export interface WildlifeSpawn {
  kind: 'bird' | 'butterfly' | 'cat';
  tileX: number;
  tileY: number;
  name?: string;
}

export interface PortalDef {
  id: string;
  tileX: number;
  tileY: number;
  tileW: number;
  tileH: number;
  label: string;
  targetMapId?: string;
  targetSpawnId?: string;
  lockedText?: string;
}

export type LightingPreset = 'golden_hour' | 'daylight' | 'dusk' | 'interior_warm';

export interface EnemyDefinition {
  id: string;
  name: string;
  title: string;
  maxHp: number;
  attack: number;
  defense: number;
  speed?: number;
  archetype?: EnemyDuelArchetype;
  maxPosture?: number;
  hasFrontalGuard?: boolean;
  isBoss?: boolean;
  weakElement?: RuneElement;
  rewardGold: number;
  dropItems: string[];
  appearance: CharacterAppearance;
}

export interface MapEnemySpawn {
  spawnId: string;
  enemyId: string;
  tileX: number;
  tileY: number;
  patrolRadius?: number;
}

export interface MapChestDef {
  id: string;
  tileX: number;
  tileY: number;
  gold?: number;
  items?: Array<{ itemId: string; qty?: number }>;
  examineText?: string;
}

export interface PackDefinition {
  id: string;
  name: string;
  defaultSaveState: () => Record<string, unknown>;
  maps?: MapDefinition[];
  npcs?: NpcDefinition[];
  dialogues?: DialogueScript[];
  quests?: QuestDefinition[];
  enemies?: EnemyDefinition[];
  items?: ItemDefinition[];
}

export interface PuzzleBrazierDef {
  id: string;
  tileX: number;
  tileY: number;
  groupId: string;
}

export interface PuzzleFreezeGateDef {
  id: string;
  waterfallTileX: number;
  waterfallTileY: number;
  bridgeTiles: Array<{ tileX: number; tileY: number }>;
  durationMs?: number;
}

export interface PuzzleValveDef {
  id: string;
  tileX: number;
  tileY: number;
  packId: string;
  drainsTiles: Array<{ tileX: number; tileY: number; drainedTile: GroundTileType }>;
  calmsFreezeGateIds?: string[];
  label: string;
}

export interface PuzzlePressureGateDef {
  id: string;
  plateTileX: number;
  plateTileY: number;
  gateTiles: Array<{ tileX: number; tileY: number }>;
  latchLeverTile?: { tileX: number; tileY: number };
}

export interface PuzzleGateDef {
  id: string;
  openedByGroupId?: string;
  openedByFlag?: string;
  tiles: Array<{ tileX: number; tileY: number }>;
}

export interface PuzzleRunePedestalDef {
  id: string;
  tileX: number;
  tileY: number;
  element: Exclude<RuneElement, 'none'>;
  title: string;
  examineText: string;
}

export interface MapPuzzleConfig {
  packId: string;
  braziers?: PuzzleBrazierDef[];
  freezeGates?: PuzzleFreezeGateDef[];
  valves?: PuzzleValveDef[];
  pressureGates?: PuzzlePressureGateDef[];
  gates?: PuzzleGateDef[];
  pedestals?: PuzzleRunePedestalDef[];
}

export interface MapDefinition {
  id: string;
  name: string;
  subtitle: string;
  region: string;
  isSafeZone?: boolean;
  isInterior?: boolean;
  width: number;
  height: number;
  lightingPreset: LightingPreset;
  spawnPoints: Record<string, { tileX: number; tileY: number; facing: Direction }>;
  ground: GroundTileType[][];
  buildings: BuildingDef[];
  props: PropDef[];
  npcs: MapNpcSpawn[];
  enemies?: MapEnemySpawn[];
  chests?: MapChestDef[];
  puzzles?: MapPuzzleConfig;
  wildlife: WildlifeSpawn[];
  portals: PortalDef[];
}

export type ScreenPhase = 'creator' | 'playing';
export type TimeOfDay = 'afternoon' | 'golden_hour' | 'dusk';
