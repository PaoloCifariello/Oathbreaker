import { create } from 'zustand';
import {
  CREATOR_EYE_INDICES,
  CREATOR_HAIR_INDICES,
  CREATOR_SKIN_INDICES,
  CREATOR_TUNIC_INDICES,
} from '@/data/palettes';
import { ITEM_REGISTRY, PACK_REGISTRY, QUEST_REGISTRY } from '@/data/registries';
import { hasRegisteredShop } from '@/data/shops';
import { gameEvents } from '@/game/events';
import { audioSystem, type AudioSettings, type NamedAudioEvent } from '@/game/systems/AudioSystem';
import { getSavedLocale, persistLocale, translate, type LocaleCode } from '@/i18n';
import {
  getDisciplineTrackById,
  getTechniqueById,
  normalizeEquippedTechniques,
  type EquippedTechniqueSlots,
  type StealthVisibilityState,
} from '@/systems/abilities';
import {
  buildLiveBlackboard,
  evaluateWhen,
  executeNarrativeEffects,
  getRuleById,
  installNarrativeDebugHelper,
  migrateLegacyStateToFacts,
  selectDialogueRule,
  type FactBlackboard,
  type FactValue,
  type LastDialogueMatch,
  type NarrativeEffect,
} from '@/systems/narrative';
import {
  SceneDirectorRunner,
  type ActiveSceneUiState,
  type SceneStartOptions,
  type SceneStep,
} from '@/systems/sceneDirector';
import {
  createDefaultWorldMapSaveState,
  getWorldMapNodeById,
  getWorldMapNodes,
  hydrateWorldMapSaveState,
  WORLD_MAP_PACK_ID,
  type WorldMapMode,
  type WorldMapPackSaveState,
} from '@/systems/worldMap';
import type {
  AbilityVfxTier,
  ActiveModal,
  ActiveQuestState,
  BladeProfile,
  BodyFrame,
  CharacterAppearance,
  ClueEntry,
  GearSlot,
  InventoryItemInstance,
  InventoryTab,
  ItemDefinition,
  PronounSet,
  RuneElement,
  ScreenPhase,
  StyleTag,
  TimeOfDay,
  WeaponAnimStyle,
} from '@/types/game';

const SAVE_KEY = 'oath_and_vault_save_v3';
const DEV_SAVE_KEY = 'oath_and_vault_dev_save_v1';
const LEGACY_SAVE_KEY_V2 = 'oath_and_vault_save_v2';
const SCHEMA_VERSION = 7;

export interface ActiveDialogueState {
  speakerId: string;
  ruleId: string;
}

export interface ExamineChoice {
  label: string;
  tag?: 'action' | 'leave';
  onSelect: () => void;
}

export interface ExamineNotice {
  title: string;
  text: string;
  choices?: ExamineChoice[];
}

export interface NearbyPrompt {
  label: string;
  actionHint: string;
}

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'gold' | 'clue' | 'quest' | 'affinity';
  banner?: boolean;
}

export interface BossHudState {
  name: string;
  title: string;
  hp: number;
  maxHp: number;
}

export interface PlayerCombatStats {
  attack: number;
  defense: number;
  /** Visible Arcane Rune stat (4th core stat; shown in UI when non-zero) */
  runePower: number;
  /** Visible signed STEALTH integer stat (+ quieter/harder to spot, - heavier/noisier) */
  stealth: number;
  /** Derived stealth sight-fill margin (positive = slower detection, negative = louder/faster) */
  stealthBonus: number;
  /** Weapon-native ambush multiplier bonus on boss BACKSTAB!, Night-Step, and smoke-blinded hits */
  ambushBonus: number;
  /** Derived footstep hearing radius multiplier (0.55..1.5) */
  noiseMult: number;
  weaponId: string;
  weaponName: string;
  weaponVisual: CharacterAppearance['weapon'];
  animStyle: WeaponAnimStyle;
  bladeProfile: BladeProfile;
  weaponUpgrade: number;
  weaponRune: RuneElement;
  skillName: string;
  skillDescription: string;
}

export interface GameState {
  schemaVersion: number;
  screen: ScreenPhase;
  locale: LocaleCode;
  playerName: string;
  bodyFrame: BodyFrame;
  pronouns: PronounSet;
  styleTag: StyleTag;
  appearance: CharacterAppearance;
  gold: number;
  hp: number;
  maxHp: number;
  currentMapId: string;
  spawnPointId: string;
  timeOfDay: TimeOfDay;

  inventory: InventoryItemInstance[];
  equipped: Record<GearSlot, string | null>;
  tunicDyeIndex: number;
  cloakDyeIndex: number;

  /** Direct Zelda-style Rune Casting (Fire / Frost / Shadow) + future-proof ability VFX tier */
  unlockedRunes: Array<Exclude<RuneElement, 'none'>>;
  activeRune: RuneElement;
  abilityVfxTier: AbilityVfxTier;

  /** Minimal Reusable Ability Spine (persisted v6+, save-safe defaults for older saves) */
  unlockedTechniques: string[];
  equippedTechniques: EquippedTechniqueSlots;
  techniqueTiers: Record<string, AbilityVfxTier>;

  /** Runtime Stealth & Cooldown UI State (not persisted) */
  isCrouching: boolean;
  stealthVisibility: StealthVisibilityState;
  techniqueCooldowns: Record<string, number>;
  runeCooldownMs: number;
  runeCooldownMaxMs: number;

  /** Persisted Scoped Fact Blackboard (seen.*, flag.*, npc.*, pack namespaces) */
  facts: FactBlackboard;
  dialogueTurn: number;
  ruleLastPlayedTurn: Record<string, number>;
  lastDialogueMatch: LastDialogueMatch | null;

  flags: Record<string, boolean>;
  quests: Record<string, ActiveQuestState>;
  trackedQuestId: string | null;
  clues: ClueEntry[];
  affinities: Record<string, number>;
  pinnedNpcs: string[];
  defeatedSpawns: Record<string, boolean>;
  /** Namespaced save-safe state slices for pluggable DLC packs */
  packs: Record<string, Record<string, unknown>>;
  catPets: number;

  activeDialogue: ActiveDialogueState | null;
  activeScene: ActiveSceneUiState | null;
  examineNotice: ExamineNotice | null;
  activeModal: ActiveModal;
  worldMapMode: WorldMapMode;
  activeShopId: string | null;
  inventoryTab: InventoryTab;
  nearbyPrompt: NearbyPrompt | null;
  bossHud: BossHudState | null;
  toasts: ToastMessage[];
  audioMuted: boolean;
  audioSettings: AudioSettings;
  /** True when launched from DEV: Jump Post-Vault I so saves never overwrite manual slots */
  devSaveMode: boolean;
  /** Dev toggle to preview every registered weapon/outfit at Corin's mirror */
  debugShopAll: boolean;

  // Identity & World Actions
  setLocale: (locale: LocaleCode) => void;
  setBodyFrame: (frame: BodyFrame) => void;
  setStarterTunicColor: (colorIndex: number) => void;
  togglePinNpc: (npcId: string) => void;
  setAppearance: (patch: Partial<CharacterAppearance>) => void;
  setPlayerName: (name: string) => void;
  beginAdventure: () => void;
  startDevPlayPrologue: () => void;
  startDevJumpMidnight: () => void;
  startDevJumpDawn: () => void;
  startDevPostVault1: () => void;
  startDevShadowCellar: () => void;
  startDevSaltwoodCoast: () => void;
  toggleDebugShopAll: () => boolean;
  unlockAllGear: () => number;
  travelToMap: (mapId: string, spawnId: string) => void;
  setTimeOfDay: (tod: TimeOfDay) => void;
  cycleTimeOfDay: () => void;
  startSceneSequence: (sequenceId: string, opts?: { resumeAwaitTrigger?: boolean; immediate?: boolean }) => void;
  advanceSceneStep: () => void;
  chooseSceneOption: (choiceIndex: number) => void;
  skipActiveScene: () => void;
  notifyWorldSceneReady: (mapId: string) => void;
  notifyPlayerTile: (mapId: string, tileX: number, tileY: number) => void;
  toggleAudioMute: (showToast?: boolean) => void;
  setAudioSettings: (patch: Partial<AudioSettings>) => void;
  setNearbyPrompt: (prompt: NearbyPrompt | null) => void;
  setBossHud: (boss: BossHudState | null) => void;
  showExamine: (title: string, text: string, flagToSet?: string, choices?: ExamineChoice[]) => void;
  closeExamine: () => void;

  // Fact Blackboard & Rule-Scored Dialogue Actions
  getLiveFacts: () => FactBlackboard;
  setFact: (fact: string, value: FactValue) => void;
  incFact: (fact: string, by?: number) => void;
  openDialogue: (speakerId: string) => void;
  selectDialogueChoice: (choiceIndex: number) => void;
  closeDialogue: () => void;
  openModal: (modal: ActiveModal) => void;
  openWorldMap: (mode?: WorldMapMode) => void;
  discoverWorldMapNode: (nodeId: string, showToast?: boolean) => boolean;
  markRoadVignetteSeen: (vignetteId: string) => void;
  discoverAllMapNodes: () => string[];
  resetRoadVignettes: () => void;
  toggleModal: (modal: Exclude<ActiveModal, null>) => void;
  openShopById: (shopId: string) => void;
  setInventoryTab: (tab: InventoryTab) => void;
  openTechniquesView: () => void;
  toggleTrackQuest: (questId: string) => void;

  // Minimal Ability Spine Actions
  unlockTechnique: (techniqueId: string, autoEquip?: boolean) => boolean;
  lockTechnique: (techniqueId: string) => boolean;
  toggleTechniqueUnlock: (techniqueId: string) => boolean;
  unlockDisciplineTrack: (trackId: string) => string[];
  equipTechnique: (techniqueId: string, slotIndex?: 0 | 1 | 2) => boolean;
  unequipTechniqueSlot: (slotIndex: 0 | 1 | 2) => void;
  setTechniqueTier: (techniqueId: string, tier: AbilityVfxTier) => void;
  getEffectiveTechniqueTier: (techniqueId: string) => AbilityVfxTier;
  setCrouching: (crouching: boolean) => void;
  setStealthVisibility: (vis: StealthVisibilityState) => void;
  setTechniqueCooldowns: (cooldowns: Record<string, number>) => void;
  setRuneCooldown: (remainingMs: number, maxMs: number) => void;
  clearAllTechniqueCooldowns: () => void;

  // Direct Rune Casting, Ability VFX Tier & Gear Actions
  unlockRune: (element: Exclude<RuneElement, 'none'>) => void;
  cycleActiveRune: () => void;
  setActiveRune: (element: RuneElement) => void;
  setAbilityVfxTier: (tier: AbilityVfxTier) => void;
  cycleAbilityVfxTier: () => void;
  addItem: (itemId: string, qty?: number) => string;
  removeItemQty: (itemId: string, qty: number) => boolean;
  countItem: (itemId: string) => number;
  equipItem: (instanceId: string) => void;
  unequipSlot: (slot: GearSlot) => void;
  useConsumable: (instanceId: string) => boolean;
  quickHeal: () => boolean;
  buyItem: (itemId: string) => boolean;
  dyeGear: (target: 'tunic' | 'cloak', colorIndex: number, cost: number) => boolean;
  upgradeEquipment: (instanceId: string) => boolean;
  socketRune: (weaponInstanceId: string, runeItemId: string) => boolean;
  getCombatStats: () => PlayerCombatStats;

  // Action Health & Spawn State
  damagePlayer: (amount: number) => void;
  healPlayer: (amount: number) => void;
  markSpawnDefeated: (spawnKey: string) => void;

  // Save-Safe Pack State Helpers
  getPackState: <T extends Record<string, unknown>>(packId: string, defaults: T) => T;
  patchPackState: (packId: string, patch: Record<string, unknown>) => void;

  // Narrative & Persistence
  setFlag: (flag: string, value: boolean) => void;
  recordCatPet: () => void;
  pushToast: (text: string, tone?: 'gold' | 'clue' | 'quest' | 'affinity', banner?: boolean) => void;
  applyEffects: (effects?: NarrativeEffect[]) => void;
  isWorldInputLocked: () => boolean;
  saveToLocal: () => void;
  loadFromLocal: () => boolean;
  hasLocalSave: () => boolean;
}

export const DEFAULT_APPEARANCE: CharacterAppearance = {
  ancestry: 'human',
  bodyFrame: 'male',
  skinIndex: 0,
  hairStyle: 'tousled',
  hairColorIndex: 2,
  eyeColorIndex: 0,
  outfitColorIndex: 3,
  outfitStyle: 'tunic',
  cloakColorIndex: -1,
  cloakStyle: 'cape',
  accessory: 'none',
  weapon: 'sword',
  hasPauldrons: false,
  weaponTier: 0,
  weaponRune: 'none',
};

const VALID_CREATOR_HAIRS = new Set<CharacterAppearance['hairStyle']>([
  'ponytail',
  'spiky',
  'long',
  'topknot',
  'tousled',
]);

function hydrateLegacyHairStyle(raw: unknown): CharacterAppearance['hairStyle'] {
  if (typeof raw === 'string' && VALID_CREATOR_HAIRS.has(raw as CharacterAppearance['hairStyle'])) {
    return raw as CharacterAppearance['hairStyle'];
  }
  if (raw === 'wild') return 'long';
  if (raw === 'braided') return 'ponytail';
  return 'tousled';
}

function hydratePaletteIndex(raw: unknown, allowed: readonly number[], fallback: number): number {
  if (typeof raw === 'number' && allowed.includes(raw)) return raw;
  return fallback;
}

