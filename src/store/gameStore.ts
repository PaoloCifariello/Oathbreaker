import { create } from 'zustand';
import {
  CREATOR_EYE_INDICES,
  CREATOR_HAIR_INDICES,
  CREATOR_SKIN_INDICES,
  CREATOR_TUNIC_INDICES,
} from '@/data/palettes';
import { DIALOGUE_REGISTRY, ITEM_REGISTRY, PACK_REGISTRY, QUEST_REGISTRY } from '@/data/registries';
import { gameEvents } from '@/game/events';
import { getSavedLocale, persistLocale, type LocaleCode } from '@/i18n';
import type {
  AbilityVfxTier,
  ActiveModal,
  ActiveQuestState,
  BladeProfile,
  BodyFrame,
  CharacterAppearance,
  ClueEntry,
  DialogueCondition,
  DialogueEffect,
  GearSlot,
  InventoryItemInstance,
  PronounSet,
  RuneElement,
  ScreenPhase,
  StyleTag,
  TimeOfDay,
  WeaponAnimStyle,
} from '@/types/game';

const SAVE_KEY = 'oath_and_vault_save_v3';
const LEGACY_SAVE_KEY_V2 = 'oath_and_vault_save_v2';
const SCHEMA_VERSION = 4;

export interface ActiveDialogueState {
  scriptId: string;
  nodeId: string;
}

export interface ExamineNotice {
  title: string;
  text: string;
}

export interface NearbyPrompt {
  label: string;
  actionHint: string;
}

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'gold' | 'clue' | 'affinity';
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
  examineNotice: ExamineNotice | null;
  activeModal: ActiveModal;
  nearbyPrompt: NearbyPrompt | null;
  bossHud: BossHudState | null;
  toasts: ToastMessage[];
  audioMuted: boolean;

  // Identity & World Actions
  setLocale: (locale: LocaleCode) => void;
  setBodyFrame: (frame: BodyFrame) => void;
  setStarterTunicColor: (colorIndex: number) => void;
  togglePinNpc: (npcId: string) => void;
  setAppearance: (patch: Partial<CharacterAppearance>) => void;
  setPlayerName: (name: string) => void;
  beginAdventure: () => void;
  travelToMap: (mapId: string, spawnId: string) => void;
  cycleTimeOfDay: () => void;
  toggleAudioMute: () => void;
  setNearbyPrompt: (prompt: NearbyPrompt | null) => void;
  setBossHud: (boss: BossHudState | null) => void;
  showExamine: (title: string, text: string, flagToSet?: string) => void;
  closeExamine: () => void;
  openDialogue: (scriptId: string) => void;
  selectDialogueChoice: (choiceIndex: number) => void;
  closeDialogue: () => void;
  openModal: (modal: ActiveModal) => void;
  toggleModal: (modal: Exclude<ActiveModal, null>) => void;
  toggleTrackQuest: (questId: string) => void;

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
  pushToast: (text: string, tone?: 'gold' | 'clue' | 'affinity') => void;
  evaluateCondition: (cond?: DialogueCondition) => boolean;
  applyEffects: (effects?: DialogueEffect[]) => void;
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

