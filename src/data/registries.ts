import type {
  DialogueScript,
  EnemyDefinition,
  MapDefinition,
  NpcDefinition,
  QuestDefinition,
} from '@/types/game';
import { ALDERBROOK_DIALOGUES } from './dialogues/alderbrookDialogues';
import { ENEMY_BY_ID } from './enemies';
import { ALDERBROOK_MAP } from './maps/alderbrook';
import { ALDERBROOK_HILLS_MAP } from './maps/alderbrookHills';
import { ALDERBROOK_INTERIORS } from './maps/alderbrookInteriors';
import { ALDERBROOK_NPCS } from './npcs/alderbrookNpcs';
import { REGION1_QUESTS } from './quests/region1Quests';

/**
 * Central content registries.
 * To expand the game with a new region, dungeon, interior, NPC, enemy, dialogue, or quest,
 * register the new data module here (see docs/ADDING_CONTENT.md).
 */
export const MAP_REGISTRY: Record<string, MapDefinition> = {
  [ALDERBROOK_MAP.id]: ALDERBROOK_MAP,
  [ALDERBROOK_HILLS_MAP.id]: ALDERBROOK_HILLS_MAP,
  ...Object.fromEntries(ALDERBROOK_INTERIORS.map((m) => [m.id, m])),
};

export const NPC_REGISTRY: Record<string, NpcDefinition> = Object.fromEntries(
  ALDERBROOK_NPCS.map((n) => [n.id, n]),
);

export const DIALOGUE_REGISTRY: Record<string, DialogueScript> = Object.fromEntries(
  ALDERBROOK_DIALOGUES.map((d) => [d.id, d]),
);

export const QUEST_REGISTRY: Record<string, QuestDefinition> = Object.fromEntries(
  REGION1_QUESTS.map((q) => [q.id, q]),
);

export const ENEMY_REGISTRY: Record<string, EnemyDefinition> = ENEMY_BY_ID;