let toastSeq = 1;
let itemSeq = 100;
let pendingSceneStart: {
  sequenceId: string;
  resumeAwaitTrigger?: boolean;
  stepPredicate?: (step: SceneStep, index: number) => boolean;
  startOpts?: SceneStartOptions;
} | null = null;

function buildDefaultPackStates(): Record<string, Record<string, unknown>> {
  const out: Record<string, Record<string, unknown>> = {};
  for (const pack of Object.values(PACK_REGISTRY)) {
    out[pack.id] = pack.defaultSaveState();
  }
  return out;
}

function hydratePackStates(
  saved: Record<string, Record<string, unknown>> | undefined,
): Record<string, Record<string, unknown>> {
  const hydrated: Record<string, Record<string, unknown>> = { ...(saved ?? {}) };
  for (const pack of Object.values(PACK_REGISTRY)) {
    hydrated[pack.id] = {
      ...pack.defaultSaveState(),
      ...(saved?.[pack.id] ?? {}),
    };
  }
  return hydrated;
}

function makeStarterInventory(): {
  inventory: InventoryItemInstance[];
  equipped: Record<GearSlot, string | null>;
} {
  const blade: InventoryItemInstance = {
    instanceId: 'inst_starter_blade',
    itemId: 'wpn_traveler_blade',
    qty: 1,
    upgradeLevel: 0,
    rune: 'none',
  };
  const tunic: InventoryItemInstance = {
    instanceId: 'inst_starter_tunic',
    itemId: 'arm_road_tunic',
    qty: 1,
    upgradeLevel: 0,
    rune: 'none',
  };
  const cider: InventoryItemInstance = {
    instanceId: 'inst_starter_cider',
    itemId: 'cons_cider',
    qty: 2,
    upgradeLevel: 0,
    rune: 'none',
  };
  const shard: InventoryItemInstance = {
    instanceId: 'inst_starter_shard',
    itemId: 'mat_runeshard',
    qty: 1,
    upgradeLevel: 0,
    rune: 'none',
  };

  return {
    inventory: [blade, tunic, cider, shard],
    equipped: {
      weapon: blade.instanceId,
      armor: tunic.instanceId,
      headgear: null,
      cloak: null,
    },
  };
}

function deriveStyleTag(
  inventory: InventoryItemInstance[],
  equipped: Record<GearSlot, string | null>,
): StyleTag {
  const scores: Record<StyleTag, number> = {
    wanderer: 0,
    shinobi: 0,
    warrior: 0,
    spellsword: 0,
  };
  for (const slot of ['headgear', 'armor', 'cloak', 'weapon'] as GearSlot[]) {
    const id = equipped[slot];
    const inst = id ? inventory.find((i) => i.instanceId === id) : undefined;
    const def = inst ? ITEM_REGISTRY[inst.itemId] : undefined;
    if (def?.styleTag) {
      scores[def.styleTag] += slot === 'headgear' || slot === 'armor' ? 2 : 1;
    }
  }
  let best: StyleTag = 'wanderer';
  let max = 0;
  for (const tag of ['shinobi', 'spellsword', 'warrior'] as StyleTag[]) {
    if (scores[tag] > max) {
      max = scores[tag];
      best = tag;
    }
  }
  return max > 0 ? best : 'wanderer';
}

function computeSyncedAppearance(
  base: CharacterAppearance,
  inventory: InventoryItemInstance[],
  equipped: Record<GearSlot, string | null>,
  tunicDyeIndex: number,
  cloakDyeIndex: number,
): CharacterAppearance {
  const findInst = (slot: GearSlot) =>
    equipped[slot] ? inventory.find((i) => i.instanceId === equipped[slot]) : undefined;

  const wpnInst = findInst('weapon');
  const armInst = findInst('armor');
  const hatInst = findInst('headgear');
  const clkInst = findInst('cloak');

  const wpnDef = wpnInst ? ITEM_REGISTRY[wpnInst.itemId] : undefined;
  const armDef = armInst ? ITEM_REGISTRY[armInst.itemId] : undefined;
  const hatDef = hatInst ? ITEM_REGISTRY[hatInst.itemId] : undefined;
  const clkDef = clkInst ? ITEM_REGISTRY[clkInst.itemId] : undefined;

  return {
    ...base,
    weapon: wpnDef?.visualWeapon ?? 'none',
    weaponTier: wpnInst?.upgradeLevel ?? 0,
    weaponRune: wpnInst?.rune ?? 'none',
    outfitColorIndex: tunicDyeIndex >= 0 ? tunicDyeIndex : (armDef?.visualOutfitColorIndex ?? 0),
    outfitStyle: armDef?.visualOutfitStyle ?? 'tunic',
    hasPauldrons: armDef?.visualPauldrons ?? false,
    accessory: hatDef?.visualAccessory ?? 'none',
    cloakColorIndex: clkDef
      ? cloakDyeIndex >= 0
        ? cloakDyeIndex
        : (clkDef.visualCloakColorIndex ?? 0)
      : -1,
    cloakStyle: clkDef?.visualCloakStyle ?? 'cape',
  };
}

const starter = makeStarterInventory();

