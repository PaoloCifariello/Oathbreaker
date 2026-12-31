import '@/game/systems/audioLocales';
import { registerAssetPack } from '@/systems/assets';
import type {
  EnemyDefinition,
  ItemDefinition,
  MapDefinition,
  NpcDefinition,
  PackDefinition,
  QuestDefinition,
} from '@/types/game';
import { CORE_ASSET_MANIFESTS } from './coreAssets';
import { ITEM_BY_ID } from './items';
import { ALDERBROOK_PACK } from './packs/alderbrook';
import { REGION1_VAULT1_PACK } from './packs/region1Vault1';
import { REGION2_SALTWOOD_COAST_PACK } from './packs/region2SaltwoodCoast';
import { SHADOW_CELLAR_PACK } from './packs/shadowCellarShinobi';
import { WORLD_MAP_SIGNPOSTS_PACK } from './packs/worldMapSignposts';

// Register shared core hero rig, weapon, and slash-smear PNG/JSON asset pack
registerAssetPack('core', CORE_ASSET_MANIFESTS, 'core');

/**
 * Registered scenario & expansion packs ("Personal DLCs").
 * Every region/pack—including Alderbrook—lives vertically under src/data/packs/<packId>/
 * and merges into the central registries below without cross-pack edits.
 */
const REGISTERED_PACKS: PackDefinition[] = [
  ALDERBROOK_PACK,
  REGION1_VAULT1_PACK,
  SHADOW_CELLAR_PACK,
  WORLD_MAP_SIGNPOSTS_PACK,
  REGION2_SALTWOOD_COAST_PACK,
];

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
 * Central content registries merged from REGISTERED_PACKS + shared core items.
 * See docs/ADDING_CONTENT.md to plug in a new pack.
 */
export const MAP_REGISTRY: Record<string, MapDefinition> = mergePackRecord({}, (p) => p.maps);

export const NPC_REGISTRY: Record<string, NpcDefinition> = mergePackRecord({}, (p) => p.npcs);

export const QUEST_REGISTRY: Record<string, QuestDefinition> = mergePackRecord({}, (p) => p.quests);

export const ENEMY_REGISTRY: Record<string, EnemyDefinition> = mergePackRecord({}, (p) => p.enemies);

export const ITEM_REGISTRY: Record<string, ItemDefinition> = mergePackRecord(
  ITEM_BY_ID,
  (p) => p.items,
);
