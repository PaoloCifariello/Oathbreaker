import type { CharacterAppearance, TimeOfDay } from '@/types/game';

type EventMap = {
  'player:appearanceChanged': CharacterAppearance;
  'world:timeChanged': TimeOfDay;
  'world:travel': { mapId: string; spawnId: string };
  'combat:playerAction': { kind: 'attack' | 'skill' | 'guard' | 'flee' | 'item'; itemInstanceId?: string };
  'combat:timingTap': void;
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
