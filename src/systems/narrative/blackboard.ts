import { ITEM_REGISTRY, MAP_REGISTRY } from '@/data/registries';
import { getDisciplineTracks } from '@/systems/abilities';
import type {
  ActiveQuestState,
  BodyFrame,
  GearSlot,
  InventoryItemInstance,
  PronounSet,
  StyleTag,
  TimeOfDay,
} from '@/types/game';
import type { FactBlackboard, FactValue } from './types';

export interface BlackboardStateSnapshot {
  playerName: string;
  bodyFrame: BodyFrame;
  pronouns: PronounSet;
  styleTag: StyleTag;
  gold: number;
  hp: number;
  currentMapId: string;
  timeOfDay: TimeOfDay;
  inventory: InventoryItemInstance[];
  equipped: Record<GearSlot, string | null>;
  flags: Record<string, boolean>;
  quests: Record<string, ActiveQuestState>;
  affinities: Record<string, number>;
  packs: Record<string, Record<string, unknown>>;
  facts: FactBlackboard;
  unlockedTechniques?: string[];
}

const PACK_NAMESPACE_ALIASES: Record<string, string> = {
  'pack-region1-vault1': 'vault1',
  'pack-shadow-cellar-shinobi': 'shadow_cellar',
  'pack-world-map-signposts': 'world_map',
  'pack-region2-saltwood-coast': 'saltwood',
};

/**
 * Derives live `player.equipTags` from currently equipped items & map stance.
 * Never persisted as stale saved flags.
 */
export function deriveLiveEquipTags(
  inventory: InventoryItemInstance[],
  equipped: Record<GearSlot, string | null>,
  styleTag: StyleTag,
  isSafeZone: boolean,
): string[] {
  const tags = new Set<string>();
  tags.add(`style_${styleTag}`);

  if (!isSafeZone) {
    tags.add('weapon_drawn');
  }

  for (const slot of ['weapon', 'armor', 'headgear', 'cloak'] as GearSlot[]) {
    const instId = equipped[slot];
    if (!instId) continue;
    const inst = inventory.find((i) => i.instanceId === instId);
    const def = inst ? ITEM_REGISTRY[inst.itemId] : undefined;
    if (!inst || !def) continue;

    tags.add(def.id);
    if (slot === 'cloak') tags.add('cloak_equipped');
    if (def.styleTag) tags.add(`style_${def.styleTag}`);
    if (def.visualAccessory && def.visualAccessory !== 'none') {
      tags.add(def.visualAccessory);
    }
    if (def.visualOutfitStyle && def.visualOutfitStyle !== 'tunic') {
      tags.add(def.visualOutfitStyle);
    }
    if (def.visualWeapon && def.visualWeapon !== 'none') {
      tags.add(`weapon_${def.visualWeapon}`);
    }
    if (inst.rune !== 'none') {
      tags.add(`rune_${inst.rune}`);
    }
  }

  return Array.from(tags);
}

function isFactValue(v: unknown): v is FactValue {
  if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') return true;
  if (Array.isArray(v) && v.every((item) => typeof item === 'string')) return true;
  return false;
}

/**
 * Builds the unified live Fact Blackboard by layering live derived engine state
 * cleanly over persisted namespaced facts (`state.facts`).
 */
