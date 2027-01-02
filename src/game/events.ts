import type {
  SceneCameraTarget,
  SceneFxKind,
  SceneMoveActorCmd,
  SceneSpawnActorCmd,
} from '@/systems/sceneDirector';
import type { AbilityVfxTier, CharacterAppearance, RuneElement, TimeOfDay } from '@/types/game';

type EventMap = {
  'player:appearanceChanged': CharacterAppearance;
  'world:timeChanged': TimeOfDay;
  'world:syncNpcs': Record<string, never>;
  'world:travel': { mapId: string; spawnId: string };
  'world:nudgePlayer': { dx: number; dy: number };
  'scene:panCamera': { target: SceneCameraTarget; durationMs: number; snap?: boolean };
  'scene:panComplete': Record<string, never>;
  'scene:cancelCamera': Record<string, never>;
  'scene:spawnActor': SceneSpawnActorCmd;
  'scene:despawnActor': { actorId: string };
  'scene:moveActor': SceneMoveActorCmd;
  'scene:actorMoveComplete': { actorId: string };
  'scene:snapActorMoves': Record<string, never>;
  'scene:clearActors': Record<string, never>;
  'scene:playFx': { fx: SceneFxKind; tileX?: number; tileY?: number };
  'action:runeCast': { element: Exclude<RuneElement, 'none'>; x: number; y: number; dx: number; dy: number };
  'action:shadowEcho': { x: number; y: number; durationMs: number };
  'ability:triggerSlot': { slotIndex: 0 | 1 | 2 };
  'ability:crouchChanged': { crouching: boolean };
  'ability:cooldownsCleared': Record<string, never>;
  'ability:techniqueExecuted': {
    techniqueId: string;
    tier: AbilityVfxTier;
    x: number;
    y: number;
    dx: number;
    dy: number;
  };
  'shadow:practiceSpar': Record<string, never>;
  'fx:petCat': { x: number; y: number };
  'fx:toast': { text: string; tone?: 'gold' | 'clue' | 'affinity' };
};

type Handler<T> = (payload: T) => void;

class TypedEventBus {
  private listeners = new Map<keyof EventMap, Set<Handler<unknown>>>();

  on<K extends keyof EventMap>(event: K, handler: Handler<EventMap[K]>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(handler as Handler<unknown>);
    return () => {
      set?.delete(handler as Handler<unknown>);
    };
  }

  emit<K extends keyof EventMap>(event: K, payload: EventMap[K]): void {
    const set = this.listeners.get(event);
    if (!set) return;
    set.forEach((fn) => fn(payload));
  }
}

export const gameEvents = new TypedEventBus();