export const useGameStore = create<GameState>((set, get) => ({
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
  examineNotice: null,
  activeModal: null,
  nearbyPrompt: null,
  bossHud: null,
  toasts: [],
  audioMuted: false,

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
    gameEvents.emit('player:appearanceChanged', synced);
    set({
      screen: 'playing',
      playerName: cleanName,
      gold: 65,
      hp: 60,
      maxHp: 60,
      inventory: fresh.inventory,
      equipped: fresh.equipped,
      appearance: synced,
      styleTag: nextStyle,
      tunicDyeIndex: starterTunicTint,
      cloakDyeIndex: -1,
      unlockedRunes: [],
      activeRune: 'none',
      packs: buildDefaultPackStates(),
      quests: {
        mq_ironbound_silence: {
          questId: 'mq_ironbound_silence',
          currentStageId: 'gather_threads',
          completed: false,
          completedStageIds: [],
        },
      },
      trackedQuestId: 'mq_ironbound_silence',
      examineNotice: {
        title: 'Arrival at Alderbrook',
        text: 'A tremor cracked the Vault, relic-hunters flooded Alderbrook—and at dawn, Sir Haldor was found dead behind his barred tower door.',
      },
    });
  },

  travelToMap: (mapId, spawnId) => {
    set({
      currentMapId: mapId,
      spawnPointId: spawnId,
      nearbyPrompt: null,
      examineNotice: null,
      bossHud: null,
    });
    gameEvents.emit('world:travel', { mapId, spawnId });
  },

  cycleTimeOfDay: () => {
    const order: TimeOfDay[] = ['afternoon', 'golden_hour', 'dusk'];
    const current = get().timeOfDay;
    const next = order[(order.indexOf(current) + 1) % order.length] ?? 'golden_hour';
    set({ timeOfDay: next });
    gameEvents.emit('world:timeChanged', next);
  },

  toggleAudioMute: () => set((s) => ({ audioMuted: !s.audioMuted })),

  setNearbyPrompt: (nearbyPrompt) => set({ nearbyPrompt }),
  setBossHud: (bossHud) => set({ bossHud }),

  showExamine: (title, text, flagToSet) => {
    if (flagToSet) {
      set((s) => ({
        flags: { ...s.flags, [flagToSet]: true },
        examineNotice: { title, text },
      }));
      if (flagToSet === 'inspected_arch_keystone' && get().quests['sq_whispering_rune']) {
        get().applyEffects([
          { type: 'advanceQuest', questId: 'sq_whispering_rune', stageId: 'share_findings' },
        ]);
      }
    } else {
      set({ examineNotice: { title, text } });
    }
  },

  closeExamine: () => set({ examineNotice: null }),

  openDialogue: (scriptId) => {
    const script = DIALOGUE_REGISTRY[scriptId];
    if (!script) return;

    let entryNode = script.entryNodeId;
    if (script.conditionalEntries) {
      for (const override of script.conditionalEntries) {
        if (get().evaluateCondition(override.condition)) {
          entryNode = override.nodeId;
          break;
        }
      }
    }
    set({ activeDialogue: { scriptId, nodeId: entryNode }, examineNotice: null });
  },

  selectDialogueChoice: (choiceIndex) => {
    const { activeDialogue } = get();
    if (!activeDialogue) return;
    const script = DIALOGUE_REGISTRY[activeDialogue.scriptId];
    const node = script?.nodes[activeDialogue.nodeId];
    if (!node) return;

    const visibleChoices = node.choices.filter((c) => get().evaluateCondition(c.condition));
    const chosen = visibleChoices[choiceIndex];
    if (!chosen) return;

    if (chosen.effects) {
      get().applyEffects(chosen.effects);
    }

    if (chosen.nextNodeId && script.nodes[chosen.nextNodeId]) {
      set({ activeDialogue: { scriptId: script.id, nodeId: chosen.nextNodeId } });
    } else {
      set({ activeDialogue: null });
    }
  },

  closeDialogue: () => set({ activeDialogue: null }),

  openModal: (activeModal) => set({ activeModal, examineNotice: null }),

  toggleModal: (modal) =>
    set((s) => ({
      activeModal: s.activeModal === modal ? null : modal,
      examineNotice: null,
    })),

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
      const label =
        element === 'fire' ? 'Fire Rune' : element === 'frost' ? 'Frost Rune' : 'Shadow Rune';
      get().pushToast(`Attuned ${label} — press [Q] to cast!`, 'clue');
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
      get().pushToast(`Ability VFX Tier ${next}`, 'clue');
      return { abilityVfxTier: next };
    }),

  addItem: (itemId, qty = 1) => {
    const def = ITEM_REGISTRY[itemId];
    if (!def) return '';

    // Picking up an elemental rune stone also attunes it for direct [Q] casting!
    if (def.slot === 'rune' && def.runeElement && def.runeElement !== 'none') {
      get().unlockRune(def.runeElement);
    }

    const stackable =
      def.slot === 'consumable' || def.slot === 'material' || def.slot === 'rune' || def.slot === 'quest';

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
    if (!inst || !def || def.slot !== 'consumable' || !def.healAmount) return false;
    if (s.hp >= s.maxHp) {
      get().pushToast('Already at full health', 'gold');
      return false;
    }
    const nextHp = Math.min(s.maxHp, s.hp + def.healAmount);
    set({
      hp: nextHp,
      inventory: s.inventory
        .map((i) => (i.instanceId === instanceId ? { ...i, qty: i.qty - 1 } : i))
        .filter((i) => i.qty > 0),
    });
    get().pushToast(`Restored +${nextHp - s.hp} HP`, 'affinity');
    return true;
  },

  quickHeal: () => {
    const healInst = get().inventory.find((i) => ITEM_REGISTRY[i.itemId]?.slot === 'consumable');
    if (!healInst) {
      get().pushToast('No cider or bread in satchel', 'gold');
      return false;
    }
    return get().useConsumable(healInst.instanceId);
  },

  buyItem: (itemId) => {
    const def = ITEM_REGISTRY[itemId];
    const s = get();
    if (!def || s.gold < def.value) {
      get().pushToast('Not enough gold', 'gold');
      return false;
    }
    set({ gold: s.gold - def.value });
    const instId = get().addItem(itemId, 1);
    get().pushToast(`Purchased ${def.name}`, 'gold');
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
      get().pushToast('Equip a cloak first to dye it', 'gold');
      return false;
    }
    if (s.gold < cost) {
      get().pushToast('Not enough gold for dye', 'gold');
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
    get().pushToast(target === 'tunic' ? 'Tunic freshly dyed!' : 'Cloak freshly dyed!', 'gold');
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
      get().pushToast('Need more Gold or Raw Runeshards', 'gold');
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
    get().pushToast(`Reforged ${def.name} +${nextLevel}!`, 'gold');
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
      get().pushToast('Need 15g for rune binding', 'gold');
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
    get().pushToast(`Bound ${runeDef.name} into steel!`, 'clue');
    return true;
  },

  getCombatStats: () => {
    const s = get();
    let attack = 5;
    let defense = 1;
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

    return {
      attack,
      defense,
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
    set((s) => ({
      packs: {
        ...s.packs,
        [packId]: {
          ...(s.packs[packId] ?? {}),
          ...patch,
        },
      },
    })),

  setFlag: (flag, value) => set((s) => ({ flags: { ...s.flags, [flag]: value } })),

  recordCatPet: () => {
    const count = get().catPets + 1;
    set({ catPets: count });
    const lines = [
      'Cinder lets out a gravelly purr and bumps his ginger forehead against your knuckles.',
      'Cinder rolls half onto his side in the warm sunlight, tail flicking lazily.',
      'Cinder approves of you completely. Even Mirella smirks from the doorway.',
    ];
    get().showExamine('Cinder the Inn Cat', lines[(count - 1) % lines.length]!);
  },

  pushToast: (text, tone = 'gold') => {
    const id = toastSeq++;
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, text, tone }] }));
    window.setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 3400);
  },

  evaluateCondition: (cond) => {
    if (!cond) return true;
    const s = get();
    switch (cond.type) {
      case 'hasFlag':
        return Boolean(s.flags[cond.flag]);
      case 'notFlag':
        return !s.flags[cond.flag];
      case 'ancestryIs':
        return s.appearance.ancestry === cond.ancestry;
      case 'bodyFrameIs':
        return s.bodyFrame === cond.frame;
      case 'styleTagIs':
        return s.styleTag === cond.style;
      case 'questActive': {
        const q = s.quests[cond.questId];
        return Boolean(q && !q.completed);
      }
      case 'questStage': {
        const q = s.quests[cond.questId];
        return Boolean(q && !q.completed && q.currentStageId === cond.stageId);
      }
      case 'affinityAtLeast':
        return (s.affinities[cond.npcId] ?? 0) >= cond.min;
      default:
        return true;
    }
  },

  applyEffects: (effects) => {
    if (!effects?.length) return;
    for (const ef of effects) {
      if (ef.type === 'setFlag') {
        set((s) => ({ flags: { ...s.flags, [ef.flag]: ef.value } }));
      } else if (ef.type === 'startQuest') {
        const def = QUEST_REGISTRY[ef.questId];
        if (!def || get().quests[ef.questId]) continue;
        set((s) => ({
          quests: {
            ...s.quests,
            [ef.questId]: {
              questId: ef.questId,
              currentStageId: ef.stageId,
              completed: false,
              completedStageIds: [],
            },
          },
        }));
        get().pushToast(`New Quest: ${def.title}`, 'gold');
      } else if (ef.type === 'advanceQuest') {
        const existing = get().quests[ef.questId];
        const def = QUEST_REGISTRY[ef.questId];
        if (!existing || existing.completed || existing.currentStageId === ef.stageId) continue;
        set((s) => ({
          quests: {
            ...s.quests,
            [ef.questId]: {
              ...existing,
              completedStageIds: Array.from(
                new Set([...existing.completedStageIds, existing.currentStageId]),
              ),
              currentStageId: ef.stageId,
            },
          },
        }));
        if (def) get().pushToast(`Quest Updated: ${def.title}`, 'gold');
      } else if (ef.type === 'completeQuest') {
        const existing = get().quests[ef.questId];
        const def = QUEST_REGISTRY[ef.questId];
        if (!existing || existing.completed) continue;
        set((s) => ({
          quests: {
            ...s.quests,
            [ef.questId]: {
              ...existing,
              completed: true,
              completedStageIds: Array.from(
                new Set([...existing.completedStageIds, existing.currentStageId]),
              ),
            },
          },
        }));
        if (def) get().pushToast(`Quest Completed: ${def.title}`, 'gold');
      } else if (ef.type === 'changeAffinity') {
        set((s) => ({
          affinities: {
            ...s.affinities,
            [ef.npcId]: (s.affinities[ef.npcId] ?? 0) + ef.delta,
          },
        }));
        get().pushToast(ef.delta > 0 ? 'Bond deepened ♥' : 'Trust strained', 'affinity');
      } else if (ef.type === 'addGold') {
        set((s) => ({ gold: s.gold + ef.amount }));
        get().pushToast(`+${ef.amount} Gold`, 'gold');
      } else if (ef.type === 'giveItem') {
        get().addItem(ef.itemId, ef.qty ?? 1);
        const item = ITEM_REGISTRY[ef.itemId];
        if (item) get().pushToast(`Received ${item.name}`, 'gold');
      } else if (ef.type === 'unlockRune') {
        get().unlockRune(ef.element);
      } else if (ef.type === 'openModal') {
        set({ activeModal: ef.modal });
      } else if (ef.type === 'addClue') {
        if (get().clues.some((c) => c.id === ef.clueId)) continue;
        set((s) => ({
          clues: [
            ...s.clues,
            {
              id: ef.clueId,
              title: ef.title,
              text: ef.text,
              discoveredAt: 'Alderbrook',
            },
          ],
        }));
        get().pushToast(`Clue Recorded: ${ef.title}`, 'clue');
      } else if (ef.type === 'petCat') {
        get().recordCatPet();
      }
    }
  },

  isWorldInputLocked: () => {
    const s = get();
    return s.screen !== 'playing' || Boolean(s.activeDialogue) || Boolean(s.activeModal);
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
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    get().pushToast('Progress Saved', 'gold');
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
      const pronouns: PronounSet = parsed.pronouns === 'she' || bodyFrame === 'female' ? 'she' : 'he';
      const locale: LocaleCode = parsed.locale === 'it' ? 'it' : getSavedLocale();
      // Gracefully ignore legacy eyeStyle / faceScar / starterPreset fields and hydrate missing/removed appearance values cleanly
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
      persistLocale(locale);
      gameEvents.emit('player:appearanceChanged', synced);
      set({
        schemaVersion: SCHEMA_VERSION,
        screen: 'playing',
        locale,
        playerName: parsed.playerName ?? 'Traveler',
        bodyFrame,
        pronouns,
        styleTag,
        appearance: synced,
        gold: parsed.gold ?? 65,
        hp: parsed.hp ?? 60,
        maxHp: parsed.maxHp ?? 60,
        currentMapId: parsed.currentMapId ?? 'alderbrook',
        spawnPointId: parsed.spawnPointId ?? 'south_gate',
        timeOfDay: parsed.timeOfDay ?? 'golden_hour',
        inventory: inv,
        equipped: eq,
        tunicDyeIndex: tunicDye,
        cloakDyeIndex: cloakDye,
        unlockedRunes: parsed.unlockedRunes ?? [],
        activeRune: parsed.activeRune ?? 'none',
        abilityVfxTier:
          parsed.abilityVfxTier === 2 || parsed.abilityVfxTier === 3 ? parsed.abilityVfxTier : 1,
        flags: parsed.flags ?? {},
        quests: parsed.quests ?? {},
        trackedQuestId:
          parsed.trackedQuestId !== undefined ? parsed.trackedQuestId : 'mq_ironbound_silence',
        clues: parsed.clues ?? [],
        affinities: parsed.affinities ?? {},
        pinnedNpcs: parsed.pinnedNpcs ?? [],
        defeatedSpawns: parsed.defeatedSpawns ?? {},
        packs: hydratePackStates(parsed.packs),
        catPets: parsed.catPets ?? 0,
        activeDialogue: null,
        examineNotice: null,
        activeModal: null,
        bossHud: null,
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
}));
