import type {
  EnemyDefinition,
  ItemDefinition,
  MapDefinition,
  NpcDefinition,
  PackDefinition,
  QuestDefinition,
} from '@/types/game';
import { registerAlderbrookLocales } from './dialogues/alderbrookLocales';
import { registerAlderbrookDialogueRules } from './dialogues/alderbrookRules';
import { ENEMY_BY_ID } from './enemies';
import { ITEM_BY_ID } from './items';
import { ALDERBROOK_MAP } from './maps/alderbrook';
import { ALDERBROOK_HILLS_MAP } from './maps/alderbrookHills';
import { ALDERBROOK_INTERIORS } from './maps/alderbrookInteriors';
import { ALDERBROOK_NPCS } from './npcs/alderbrookNpcs';
import { REGION1_VAULT1_PACK } from './packs/region1Vault1';
import { REGION1_QUESTS } from './quests/region1Quests';

// Register core Alderbrook EN + IT strings & declarative dialogue rules
registerAlderbrookLocales();
registerAlderbrookDialogueRules();

/**
 * Registered pluggable expansion packs ("Personal DLCs").
 * Each pack is self-contained under src/data/packs/<packId>/ and merged cleanly below.
 */
const REGISTERED_PACKS: PackDefinition[] = [REGION1_VAULT1_PACK];

export const PACK_REGISTRY: Record<string, PackDefinition> = Object.fromEntries(
  REGISTERED_PACKS.map((p) => [p.id, p]),
);

function mergePackRecord<T extends { id: string }>(
  base: Record<string, T>,
  pick: (pack: PackDefinition) => T[] | undefined,
): Record<string, T> {
  const out: Record<string, T> = { ...base };
  for (const pack of REGISTERED_PACKS) {
    const entries = pick(pack);
    if (!entries) continue;
    for (const item of entries) {
      out[item.id] = item;
    }
  }
  return out;
}

/**
 * Central content registries.
 * To expand the game with a new region, dungeon, interior, NPC, enemy, dialogue rules, quest,
 * or DLC pack, register the new pack in REGISTERED_PACKS above (see docs/ADDING_CONTENT.md).
 */
export const MAP_REGISTRY: Record<string, MapDefinition> = mergePackRecord(
  {
    [ALDERBROOK_MAP.id]: ALDERBROOK_MAP,
    [ALDERBROOK_HILLS_MAP.id]: ALDERBROOK_HILLS_MAP,
    ...Object.fromEntries(ALDERBROOK_INTERIORS.map((m) => [m.id, m])),
  },
  (p) => p.maps,
);

export const NPC_REGISTRY: Record<string, NpcDefinition> = mergePackRecord(
  Object.fromEntries(ALDERBROOK_NPCS.map((n) => [n.id, n])),
  (p) => p.npcs,
);

export const QUEST_REGISTRY: Record<string, QuestDefinition> = mergePackRecord(
  Object.fromEntries(REGION1_QUESTS.map((q) => [q.id, q])),
  (p) => p.quests,
);

export const ENEMY_REGISTRY: Record<string, EnemyDefinition> = mergePackRecord(
  ENEMY_BY_ID,
  (p) => p.enemies,
);

export const ITEM_REGISTRY: Record<string, ItemDefinition> = mergePackRecord(
  ITEM_BY_ID,
  (p) => p.items,
);
