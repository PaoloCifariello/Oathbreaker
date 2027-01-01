import type { FactValue } from '@/systems/narrative/types';
import type { TimeOfDay } from '@/types/game';

export type PrologueStage = 'dusk_arrival' | 'night_pursuit' | 'dawn_wakeup' | 'complete';

export type SceneCameraTarget = { tileX: number; tileY: number } | 'player';

export interface SceneSayChoice {
  labelKey: string;
  effects?: Array<{ fact: string; value: FactValue }>;
}

/**
 * Declarative SceneDirector step primitives (Pass 2A core set).
 * Extensible union designed to accept Pass 2B actor/FX primitives
 * (`spawnActor`, `despawnActor`, `moveActor`, `playFx`) cleanly.
 */
export type SceneStep =
  | { type: 'lockInput' }
  | { type: 'unlockInput' }
  | { type: 'fade'; direction: 'in' | 'out'; durationMs?: number }
  | { type: 'caption'; textKey: string }
  | { type: 'setTimePhase'; timeOfDay: TimeOfDay }
  | { type: 'transitionMap'; mapId: string; spawnId: string; fadeMs?: number }
  | { type: 'panCamera'; target: SceneCameraTarget; durationMs?: number; snap?: boolean }
  | { type: 'say'; speakerId?: string; textKey: string; choices?: SceneSayChoice[] }
  | { type: 'setFact'; fact: string; value: FactValue }
  | {
      type: 'awaitTrigger';
      onMapId?: string;
      onFact?: { fact: string; value: FactValue };
      objectiveKey?: string;
    };

export interface SceneSkipResolution {
  facts?: Record<string, FactValue>;
  mapId?: string;
  spawnId?: string;
  timeOfDay?: TimeOfDay;
}

export interface SceneSequenceDef {
  id: string;
  packId?: string;
  canSkip?: boolean;
  steps: SceneStep[];
  skipResolution: SceneSkipResolution;
}

export interface ActiveSceneUiState {
  sequenceId: string;
  stepIndex: number;
  inputLocked: boolean;
  canSkip: boolean;
  fadeAlpha: number;
  fadeDurationMs: number;
  captionKey: string | null;
  say: {
    speakerId?: string;
    textKey: string;
    choices?: SceneSayChoice[];
  } | null;
  objectiveKey: string | null;
}

export interface SceneDirectorHost {
  setFact: (fact: string, value: FactValue) => void;
  getFact: (fact: string) => FactValue | undefined;
  setTimePhase: (timeOfDay: TimeOfDay) => void;
  travelToMap: (mapId: string, spawnId: string) => void;
  getCurrentMapId: () => string;
  panCamera: (target: SceneCameraTarget, durationMs: number, snap: boolean) => void;
  cancelCamera: () => void;
  onUiStateChange: (state: ActiveSceneUiState | null) => void;
}