export const useGameStore = create<GameState>((set, get) => {
  const tr = (key: string, params?: Record<string, string | number>, fallback?: string): string => {
    const s = get();
    return translate(key, s.locale, s.bodyFrame, params, fallback);
  };

  const sceneDirector = new SceneDirectorRunner({
    setFact: (fact, value) => get().setFact(fact, value),
    getFact: (fact) => get().getLiveFacts()[fact],
    advanceQuest: (questId, stageId) => {
      get().applyEffects([{ type: 'advanceQuest', questId, stageId }]);
    },
    setTimePhase: (tod) => get().setTimeOfDay(tod),
    travelToMap: (mapId, spawnId) => get().travelToMap(mapId, spawnId),
    getCurrentMapId: () => get().currentMapId,
    panCamera: (target, durationMs, snap) => {
      gameEvents.emit('scene:panCamera', { target, durationMs, snap });
    },
    cancelCamera: () => {
      gameEvents.emit('scene:cancelCamera', {});
    },
    spawnActor: (cmd) => {
      gameEvents.emit('scene:spawnActor', cmd);
    },
    despawnActor: (actorId) => {
      gameEvents.emit('scene:despawnActor', { actorId });
    },
    moveActor: (cmd) => {
      gameEvents.emit('scene:moveActor', cmd);
    },
    snapActiveActorMoves: () => {
      gameEvents.emit('scene:snapActorMoves', {});
    },
    clearActors: () => {
      gameEvents.emit('scene:clearActors', {});
    },
    playFx: (fx, tileX, tileY) => {
      gameEvents.emit('scene:playFx', { fx, tileX, tileY });
    },
    onUiStateChange: (activeScene) => {
      set({ activeScene });
    },
  });

  gameEvents.on('scene:panComplete', () => {
    sceneDirector.notifyCameraPanDone();
  });

  gameEvents.on('scene:actorMoveComplete', ({ actorId }) => {
    sceneDirector.notifyActorMoveDone(actorId);
  });

  return {
    schemaVersion: SCHEMA_VERSION,
    screen: 'creator',
    locale: getSavedLocale(),
    playerName: 'Rowen',
    bodyFrame: 'male',
    pronouns: 'he',
    styleTag: 'wanderer',
    appearance: { ...DEFAULT_APPEARANCE },
    gold: 65,
    hp: 60,
    maxHp: 60,
    currentMapId: 'alderbrook',
    spawnPointId: 'south_gate',
    timeOfDay: 'golden_hour',

    inventory: starter.inventory,
    equipped: starter.equipped,
    tunicDyeIndex: -1,
    cloakDyeIndex: -1,
    unlockedRunes: [],
    activeRune: 'none',
    abilityVfxTier: 1,
    unlockedTechniques: [],
    equippedTechniques: [null, null, null],
    techniqueTiers: {},
    isCrouching: false,
    stealthVisibility: 'standing',
    techniqueCooldowns: {},
    runeCooldownMs: 0,
    runeCooldownMaxMs: 0,

    facts: {},
    dialogueTurn: 0,
    ruleLastPlayedTurn: {},
    lastDialogueMatch: null,

    flags: {},
    quests: {},
    trackedQuestId: 'mq_ironbound_silence',
    clues: [],
    affinities: {
      npc_sera: 0,
      npc_rowan: 0,
      npc_maren: 0,
      npc_mirella: 0,
      npc_bram: 0,
      npc_corin: 0,
    },
    pinnedNpcs: [],
    defeatedSpawns: {},
    packs: buildDefaultPackStates(),
    catPets: 0,

    activeDialogue: null,
    activeScene: null,
    examineNotice: null,
    activeModal: null,
    worldMapMode: 'travel',
    activeShopId: null,
    inventoryTab: 'all',
    nearbyPrompt: null,
    bossHud: null,
    toasts: [],
    audioMuted: audioSystem.getSettings().muted,
    audioSettings: audioSystem.getSettings(),
    devSaveMode: false,
    debugShopAll: false,

    setLocale: (locale) => {
      persistLocale(locale);
      set({ locale });
    },

    setBodyFrame: (bodyFrame) =>
      set((state) => {
        const next = { ...state.appearance, bodyFrame };
        gameEvents.emit('player:appearanceChanged', next);
        return {
          bodyFrame,
          pronouns: bodyFrame === 'female' ? 'she' : 'he',
          appearance: next,
        };
      }),

    setStarterTunicColor: (colorIndex) =>
      set((state) => {
        const next = { ...state.appearance, outfitColorIndex: colorIndex };
        gameEvents.emit('player:appearanceChanged', next);
        return {
          tunicDyeIndex: colorIndex,
          appearance: next,
        };
      }),

    togglePinNpc: (npcId) =>
      set((s) => ({
        pinnedNpcs: s.pinnedNpcs.includes(npcId)
          ? s.pinnedNpcs.filter((id) => id !== npcId)
          : [...s.pinnedNpcs, npcId],
      })),

    setAppearance: (patch) =>
      set((state) => {
        const next = { ...state.appearance, ...patch };
        gameEvents.emit('player:appearanceChanged', next);
        return { appearance: next };
      }),

    setPlayerName: (playerName) => set({ playerName }),

    beginAdventure: () => {
      const state = get();
      const cleanName = state.playerName.trim() || 'Traveler';
      const fresh = makeStarterInventory();
      const starterTunicTint = state.appearance.outfitColorIndex ?? 0;
      const synced = computeSyncedAppearance(
        {
          ...DEFAULT_APPEARANCE,
          bodyFrame: state.bodyFrame,
          skinIndex: state.appearance.skinIndex,
          hairStyle: state.appearance.hairStyle,
          hairColorIndex: state.appearance.hairColorIndex,
          eyeColorIndex: state.appearance.eyeColorIndex,
          outfitColorIndex: starterTunicTint,
        },
        fresh.inventory,
        fresh.equipped,
        starterTunicTint,
        -1,
      );
      const nextStyle = deriveStyleTag(fresh.inventory, fresh.equipped);
      pendingSceneStart = null;
      sceneDirector.stop();
      gameEvents.emit('player:appearanceChanged', synced);
      set({
        screen: 'playing',
        devSaveMode: false,
        playerName: cleanName,
        gold: 65,
        hp: 60,
        maxHp: 60,
        currentMapId: 'alderbrook',
        spawnPointId: 'south_gate',
        timeOfDay: 'dusk',
        inventory: fresh.inventory,
        equipped: fresh.equipped,
        appearance: synced,
        styleTag: nextStyle,
        tunicDyeIndex: starterTunicTint,
        cloakDyeIndex: -1,
        unlockedRunes: [],
        activeRune: 'none',
        unlockedTechniques: [],
        equippedTechniques: [null, null, null],
        techniqueTiers: {},
        isCrouching: false,
        stealthVisibility: 'standing',
        techniqueCooldowns: {},
        activeDialogue: null,
        activeScene: null,
        activeModal: null,
        activeShopId: null,
        inventoryTab: 'all',
        facts: {
          'prologue.stage': 'dusk_arrival',
        },
        dialogueTurn: 0,
        ruleLastPlayedTurn: {},
        lastDialogueMatch: null,
        flags: {},
        clues: [],
        affinities: {
          npc_sera: 0,
          npc_rowan: 0,
          npc_maren: 0,
          npc_mirella: 0,
          npc_bram: 0,
          npc_corin: 0,
        },
        packs: buildDefaultPackStates(),
        quests: {
          mq_ironbound_silence: {
            questId: 'mq_ironbound_silence',
            currentStageId: 'dusk_arrival',
            completed: false,
            completedStageIds: [],
          },
        },
        trackedQuestId: 'mq_ironbound_silence',
        examineNotice: null,
      });
      pendingSceneStart = { sequenceId: 'seq_alderbrook_prologue' };
      gameEvents.emit('world:travel', { mapId: 'alderbrook', spawnId: 'south_gate' });
    },

    startDevPlayPrologue: () => {
      const state = get();
      const cleanName = state.playerName.trim() || 'Traveler';
      const fresh = makeStarterInventory();
      const starterTunicTint = state.appearance.outfitColorIndex ?? 0;
      const synced = computeSyncedAppearance(
        {
          ...DEFAULT_APPEARANCE,
          bodyFrame: state.bodyFrame,
          skinIndex: state.appearance.skinIndex,
          hairStyle: state.appearance.hairStyle,
          hairColorIndex: state.appearance.hairColorIndex,
          eyeColorIndex: state.appearance.eyeColorIndex,
          outfitColorIndex: starterTunicTint,
        },
        fresh.inventory,
        fresh.equipped,
        starterTunicTint,
        -1,
      );
      pendingSceneStart = null;
      sceneDirector.stop();
      gameEvents.emit('player:appearanceChanged', synced);
      set({
        screen: 'playing',
        devSaveMode: true,
        playerName: cleanName,
        gold: 65,
        hp: 60,
        maxHp: 60,
        currentMapId: 'alderbrook',
        spawnPointId: 'south_gate',
        timeOfDay: 'dusk',
        inventory: fresh.inventory,
        equipped: fresh.equipped,
        appearance: synced,
        styleTag: deriveStyleTag(fresh.inventory, fresh.equipped),
        tunicDyeIndex: starterTunicTint,
        cloakDyeIndex: -1,
        unlockedRunes: [],
        activeRune: 'none',
        unlockedTechniques: [],
        equippedTechniques: [null, null, null],
        techniqueTiers: {},
        isCrouching: false,
        stealthVisibility: 'standing',
        techniqueCooldowns: {},
        activeDialogue: null,
        activeScene: null,
        activeModal: null,
        activeShopId: null,
        inventoryTab: 'all',
        bossHud: null,
        examineNotice: null,
        facts: {
          'prologue.stage': 'dusk_arrival',
        },
        dialogueTurn: 0,
        ruleLastPlayedTurn: {},
        lastDialogueMatch: null,
        flags: {},
        clues: [],
        affinities: {
          npc_sera: 0,
          npc_rowan: 0,
          npc_maren: 0,
          npc_mirella: 0,
          npc_bram: 0,
          npc_corin: 0,
        },
        defeatedSpawns: {},
        packs: buildDefaultPackStates(),
        quests: {
          mq_ironbound_silence: {
            questId: 'mq_ironbound_silence',
            currentStageId: 'dusk_arrival',
            completed: false,
            completedStageIds: [],
          },
        },
        trackedQuestId: 'mq_ironbound_silence',
      });
      pendingSceneStart = { sequenceId: 'seq_alderbrook_prologue' };
      gameEvents.emit('world:travel', { mapId: 'alderbrook', spawnId: 'south_gate' });
      get().pushToast(tr('toast.devPlayPrologue'), 'clue');
    },

    startDevJumpMidnight: () => {
      const state = get();
      const cleanName = state.playerName.trim() || 'Traveler';
      const fresh = makeStarterInventory();
      const starterTunicTint = state.appearance.outfitColorIndex ?? 0;
      const synced = computeSyncedAppearance(
        {
          ...DEFAULT_APPEARANCE,
          bodyFrame: state.bodyFrame,
          skinIndex: state.appearance.skinIndex,
          hairStyle: state.appearance.hairStyle,
          hairColorIndex: state.appearance.hairColorIndex,
          eyeColorIndex: state.appearance.eyeColorIndex,
          outfitColorIndex: starterTunicTint,
        },
        fresh.inventory,
        fresh.equipped,
        starterTunicTint,
        -1,
      );
      pendingSceneStart = null;
      sceneDirector.stop();
      gameEvents.emit('player:appearanceChanged', synced);
      set({
        screen: 'playing',
        devSaveMode: true,
        playerName: cleanName,
        gold: 62,
        hp: 60,
        maxHp: 60,
        currentMapId: 'alderbrook_inn_upstairs_int',
        spawnPointId: 'amber_bed',
        timeOfDay: 'night',
        inventory: fresh.inventory,
        equipped: fresh.equipped,
        appearance: synced,
        styleTag: deriveStyleTag(fresh.inventory, fresh.equipped),
        tunicDyeIndex: starterTunicTint,
        cloakDyeIndex: -1,
        unlockedRunes: [],
        activeRune: 'none',
        unlockedTechniques: [],
        equippedTechniques: [null, null, null],
        techniqueTiers: {},
        isCrouching: false,
        stealthVisibility: 'standing',
        techniqueCooldowns: {},
        activeDialogue: null,
        activeScene: {
          sequenceId: 'seq_alderbrook_prologue',
          stepIndex: 0,
          inputLocked: true,
          canSkip: false,
          fadeAlpha: 1,
          fadeDurationMs: 0,
          captionKey: null,
          say: null,
          objectiveKey: null,
        },
        activeModal: null,
        activeShopId: null,
        inventoryTab: 'all',
        bossHud: null,
        examineNotice: null,
        facts: {
          'prologue.stage': 'night_pursuit',
          'prologue.slept_dusk': true,
          'flag.inn_room_paid': false,
          'npc.npc_mirella.met': true,
          'npc.npc_mirella.spoken': true,
        },
        dialogueTurn: 0,
        ruleLastPlayedTurn: {},
        lastDialogueMatch: null,
        flags: {},
        clues: [],
        affinities: {
          npc_sera: 0,
          npc_rowan: 0,
          npc_maren: 0,
          npc_mirella: 0,
          npc_bram: 0,
          npc_corin: 0,
        },
        defeatedSpawns: {},
        packs: buildDefaultPackStates(),
        quests: {
          mq_ironbound_silence: {
            questId: 'mq_ironbound_silence',
            currentStageId: 'night_pursuit',
            completed: false,
            completedStageIds: ['dusk_arrival'],
          },
        },
        trackedQuestId: 'mq_ironbound_silence',
      });
      pendingSceneStart = {
        sequenceId: 'seq_alderbrook_prologue',
        stepPredicate: (s) => s.type === 'playFx' && s.fx === 'window_shatter' && s.tileX === undefined,
        startOpts: { initialFadeAlpha: 1, initialInputLocked: true },
      };
      gameEvents.emit('world:travel', {
        mapId: 'alderbrook_inn_upstairs_int',
        spawnId: 'amber_bed',
      });
      get().pushToast(tr('toast.devJumpMidnight'), 'clue');
    },

    startDevJumpDawn: () => {
      const state = get();
      const cleanName = state.playerName.trim() || 'Traveler';
      const fresh = makeStarterInventory();
      const starterTunicTint = state.appearance.outfitColorIndex ?? 0;
      const synced = computeSyncedAppearance(
        {
          ...DEFAULT_APPEARANCE,
          bodyFrame: state.bodyFrame,
          skinIndex: state.appearance.skinIndex,
          hairStyle: state.appearance.hairStyle,
          hairColorIndex: state.appearance.hairColorIndex,
          eyeColorIndex: state.appearance.eyeColorIndex,
          outfitColorIndex: starterTunicTint,
        },
        fresh.inventory,
        fresh.equipped,
        starterTunicTint,
        -1,
      );
      pendingSceneStart = null;
      sceneDirector.stop();
      gameEvents.emit('player:appearanceChanged', synced);
      set({
        screen: 'playing',
        devSaveMode: true,
        playerName: cleanName,
        gold: 62,
        hp: 60,
        maxHp: 60,
        currentMapId: 'alderbrook',
        spawnPointId: 'from_inn',
        timeOfDay: 'golden_hour',
        inventory: fresh.inventory,
        equipped: fresh.equipped,
        appearance: synced,
        styleTag: deriveStyleTag(fresh.inventory, fresh.equipped),
        tunicDyeIndex: starterTunicTint,
        cloakDyeIndex: -1,
        unlockedRunes: [],
        activeRune: 'none',
        unlockedTechniques: [],
        equippedTechniques: [null, null, null],
        techniqueTiers: {},
        isCrouching: false,
        stealthVisibility: 'standing',
        techniqueCooldowns: {},
        activeDialogue: null,
        activeScene: {
          sequenceId: 'seq_alderbrook_prologue',
          stepIndex: 0,
          inputLocked: true,
          canSkip: false,
          fadeAlpha: 1,
          fadeDurationMs: 0,
          captionKey: null,
          say: null,
          objectiveKey: null,
        },
        activeModal: null,
        activeShopId: null,
        inventoryTab: 'all',
        bossHud: null,
        examineNotice: null,
        facts: {
          'prologue.stage': 'dawn_wakeup',
          'prologue.slept_dusk': true,
          'flag.inn_room_paid': false,
          'npc.npc_mirella.met': true,
          'npc.npc_mirella.spoken': true,
          'npc.npc_rowan.met': true,
          'npc.npc_rowan.spoken': true,
        },
        dialogueTurn: 0,
        ruleLastPlayedTurn: {},
        lastDialogueMatch: null,
        flags: {},
        clues: [],
        affinities: {
          npc_sera: 0,
          npc_rowan: 0,
          npc_maren: 0,
          npc_mirella: 0,
          npc_bram: 0,
          npc_corin: 0,
        },
        defeatedSpawns: {},
        packs: buildDefaultPackStates(),
        quests: {
          mq_ironbound_silence: {
            questId: 'mq_ironbound_silence',
            currentStageId: 'night_pursuit',
            completed: false,
            completedStageIds: ['dusk_arrival'],
          },
        },
        trackedQuestId: 'mq_ironbound_silence',
      });
      pendingSceneStart = {
        sequenceId: 'seq_alderbrook_prologue',
        stepPredicate: (s) => s.type === 'playFx' && s.fx === 'bell_toll',
        startOpts: { initialFadeAlpha: 1, initialInputLocked: true },
      };
      gameEvents.emit('world:travel', { mapId: 'alderbrook', spawnId: 'from_inn' });
      get().pushToast(tr('toast.devJumpDawn'), 'clue');
    },

    startDevPostVault1: () => {
      const state = get();
      const cleanName = state.playerName.trim() || 'Traveler';
      const starterTunicTint = state.appearance.outfitColorIndex ?? 0;

      const oathblade: InventoryItemInstance = {
        instanceId: 'inst_dev_oathblade',
        itemId: 'wpn_oathbreaker_edge',
        qty: 1,
        upgradeLevel: 1,
        rune: 'fire',
      };
      const starterBlade: InventoryItemInstance = {
        instanceId: 'inst_dev_traveler_blade',
        itemId: 'wpn_traveler_blade',
        qty: 1,
        upgradeLevel: 0,
        rune: 'none',
      };
      const wayfarerCoat: InventoryItemInstance = {
        instanceId: 'inst_dev_wayfarer_coat',
        itemId: 'arm_wayfarer_coat',
        qty: 1,
        upgradeLevel: 1,
        rune: 'none',
      };
      const cider: InventoryItemInstance = {
        instanceId: 'inst_dev_cider',
        itemId: 'cons_cider',
        qty: 3,
        upgradeLevel: 0,
        rune: 'none',
      };
      const shards: InventoryItemInstance = {
        instanceId: 'inst_dev_shards',
        itemId: 'mat_runeshard',
        qty: 3,
        upgradeLevel: 0,
        rune: 'none',
      };
      const brassCore: InventoryItemInstance = {
        instanceId: 'inst_dev_brass_core',
        itemId: 'mat_ironbound_brass_core',
        qty: 1,
        upgradeLevel: 0,
        rune: 'none',
      };

      const devInventory = [oathblade, starterBlade, wayfarerCoat, cider, shards, brassCore];
      const devEquipped: Record<GearSlot, string | null> = {
        weapon: oathblade.instanceId,
        armor: wayfarerCoat.instanceId,
        headgear: null,
        cloak: null,
      };

      const synced = computeSyncedAppearance(
        {
          ...DEFAULT_APPEARANCE,
          bodyFrame: state.bodyFrame,
          skinIndex: state.appearance.skinIndex,
          hairStyle: state.appearance.hairStyle,
          hairColorIndex: state.appearance.hairColorIndex,
          eyeColorIndex: state.appearance.eyeColorIndex,
          outfitColorIndex: starterTunicTint,
        },
        devInventory,
        devEquipped,
        starterTunicTint,
        -1,
      );

      const devFlags: Record<string, boolean> = {
        tower_unbarred: true,
        haldor_tower_searched: true,
        vault1_cleared: true,
        defeated_enemy_ironbound_automaton: true,
      };

      const devPacks: Record<string, Record<string, unknown>> = {
        ...buildDefaultPackStates(),
        'pack-region1-vault1': {
          waterLevel: 'low',
          braziersLit: ['brazier_east_1', 'brazier_east_2'],
          shortcutGatesOpen: ['gate_south_shortcut', 'gate_west_portcullis'],
          bossDefeated: true,
          twistWitnessed: true,
          watchtowerShortcutOpen: true,
        },
      };

      const devFacts: FactBlackboard = {
        ...migrateLegacyStateToFacts({
          flags: devFlags,
          affinities: {
            npc_sera: 1,
            npc_rowan: 1,
            npc_maren: 1,
            npc_mirella: 1,
            npc_bram: 1,
            npc_corin: 1,
          },
          packs: {
          ...devPacks,
          [WORLD_MAP_PACK_ID]: {
            ...createDefaultWorldMapSaveState(),
            discoveredNodes: ['node_alderbrook', 'node_old_mill_woods'],
            lastVisitedNode: 'node_alderbrook',
          },
        },
        }),
        'npc.npc_rowan.met': true,
        'npc.npc_mirella.met': true,
        'npc.npc_bram.met': true,
        'npc.npc_corin.met': true,
        'npc.npc_maren.met': true,
        'npc.npc_sera.met': true,
        'prologue.stage': 'complete',
      };

      const devClueIds = [
        'clue_tower_mud',
        'clue_tower_wax',
        'clue_erased_sixth',
        'clue_vault1_twist',
      ];
      const devClues: ClueEntry[] = devClueIds.map((id) => ({
        id,
        title: tr(`clue.${id}.title`),
        text: tr(`clue.${id}.text`),
        discoveredAt: id === 'clue_vault1_twist' ? 'Vault I' : 'Alderbrook',
      }));

      pendingSceneStart = null;
      sceneDirector.stop();
      gameEvents.emit('player:appearanceChanged', synced);
      set({
        screen: 'playing',
        devSaveMode: true,
        playerName: cleanName,
        gold: 150,
        hp: 60,
        maxHp: 60,
        currentMapId: 'alderbrook',
        spawnPointId: 'north_arch',
        timeOfDay: 'golden_hour',
        inventory: devInventory,
        equipped: devEquipped,
        appearance: synced,
        styleTag: deriveStyleTag(devInventory, devEquipped),
        tunicDyeIndex: starterTunicTint,
        cloakDyeIndex: -1,
        unlockedRunes: ['fire', 'frost', 'shadow'],
        activeRune: 'fire',
        unlockedTechniques: [],
        equippedTechniques: [null, null, null],
        techniqueTiers: {},
        isCrouching: false,
        stealthVisibility: 'standing',
        techniqueCooldowns: {},
        activeShopId: null,
        inventoryTab: 'all',
        facts: devFacts,
        dialogueTurn: 0,
        ruleLastPlayedTurn: {},
        lastDialogueMatch: null,
        flags: devFlags,
        clues: devClues,
        affinities: {
          npc_sera: 1,
          npc_rowan: 1,
          npc_maren: 1,
          npc_mirella: 1,
          npc_bram: 1,
          npc_corin: 1,
        },
        defeatedSpawns: {
          'vault1_cistern:boss_ironbound': true,
        },
        packs: {
          ...devPacks,
          [WORLD_MAP_PACK_ID]: {
            ...createDefaultWorldMapSaveState(),
            discoveredNodes: ['node_alderbrook', 'node_old_mill_woods'],
            lastVisitedNode: 'node_alderbrook',
          },
        },
        quests: {
          mq_ironbound_silence: {
            questId: 'mq_ironbound_silence',
            currentStageId: 'uncover_sanctum',
            completed: true,
            completedStageIds: [
              'gather_threads',
              'inspect_tower',
              'follow_north_trail',
              'uncover_sanctum',
            ],
          },
        },
        trackedQuestId: null,
        activeDialogue: null,
        activeModal: null,
        bossHud: null,
        examineNotice: null,
      });
      gameEvents.emit('world:travel', { mapId: 'alderbrook', spawnId: 'north_arch' });
      get().pushToast(tr('toast.devPostVault1'), 'clue');
    },

    startDevShadowCellar: () => {
      const state = get();
      const cleanName = state.playerName.trim() || 'Traveler';
      const starterTunicTint = state.appearance.outfitColorIndex ?? 3;

      const blade: InventoryItemInstance = {
        instanceId: 'inst_dev_sc_blade',
        itemId: 'wpn_traveler_blade',
        qty: 1,
        upgradeLevel: 1,
        rune: 'none',
      };
      const tunic: InventoryItemInstance = {
        instanceId: 'inst_dev_sc_tunic',
        itemId: 'arm_road_tunic',
        qty: 1,
        upgradeLevel: 0,
        rune: 'none',
      };
      const cider: InventoryItemInstance = {
        instanceId: 'inst_dev_sc_cider',
        itemId: 'cons_cider',
        qty: 2,
        upgradeLevel: 0,
        rune: 'none',
      };

      const devInventory = [blade, tunic, cider];
      const devEquipped: Record<GearSlot, string | null> = {
        weapon: blade.instanceId,
        armor: tunic.instanceId,
        headgear: null,
        cloak: null,
      };
      const synced = computeSyncedAppearance(
        {
          ...DEFAULT_APPEARANCE,
          bodyFrame: state.bodyFrame,
          skinIndex: state.appearance.skinIndex,
          hairStyle: state.appearance.hairStyle,
          hairColorIndex: state.appearance.hairColorIndex,
          eyeColorIndex: state.appearance.eyeColorIndex,
          outfitColorIndex: starterTunicTint,
        },
        devInventory,
        devEquipped,
        starterTunicTint,
        -1,
      );

      pendingSceneStart = null;
      sceneDirector.stop();
      gameEvents.emit('player:appearanceChanged', synced);
      set({
        screen: 'playing',
        devSaveMode: true,
        playerName: cleanName,
        gold: 120,
        hp: 60,
        maxHp: 60,
        currentMapId: 'saltwood_quay_alley',
        spawnPointId: 'west_harbor_arch',
        timeOfDay: 'dusk',
        inventory: devInventory,
        equipped: devEquipped,
        appearance: synced,
        styleTag: deriveStyleTag(devInventory, devEquipped),
        tunicDyeIndex: starterTunicTint,
        cloakDyeIndex: -1,
        unlockedRunes: ['shadow'],
        activeRune: 'shadow',
        unlockedTechniques: [],
        equippedTechniques: [null, null, null],
        techniqueTiers: {},
        isCrouching: false,
        stealthVisibility: 'standing',
        techniqueCooldowns: {},
        facts: {
          'prologue.stage': 'complete',
        },
        dialogueTurn: 0,
        ruleLastPlayedTurn: {},
        lastDialogueMatch: null,
        flags: {},
        clues: [],
        defeatedSpawns: {},
        packs: {
          ...buildDefaultPackStates(),
          [WORLD_MAP_PACK_ID]: {
            ...createDefaultWorldMapSaveState(),
            discoveredNodes: ['node_alderbrook', 'node_saltwood_quay'],
            lastVisitedNode: 'node_saltwood_quay',
          },
        },
        quests: {
          sq_shadow_cellar_trial: {
            questId: 'sq_shadow_cellar_trial',
            currentStageId: 'find_cellar',
            completed: false,
            completedStageIds: [],
          },
        },
        trackedQuestId: 'sq_shadow_cellar_trial',
        activeDialogue: null,
        activeModal: null,
        activeShopId: null,
        inventoryTab: 'all',
        bossHud: null,
        examineNotice: null,
      });
      gameEvents.emit('world:travel', {
        mapId: 'saltwood_quay_alley',
        spawnId: 'west_harbor_arch',
      });
      get().pushToast(tr('toast.devShadowCellar'), 'clue');
    },

    startDevSaltwoodCoast: () => {
      const state = get();
      const cleanName = state.playerName.trim() || 'Traveler';
      const starterTunicTint = state.appearance.outfitColorIndex ?? 4;

      const blade: InventoryItemInstance = {
        instanceId: 'inst_dev_sw_blade',
        itemId: 'wpn_traveler_blade',
        qty: 1,
        upgradeLevel: 1,
        rune: 'fire',
      };
      const tunic: InventoryItemInstance = {
        instanceId: 'inst_dev_sw_tunic',
        itemId: 'arm_wayfarer_coat',
        qty: 1,
        upgradeLevel: 0,
        rune: 'none',
      };
      const cider: InventoryItemInstance = {
        instanceId: 'inst_dev_sw_cider',
        itemId: 'cons_cider',
        qty: 2,
        upgradeLevel: 0,
        rune: 'none',
      };

      const devInventory = [blade, tunic, cider];
      const devEquipped: Record<GearSlot, string | null> = {
        weapon: blade.instanceId,
        armor: tunic.instanceId,
        headgear: null,
        cloak: null,
      };
      const synced = computeSyncedAppearance(
        {
          ...DEFAULT_APPEARANCE,
          bodyFrame: state.bodyFrame,
          skinIndex: state.appearance.skinIndex,
          hairStyle: state.appearance.hairStyle,
          hairColorIndex: state.appearance.hairColorIndex,
          eyeColorIndex: state.appearance.eyeColorIndex,
          outfitColorIndex: starterTunicTint,
        },
        devInventory,
        devEquipped,
        starterTunicTint,
        -1,
      );

      pendingSceneStart = null;
      sceneDirector.stop();
      gameEvents.emit('player:appearanceChanged', synced);
      set({
        screen: 'playing',
        devSaveMode: true,
        playerName: cleanName,
        gold: 135,
        hp: 65,
        maxHp: 65,
        currentMapId: 'saltwood_cliff_road',
        spawnPointId: 'west_crossroads',
        timeOfDay: 'afternoon',
        inventory: devInventory,
        equipped: devEquipped,
        appearance: synced,
        styleTag: deriveStyleTag(devInventory, devEquipped),
        tunicDyeIndex: starterTunicTint,
        cloakDyeIndex: -1,
        unlockedRunes: ['fire', 'frost', 'shadow'],
        activeRune: 'frost',
        unlockedTechniques: [],
        equippedTechniques: [null, null, null],
        techniqueTiers: {},
        isCrouching: false,
        stealthVisibility: 'standing',
        techniqueCooldowns: {},
        facts: {
          'vault1.twistWitnessed': true,
          'flag.vault1_twist_witnessed': true,
          'npc.npc_maren.met': true,
          'prologue.stage': 'complete',
        },
        dialogueTurn: 0,
        ruleLastPlayedTurn: {},
        lastDialogueMatch: null,
        flags: {
          vault1_twist_witnessed: true,
          met_maren: true,
        },
        clues: [
          {
            id: 'clue_erased_sixth',
            title: tr('clue.clue_erased_sixth.title'),
            text: tr('clue.clue_erased_sixth.text'),
            discoveredAt: 'Vault I',
          },
        ],
        defeatedSpawns: {},
        packs: {
          ...buildDefaultPackStates(),
          'pack-region1-vault1': {
            ...buildDefaultPackStates()['pack-region1-vault1'],
            twistWitnessed: true,
            watchtowerShortcutOpen: true,
          },
          [WORLD_MAP_PACK_ID]: {
            ...createDefaultWorldMapSaveState(),
            discoveredNodes: ['node_alderbrook', 'node_old_mill_woods', 'node_saltwood_coast'],
            lastVisitedNode: 'node_saltwood_coast',
          },
        },
        quests: {
          mq_saltwood_tide: {
            questId: 'mq_saltwood_tide',
            currentStageId: 'reach_harbor',
            completed: false,
            completedStageIds: [],
          },
        },
        trackedQuestId: 'mq_saltwood_tide',
        activeDialogue: null,
        activeModal: null,
        activeShopId: null,
        inventoryTab: 'all',
        bossHud: null,
        examineNotice: null,
      });
      gameEvents.emit('world:travel', {
        mapId: 'saltwood_cliff_road',
        spawnId: 'west_crossroads',
      });
      get().pushToast(tr('toast.devSaltwoodCoast'), 'clue');
    },

    toggleDebugShopAll: () => {
      const next = !get().debugShopAll;
      set({ debugShopAll: next });
      get().pushToast(tr(next ? 'toast.devShopAllOn' : 'toast.devShopAllOff'), 'clue');
      return next;
    },

    unlockAllGear: () => {
      const s = get();
      const gearSlots = new Set<ItemDefinition['slot']>(['weapon', 'armor', 'headgear', 'cloak']);
      const ownedIds = new Set(s.inventory.map((i) => i.itemId));
      let added = 0;
      for (const def of Object.values(ITEM_REGISTRY)) {
        if (!gearSlots.has(def.slot)) continue;
        if (ownedIds.has(def.id)) continue;
        get().addItem(def.id, 1);
        added++;
      }
      set((cur) => ({ gold: cur.gold + 500 }));
      get().pushToast(tr('toast.devGearUnlocked', { count: added }), 'gold');
      return added;
    },

    travelToMap: (mapId, spawnId) => {
      set({
        currentMapId: mapId,
        spawnPointId: spawnId,
        nearbyPrompt: null,
        examineNotice: null,
        bossHud: null,
        isCrouching: false,
        stealthVisibility: 'standing',
      });
      gameEvents.emit('world:travel', { mapId, spawnId });
    },

    setTimeOfDay: (tod) => {
      set({ timeOfDay: tod });
      gameEvents.emit('world:timeChanged', tod);
    },

    cycleTimeOfDay: () => {
      const stage = get().getLiveFacts()['prologue.stage'];
      if (stage === 'dusk_arrival' || stage === 'night_pursuit' || stage === 'dawn_wakeup') return;
      const order: TimeOfDay[] = ['afternoon', 'golden_hour', 'dusk', 'night'];
      const current = get().timeOfDay;
      const next = order[(order.indexOf(current) + 1) % order.length] ?? 'golden_hour';
      get().setTimeOfDay(next);
    },

    startSceneSequence: (sequenceId, opts) => {
      pendingSceneStart = null;
      sceneDirector.stop();
      if (opts?.immediate) {
        if (opts.resumeAwaitTrigger) {
          sceneDirector.resumeAtAwaitTrigger(sequenceId);
        } else {
          sceneDirector.start(sequenceId);
        }
      } else {
        pendingSceneStart = {
          sequenceId,
          resumeAwaitTrigger: opts?.resumeAwaitTrigger,
        };
      }
    },

    advanceSceneStep: () => {
      sceneDirector.advance();
    },

    chooseSceneOption: (choiceIndex) => {
      sceneDirector.choose(choiceIndex);
    },

    skipActiveScene: () => {
      if (!sceneDirector.canSkipCurrentBeat()) return;
      pendingSceneStart = null;
      set({ activeDialogue: null, activeModal: null, examineNotice: null });
      sceneDirector.skipCurrentBeat();
    },

    notifyWorldSceneReady: (mapId) => {
      if (pendingSceneStart) {
        const next = pendingSceneStart;
        pendingSceneStart = null;
        if (next.stepPredicate) {
          sceneDirector.startFromPredicate(next.sequenceId, next.stepPredicate, next.startOpts);
        } else if (next.resumeAwaitTrigger) {
          sceneDirector.resumeAtAwaitTrigger(next.sequenceId);
        } else {
          sceneDirector.start(next.sequenceId, 0, next.startOpts);
        }
        return;
      }
      if (sceneDirector.isRunning()) {
        sceneDirector.notifyMapEntered(mapId);
      }
    },

    notifyPlayerTile: (mapId, tileX, tileY) => {
      if (sceneDirector.isRunning()) {
        sceneDirector.notifyPlayerTile(mapId, tileX, tileY);
      }
    },

    toggleAudioMute: (showToast = false) => {
      const next = audioSystem.applySettings({ muted: !get().audioSettings.muted });
      set({ audioMuted: next.muted, audioSettings: next });
      if (showToast) {
        get().pushToast(tr(next.muted ? 'audio.toastMuted' : 'audio.toastUnmuted'), 'gold');
      }
    },

    setAudioSettings: (patch) => {
      const next = audioSystem.applySettings(patch);
      set({ audioMuted: next.muted, audioSettings: next });
    },

    setNearbyPrompt: (nearbyPrompt) => set({ nearbyPrompt }),
    setBossHud: (bossHud) => set({ bossHud }),

    showExamine: (title, text, flagToSet, choices) => {
      if (flagToSet) {
        get().setFlag(flagToSet, true);
        set({ examineNotice: { title, text, choices } });
        if (flagToSet === 'inspected_arch_keystone' && get().quests['sq_whispering_rune']) {
          get().applyEffects([
            { type: 'advanceQuest', questId: 'sq_whispering_rune', stageId: 'share_findings' },
          ]);
        }
      } else {
        set({ examineNotice: { title, text, choices } });
      }
    },

    closeExamine: () => set({ examineNotice: null }),

    getLiveFacts: () => buildLiveBlackboard(get()),

    setFact: (fact, value) => {
      set((s) => {
        const nextFacts: FactBlackboard = { ...s.facts, [fact]: value };
        const nextFlags = { ...s.flags };
        let nextPacks = s.packs;
        let nextAffinities = s.affinities;

        if (fact.startsWith('flag.') && typeof value === 'boolean') {
          const shortFlag = fact.slice(5);
          nextFlags[shortFlag] = value;
        }
        if (fact.startsWith('npc.') && fact.endsWith('.met') && typeof value === 'boolean') {
          const npcId = fact.slice(4, -4);
          const short = npcId.replace(/^npc_/, '');
          nextFlags[`met_${short}`] = value;
        }
        if (fact.startsWith('npc.') && fact.endsWith('.trust') && typeof value === 'number') {
          const npcId = fact.slice(4, -6);
          nextAffinities = { ...s.affinities, [npcId]: value };
        }
        if (fact.startsWith('vault1.')) {
          const subKey = fact.slice(7);
          const curPack = s.packs['pack-region1-vault1'] ?? {};
          nextPacks = {
            ...s.packs,
            'pack-region1-vault1': { ...curPack, [subKey]: value },
          };
          if (subKey === 'twistWitnessed' && typeof value === 'boolean') {
            nextFlags['vault1_twist_witnessed'] = value;
          }
        }
        if (fact.startsWith('shadow_cellar.')) {
          const subKey = fact.slice('shadow_cellar.'.length);
          const curPack = s.packs['pack-shadow-cellar-shinobi'] ?? {};
          nextPacks = {
            ...nextPacks,
            'pack-shadow-cellar-shinobi': { ...curPack, [subKey]: value },
          };
        }
        if (fact.startsWith('world_map.')) {
          const subKey = fact.slice('world_map.'.length);
          const curPack = s.packs[WORLD_MAP_PACK_ID] ?? createDefaultWorldMapSaveState();
          nextPacks = {
            ...nextPacks,
            [WORLD_MAP_PACK_ID]: { ...curPack, [subKey]: value },
          };
        }
        if (fact.startsWith('saltwood.')) {
          const subKey = fact.slice('saltwood.'.length);
          const curPack = s.packs['pack-region2-saltwood-coast'] ?? {};
          nextPacks = {
            ...nextPacks,
            'pack-region2-saltwood-coast': { ...curPack, [subKey]: value },
          };
        }

        return {
          facts: nextFacts,
          flags: nextFlags,
          packs: nextPacks,
          affinities: nextAffinities,
        };
      });
      if (fact === 'prologue.stage') {
        gameEvents.emit('world:syncNpcs', {});
      }
      if (sceneDirector.isRunning()) {
        sceneDirector.notifyFactChanged(fact, value);
      }
    },

    incFact: (fact, by = 1) => {
      const live = get().getLiveFacts();
      const current = typeof live[fact] === 'number' ? (live[fact] as number) : 0;
      get().setFact(fact, current + by);
    },

    openDialogue: (speakerId) => {
      const s = get();
      const nextTurn = s.dialogueTurn + 1;
      const liveFacts = s.getLiveFacts();
      const { rule } = selectDialogueRule(speakerId, liveFacts, nextTurn, s.ruleLastPlayedTurn);
      if (!rule) return;

      const match: LastDialogueMatch = {
        speaker: speakerId,
        ruleId: rule.id,
        textKey: rule.textKey,
        priority: rule.priority,
        packId: rule.packId ?? 'core',
        matchedAtTurn: nextTurn,
      };

      set((prev) => ({
        dialogueTurn: nextTurn,
        ruleLastPlayedTurn: { ...prev.ruleLastPlayedTurn, [rule.id]: nextTurn },
        facts: {
          ...prev.facts,
          [`seen.${rule.id}`]: true,
          [`npc.${speakerId}.spoken`]: true,
        },
        lastDialogueMatch: match,
        activeDialogue: { speakerId, ruleId: rule.id },
        examineNotice: null,
      }));

      if (rule.onEnterEffects?.length) {
        get().applyEffects(rule.onEnterEffects);
      }
    },

    selectDialogueChoice: (choiceIndex) => {
      const s = get();
      if (!s.activeDialogue) return;
      const rule = getRuleById(s.activeDialogue.ruleId);
      if (!rule) return;

      const liveFacts = s.getLiveFacts();
      const visibleChoices = rule.choices.filter((c) => evaluateWhen(c.when, liveFacts));
      const chosen = visibleChoices[choiceIndex];
      if (!chosen) return;

      const diceEffect = chosen.effects?.find(
        (ef): ef is Extract<NarrativeEffect, { type: 'rollDiceWager' }> =>
          ef.type === 'rollDiceWager',
      );
      const wagerStake = diceEffect ? Math.max(0, Math.floor(diceEffect.stake)) : 0;

      if (chosen.goldCost && chosen.goldCost > 0) {
        if (s.gold < chosen.goldCost) return;
        set((prev) => ({ gold: Math.max(0, prev.gold - chosen.goldCost!) }));
        if (!diceEffect) {
          audioSystem.playCoin();
          get().pushToast(tr('toast.goldLoss', { amount: chosen.goldCost }), 'gold');
        }
      } else if (diceEffect && wagerStake > 0) {
        if (s.gold < wagerStake) return;
        set((prev) => ({ gold: Math.max(0, prev.gold - wagerStake) }));
      }
      if (chosen.itemCost && chosen.itemCost.qty > 0) {
        const ownedQty = s.inventory
          .filter((i) => i.itemId === chosen.itemCost!.itemId)
          .reduce((sum, i) => sum + i.qty, 0);
        if (ownedQty < chosen.itemCost.qty) return;
        get().removeItemQty(chosen.itemCost.itemId, chosen.itemCost.qty);
      }

      const otherEffects = diceEffect
        ? chosen.effects?.filter((ef) => ef.type !== 'rollDiceWager')
        : chosen.effects;
      if (otherEffects?.length) {
        get().applyEffects(otherEffects);
      }

      let resolvedNextNodeId = chosen.nextNodeId ?? null;
      if (diceEffect) {
        const roll2d6 = () =>
          Math.floor(Math.random() * 6) + 1 + (Math.floor(Math.random() * 6) + 1);
        const playerRoll = roll2d6();
        const oppRoll = roll2d6();
        audioSystem.playEvent('dice_roll');
        get().pushToast(
          tr('toast.diceRoll', { player: playerRoll, opponent: oppRoll }),
          'gold',
        );
        if (playerRoll > oppRoll) {
          if (wagerStake > 0) {
            set((prev) => ({ gold: prev.gold + wagerStake * 2 }));
            audioSystem.playCoin();
            get().pushToast(tr('toast.goldGain', { amount: wagerStake }), 'gold');
          }
          resolvedNextNodeId = diceEffect.winNodeId;
        } else if (playerRoll === oppRoll) {
          if (wagerStake > 0) {
            set((prev) => ({ gold: prev.gold + wagerStake }));
          }
          resolvedNextNodeId = diceEffect.tieNodeId;
        } else {
          if (wagerStake > 0) {
            audioSystem.playCoin();
            get().pushToast(tr('toast.goldLoss', { amount: wagerStake }), 'gold');
          }
          resolvedNextNodeId = diceEffect.loseNodeId;
        }
      }

      if (resolvedNextNodeId) {
        const nextRule = getRuleById(resolvedNextNodeId);
        if (nextRule) {
          set((prev) => ({
            facts: { ...prev.facts, [`seen.${nextRule.id}`]: true },
            activeDialogue: { speakerId: prev.activeDialogue!.speakerId, ruleId: nextRule.id },
          }));
          if (nextRule.onEnterEffects?.length) {
            get().applyEffects(nextRule.onEnterEffects);
          }
          return;
        }
      }

      set({ activeDialogue: null });
    },

    closeDialogue: () => set({ activeDialogue: null }),

    openModal: (activeModal) =>
      set((s) => {
        if (activeModal === 'tailor') {
          return { activeModal: 'shop', activeShopId: 'tailor', examineNotice: null };
        }
        return {
          activeModal,
          worldMapMode: activeModal === 'world_map' ? s.worldMapMode : 'travel',
          activeShopId: activeModal === 'shop' ? (s.activeShopId ?? 'tailor') : null,
          examineNotice: null,
        };
      }),

    openWorldMap: (mode = 'travel') =>
      set({
        activeModal: 'world_map',
        worldMapMode: mode,
        activeShopId: null,
        examineNotice: null,
      }),

    discoverWorldMapNode: (nodeId, showToast = false) => {
      const node = getWorldMapNodeById(nodeId);
      if (!node || node.lockedStub) return false;
      const cur = get().getPackState<WorldMapPackSaveState>(
        WORLD_MAP_PACK_ID,
        createDefaultWorldMapSaveState(),
      );
      const already = cur.discoveredNodes.includes(nodeId);
      if (already && cur.lastVisitedNode === nodeId) return false;

      const nextNodes = already ? cur.discoveredNodes : [...cur.discoveredNodes, nodeId];
      get().patchPackState(WORLD_MAP_PACK_ID, {
        discoveredNodes: nextNodes,
        lastVisitedNode: nodeId,
      });

      if (!already && showToast) {
        audioSystem.playEvent('clue_unlock');
        const label = tr(node.nameKey);
        get().pushToast(tr('toast.mapNodeDiscovered', { name: label }), 'clue');
      }
      return !already;
    },

    markRoadVignetteSeen: (vignetteId) => {
      const cur = get().getPackState<WorldMapPackSaveState>(
        WORLD_MAP_PACK_ID,
        createDefaultWorldMapSaveState(),
      );
      if (cur.seenVignettes.includes(vignetteId)) return;
      get().patchPackState(WORLD_MAP_PACK_ID, {
        seenVignettes: [...cur.seenVignettes, vignetteId],
      });
    },

    discoverAllMapNodes: () => {
      const cur = get().getPackState<WorldMapPackSaveState>(
        WORLD_MAP_PACK_ID,
        createDefaultWorldMapSaveState(),
      );
      const next = Array.from(
        new Set([
          ...cur.discoveredNodes,
          ...getWorldMapNodes()
            .filter((n) => !n.lockedStub)
            .map((n) => n.id),
        ]),
      );
      get().patchPackState(WORLD_MAP_PACK_ID, { discoveredNodes: next });
      get().pushToast(tr('toast.debugMapNodesUnlocked', { count: next.length }), 'clue');
      return next;
    },

    resetRoadVignettes: () => {
      get().patchPackState(WORLD_MAP_PACK_ID, {
        seenVignettes: [],
        harborDyeDiscount: false,
      });
      get().pushToast(tr('toast.debugVignettesReset'), 'clue');
    },

    toggleModal: (modal) =>
      set((s) => {
        if (modal === 'tailor') {
          const closing = s.activeModal === 'shop' && s.activeShopId === 'tailor';
          return {
            activeModal: closing ? null : 'shop',
            activeShopId: closing ? null : 'tailor',
            examineNotice: null,
          };
        }
        const closing = s.activeModal === modal;
        return {
          activeModal: closing ? null : modal,
          activeShopId: closing ? null : s.activeShopId,
          inventoryTab: !closing && modal === 'inventory' ? 'all' : s.inventoryTab,
          examineNotice: null,
        };
      }),

    openShopById: (shopId) => {
      if (!hasRegisteredShop(shopId)) return;
      set({
        activeModal: 'shop',
        activeShopId: shopId,
        examineNotice: null,
      });
    },

    setInventoryTab: (inventoryTab) => set({ inventoryTab }),

    openTechniquesView: () =>
      set((s) => {
        const alreadyOpen = s.activeModal === 'inventory' && s.inventoryTab === 'techniques';
        if (alreadyOpen) {
          return { activeModal: null, examineNotice: null };
        }
        return {
          activeModal: 'inventory',
          inventoryTab: 'techniques',
          activeShopId: null,
          examineNotice: null,
        };
      }),

    unlockTechnique: (techniqueId, autoEquip = true) => {
      const s = get();
      const already = s.unlockedTechniques.includes(techniqueId);
      const nextUnlocked = already ? s.unlockedTechniques : [...s.unlockedTechniques, techniqueId];
      const nextTiers: Record<string, AbilityVfxTier> = {
        ...s.techniqueTiers,
        [techniqueId]: s.techniqueTiers[techniqueId] ?? 1,
      };

      const def = getTechniqueById(techniqueId);
      const nextEquipped: EquippedTechniqueSlots = [...s.equippedTechniques] as EquippedTechniqueSlots;
      if (autoEquip && (!def || def.kind === 'active') && !nextEquipped.includes(techniqueId)) {
        const emptyIdx = nextEquipped.indexOf(null);
        if (emptyIdx !== -1) {
          nextEquipped[emptyIdx] = techniqueId;
        }
      }

      set({
        unlockedTechniques: nextUnlocked,
        equippedTechniques: nextEquipped,
        techniqueTiers: nextTiers,
      });

      if (!already) {
        const label = def ? tr(def.nameKey, undefined, def.id) : techniqueId;
        audioSystem.playClueChord();
        get().pushToast(tr('toast.techniqueUnlocked', { name: label }), 'clue');
      }
      return !already;
    },

    lockTechnique: (techniqueId) => {
      const s = get();
      if (!s.unlockedTechniques.includes(techniqueId)) return false;
      const nextUnlocked = s.unlockedTechniques.filter((id) => id !== techniqueId);
      const nextEquipped = s.equippedTechniques.map((id) =>
        id === techniqueId ? null : id,
      ) as EquippedTechniqueSlots;
      const shouldDropCrouch = techniqueId === 'tech_shadow_crouch' && s.isCrouching;
      set({
        unlockedTechniques: nextUnlocked,
        equippedTechniques: nextEquipped,
        isCrouching: shouldDropCrouch ? false : s.isCrouching,
        stealthVisibility: shouldDropCrouch ? 'standing' : s.stealthVisibility,
      });
      if (shouldDropCrouch) {
        gameEvents.emit('ability:crouchChanged', { crouching: false });
      }
      return true;
    },

    toggleTechniqueUnlock: (techniqueId) => {
      const s = get();
      if (s.unlockedTechniques.includes(techniqueId)) {
        get().lockTechnique(techniqueId);
        return false;
      }
      get().unlockTechnique(techniqueId, true);
      return true;
    },

    unlockDisciplineTrack: (trackId) => {
      const track = getDisciplineTrackById(trackId);
      if (!track) return [];
      const newlyUnlocked: string[] = [];
      for (const tech of track.techniques) {
        if (get().unlockTechnique(tech.id, true)) {
          newlyUnlocked.push(tech.id);
        }
      }
      return newlyUnlocked;
    },

    equipTechnique: (techniqueId, slotIndex) => {
      const s = get();
      if (!s.unlockedTechniques.includes(techniqueId)) return false;
      const def = getTechniqueById(techniqueId);
      if (def && def.kind !== 'active') return false;

      const next: EquippedTechniqueSlots = [...s.equippedTechniques] as EquippedTechniqueSlots;
      const existingIdx = next.indexOf(techniqueId);
      let targetIdx: number = slotIndex ?? next.indexOf(null);
      if (targetIdx < 0 || targetIdx > 2) {
        targetIdx = 0;
      }

      if (existingIdx !== -1 && existingIdx !== targetIdx) {
        // Swap slots cleanly if moving an already-slotted technique
        const displaced = next[targetIdx] ?? null;
        next[existingIdx] = displaced;
      }
      next[targetIdx] = techniqueId;
      set({ equippedTechniques: next });
      return true;
    },

    unequipTechniqueSlot: (slotIndex) =>
      set((s) => {
        const next: EquippedTechniqueSlots = [...s.equippedTechniques] as EquippedTechniqueSlots;
        next[slotIndex] = null;
        return { equippedTechniques: next };
      }),

    setTechniqueTier: (techniqueId, tier) =>
      set((s) => ({
        techniqueTiers: { ...s.techniqueTiers, [techniqueId]: tier },
      })),

    getEffectiveTechniqueTier: (techniqueId) => {
      const s = get();
      const base = s.techniqueTiers[techniqueId] ?? 1;
      const isDev = Boolean((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV);
      const preview = isDev ? s.abilityVfxTier : 1;
      return (Math.max(base, preview) as AbilityVfxTier);
    },

    setCrouching: (crouching) => {
      const s = get();
      if (crouching && !s.unlockedTechniques.includes('tech_shadow_crouch')) return;
      if (s.isCrouching === crouching) return;
      set({
        isCrouching: crouching,
        stealthVisibility: crouching ? s.stealthVisibility === 'standing' ? 'lit' : s.stealthVisibility : 'standing',
      });
      gameEvents.emit('ability:crouchChanged', { crouching });
    },

    setStealthVisibility: (stealthVisibility) => {
      if (get().stealthVisibility !== stealthVisibility) {
        set({ stealthVisibility });
      }
    },

    setTechniqueCooldowns: (techniqueCooldowns) => set({ techniqueCooldowns }),

    setRuneCooldown: (runeCooldownMs, runeCooldownMaxMs) => {
      const s = get();
      if (s.runeCooldownMs !== runeCooldownMs || s.runeCooldownMaxMs !== runeCooldownMaxMs) {
        set({ runeCooldownMs, runeCooldownMaxMs });
      }
    },

    clearAllTechniqueCooldowns: () => {
      set({ techniqueCooldowns: {}, runeCooldownMs: 0, runeCooldownMaxMs: 0 });
      gameEvents.emit('ability:cooldownsCleared', {});
    },

    toggleTrackQuest: (questId) =>
      set((s) => ({
        trackedQuestId: s.trackedQuestId === questId ? null : questId,
      })),

    unlockRune: (element) => {
      const s = get();
      if (!s.unlockedRunes.includes(element)) {
        const next = [...s.unlockedRunes, element];
        set({
          unlockedRunes: next,
          activeRune: element,
        });
        const runeName = tr(`hud.rune.${element}`);
        get().pushToast(tr('toast.runeAttuned', { rune: runeName }), 'clue');
      } else {
        set({ activeRune: element });
      }
    },

    cycleActiveRune: () => {
      const s = get();
      if (s.unlockedRunes.length === 0) return;
      const idx = s.unlockedRunes.indexOf(s.activeRune as Exclude<RuneElement, 'none'>);
      const next = s.unlockedRunes[(idx + 1) % s.unlockedRunes.length]!;
      set({ activeRune: next });
    },

    setActiveRune: (activeRune) => set({ activeRune }),

    setAbilityVfxTier: (abilityVfxTier) => set({ abilityVfxTier }),

    cycleAbilityVfxTier: () =>
      set((s) => {
        const next: AbilityVfxTier = s.abilityVfxTier === 1 ? 2 : s.abilityVfxTier === 2 ? 3 : 1;
        get().pushToast(tr('toast.vfxTier', { tier: next }), 'clue');
        return { abilityVfxTier: next };
      }),

    addItem: (itemId, qty = 1) => {
      const def = ITEM_REGISTRY[itemId];
      if (!def) return '';

      if (def.slot === 'rune' && def.runeElement && def.runeElement !== 'none') {
        get().unlockRune(def.runeElement);
      }

      const stackable =
        def.slot === 'consumable' ||
        def.slot === 'material' ||
        def.slot === 'rune' ||
        def.slot === 'quest';

      if (stackable) {
        const existing = get().inventory.find((i) => i.itemId === itemId);
        if (existing) {
          set((s) => ({
            inventory: s.inventory.map((i) =>
              i.instanceId === existing.instanceId ? { ...i, qty: i.qty + qty } : i,
            ),
          }));
          return existing.instanceId;
        }
      }

      const instanceId = `inst_${itemId}_${itemSeq++}`;
      set((s) => ({
        inventory: [
          ...s.inventory,
          { instanceId, itemId, qty: stackable ? qty : 1, upgradeLevel: 0, rune: 'none' },
        ],
      }));
      return instanceId;
    },

    removeItemQty: (itemId, qty) => {
      const existing = get().inventory.find((i) => i.itemId === itemId);
      if (!existing || existing.qty < qty) return false;
      set((s) => ({
        inventory: s.inventory
          .map((i) => (i.instanceId === existing.instanceId ? { ...i, qty: i.qty - qty } : i))
          .filter((i) => i.qty > 0),
      }));
      return true;
    },

    countItem: (itemId) =>
      get().inventory.reduce((sum, i) => (i.itemId === itemId ? sum + i.qty : sum), 0),

    equipItem: (instanceId) => {
      const s = get();
      const inst = s.inventory.find((i) => i.instanceId === instanceId);
      const def = inst ? ITEM_REGISTRY[inst.itemId] : undefined;
      if (!inst || !def) return;
      if (
        def.slot !== 'weapon' &&
        def.slot !== 'armor' &&
        def.slot !== 'headgear' &&
        def.slot !== 'cloak'
      ) {
        return;
      }

      const nextEquipped = { ...s.equipped, [def.slot]: instanceId };
      const nextTunicDye = def.slot === 'armor' ? -1 : s.tunicDyeIndex;
      const nextCloakDye = def.slot === 'cloak' ? -1 : s.cloakDyeIndex;
      const nextApp = computeSyncedAppearance(
        s.appearance,
        s.inventory,
        nextEquipped,
        nextTunicDye,
        nextCloakDye,
      );
      const nextStyle = deriveStyleTag(s.inventory, nextEquipped);

      gameEvents.emit('player:appearanceChanged', nextApp);
      set({
        equipped: nextEquipped,
        tunicDyeIndex: nextTunicDye,
        cloakDyeIndex: nextCloakDye,
        appearance: nextApp,
        styleTag: nextStyle,
      });
    },

    unequipSlot: (slot) => {
      if (slot === 'weapon' || slot === 'armor') return;
      const s = get();
      const nextEquipped = { ...s.equipped, [slot]: null };
      const nextApp = computeSyncedAppearance(
        s.appearance,
        s.inventory,
        nextEquipped,
        s.tunicDyeIndex,
        s.cloakDyeIndex,
      );
      const nextStyle = deriveStyleTag(s.inventory, nextEquipped);
      gameEvents.emit('player:appearanceChanged', nextApp);
      set({ equipped: nextEquipped, appearance: nextApp, styleTag: nextStyle });
    },

    useConsumable: (instanceId) => {
      const s = get();
      const inst = s.inventory.find((i) => i.instanceId === instanceId);
      const def = inst ? ITEM_REGISTRY[inst.itemId] : undefined;
      if (!inst || !def || def.slot !== 'consumable') return false;

      if (def.resetTechniqueCooldowns) {
        set({
          inventory: s.inventory
            .map((i) => (i.instanceId === instanceId ? { ...i, qty: i.qty - 1 } : i))
            .filter((i) => i.qty > 0),
        });
        get().clearAllTechniqueCooldowns();
        audioSystem.playEvent('smoke_poof');
        get().pushToast(tr('toast.cooldownsRefreshed'), 'clue');
        return true;
      }

      if (!def.healAmount) return false;
      if (s.hp >= s.maxHp) {
        get().pushToast(tr('toast.fullHealth'), 'gold');
        return false;
      }
      const nextHp = Math.min(s.maxHp, s.hp + def.healAmount);
      set({
        hp: nextHp,
        inventory: s.inventory
          .map((i) => (i.instanceId === instanceId ? { ...i, qty: i.qty - 1 } : i))
          .filter((i) => i.qty > 0),
      });
      get().pushToast(tr('toast.healed', { amount: nextHp - s.hp }), 'affinity');
      return true;
    },

    quickHeal: () => {
      const healInst = get().inventory.find((i) => {
        const def = ITEM_REGISTRY[i.itemId];
        return def?.slot === 'consumable' && Boolean(def.healAmount);
      });
      if (!healInst) {
        get().pushToast(tr('toast.noCider'), 'gold');
        return false;
      }
      return get().useConsumable(healInst.instanceId);
    },

    buyItem: (itemId) => {
      const def = ITEM_REGISTRY[itemId];
      const s = get();
      if (!def || s.gold < def.value) {
        get().pushToast(tr('toast.notEnoughGold'), 'gold');
        return false;
      }
      set({ gold: s.gold - def.value });
      const instId = get().addItem(itemId, 1);
      audioSystem.playCoin();
      const itemLabel = tr(`item.${def.id}.name`, undefined, def.name);
      get().pushToast(tr('toast.purchased', { name: itemLabel }), 'gold');
      if (
        (def.slot === 'headgear' || def.slot === 'cloak') &&
        !get().equipped[def.slot] &&
        instId
      ) {
        get().equipItem(instId);
      }
      return true;
    },

    dyeGear: (target, colorIndex, cost) => {
      const s = get();
      if (target === 'cloak' && !s.equipped.cloak) {
        get().pushToast(tr('toast.equipCloakFirst'), 'gold');
        return false;
      }
      if (s.gold < cost) {
        get().pushToast(tr('toast.notEnoughGoldDye'), 'gold');
        return false;
      }
      const nextTunic = target === 'tunic' ? colorIndex : s.tunicDyeIndex;
      const nextCloak = target === 'cloak' ? colorIndex : s.cloakDyeIndex;
      const nextApp = computeSyncedAppearance(
        s.appearance,
        s.inventory,
        s.equipped,
        nextTunic,
        nextCloak,
      );
      gameEvents.emit('player:appearanceChanged', nextApp);
      set({
        gold: s.gold - cost,
        tunicDyeIndex: nextTunic,
        cloakDyeIndex: nextCloak,
        appearance: nextApp,
      });
      audioSystem.playCoin();
      get().pushToast(tr(target === 'tunic' ? 'toast.dyedTunic' : 'toast.dyedCloak'), 'gold');
      return true;
    },

    upgradeEquipment: (instanceId) => {
      const s = get();
      const inst = s.inventory.find((i) => i.instanceId === instanceId);
      const def = inst ? ITEM_REGISTRY[inst.itemId] : undefined;
      if (!inst || !def || (def.slot !== 'weapon' && def.slot !== 'armor')) return false;
      if (inst.upgradeLevel >= 5) return false;

      const nextLevel = inst.upgradeLevel + 1;
      const baseGold = 20 + nextLevel * 15;
      const goldCost = s.flags['bram_discount'] ? Math.round(baseGold * 0.8) : baseGold;
      const shardCost = nextLevel <= 2 ? 1 : 2;
      if (s.gold < goldCost || get().countItem('mat_runeshard') < shardCost) {
        get().pushToast(tr('toast.needForgeMats'), 'gold');
        return false;
      }

      get().removeItemQty('mat_runeshard', shardCost);
      const updatedInv = get().inventory.map((i) =>
        i.instanceId === instanceId ? { ...i, upgradeLevel: nextLevel } : i,
      );
      const nextApp = computeSyncedAppearance(
        get().appearance,
        updatedInv,
        get().equipped,
        get().tunicDyeIndex,
        get().cloakDyeIndex,
      );
      gameEvents.emit('player:appearanceChanged', nextApp);
      set({
        gold: get().gold - goldCost,
        inventory: updatedInv,
        appearance: nextApp,
      });
      audioSystem.playAnvil();
      const itemLabel = tr(`item.${def.id}.name`, undefined, def.name);
      get().pushToast(tr('toast.reforged', { name: itemLabel, level: nextLevel }), 'gold');
      return true;
    },

    socketRune: (weaponInstanceId, runeItemId) => {
      const s = get();
      const wpn = s.inventory.find((i) => i.instanceId === weaponInstanceId);
      const runeDef = ITEM_REGISTRY[runeItemId];
      if (!wpn || !runeDef || runeDef.slot !== 'rune' || !runeDef.runeElement) return false;
      if (get().countItem(runeItemId) < 1) return false;

      const bindCost = 15;
      if (s.gold < bindCost) {
        get().pushToast(tr('toast.needRuneGold'), 'gold');
        return false;
      }

      get().removeItemQty(runeItemId, 1);
      const updatedInv = get().inventory.map((i) =>
        i.instanceId === weaponInstanceId ? { ...i, rune: runeDef.runeElement! } : i,
      );
      const nextApp = computeSyncedAppearance(
        get().appearance,
        updatedInv,
        get().equipped,
        get().tunicDyeIndex,
        get().cloakDyeIndex,
      );
      gameEvents.emit('player:appearanceChanged', nextApp);
      if (runeDef.runeElement !== 'none') {
        get().unlockRune(runeDef.runeElement);
      }
      set({
        gold: get().gold - bindCost,
        inventory: updatedInv,
        appearance: nextApp,
      });
      audioSystem.playAnvil();
      const runeLabel = tr(`item.${runeDef.id}.name`, undefined, runeDef.name);
      get().pushToast(tr('toast.boundRune', { name: runeLabel }), 'clue');
      return true;
    },

    getCombatStats: () => {
      const s = get();
      let attack = 5;
      let defense = 1;
      let runePower = 0;
      let stealth = 0;
      let stealthBonus = 0;
      let ambushBonus = 0;
      let noiseMult = 1;
      let weaponId = 'wpn_traveler_blade';
      let weaponName = 'Bare Hands';
      let weaponVisual: CharacterAppearance['weapon'] = 'sword';
      let animStyle: WeaponAnimStyle = 'longsword';
      let bladeProfile: BladeProfile = {
        length: 15,
        width: 3,
        tip: 'straight',
        guard: 'minimal',
        primaryHex: '#8c97ab',
        edgeHex: '#c9d4e6',
        highlightHex: '#f5f9ff',
        guardHex: '#d9a441',
      };
      let weaponUpgrade = 0;
      let weaponRune: RuneElement = 'none';
      let skillName = 'Heavy Strike';
      let skillDescription = 'A focused blow aimed at an enemy opening.';

      for (const slot of ['weapon', 'armor', 'headgear', 'cloak'] as GearSlot[]) {
        const id = s.equipped[slot];
        const inst = id ? s.inventory.find((i) => i.instanceId === id) : undefined;
        const def = inst ? ITEM_REGISTRY[inst.itemId] : undefined;
        if (!inst || !def) continue;

        if (def.attackBonus) attack += def.attackBonus;
        if (def.defenseBonus) defense += def.defenseBonus;
        if (def.runeBonus) runePower += def.runeBonus;
        if (def.stealth) {
          stealth += def.stealth;
          stealthBonus += def.stealth * 0.04;
          noiseMult *= Math.max(0.7, Math.min(1.35, 1 - def.stealth * 0.03));
        } else {
          if (def.stealthBonus) stealthBonus += def.stealthBonus;
          if (def.noiseMult) noiseMult *= def.noiseMult;
        }
        // Burst/ambush belongs strictly on weapons
        if (slot === 'weapon' && def.ambushBonus) ambushBonus += def.ambushBonus;
        if (slot === 'weapon') {
          attack += inst.upgradeLevel * 3;
          weaponId = def.id;
          weaponName = inst.upgradeLevel > 0 ? `${def.name} +${inst.upgradeLevel}` : def.name;
          weaponVisual = def.visualWeapon ?? 'sword';
          animStyle =
            def.animStyle ??
            (weaponVisual === 'bow'
              ? 'bow'
              : weaponVisual === 'staff'
                ? 'staff'
                : weaponVisual === 'greatsword'
                  ? 'greatsword'
                  : weaponVisual === 'dagger' || weaponVisual === 'dual_daggers'
                    ? 'daggers_dual'
                    : 'longsword');
          if (def.bladeProfile) {
            bladeProfile = def.bladeProfile;
          }
          weaponUpgrade = inst.upgradeLevel;
          weaponRune = inst.rune;
          if (def.skillName) skillName = def.skillName;
          if (def.skillDescription) skillDescription = def.skillDescription;
        } else if (slot === 'armor') {
          defense += inst.upgradeLevel * 2;
        }
      }

      const clampedStealth = Math.max(-0.35, Math.min(0.45, stealthBonus));
      const clampedAmbush = Math.max(0, Math.min(1.0, ambushBonus));
      const clampedNoise = Math.max(0.55, Math.min(1.5, noiseMult));

      return {
        attack,
        defense,
        runePower,
        stealth,
        stealthBonus: clampedStealth,
        ambushBonus: clampedAmbush,
        noiseMult: clampedNoise,
        weaponId,
        weaponName,
        weaponVisual,
        animStyle,
        bladeProfile,
        weaponUpgrade,
        weaponRune,
        skillName,
        skillDescription,
      };
    },

    damagePlayer: (amount) =>
      set((s) => ({ hp: Math.max(0, s.hp - Math.max(1, Math.round(amount))) })),

    healPlayer: (amount) =>
      set((s) => ({ hp: Math.min(s.maxHp, s.hp + Math.round(amount)) })),

    markSpawnDefeated: (spawnKey) =>
      set((s) => ({ defeatedSpawns: { ...s.defeatedSpawns, [spawnKey]: true } })),

    getPackState: <T extends Record<string, unknown>>(packId: string, defaults: T): T => {
      const existing = get().packs[packId];
      return { ...defaults, ...(existing ?? {}) } as T;
    },

    patchPackState: (packId, patch) =>
      set((s) => {
        const nextPackSlice = {
          ...(s.packs[packId] ?? {}),
          ...patch,
        };
        const nextFacts = { ...s.facts };
        const alias =
          packId === 'pack-region1-vault1'
            ? 'vault1'
            : packId === 'pack-shadow-cellar-shinobi'
              ? 'shadow_cellar'
              : packId === 'pack-region2-saltwood-coast'
                ? 'saltwood'
                : packId === WORLD_MAP_PACK_ID
                  ? 'world_map'
                  : packId;
        for (const [k, v] of Object.entries(patch)) {
          if (
            typeof v === 'string' ||
            typeof v === 'number' ||
            typeof v === 'boolean' ||
            (Array.isArray(v) && v.every((x) => typeof x === 'string'))
          ) {
            nextFacts[`${alias}.${k}`] = v as FactValue;
          }
        }
        return {
          packs: {
            ...s.packs,
            [packId]: nextPackSlice,
          },
          facts: nextFacts,
        };
      }),

    setFlag: (flag, value) => get().setFact(`flag.${flag}`, value),

    recordCatPet: () => {
      const count = get().catPets + 1;
      set({ catPets: count });
      const idx = (count - 1) % 3;
      get().showExamine(tr('cat.cinder.title'), tr(`cat.cinder.${idx}`));
    },

    pushToast: (text, tone = 'gold', banner = false) => {
      const id = toastSeq++;
      set((s) => {
        const banners = s.toasts.filter((t) => Boolean(t.banner));
        const corners = s.toasts.filter((t) => !t.banner);
        const nextBanners = banner ? [...banners.slice(-1), { id, text, tone, banner }] : banners;
        const nextCorners = banner ? corners : [...corners.slice(-2), { id, text, tone, banner }];
        return { toasts: [...nextCorners, ...nextBanners] };
      });
      window.setTimeout(
        () => {
          set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
        },
        banner ? 4200 : 3400,
      );
    },

    applyEffects: (effects) => {
      if (!effects?.length) return;
      executeNarrativeEffects(effects, {
        setFact: (fact, value) => get().setFact(fact, value),
        incFact: (fact, by) => get().incFact(fact, by),
        addItem: (itemId, qty) => {
          get().addItem(itemId, qty);
          const item = ITEM_REGISTRY[itemId];
          if (item) {
            audioSystem.playLootChime();
            get().pushToast(tr('toast.itemReceived', { name: item.name }), 'gold');
          }
        },
        removeItem: (itemId, qty) => {
          get().removeItemQty(itemId, qty);
        },
        adjustGold: (delta) => {
          set((s) => ({ gold: Math.max(0, s.gold + delta) }));
          if (delta !== 0) audioSystem.playCoin();
          get().pushToast(
            delta >= 0
              ? tr('toast.goldGain', { amount: delta })
              : tr('toast.goldLoss', { amount: Math.abs(delta) }),
            'gold',
          );
        },
        unlockClue: (clueId, region = 'Alderbrook') => {
          if (get().clues.some((c) => c.id === clueId)) return;
          const title = tr(`clue.${clueId}.title`);
          const text = tr(`clue.${clueId}.text`);
          set((s) => ({
            clues: [
              ...s.clues,
              {
                id: clueId,
                title,
                text,
                discoveredAt: region,
              },
            ],
          }));
          audioSystem.playClueChord();
          get().pushToast(tr('toast.clueRecorded', { title }), 'clue', true);
        },
        startQuest: (questId, stageId) => {
          const def = QUEST_REGISTRY[questId];
          if (!def || get().quests[questId]) return;
          set((s) => ({
            quests: {
              ...s.quests,
              [questId]: {
                questId,
                currentStageId: stageId,
                completed: false,
                completedStageIds: [],
              },
            },
          }));
          const titleKey = def.stageTitles?.[stageId] ?? `quest.${questId}.title`;
          const title = tr(titleKey, undefined, def.title);
          audioSystem.playQuestChord(false);
          get().pushToast(tr('toast.newQuest', { title }), 'quest', true);
        },
        advanceQuest: (questId, stageId) => {
          const existing = get().quests[questId];
          const def = QUEST_REGISTRY[questId];
          if (
            !existing ||
            existing.completed ||
            existing.currentStageId === stageId ||
            existing.completedStageIds.includes(stageId)
          ) {
            return;
          }
          set((s) => ({
            quests: {
              ...s.quests,
              [questId]: {
                ...existing,
                completedStageIds: Array.from(
                  new Set([...existing.completedStageIds, existing.currentStageId]),
                ),
                currentStageId: stageId,
              },
            },
          }));
          if (def) {
            const titleKey = def.stageTitles?.[stageId] ?? `quest.${questId}.title`;
            const title = tr(titleKey, undefined, def.title);
            audioSystem.playQuestChord(false);
            get().pushToast(tr('toast.questUpdated', { title }), 'quest', true);
          }
        },
        completeQuest: (questId) => {
          const existing = get().quests[questId];
          const def = QUEST_REGISTRY[questId];
          if (!existing || existing.completed) return;
          set((s) => ({
            quests: {
              ...s.quests,
              [questId]: {
                ...existing,
                completed: true,
                completedStageIds: Array.from(
                  new Set([...existing.completedStageIds, existing.currentStageId]),
                ),
              },
            },
          }));
          if (def) {
            const title = tr(`quest.${questId}.title`, undefined, def.title);
            audioSystem.playQuestChord(true);
            get().pushToast(tr('toast.questCompleted', { title }), 'quest', true);
          }
        },
        adjustBond: (npcId, delta) => {
          set((s) => {
            const nextTrust = (s.affinities[npcId] ?? 0) + delta;
            return {
              affinities: { ...s.affinities, [npcId]: nextTrust },
              facts: { ...s.facts, [`npc.${npcId}.trust`]: nextTrust },
            };
          });
          get().pushToast(tr(delta > 0 ? 'toast.bondUp' : 'toast.bondDown'), 'affinity');
        },
        openShop: (shopId) => {
          get().openShopById(shopId);
        },
        openForge: () => {
          set({ activeModal: 'forge', activeShopId: null });
        },
        openDoor: (doorFlag) => {
          get().setFlag(doorFlag, true);
        },
        unlockRune: (element) => {
          get().unlockRune(element);
        },
        unlockTechnique: (techniqueId, autoEquip) => {
          get().unlockTechnique(techniqueId, autoEquip ?? true);
        },
        petCat: () => {
          get().recordCatPet();
        },
        emitEvent: (event, payload) => {
          if (event === 'fx:toast' && payload && typeof payload.text === 'string') {
            get().pushToast(payload.text, 'clue');
          } else if (event === 'shadow:practiceSpar') {
            gameEvents.emit('shadow:practiceSpar', {});
          } else if (event === 'inn:hearthRest') {
            const cur = get();
            cur.healPlayer(cur.maxHp);
            audioSystem.playLootChime();
            cur.pushToast(tr('toast.hearthRest'), 'affinity');
          } else if (event === 'world:nudgePlayer' && payload) {
            const dx = typeof payload.dx === 'number' ? payload.dx : 0;
            const dy = typeof payload.dy === 'number' ? payload.dy : 0;
            gameEvents.emit('world:nudgePlayer', { dx, dy });
          } else if (event === 'fx:sfx' && payload && typeof payload.sound === 'string') {
            audioSystem.playEvent(payload.sound as NamedAudioEvent);
          }
        },
      });
    },

    isWorldInputLocked: () => {
      const s = get();
      return (
        s.screen !== 'playing' ||
        Boolean(s.activeDialogue) ||
        Boolean(s.activeModal) ||
        Boolean(s.examineNotice?.choices?.length) ||
        Boolean(s.activeScene?.inputLocked) ||
        Boolean(s.activeScene?.captionKey) ||
        Boolean(s.activeScene?.say)
      );
    },

    saveToLocal: () => {
      const s = get();
      const payload = {
        schemaVersion: SCHEMA_VERSION,
        locale: s.locale,
        playerName: s.playerName,
        bodyFrame: s.bodyFrame,
        pronouns: s.pronouns,
        styleTag: s.styleTag,
        appearance: s.appearance,
        gold: s.gold,
        hp: s.hp,
        maxHp: s.maxHp,
        currentMapId: s.currentMapId,
        spawnPointId: s.spawnPointId,
        timeOfDay: s.timeOfDay,
        inventory: s.inventory,
        equipped: s.equipped,
        tunicDyeIndex: s.tunicDyeIndex,
        cloakDyeIndex: s.cloakDyeIndex,
        unlockedRunes: s.unlockedRunes,
        activeRune: s.activeRune,
        abilityVfxTier: s.abilityVfxTier,
        unlockedTechniques: s.unlockedTechniques,
        equippedTechniques: s.equippedTechniques,
        techniqueTiers: s.techniqueTiers,
        facts: s.facts,
        dialogueTurn: s.dialogueTurn,
        ruleLastPlayedTurn: s.ruleLastPlayedTurn,
        flags: s.flags,
        quests: s.quests,
        trackedQuestId: s.trackedQuestId,
        clues: s.clues,
        affinities: s.affinities,
        pinnedNpcs: s.pinnedNpcs,
        defeatedSpawns: s.defeatedSpawns,
        packs: s.packs,
        catPets: s.catPets,
      };
      const targetKey = s.devSaveMode ? DEV_SAVE_KEY : SAVE_KEY;
      window.localStorage.setItem(targetKey, JSON.stringify(payload));
      get().pushToast(tr(s.devSaveMode ? 'toast.devSaved' : 'toast.saved'), 'gold');
    },

    loadFromLocal: () => {
      const raw =
        window.localStorage.getItem(SAVE_KEY) ?? window.localStorage.getItem(LEGACY_SAVE_KEY_V2);
      if (!raw) return false;
      try {
        const parsed = JSON.parse(raw);
        const inv: InventoryItemInstance[] = parsed.inventory ?? makeStarterInventory().inventory;
        const eq: Record<GearSlot, string | null> =
          parsed.equipped ?? makeStarterInventory().equipped;
        const tunicDye = typeof parsed.tunicDyeIndex === 'number' ? parsed.tunicDyeIndex : -1;
        const cloakDye = typeof parsed.cloakDyeIndex === 'number' ? parsed.cloakDyeIndex : -1;
        const bodyFrame: BodyFrame = parsed.bodyFrame === 'female' ? 'female' : 'male';
        const pronouns: PronounSet =
          parsed.pronouns === 'she' || bodyFrame === 'female' ? 'she' : 'he';
        const locale: LocaleCode = parsed.locale === 'it' ? 'it' : getSavedLocale();
        const rawApp = (parsed.appearance ?? {}) as Record<string, unknown>;
        const cleanBase: CharacterAppearance = {
          ...DEFAULT_APPEARANCE,
          ancestry: (rawApp.ancestry as CharacterAppearance['ancestry']) ?? 'human',
          bodyFrame,
          skinIndex: hydratePaletteIndex(rawApp.skinIndex, CREATOR_SKIN_INDICES, 0),
          hairStyle: hydrateLegacyHairStyle(rawApp.hairStyle),
          hairColorIndex: hydratePaletteIndex(rawApp.hairColorIndex, CREATOR_HAIR_INDICES, 2),
          eyeColorIndex: hydratePaletteIndex(rawApp.eyeColorIndex, CREATOR_EYE_INDICES, 0),
          outfitColorIndex: hydratePaletteIndex(rawApp.outfitColorIndex, CREATOR_TUNIC_INDICES, 3),
        };
        const synced = computeSyncedAppearance(cleanBase, inv, eq, tunicDye, cloakDye);
        const styleTag = deriveStyleTag(inv, eq);
        const hydratedPacks = hydratePackStates(parsed.packs);
        const hydratedFacts = migrateLegacyStateToFacts({
          facts: parsed.facts,
          flags: parsed.flags,
          affinities: parsed.affinities,
          packs: hydratedPacks,
        });
        // Save-safe Prologue hydration: pre-prologue saves default cleanly to 'complete' (never hijacked)
        if (hydratedFacts['prologue.stage'] === undefined) {
          hydratedFacts['prologue.stage'] = 'complete';
        }
        const resumingBeat1 = hydratedFacts['prologue.stage'] === 'dusk_arrival';
        const resumingBeat2 = hydratedFacts['prologue.stage'] === 'night_pursuit';
        const resumingBeat3 = hydratedFacts['prologue.stage'] === 'dawn_wakeup';
        let targetMapId = resumingBeat1
          ? 'alderbrook'
          : resumingBeat2
            ? 'alderbrook_inn_upstairs_int'
            : resumingBeat3
              ? 'alderbrook'
              : (parsed.currentMapId ?? 'alderbrook');
        let targetSpawnId = resumingBeat1
          ? 'south_gate'
          : resumingBeat2
            ? 'amber_bed'
            : resumingBeat3
              ? 'from_inn'
              : (parsed.spawnPointId ?? 'south_gate');
        // Save-safe M-A3 migration: older saves with amber_bed on ground floor route cleanly upstairs
        if (targetMapId === 'alderbrook_inn_int' && targetSpawnId === 'amber_bed') {
          targetMapId = 'alderbrook_inn_upstairs_int';
          targetSpawnId = 'amber_bed';
        }
        const targetTimeOfDay: TimeOfDay = resumingBeat1
          ? 'dusk'
          : resumingBeat2
            ? 'night'
            : resumingBeat3
              ? 'golden_hour'
              : (parsed.timeOfDay ?? 'golden_hour');
        hydratedPacks[WORLD_MAP_PACK_ID] = hydrateWorldMapSaveState({
          savedPackSlice: parsed.packs?.[WORLD_MAP_PACK_ID],
          facts: hydratedFacts,
          defeatedSpawns: parsed.defeatedSpawns,
          currentMapId: targetMapId,
          allPacks: hydratedPacks,
        });
        const hydratedUnlockedTechs: string[] = Array.isArray(parsed.unlockedTechniques)
          ? parsed.unlockedTechniques.filter((x: unknown): x is string => typeof x === 'string')
          : [];
        const hydratedEquippedTechs = normalizeEquippedTechniques(
          parsed.equippedTechniques,
          hydratedUnlockedTechs,
        );
        const hydratedTechTiers: Record<string, AbilityVfxTier> = {};
        if (parsed.techniqueTiers && typeof parsed.techniqueTiers === 'object') {
          for (const [k, v] of Object.entries(parsed.techniqueTiers as Record<string, unknown>)) {
            if (v === 1 || v === 2 || v === 3) {
              hydratedTechTiers[k] = v;
            }
          }
        }

        pendingSceneStart = null;
        sceneDirector.stop();
        persistLocale(locale);
        gameEvents.emit('player:appearanceChanged', synced);
        set({
          schemaVersion: SCHEMA_VERSION,
          screen: 'playing',
          devSaveMode: false,
          locale,
          playerName: parsed.playerName ?? 'Traveler',
          bodyFrame,
          pronouns,
          styleTag,
          appearance: synced,
          gold: parsed.gold ?? 65,
          hp: parsed.hp ?? 60,
          maxHp: parsed.maxHp ?? 60,
          currentMapId: targetMapId,
          spawnPointId: targetSpawnId,
          timeOfDay: targetTimeOfDay,
          inventory: inv,
          equipped: eq,
          tunicDyeIndex: tunicDye,
          cloakDyeIndex: cloakDye,
          unlockedRunes: parsed.unlockedRunes ?? [],
          activeRune: parsed.activeRune ?? 'none',
          abilityVfxTier:
            parsed.abilityVfxTier === 2 || parsed.abilityVfxTier === 3 ? parsed.abilityVfxTier : 1,
          unlockedTechniques: hydratedUnlockedTechs,
          equippedTechniques: hydratedEquippedTechs,
          techniqueTiers: hydratedTechTiers,
          isCrouching: false,
          stealthVisibility: 'standing',
          techniqueCooldowns: {},
          facts: hydratedFacts,
          dialogueTurn: typeof parsed.dialogueTurn === 'number' ? parsed.dialogueTurn : 0,
          ruleLastPlayedTurn: parsed.ruleLastPlayedTurn ?? {},
          lastDialogueMatch: null,
          flags: parsed.flags ?? {},
          quests: parsed.quests ?? {},
          trackedQuestId:
            parsed.trackedQuestId !== undefined ? parsed.trackedQuestId : 'mq_ironbound_silence',
          clues: parsed.clues ?? [],
          affinities: parsed.affinities ?? {},
          pinnedNpcs: parsed.pinnedNpcs ?? [],
          defeatedSpawns: parsed.defeatedSpawns ?? {},
          packs: hydratedPacks,
          catPets: parsed.catPets ?? 0,
          activeDialogue: null,
          activeScene: resumingBeat3
            ? {
                sequenceId: 'seq_alderbrook_prologue',
                stepIndex: 0,
                inputLocked: true,
                canSkip: false,
                fadeAlpha: 1,
                fadeDurationMs: 0,
                captionKey: null,
                say: null,
                objectiveKey: null,
              }
            : null,
          examineNotice: null,
          activeModal: null,
          worldMapMode: 'travel',
          activeShopId: null,
          inventoryTab: 'all',
          bossHud: null,
        });
        if (resumingBeat1) {
          pendingSceneStart = {
            sequenceId: 'seq_alderbrook_prologue',
            resumeAwaitTrigger: true,
          };
        } else if (resumingBeat2) {
          pendingSceneStart = {
            sequenceId: 'seq_alderbrook_prologue',
            stepPredicate: (s) => s.type === 'awaitTrigger' && s.onMapId === 'alderbrook',
          };
        } else if (resumingBeat3) {
          pendingSceneStart = {
            sequenceId: 'seq_alderbrook_prologue',
            stepPredicate: (s) => s.type === 'playFx' && s.fx === 'bell_toll',
            startOpts: { initialFadeAlpha: 1, initialInputLocked: true },
          };
        }
        gameEvents.emit('world:travel', {
          mapId: targetMapId,
          spawnId: targetSpawnId,
        });
        return true;
      } catch {
        return false;
      }
    },

    hasLocalSave: () =>
      Boolean(
        window.localStorage.getItem(SAVE_KEY) || window.localStorage.getItem(LEGACY_SAVE_KEY_V2),
      ),
  };
});

// Install lightweight dev-only / testing Fact Blackboard & wardrobe inspector (`window.__OATH_DEBUG__`)
installNarrativeDebugHelper({
  getFacts: () => useGameStore.getState().getLiveFacts(),
  getLastMatch: () => useGameStore.getState().lastDialogueMatch,
  setFact: (fact, value) => useGameStore.getState().setFact(fact, value),
  setBodyFrame: (frame) => useGameStore.getState().setBodyFrame(frame),
  setLocale: (locale) => useGameStore.getState().setLocale(locale),
  openDialogue: (speakerId) => useGameStore.getState().openDialogue(speakerId),
  toggleDebugShopAll: () => useGameStore.getState().toggleDebugShopAll(),
  unlockAllGear: () => useGameStore.getState().unlockAllGear(),
  jumpPostVault1: () => useGameStore.getState().startDevPostVault1(),
  jumpShadowCellar: () => useGameStore.getState().startDevShadowCellar(),
  jumpSaltwoodCoast: () => useGameStore.getState().startDevSaltwoodCoast(),
  unlockTechnique: (techniqueId, autoEquip) =>
    useGameStore.getState().unlockTechnique(techniqueId, autoEquip ?? true),
  lockTechnique: (techniqueId) => useGameStore.getState().lockTechnique(techniqueId),
  toggleTechnique: (techniqueId) => useGameStore.getState().toggleTechniqueUnlock(techniqueId),
  unlockTrack: (trackId) => useGameStore.getState().unlockDisciplineTrack(trackId),
  setTechniqueTier: (techniqueId, tier) =>
    useGameStore.getState().setTechniqueTier(techniqueId, tier),
  getAbilities: () => {
    const s = useGameStore.getState();
    return {
      unlocked: [...s.unlockedTechniques],
      equipped: [...s.equippedTechniques],
      tiers: { ...s.techniqueTiers },
    };
  },
  discoverAllMapNodes: () => useGameStore.getState().discoverAllMapNodes(),
  resetRoadVignettes: () => useGameStore.getState().resetRoadVignettes(),
});
