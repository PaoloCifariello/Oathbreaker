import type { FactValue } from '@/systems/narrative/types';
import type { CharacterAppearance, Direction, TimeOfDay } from '@/types/game';

export type PrologueStage = 'dusk_arrival' | 'night_pursuit' | 'dawn_wakeup' | 'complete';

export type SceneCameraTarget = { tileX: number; tileY: number } | 'player';

export type SceneFxKind = 'window_shatter' | 'smoke_bomb' | 'bell_toll';

export interface SceneWaypoint {
  tileX: number;
  tileY: number;
}

export interface SceneTileRect {
  mapId: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface SceneSpawnActorCmd {
  actorId: string;
  appearance: CharacterAppearance;
  tileX: number;
  tileY: number;
  facing: Direction;
  mapId?: string;
  assetId?: string;
}

export interface SceneMoveActorCmd {
  actorId: string;
  waypoints: SceneWaypoint[];
  speedPx: number;
  endFacing?: Direction;
  snap?: boolean;
}

export interface SceneStartOptions {
  initialFadeAlpha?: number;
  initialInputLocked?: boolean;
}

export interface SceneSayChoice {
  labelKey: string;
  effects?: Array<{ fact: string; value: FactValue }>;
}

/**
 * Declarative SceneDirector step primitives (pack-agnostic).
 * Supports camera choreography, live 32x40 compositor actors, stepped FX cues,
 * and playable await triggers (map entry, fact change, or tile-rect arrival).
 */
export type SceneStep =
  | { type: 'lockInput' }
  | { type: 'unlockInput' }
  | { type: 'fade'; direction: 'in' | 'out'; durationMs?: number }
  | { type: 'caption'; textKey: string }
  | { type: 'setTimePhase'; timeOfDay: TimeOfDay }
  | { type: 'transitionMap'; mapId: string; spawnId: string; fadeMs?: number }
  | { type: 'panCamera'; target: SceneCameraTarget; durationMs?: number; snap?: boolean }
  | {
      type: 'spawnActor';
      actorId: string;
      appearance: CharacterAppearance;
      tileX: number;
      tileY: number;
      facing: Direction;
      mapId?: string;
      assetId?: string;
    }
  | { type: 'despawnActor'; actorId: string }
  | {
      type: 'moveActor';
      actorId: string;
      waypoints: SceneWaypoint[];
      speedPx?: number;
      endFacing?: Direction;
      awaitArrival?: boolean;
    }
  | { type: 'playFx'; fx: SceneFxKind; tileX?: number; tileY?: number }
  | { type: 'say'; speakerId?: string; textKey: string; choices?: SceneSayChoice[] }
  | { type: 'setFact'; fact: string; value: FactValue }
  | { type: 'advanceQuest'; questId: string; stageId: string }
  | {
      type: 'awaitTrigger';
      onMapId?: string;
      onFact?: { fact: string; value: FactValue };
      onTileRect?: SceneTileRect;
      objectiveKey?: string;
    };

export interface SceneSkipResolution {
  facts?: Record<string, FactValue>;
  quests?: Array<{ questId: string; stageId: string }>;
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
  advanceQuest: (questId: string, stageId: string) => void;
  setTimePhase: (timeOfDay: TimeOfDay) => void;
  travelToMap: (mapId: string, spawnId: string) => void;
  getCurrentMapId: () => string;
  panCamera: (target: SceneCameraTarget, durationMs: number, snap: boolean) => void;
  cancelCamera: () => void;
  spawnActor: (cmd: SceneSpawnActorCmd) => void;
  despawnActor: (actorId: string) => void;
  moveActor: (cmd: SceneMoveActorCmd) => void;
  snapActiveActorMoves: () => void;
  clearActors: () => void;
  playFx: (fx: SceneFxKind, tileX?: number, tileY?: number) => void;
  onUiStateChange: (state: ActiveSceneUiState | null) => void;
}
