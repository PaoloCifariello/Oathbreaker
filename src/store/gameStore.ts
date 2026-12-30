import { create } from 'zustand';
import { HERO_CLASS_BY_ID } from '@/data/classes';
import { ORIGIN_BY_ID } from '@/data/origins';
import { DIALOGUE_REGISTRY, QUEST_REGISTRY } from '@/data/registries';
import { gameEvents } from '@/game/events';
import type {
  ActiveQuestState,
  CharacterAppearance,
  ClueEntry,
  DialogueCondition,
  DialogueEffect,
  HeroClassId,
  OriginId,
  ScreenPhase,
  TimeOfDay,
} from '@/types/game';

const SAVE_KEY = 'oath_and_vault_save_v1';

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

export interface GameState {
  screen: ScreenPhase;
  playerName: string;
  heroClass: HeroClassId;
  origin: OriginId;
  appearance: CharacterAppearance;
  gold: number;
  currentMapId: string;
  timeOfDay: TimeOfDay;

  flags: Record<string, boolean>;
  quests: Record<string, ActiveQuestState>;
  clues: ClueEntry[];
  affinities: Record<string, number>;
  catPets: number;

  activeDialogue: ActiveDialogueState | null;
  examineNotice: ExamineNotice | null;
  journalOpen: boolean;
  nearbyPrompt: NearbyPrompt | null;
  toasts: ToastMessage[];