export function buildLiveBlackboard(snapshot: BlackboardStateSnapshot): FactBlackboard {
  const mapDef = MAP_REGISTRY[snapshot.currentMapId];
  const isSafeZone = Boolean(mapDef?.isSafeZone);
  const equipTags = deriveLiveEquipTags(
    snapshot.inventory,
    snapshot.equipped,
    snapshot.styleTag,
    isSafeZone,
  );

  // Start from persisted facts (seen.*, flag.*, npc.*, pack-specific facts)
  const facts: FactBlackboard = { ...snapshot.facts };

  // Mirror legacy boolean flags into `flag.<name>` (and `met_<short>` into `npc.npc_<short>.met`)
  for (const [flagKey, val] of Object.entries(snapshot.flags)) {
    const namespaced = `flag.${flagKey}`;
    if (facts[namespaced] === undefined) {
      facts[namespaced] = val;
    }
    if (flagKey.startsWith('met_') && val) {
      const npcKey = `npc.npc_${flagKey.slice(4)}.met`;
      if (facts[npcKey] === undefined) {
        facts[npcKey] = true;
      }
    }
  }

  // Mirror quest stages & completion
  for (const [questId, q] of Object.entries(snapshot.quests)) {
    facts[`quest.${questId}.active`] = !q.completed;
    facts[`quest.${questId}.stage`] = q.currentStageId;
    facts[`quest.${questId}.completed`] = q.completed;
  }

  // Mirror NPC affinities -> `npc.<id>.trust`
  for (const [npcId, trust] of Object.entries(snapshot.affinities)) {
    facts[`npc.${npcId}.trust`] = trust;
    if (trust > 0 && facts[`npc.${npcId}.met`] === undefined) {
      facts[`npc.${npcId}.met`] = true;
    }
  }

  // Mirror pluggable pack state slices into clean pack namespaces (e.g., `vault1.waterLevel`)
  for (const [packId, slice] of Object.entries(snapshot.packs)) {
    const alias = PACK_NAMESPACE_ALIASES[packId] ?? packId;
    for (const [k, v] of Object.entries(slice)) {
      if (isFactValue(v)) {
        const key = `${alias}.${k}`;
        // Allow explicit dev override in persisted facts only if set directly, otherwise pack state wins
        facts[key] = v;
      }
    }
  }

  // Always derive core & player facts live (never stale!)
  facts['core.timePhase'] = snapshot.timeOfDay;
  facts['core.mapId'] = snapshot.currentMapId;
  facts['player.name'] = snapshot.playerName;
  facts['player.bodyFrame'] = snapshot.bodyFrame;
  facts['player.pronouns'] = snapshot.pronouns;
  facts['player.styleTag'] = snapshot.styleTag;
  facts['player.equipTags'] = equipTags;
  facts['player.gold'] = snapshot.gold;
  facts['player.hp'] = snapshot.hp;

  // Derive live `ability.*` facts from unlocked techniques & registered discipline tracks
  const unlockedTechs = snapshot.unlockedTechniques ?? [];
  const unlockedSet = new Set(unlockedTechs);
  facts['ability.unlockedCount'] = unlockedTechs.length;
  for (const techId of unlockedTechs) {
    facts[`ability.${techId}`] = true;
  }
  for (const track of getDisciplineTracks()) {
    let count = 0;
    for (const t of track.techniques) {
      if (unlockedSet.has(t.id)) count++;
    }
    facts[`ability.track.${track.id}.count`] = count;
    facts[`ability.track.${track.id}.complete`] =
      track.techniques.length > 0 && count === track.techniques.length;
  }

  // Special bridge: if legacy flag `vault1_twist_witnessed` is set, ensure `vault1.twistWitnessed` is true too
  if (snapshot.flags['vault1_twist_witnessed'] || facts['flag.vault1_twist_witnessed'] === true) {
    facts['vault1.twistWitnessed'] = true;
  }

  return facts;
}

/**
 * Save-safe migration helper: hydrates legacy save fields (flags, affinities, packs, clues)
 * into a clean namespaced FactBlackboard while preserving any previously saved `facts`.
 */
export function migrateLegacyStateToFacts(parsedSave: {
  facts?: FactBlackboard;
  flags?: Record<string, boolean>;
  affinities?: Record<string, number>;
  packs?: Record<string, Record<string, unknown>>;
}): FactBlackboard {
  const hydrated: FactBlackboard = { ...(parsedSave.facts ?? {}) };

  if (parsedSave.flags) {
    for (const [k, v] of Object.entries(parsedSave.flags)) {
      if (hydrated[`flag.${k}`] === undefined) {
        hydrated[`flag.${k}`] = Boolean(v);
      }
      if (k.startsWith('met_') && v) {
        const npcId = `npc_${k.slice(4)}`;
        if (hydrated[`npc.${npcId}.met`] === undefined) {
          hydrated[`npc.${npcId}.met`] = true;
        }
      }
      if (k === 'vault1_twist_witnessed' && v) {
        hydrated['vault1.twistWitnessed'] = true;
      }
    }
  }

  if (parsedSave.affinities) {
    for (const [npcId, val] of Object.entries(parsedSave.affinities)) {
      if (hydrated[`npc.${npcId}.trust`] === undefined) {
        hydrated[`npc.${npcId}.trust`] = val;
      }
    }
  }

  if (parsedSave.packs) {
    for (const [packId, slice] of Object.entries(parsedSave.packs)) {
      const alias = PACK_NAMESPACE_ALIASES[packId] ?? packId;
      for (const [k, v] of Object.entries(slice)) {
        if (isFactValue(v) && hydrated[`${alias}.${k}`] === undefined) {
          hydrated[`${alias}.${k}`] = v;
        }
      }
    }
  }

  return hydrated;
}
