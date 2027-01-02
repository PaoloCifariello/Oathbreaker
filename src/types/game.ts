import type {
  DialogueRule,
  FactPredicate,
  NarrativeEffect,
  SemanticChoiceTag,
} from '@/systems/narrative/types';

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

export type ItemAvailability =
  | 'starter'
  | 'shadow_mentor'
  | 'ranger_mentor'
  | 'arcane_mentor'
  | 'warrior_mentor'
  | 'hunter_mentor'
  | 'region2'
  | 'region3'
  | 'vault_reward';

export interface ItemDefinition {
  id: string;
  name: string;
  slot: GearSlot | 'consumable' | 'material' | 'rune' | 'quest';
  description: string;
  rarity: 'common' | 'uncommon' | 'rare' | 'relic';
  availability?: ItemAvailability;
  unlockTag?: string;
  regionTier?: 1 | 2 | 3;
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
  /** Arcane Rune potency bonus (4th core stat, surfaced when non-zero) */
  runeBonus?: number;
  /** Signed STEALTH stat (+ = harder to spot & quieter steps; - = heavy noisy steel) */
  stealth?: number;
  /** Weapon-only burst characteristic i18n key (e.g. 'burst.backstab', 'burst.riposte', 'burst.posture') */
  nativeBurstKey?: string;
  /** Weapon-only ambush multiplier bonus (daggers/tanto backstab, Night-Step, smoke-blinded) */
  ambushBonus?: number;
  /** Legacy optional overrides (derived automatically from `stealth` when omitted) */
  stealthBonus?: number;
  noiseMult?: number;
  healAmount?: number;
  /** Optional tactical consumable effect: immediately refreshes all active technique cooldowns */
  resetTechniqueCooldowns?: boolean;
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

export type ActiveModal = null | 'journal' | 'inventory' | 'tailor' | 'forge' | 'shop' | 'world_map';
export type InventoryTab = 'all' | 'gear' | 'items' | 'techniques';

export type NpcRole = 'villager' | 'companion' | 'merchant' | 'romance' | 'guard';
export type NpcBehavior = 'idle' | 'smith' | 'bard' | 'patrol' | 'watch' | 'cat';
export type NpcActivity =
  | 'bard'
  | 'drink'
  | 'dice'
  | 'bar_tend'
  | 'smith'
  | 'craft'
  | 'watch';

export type BarkTimePhase = 'day' | 'dusk' | TimeOfDay;

export interface AmbientBarkDef {
  id: string;
  /** Required i18n key (straight ASCII, <= 12 words, EN + IT parity) */
  textKey: string;
  /** Optional time-of-day filter ('day' matches afternoon/golden_hour; 'dusk' matches dusk) */
  timePhase?: BarkTimePhase;
  /** Optional Fact Blackboard predicates */
  when?: FactPredicate[];
}

export interface NpcDefinition {
  id: string;
  name: string;
  title: string;
  role: NpcRole;
  appearance: CharacterAppearance;
  behavior: NpcBehavior;
  /** Optional default systemic role micro-activity (can be overridden per map spawn) */
  activity?: NpcActivity;
  defaultDialogueId: string;
  ambientLines: string[];
  /** Optional declarative overheard barks supporting timePhase & fact predicates */
  ambientBarks?: AmbientBarkDef[];
  isCompanion?: boolean;
  isRomanceable?: boolean;
  region?: string;
  lastKnownLocation?: string;
  bio?: string;
}

export type ChoiceTag = SemanticChoiceTag;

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
  /** Optional stage-specific localized title key overrides (e.g. progressive mystery discovery) */
  stageTitles?: Record<string, string>;
  /** Optional stage-specific localized summary key overrides */
  stageSummaries?: Record<string, string>;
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
  | 'int_wall'
  | 'wet_cobble'
  | 'dock_plank'
  | 'deep_sea_water'
  | 'catwalk_wood'
  | 'sandstone_road'
  | 'coastal_sand'
  | 'cliff_rock'
  | 'turquoise_sea';

export type BuildingKind = 'cottage' | 'tavern' | 'smithy' | 'tower' | 'cottage_forsale';

export interface DoorPortalDef {
  targetMapId: string;
  targetSpawnId: string;
  requiredFlag?: string;
  lockedText?: string;
  /** Optional time phases when this building is closed (also triggers on dusk_arrival when 'dusk' is listed) */
  closedDuringPhases?: TimeOfDay[];
  /** Localized examine copy shown when attempting entry during closedDuringPhases */
  closedTextKey?: string;
  /** Optional Fact Blackboard predicates that temporarily block entering this door */
  blockedWhen?: FactPredicate[];
  /** Localized examine copy shown when blockedWhen evaluates to true */
  blockedTextKey?: string;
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
  | 'mill_wheel'
  | 'hanging_lantern'
  | 'mooring_post'
  | 'alley_grate'
  | 'training_dummy'
  | 'harbor_arch_stub'
  | 'lighthouse_beacon'
  | 'spyglass_plinth'
  | 'boat_skiff'
  | 'sea_cave_arch'
  | 'wood_fence'
  | 'stone_wall_low'
  | 'market_stall'
  | 'laundry_line'
  | 'wood_stool'
  | 'inn_bed'
  | 'inn_door'
  | 'inn_candle'
  | 'bar_counter_h'
  | 'bar_counter_v'
  | 'bar_counter_corner_bl'
  | 'bar_counter_corner_br'
  | 'tall_oak_cask'
  | 'bottle_shelf'
  | 'inn_table_cloth'
  | 'inn_table_cards'
  | 'inn_table_maps'
  | 'inn_stairs_up'
  | 'inn_stairs_down';

export type PropInnAction =
  | {
      kind: 'drink_tap';
      goldCost: number;
      healHp: number;
      toastKey: string;
      tipsyKey: string;
      brokeKey: string;
      closedNightKey?: string;
      flagToSet?: string;
    }
  | {
      kind: 'paid_bed';
      paidFact: string;
      titleKey: string;
      unrentedKey: string;
      sleepLabelKey: string;
      stayLabelKey: string;
      prologueStageFact?: string;
      prologueStageValue?: string;
      prologueSleepFact?: string;
      wakeMapId: string;
      wakeSpawnId: string;
    };

export interface PropDef {
  id: string;
  kind: PropKind;
  tileX: number;
  tileY: number;
  solid?: boolean;
  lightRadius?: number;
  /** Map-prefixed light handle ID for dynamic snuff/relight lanterns (e.g. 'quay_L1', 'cellar_L2') */
  lightId?: string;
  /** If true, Snuff Kunai / T3 Smoke Bomb can extinguish this lantern and [E] can relight it */
  lanternSnuffable?: boolean;
  /** Pack ID where snuffed state is persisted (omit for harmless practice lantern) */
  lanternPackId?: string;
  /** Optional flag controlling a lockable iron alley grate (open when true) */
  grateFlag?: string;
  /** Optional pack ID patched when this grate is unlatched */
  gratePackId?: string;
  /** Optional pack state key patched to true when unlatched */
  gratePackKey?: string;
  /** Optional pack fact set when hit by a cast Q Rune (e.g. courtyard spark drill) */
  onRuneHitFact?: string;
  /** Optional elemental filter required to trigger onRuneHitFact (e.g. 'fire') */
  onRuneHitElement?: Exclude<RuneElement, 'none'>;
  onRuneHitToastKey?: string;
  /** Optional training-dummy drill progress counter (e.g. 3/3 Focus Pulse hits) */
  dummyDrill?: {
    fact: string;
    targetCount: number;
    requireAnimStyle?: WeaponAnimStyle;
    requireFocusPulse?: boolean;
    completeToastKey?: string;
  };
  examineTitle?: string;
  examineText?: string;
  /** Optional explicit i18n keys (bypasses default `prop.<id>.title` / `prop.<id>.text` lookup) */
  examineTitleKey?: string;
  examineTextKey?: string;
  /** Optional fact-gated alternate examine copy (can suppress onExamineFlag / onExamineEffects) */
  conditionalExamine?: {
    when: FactPredicate[];
    textKey: string;
    skipEffects?: boolean;
  };
  /** Optional tactile tavern/inn prop interaction (drink tap or paid bed sleep) */
  innAction?: PropInnAction;
  dialogueId?: string;
  openModal?: ActiveModal;
  /** Optional time phases when this modal prop is closed/off-duty */
  closedDuringPhases?: TimeOfDay[];
  /** Localized examine copy shown when attempting to use this prop while closed */
  closedTextKey?: string;
  onExamineFlag?: string;
  onExamineEffects?: NarrativeEffect[];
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

export interface NpcWaypoint {
  x: number;
  y: number;
  facing?: Direction;
  pauseMs?: number;
}

export interface NpcTimeAnchor {
  x: number;
  y: number;
  facing: Direction;
  waypoints?: NpcWaypoint[];
}

export interface MapNpcSpawn {
  npcId: string;
  tileX: number;
  tileY: number;
  facing: Direction;
  patrolPoints?: Array<{ tileX: number; tileY: number }>;
  /** Optional declarative day/dusk repositioning anchors */
  timeAnchors?: {
    day?: NpcTimeAnchor;
    dusk?: NpcTimeAnchor;
  };
  /** Optional gentle 2-4 tile idle stroll waypoints (halts on player talk or bump) */
  waypoints?: NpcWaypoint[];
  when?: FactPredicate[];
  /** Optional OR-list of predicate groups (spawn matches if any group passes) */
  whenAny?: FactPredicate[][];
  /** Optional gentle idle sway animation (e.g. tipsy tavern regular) */
  tipsySway?: boolean;
  /** Optional role-specific idle micro-activity (overrides NpcDefinition.activity for this map) */
  activity?: NpcActivity;
  /** Optional custom interaction radius in world px (e.g. innkeeper behind a bar counter) */
  interactRadius?: number;
  /** Optional override to suppress overhead story/shop badges for this NPC spawn */
  hideBadge?: boolean;
}

export interface WildlifeSpawn {
  kind: 'bird' | 'butterfly' | 'cat' | 'gull';
  tileX: number;
  tileY: number;
  name?: string;
  waypoints?: Array<{ tileX: number; tileY: number; restMs?: number }>;
  /** Optional Fact Blackboard predicates gating this wildlife spawn */
  when?: FactPredicate[];
  /** Optional OR-list of predicate groups (spawn matches if any group passes) */
  whenAny?: FactPredicate[][];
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
  /** Optional Fact Blackboard predicates that temporarily block stepping through this portal */
  blockedWhen?: FactPredicate[];
  /** Localized examine copy shown when blockedWhen evaluates to true */
  blockedTextKey?: string;
}

export type LightingPreset =
  | 'golden_hour'
  | 'daylight'
  | 'dusk'
  | 'night'
  | 'interior_warm'
  | 'coastal_day'
  | 'coastal_night'
  | 'cellar_undercroft';

export interface EnemyStealthProfile {
  sightRange: number;
  coneAngleDeg: number;
  alertFillMs: number;
  loseSightMs: number;
}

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
  /** Opt-in stealth awareness profile (only guards/lookouts with this field use vision cones) */
  stealthProfile?: EnemyStealthProfile;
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
  facing?: Direction;
  patrolWaypoints?: Array<{ tileX: number; tileY: number; waitMs?: number; scanFacing?: Direction }>;
  /** When set, unit stays wary/non-hostile until this fact is true (or player strikes first) */
  hostileWhenFact?: string;
  /** When true (and not hostile), unit stands down peacefully */
  peacefulWhenFact?: string;
}

export interface MapTriggerDef {
  id: string;
  tileX: number;
  tileY: number;
  tileW: number;
  tileH: number;
  speakerId: string;
  when?: FactPredicate[];
  /** Skip firing while player is crouched (allows sneaking/flanking around encounters) */
  skipWhenCrouched?: boolean;
  /** Only fire while at least one living enemy on this map carries this hostileWhenFact */
  requireLivingHostileFact?: string;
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
  dialogueRules?: DialogueRule[];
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
  /** Suppresses overhead companion/shop badges on NPCs relaxing in this map */
  hideNpcBadges?: boolean;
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
  triggers?: MapTriggerDef[];
  wildlife: WildlifeSpawn[];
  portals: PortalDef[];
}

export type ScreenPhase = 'creator' | 'playing';
export type TimeOfDay = 'afternoon' | 'golden_hour' | 'dusk' | 'night';