  // Actions
  setHeroClass: (heroClass: HeroClassId) => void;
  setAppearance: (patch: Partial<CharacterAppearance>) => void;
  setPlayerIdentity: (name: string, origin: OriginId) => void;
  beginAdventure: () => void;
  cycleTimeOfDay: () => void;
  setNearbyPrompt: (prompt: NearbyPrompt | null) => void;
  showExamine: (title: string, text: string, flagToSet?: string) => void;
  closeExamine: () => void;
  openDialogue: (scriptId: string) => void;
  selectDialogueChoice: (choiceIndex: number) => void;
  closeDialogue: () => void;
  toggleJournal: (force?: boolean) => void;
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

function buildClassAppearance(
  heroClass: HeroClassId,
  base?: Partial<CharacterAppearance>,
): CharacterAppearance {
  const def = HERO_CLASS_BY_ID[heroClass];
  return {
    ancestry: 'human',
    skinIndex: base?.skinIndex ?? 0,
    hairStyle: base?.hairStyle ?? 'tousled',
    hairColorIndex: base?.hairColorIndex ?? 1,
    eyeColorIndex: base?.eyeColorIndex ?? 0,
    outfitColorIndex: def.defaultOutfitColorIndex,
    cloakColorIndex: def.defaultCloakColorIndex,
    accessory: def.defaultAccessory,
    weapon: def.defaultWeapon,
    hasPauldrons: def.hasPauldrons ?? false,
    weaponTier: 0,
    weaponRune: 'none',
  };
}

export const DEFAULT_APPEARANCE: CharacterAppearance = buildClassAppearance('knight');

let toastSeq = 1;

export const useGameStore = create<GameState>((set, get) => ({
  screen: 'creator',
  playerName: 'Rowen',
  heroClass: 'knight',
  origin: 'relic_debt',
  appearance: { ...DEFAULT_APPEARANCE },
  gold: 45,
  currentMapId: 'alderbrook',
  timeOfDay: 'golden_hour',

  flags: {},
  quests: {},
  clues: [],
  affinities: {
    npc_sera: 0,
    npc_rowan: 0,
    npc_maren: 0,
    npc_mirella: 0,
    npc_bram: 0,
  },
  catPets: 0,

  activeDialogue: null,
  examineNotice: null,
  journalOpen: false,
  nearbyPrompt: null,
  toasts: [],

  setHeroClass: (heroClass) =>
    set((state) => {
      const next = buildClassAppearance(heroClass, state.appearance);
      gameEvents.emit('player:appearanceChanged', next);
      return { heroClass, appearance: next };
    }),

  setAppearance: (patch) =>
    set((state) => {
      const next = { ...state.appearance, ...patch };
      gameEvents.emit('player:appearanceChanged', next);
      return { appearance: next };
    }),

  setPlayerIdentity: (playerName, origin) => {
    set({ playerName, origin });
  },

  beginAdventure: () => {
    const state = get();
    const originDef = ORIGIN_BY_ID[state.origin];
    const cleanName = state.playerName.trim() || 'Traveler';
    set({
      screen: 'playing',
      playerName: cleanName,
      gold: originDef.startingGold,
      flags: {
        ...state.flags,
        [originDef.startingFlag]: true,
      },
      quests: {
        mq_ironbound_silence: {
          questId: 'mq_ironbound_silence',
          currentStageId: 'gather_threads',
          completed: false,
          completedStageIds: [],
        },
      },
      examineNotice: {
        title: 'Arrival at Alderbrook',
        text: `Golden light washes over the cobbles of Alderbrook. ${originDef.hook} Somewhere ahead, the bells have gone unusually quiet—Sir Haldor, one of the Five Oathkeepers, was found dead behind his own barred tower door at dawn.`,
      },
    });
  },

  cycleTimeOfDay: () => {
    const order: TimeOfDay[] = ['afternoon', 'golden_hour', 'dusk'];
    const current = get().timeOfDay;
    const next = order[(order.indexOf(current) + 1) % order.length] ?? 'golden_hour';
    set({ timeOfDay: next });
    gameEvents.emit('world:timeChanged', next);
  },

  setNearbyPrompt: (nearbyPrompt) => set({ nearbyPrompt }),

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

  toggleJournal: (force) =>
    set((s) => ({
      journalOpen: typeof force === 'boolean' ? force : !s.journalOpen,
      examineNotice: null,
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
    }, 3600);
  },

  evaluateCondition: (cond) => {
    if (!cond) return true;
    const s = get();
    switch (cond.type) {
      case 'hasFlag':
        return Boolean(s.flags[cond.flag]);
      case 'notFlag':
        return !s.flags[cond.flag];
      case 'classIs':
        return s.heroClass === cond.heroClass;
      case 'ancestryIs':
        return s.appearance.ancestry === cond.ancestry;
      case 'originIs':
        return s.origin === cond.origin;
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
        const label = ef.delta > 0 ? 'Bond deepened ♥' : 'Trust strained';
        get().pushToast(label, 'affinity');
      } else if (ef.type === 'addGold') {
        set((s) => ({ gold: s.gold + ef.amount }));
        get().pushToast(`+${ef.amount} Gold`, 'gold');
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
    return s.screen !== 'playing' || Boolean(s.activeDialogue) || s.journalOpen;
  },

  saveToLocal: () => {
    const s = get();
    const payload = {
      playerName: s.playerName,
      heroClass: s.heroClass,
      origin: s.origin,
      appearance: s.appearance,
      gold: s.gold,
      currentMapId: s.currentMapId,
      timeOfDay: s.timeOfDay,
      flags: s.flags,
      quests: s.quests,
      clues: s.clues,
      affinities: s.affinities,
      catPets: s.catPets,
    };
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    get().pushToast('Chronicle Saved', 'gold');
  },

  loadFromLocal: () => {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    try {
      const parsed = JSON.parse(raw);
      const loadedClass: HeroClassId = parsed.heroClass ?? 'knight';
      set({
        screen: 'playing',
        playerName: parsed.playerName ?? 'Traveler',
        heroClass: loadedClass,
        origin: parsed.origin ?? 'relic_debt',
        appearance: { ...buildClassAppearance(loadedClass), ...(parsed.appearance ?? {}) },
        gold: parsed.gold ?? 40,
        currentMapId: parsed.currentMapId ?? 'alderbrook',
        timeOfDay: parsed.timeOfDay ?? 'golden_hour',
        flags: parsed.flags ?? {},
        quests: parsed.quests ?? {},
        clues: parsed.clues ?? [],
        affinities: parsed.affinities ?? {},
        catPets: parsed.catPets ?? 0,
        activeDialogue: null,
        examineNotice: null,
        journalOpen: false,
      });
      return true;
    } catch {
      return false;
    }
  },

  hasLocalSave: () => Boolean(window.localStorage.getItem(SAVE_KEY)),
}));
