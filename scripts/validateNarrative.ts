import {
  ITEM_REGISTRY,
  MAP_REGISTRY,
  NPC_REGISTRY,
  PACK_REGISTRY,
  QUEST_REGISTRY,
} from '@/data/registries';
import { getAllRegisteredShops, hasRegisteredShop } from '@/data/shops';
import { getAllLocaleEntries, getAllLocaleKeys, hasTranslationKey } from '@/i18n';
import {
  getDisciplineTracks,
  getDuplicateTechniqueIds,
  getTechniqueById,
} from '@/systems/abilities';
import {
  ALLOWED_FACT_PREFIXES,
  getAllRegisteredRules,
  getDuplicateRuleIds,
  getRuleById,
  type FactPredicate,
  type NarrativeEffect,
} from '@/systems/narrative';
import {
  getAllSceneSequences,
  getDuplicateSceneSequenceIds,
} from '@/systems/sceneDirector';
import {
  getAllPortalOverrides,
  getAllRoadVignettes,
  getAllSignpostBindings,
  getWorldMapNodeById,
  getWorldMapNodes,
} from '@/systems/worldMap';
import { validateWorldSpatial } from './validateWorld';

const KEY_PATTERN = /^[a-z][a-z0-9_.-]+$/i;

const errors: string[] = [];
const warnings: string[] = [];

function err(msg: string): void {
  errors.push(msg);
}

function warn(msg: string): void {
  warnings.push(msg);
}

function checkLocaleKey(key: string, context: string): void {
  if (!KEY_PATTERN.test(key) || key.includes(' ')) {
    err(`[RAW_TEXT] ${context}: "${key}" looks like raw prose instead of an i18n key.`);
    return;
  }
  if (!hasTranslationKey(key, 'en')) {
    err(`[MISSING_EN] ${context}: key "${key}" is missing in EN locales.`);
  }
  if (!hasTranslationKey(key, 'it')) {
    err(`[MISSING_IT] ${context}: key "${key}" is missing in IT locales.`);
  }
}

function checkFactPrefix(fact: string, context: string): void {
  const valid = ALLOWED_FACT_PREFIXES.some((prefix) => fact.startsWith(prefix));
  if (!valid) {
    err(
      `[BAD_FACT_PREFIX] ${context}: fact "${fact}" does not start with a known namespace (${ALLOWED_FACT_PREFIXES.join(', ')}).`,
    );
  }
}

function checkPredicates(preds: FactPredicate[] | undefined, context: string): void {
  if (!preds) return;
  for (const p of preds) {
    checkFactPrefix(p.fact, `${context} predicate`);
  }
}

const referencedFollowups = new Set<string>();

function checkEffects(effects: NarrativeEffect[] | undefined, context: string): void {
  if (!effects) return;
  for (const ef of effects) {
    switch (ef.type) {
      case 'set':
      case 'inc':
      case 'dec':
        checkFactPrefix(ef.fact, `${context} effect(${ef.type})`);
        break;
      case 'addItem':
      case 'removeItem':
        if (!ITEM_REGISTRY[ef.itemId]) {
          err(`[BROKEN_ITEM] ${context}: item "${ef.itemId}" not found in ITEM_REGISTRY.`);
        }
        break;
      case 'unlockClue':
        checkLocaleKey(`clue.${ef.clueId}.title`, `${context} unlockClue(${ef.clueId})`);
        checkLocaleKey(`clue.${ef.clueId}.text`, `${context} unlockClue(${ef.clueId})`);
        break;
      case 'startQuest':
      case 'advanceQuest': {
        const q = QUEST_REGISTRY[ef.questId];
        if (!q) {
          err(`[BROKEN_QUEST] ${context}: quest "${ef.questId}" not found in QUEST_REGISTRY.`);
        } else if (!q.stages.some((st) => st.id === ef.stageId)) {
          err(
            `[BROKEN_STAGE] ${context}: stage "${ef.stageId}" not found on quest "${ef.questId}".`,
          );
        }
        break;
      }
      case 'completeQuest':
        if (!QUEST_REGISTRY[ef.questId]) {
          err(`[BROKEN_QUEST] ${context}: quest "${ef.questId}" not found in QUEST_REGISTRY.`);
        }
        break;
      case 'adjustBond':
        if (!NPC_REGISTRY[ef.npcId]) {
          err(`[BROKEN_NPC] ${context}: NPC "${ef.npcId}" not found in NPC_REGISTRY.`);
        }
        break;
      case 'openShop':
        if (!hasRegisteredShop(ef.shopId)) {
          err(`[BROKEN_SHOP] ${context}: shop "${ef.shopId}" is not registered in SHOP_REGISTRY.`);
        }
        break;
      case 'unlockTechnique':
        if (!getTechniqueById(ef.techniqueId)) {
          err(
            `[BROKEN_TECHNIQUE] ${context}: technique "${ef.techniqueId}" is not registered in abilities registry.`,
          );
        }
        break;
      case 'rollDiceWager':
        if (!Number.isFinite(ef.stake) || ef.stake <= 0) {
          err(`[BAD_WAGER] ${context}: rollDiceWager stake must be a positive number.`);
        }
        checkLocaleKey(ef.opponentNameKey, `${context} rollDiceWager.opponentNameKey`);
        for (const [label, targetId] of [
          ['winNodeId', ef.winNodeId],
          ['tieNodeId', ef.tieNodeId],
          ['loseNodeId', ef.loseNodeId],
        ] as const) {
          if (!getRuleById(targetId)) {
            err(`[BROKEN_LINK] ${context}: rollDiceWager.${label} "${targetId}" does not exist.`);
          } else {
            referencedFollowups.add(targetId);
          }
        }
        break;
      default:
        break;
    }
  }
}

// =============================================================================
// 1. DIALOGUE RULES VALIDATION
// =============================================================================
const allRules = getAllRegisteredRules();
const dupes = getDuplicateRuleIds();
for (const d of dupes) {
  err(`[DUPLICATE_RULE] Duplicate dialogue rule id "${d}" registered.`);
}

const collisionBuckets = new Map<string, string[]>();

for (const rule of allRules) {
  const ctx = `Rule "${rule.id}" (${rule.packId ?? 'unknown'})`;

  if (!NPC_REGISTRY[rule.speaker]) {
    err(`[BROKEN_SPEAKER] ${ctx}: speaker "${rule.speaker}" not found in NPC_REGISTRY.`);
  }

  checkLocaleKey(rule.textKey, `${ctx}.textKey`);
  checkPredicates(rule.when, ctx);
  checkEffects(rule.onEnterEffects, `${ctx}.onEnterEffects`);

  if (rule.choices.length === 0) {
    err(`[EMPTY_CHOICES] ${ctx}: dialogue rule must have at least 1 choice.`);
  }
  if (rule.choices.length > 3) {
    warn(`[ANTI_BLOAT] ${ctx}: has ${rule.choices.length} choices (guideline max is 3).`);
  }

  // Detect identical speaker + priority + when collisions on entry rules
  if (!rule.isFollowupNode) {
    const sig = `${rule.speaker}|p=${rule.priority}|w=${JSON.stringify(rule.when ?? [])}`;
    const bucket = collisionBuckets.get(sig) ?? [];
    bucket.push(rule.id);
    collisionBuckets.set(sig, bucket);

    if (rule.once && rule.when?.some((p) => p.fact === `seen.${rule.id}` && p.op === 'eq' && p.value === true)) {
      err(`[UNREACHABLE_ONCE] ${ctx}: once rule requires its own seen flag to be true.`);
    }
  }

  rule.choices.forEach((choice, idx) => {
    const cCtx = `${ctx}.choices[${idx}]`;
    checkLocaleKey(choice.labelKey, `${cCtx}.labelKey`);
    checkPredicates(choice.when, cCtx);
    checkEffects(choice.effects, cCtx);
    if (choice.itemCost && !ITEM_REGISTRY[choice.itemCost.itemId]) {
      err(`[BROKEN_ITEM] ${cCtx}.itemCost: item "${choice.itemCost.itemId}" not found in ITEM_REGISTRY.`);
    }
    const wagerEffect = choice.effects?.find((ef) => ef.type === 'rollDiceWager');
    if (wagerEffect && wagerEffect.type === 'rollDiceWager' && choice.goldCost !== undefined && choice.goldCost !== wagerEffect.stake) {
      err(
        `[BAD_WAGER] ${cCtx}: goldCost (${choice.goldCost}) must match rollDiceWager.stake (${wagerEffect.stake}).`,
      );
    }

    if (choice.tag) {
      checkLocaleKey(`dlg.tag.${choice.tag}`, `${cCtx}.tag`);
    }

    // Semantic choice tag guardrails: shop/forge must never carry 'lead'
    const opensShop = choice.effects?.some((e) => e.type === 'openShop');
    const opensForge = choice.effects?.some((e) => e.type === 'openForge');
    if (opensShop && choice.tag === 'lead') {
      err(`[WRONG_TAG] ${cCtx}: opens shop but is tagged "lead" instead of "shop".`);
    }
    if (opensForge && choice.tag === 'lead') {
      err(`[WRONG_TAG] ${cCtx}: opens forge but is tagged "lead" instead of "forge".`);
    }

    if (choice.nextNodeId) {
      const target = getRuleById(choice.nextNodeId);
      if (!target) {
        err(`[BROKEN_LINK] ${cCtx}: nextNodeId "${choice.nextNodeId}" does not exist.`);
      } else {
        referencedFollowups.add(choice.nextNodeId);
      }
    }
  });
}

for (const [sig, ids] of collisionBuckets.entries()) {
  if (ids.length > 1) {
    err(`[PRIORITY_COLLISION] Identical speaker/priority/when (${sig}) across rules: ${ids.join(', ')}`);
  }
}

for (const rule of allRules) {
  if (rule.isFollowupNode && !referencedFollowups.has(rule.id)) {
    err(`[ORPHAN_FOLLOWUP] Follow-up rule "${rule.id}" is never referenced by any nextNodeId.`);
  }
}

// =============================================================================
// 2. NPCs, QUESTS & WORLD MAPS / PROPS / PUZZLES VALIDATION
// =============================================================================
for (const npc of Object.values(NPC_REGISTRY)) {
  const ctx = `NPC "${npc.id}"`;
  checkLocaleKey(`npc.${npc.id}.title`, `${ctx}.title`);
  checkLocaleKey(`npc.${npc.id}.bio`, `${ctx}.bio`);
  checkLocaleKey(`npc.${npc.id}.loc`, `${ctx}.loc`);
  npc.ambientLines.forEach((_, idx) => {
    checkLocaleKey(`npc.${npc.id}.bark.${idx}`, `${ctx}.bark[${idx}]`);
  });
  for (const bark of npc.ambientBarks ?? []) {
    const bCtx = `${ctx}.ambientBarks(${bark.id})`;
    checkLocaleKey(bark.textKey, `${bCtx}.textKey`);
    checkPredicates(bark.when, bCtx);
  }
}

for (const quest of Object.values(QUEST_REGISTRY)) {
  const ctx = `Quest "${quest.id}"`;
  checkLocaleKey(`quest.${quest.id}.title`, `${ctx}.title`);
  checkLocaleKey(`quest.${quest.id}.summary`, `${ctx}.summary`);
  checkLocaleKey(`quest.cat.${quest.category}`, `${ctx}.category`);
  for (const st of quest.stages) {
    checkLocaleKey(`quest.${quest.id}.stage.${st.id}`, `${ctx}.stage(${st.id})`);
  }
}

for (const map of Object.values(MAP_REGISTRY)) {
  const ctx = `Map "${map.id}"`;
  checkLocaleKey(`map.${map.id}.name`, `${ctx}.name`);

  for (const b of map.buildings) {
    if (b.doorPortal || b.doorExamineText) {
      checkLocaleKey(`bldg.${b.id}.name`, `${ctx}.building(${b.id}).name`);
    }
    if (b.doorPortal?.lockedText) {
      checkLocaleKey(`bldg.${b.id}.locked`, `${ctx}.building(${b.id}).locked`);
    }
    if (b.doorPortal?.closedTextKey) {
      checkLocaleKey(b.doorPortal.closedTextKey, `${ctx}.building(${b.id}).closedTextKey`);
    }
    if (b.doorExamineText) {
      checkLocaleKey(`bldg.${b.id}.examine`, `${ctx}.building(${b.id}).examine`);
    }
  }

  for (const pr of map.props) {
    if (pr.examineTitle) {
      checkLocaleKey(`prop.${pr.id}.title`, `${ctx}.prop(${pr.id}).title`);
    }
    if (pr.examineText) {
      checkLocaleKey(`prop.${pr.id}.text`, `${ctx}.prop(${pr.id}).text`);
    }
    if (pr.onExamineEffects) {
      checkEffects(pr.onExamineEffects, `${ctx}.prop(${pr.id}).onExamineEffects`);
    }
    if (pr.closedTextKey) {
      checkLocaleKey(pr.closedTextKey, `${ctx}.prop(${pr.id}).closedTextKey`);
    }
  }

  for (const ch of map.chests ?? []) {
    if (ch.examineText) {
      checkLocaleKey(`chest.${ch.id}.text`, `${ctx}.chest(${ch.id}).text`);
    }
    for (const it of ch.items ?? []) {
      if (!ITEM_REGISTRY[it.itemId]) {
        err(`[BROKEN_ITEM] ${ctx}.chest(${ch.id}): item "${it.itemId}" not found.`);
      }
    }
  }

  for (const valve of map.puzzles?.valves ?? []) {
    checkLocaleKey(`valve.${valve.id}.label`, `${ctx}.valve(${valve.id}).label`);
  }
  for (const ped of map.puzzles?.pedestals ?? []) {
    checkLocaleKey(`pedestal.${ped.id}.title`, `${ctx}.pedestal(${ped.id}).title`);
    checkLocaleKey(`pedestal.${ped.id}.text`, `${ctx}.pedestal(${ped.id}).text`);
  }
}

// =============================================================================
// 2b. SHOPS (ECONOMY CAP & NO DUPLICATE SLOTS) & DISCIPLINE TRACKS VALIDATION
// =============================================================================
const GEAR_SLOTS = new Set(['weapon', 'armor', 'headgear', 'cloak']);
const STARTER_SHOP_ALLOWLIST = new Set(['tailor']);

for (const shop of getAllRegisteredShops()) {
  const ctx = `Shop "${shop.id}" (${shop.packId})`;
  checkLocaleKey(shop.titleKey, `${ctx}.titleKey`);
  if (shop.greetingKey) {
    checkLocaleKey(shop.greetingKey, `${ctx}.greetingKey`);
  }
  const slotCounts = new Map<string, string[]>();
  let gearCount = 0;

  for (const itemId of shop.stockIds) {
    const def = ITEM_REGISTRY[itemId];
    if (!def) {
      err(`[BROKEN_SHOP_ITEM] ${ctx}: item "${itemId}" not found in ITEM_REGISTRY.`);
      continue;
    }
    if (GEAR_SLOTS.has(def.slot)) {
      gearCount += 1;
      const list = slotCounts.get(def.slot) ?? [];
      list.push(itemId);
      slotCounts.set(def.slot, list);
    }
  }

  const reportShopIssue = STARTER_SHOP_ALLOWLIST.has(shop.id) ? warn : err;
  if (gearCount > 3) {
    reportShopIssue(
      `[SHOP_GEAR_CAP] ${ctx}: stocks ${gearCount} gear pieces (anti-bloat cap is <= 3).`,
    );
  }
  for (const [slot, items] of slotCounts.entries()) {
    if (items.length > 1) {
      reportShopIssue(
        `[SHOP_DUPLICATE_SLOT] ${ctx}: stocks ${items.length} competing "${slot}" pieces (${items.join(', ')}).`,
      );
    }
  }
}

for (const dupTech of getDuplicateTechniqueIds()) {
  err(`[DUPLICATE_TECHNIQUE] Duplicate technique id "${dupTech}" registered.`);
}

for (const track of getDisciplineTracks()) {
  const tCtx = `DisciplineTrack "${track.id}" (${track.packId})`;
  if (!NPC_REGISTRY[track.mentorNpcId]) {
    err(`[BROKEN_MENTOR] ${tCtx}: mentor NPC "${track.mentorNpcId}" not found in NPC_REGISTRY.`);
  }
  checkLocaleKey(track.nameKey, `${tCtx}.nameKey`);
  checkLocaleKey(track.taglineKey, `${tCtx}.taglineKey`);
  for (const tech of track.techniques) {
    const kCtx = `${tCtx}.technique(${tech.id})`;
    checkLocaleKey(tech.nameKey, `${kCtx}.nameKey`);
    checkLocaleKey(tech.shortDescKey, `${kCtx}.shortDescKey`);
    checkFactPrefix(tech.unlockFact, `${kCtx}.unlockFact`);
    for (const note of tech.tierNotes) {
      checkLocaleKey(note.summaryKey, `${kCtx}.tierNotes[${note.tier}]`);
    }
  }
}

// =============================================================================
// 2d. WORLD MAP NODES, SIGNPOST BINDINGS, PORTAL OVERRIDES & ROAD VIGNETTES
// =============================================================================
for (const node of getWorldMapNodes()) {
  const nCtx = `WorldMapNode "${node.id}" (${node.packId})`;
  checkLocaleKey(node.nameKey, `${nCtx}.nameKey`);
  checkLocaleKey(node.subtitleKey, `${nCtx}.subtitleKey`);
  checkLocaleKey(node.regionKey, `${nCtx}.regionKey`);
  if (node.lockedHintKey) {
    checkLocaleKey(node.lockedHintKey, `${nCtx}.lockedHintKey`);
  }
  if (!node.lockedStub) {
    if (!node.targetMapId || !MAP_REGISTRY[node.targetMapId]) {
      err(`[BROKEN_MAP_NODE] ${nCtx}: targetMapId "${node.targetMapId ?? ''}" not found in MAP_REGISTRY.`);
    } else if (!node.targetSpawnId || !MAP_REGISTRY[node.targetMapId]!.spawnPoints[node.targetSpawnId]) {
      err(
        `[BROKEN_MAP_SPAWN] ${nCtx}: targetSpawnId "${node.targetSpawnId ?? ''}" not found on map "${node.targetMapId}".`,
      );
    }
  }
}

for (const binding of getAllSignpostBindings()) {
  const bCtx = `SignpostBinding "${binding.mapId}::${binding.propId}" (${binding.packId})`;
  const mapDef = MAP_REGISTRY[binding.mapId];
  if (!mapDef) {
    err(`[BROKEN_SIGNPOST_MAP] ${bCtx}: map "${binding.mapId}" not found in MAP_REGISTRY.`);
  } else if (!mapDef.props.some((p) => p.id === binding.propId)) {
    err(
      `[BROKEN_SIGNPOST_PROP] ${bCtx}: prop "${binding.propId}" not found on map "${binding.mapId}".`,
    );
  }
  if (!getWorldMapNodeById(binding.nodeId)) {
    err(`[BROKEN_SIGNPOST_NODE] ${bCtx}: node "${binding.nodeId}" is not registered in worldMap.`);
  }
}

for (const ov of getAllPortalOverrides()) {
  const oCtx = `PortalOverride "${ov.mapId}::${ov.propId}" (${ov.packId})`;
  const srcMap = MAP_REGISTRY[ov.mapId];
  if (!srcMap) {
    err(`[BROKEN_OVERRIDE_MAP] ${oCtx}: source map "${ov.mapId}" not found in MAP_REGISTRY.`);
  } else if (!srcMap.props.some((p) => p.id === ov.propId)) {
    err(
      `[BROKEN_OVERRIDE_PROP] ${oCtx}: prop "${ov.propId}" not found on map "${ov.mapId}".`,
    );
  }
  const destMap = MAP_REGISTRY[ov.targetMapId];
  if (!destMap) {
    err(`[BROKEN_OVERRIDE_TARGET] ${oCtx}: target map "${ov.targetMapId}" not found in MAP_REGISTRY.`);
  } else if (!destMap.spawnPoints[ov.targetSpawnId]) {
    err(
      `[BROKEN_OVERRIDE_SPAWN] ${oCtx}: target spawn "${ov.targetSpawnId}" not found on map "${ov.targetMapId}".`,
    );
  }
}

for (const vig of getAllRoadVignettes()) {
  const vCtx = `RoadVignette "${vig.id}" (${vig.packId})`;
  checkLocaleKey(vig.titleKey, `${vCtx}.titleKey`);
  checkLocaleKey(vig.bodyKey, `${vCtx}.bodyKey`);
  for (const ch of vig.choices) {
    const cCtx = `${vCtx}.choice(${ch.id})`;
    checkLocaleKey(ch.labelKey, `${cCtx}.labelKey`);
    if (ch.resultKey) checkLocaleKey(ch.resultKey, `${cCtx}.resultKey`);
    checkEffects(ch.effects, cCtx);
  }
}

for (const dupSeq of getDuplicateSceneSequenceIds()) {
  err(`[DUPLICATE_SCENE] Duplicate SceneDirector sequence id "${dupSeq}" registered.`);
}

for (const seq of getAllSceneSequences()) {
  const sCtx = `SceneSequence "${seq.id}" (${seq.packId ?? 'unknown'})`;
  if (seq.skipResolution.facts) {
    for (const fact of Object.keys(seq.skipResolution.facts)) {
      checkFactPrefix(fact, `${sCtx}.skipResolution`);
    }
  }
  if (seq.skipResolution.mapId) {
    const dest = MAP_REGISTRY[seq.skipResolution.mapId];
    if (!dest) {
      err(`[BROKEN_SCENE_MAP] ${sCtx}.skipResolution: map "${seq.skipResolution.mapId}" not found.`);
    } else if (seq.skipResolution.spawnId && !dest.spawnPoints[seq.skipResolution.spawnId]) {
      err(
        `[BROKEN_SCENE_SPAWN] ${sCtx}.skipResolution: spawn "${seq.skipResolution.spawnId}" not found on "${seq.skipResolution.mapId}".`,
      );
    }
  }
  seq.steps.forEach((step, idx) => {
    const stCtx = `${sCtx}.steps[${idx}]`;
    if (step.type === 'caption') {
      checkLocaleKey(step.textKey, `${stCtx}.textKey`);
    } else if (step.type === 'say') {
      if (step.speakerId && !NPC_REGISTRY[step.speakerId]) {
        err(`[BROKEN_SPEAKER] ${stCtx}: speaker "${step.speakerId}" not found in NPC_REGISTRY.`);
      }
      checkLocaleKey(step.textKey, `${stCtx}.textKey`);
      step.choices?.forEach((ch, cIdx) => {
        checkLocaleKey(ch.labelKey, `${stCtx}.choices[${cIdx}].labelKey`);
        ch.effects?.forEach((ef) => checkFactPrefix(ef.fact, `${stCtx}.choices[${cIdx}].effect`));
      });
    } else if (step.type === 'setFact') {
      checkFactPrefix(step.fact, stCtx);
    } else if (step.type === 'advanceQuest') {
      const qDef = QUEST_REGISTRY[step.questId];
      if (!qDef) {
        err(`[BROKEN_QUEST] ${stCtx}: quest "${step.questId}" not found in QUEST_REGISTRY.`);
      } else if (!qDef.stages.some((st) => st.id === step.stageId)) {
        err(
          `[BROKEN_QUEST_STAGE] ${stCtx}: stage "${step.stageId}" not found in quest "${step.questId}".`,
        );
      }
    } else if (step.type === 'awaitTrigger') {
      if (step.objectiveKey) checkLocaleKey(step.objectiveKey, `${stCtx}.objectiveKey`);
      if (step.onMapId && !MAP_REGISTRY[step.onMapId]) {
        err(`[BROKEN_SCENE_MAP] ${stCtx}: onMapId "${step.onMapId}" not found.`);
      }
      if (step.onTileRect && !MAP_REGISTRY[step.onTileRect.mapId]) {
        err(`[BROKEN_SCENE_MAP] ${stCtx}: onTileRect.mapId "${step.onTileRect.mapId}" not found.`);
      }
      if (step.onFact) checkFactPrefix(step.onFact.fact, `${stCtx}.onFact`);
    } else if (step.type === 'spawnActor') {
      if (step.mapId && !MAP_REGISTRY[step.mapId]) {
        err(`[BROKEN_SCENE_MAP] ${stCtx}: spawnActor.mapId "${step.mapId}" not found.`);
      }
    } else if (step.type === 'transitionMap') {
      const dest = MAP_REGISTRY[step.mapId];
      if (!dest) {
        err(`[BROKEN_SCENE_MAP] ${stCtx}: map "${step.mapId}" not found.`);
      } else if (!dest.spawnPoints[step.spawnId]) {
        err(`[BROKEN_SCENE_SPAWN] ${stCtx}: spawn "${step.spawnId}" not found on "${step.mapId}".`);
      }
    }
  });
}

for (const q of Object.values(QUEST_REGISTRY)) {
  const stageIds = new Set(q.stages.map((st) => st.id));
  for (const [stId, key] of Object.entries(q.stageTitles ?? {})) {
    if (!stageIds.has(stId)) {
      err(`[BROKEN_QUEST_STAGE] Quest "${q.id}".stageTitles references unknown stage "${stId}".`);
    }
    checkLocaleKey(key, `Quest "${q.id}".stageTitles["${stId}"]`);
  }
  for (const [stId, key] of Object.entries(q.stageSummaries ?? {})) {
    if (!stageIds.has(stId)) {
      err(`[BROKEN_QUEST_STAGE] Quest "${q.id}".stageSummaries references unknown stage "${stId}".`);
    }
    checkLocaleKey(key, `Quest "${q.id}".stageSummaries["${stId}"]`);
  }
}

for (const map of Object.values(MAP_REGISTRY)) {
  for (const portal of map.portals) {
    if (portal.blockedTextKey) {
      checkLocaleKey(portal.blockedTextKey, `Map "${map.id}".portal("${portal.id}").blockedTextKey`);
    }
  }
  for (const b of map.buildings) {
    if (b.doorPortal?.blockedTextKey) {
      checkLocaleKey(
        b.doorPortal.blockedTextKey,
        `Map "${map.id}".building("${b.id}").doorPortal.blockedTextKey`,
      );
    }
  }
}

// =============================================================================
// 3. GLOBAL EN <-> IT PARITY CHECK
// =============================================================================
const enKeys = getAllLocaleKeys('en');
const itKeys = getAllLocaleKeys('it');

for (const k of enKeys) {
  if (!itKeys.has(k)) {
    err(`[PARITY_MISSING_IT] Key "${k}" exists in EN but is missing in IT.`);
  }
}
for (const k of itKeys) {
  if (!enKeys.has(k)) {
    err(`[PARITY_MISSING_EN] Key "${k}" exists in IT but is missing in EN.`);
  }
}

// =============================================================================
// 4. ASCII QUOTE / ENCODING & NO DEV JARGON IN LIVE LOCALES
// =============================================================================
const BAD_QUOTE_RE = /[\u2018\u2019\u201C\u201D\uFFFD]/;
const DEV_JARGON_RE = /\b(Pass\s+[A-Z]|Lesson\s+\d+|Lezione\s+\d+|TODO|WIP|placeholder)\b/i;
const localeLookup = {
  en: new Map(getAllLocaleEntries('en')),
  it: new Map(getAllLocaleEntries('it')),
};

for (const locale of ['en', 'it'] as const) {
  for (const [key, entry] of localeLookup[locale].entries()) {
    const texts = typeof entry === 'string' ? [entry] : [entry.m, entry.f];
    const isDevOnlyKey = key.startsWith('creator.dev') || key.startsWith('toast.dev');
    for (const txt of texts) {
      if (BAD_QUOTE_RE.test(txt)) {
        err(
          `[TYPOGRAPHIC_QUOTE] Locale "${locale}" key "${key}" contains a curly quote/apostrophe or replacement char — use straight ASCII ' or ".`,
        );
      }
      if (!isDevOnlyKey) {
        const jargonMatch = txt.match(DEV_JARGON_RE);
        if (jargonMatch) {
          err(
            `[DEV_JARGON] Locale "${locale}" key "${key}" leaks dev/meta text ("${jargonMatch[0]}").`,
          );
        }
      }
    }
  }
}

// =============================================================================
// 5. NO PSYCHIC STRANGERS CHECK (entry rules using {playerName} must verify familiarity)
// =============================================================================
function hasFamiliarityPredicate(preds: FactPredicate[] | undefined): boolean {
  if (!preds || preds.length === 0) return false;
  return preds.some((p) => {
    const isNegativeUnmet = p.op === 'neq' && p.value === true;
    if (isNegativeUnmet) return false;
    return (
      /(\.met$|^saltwood\.met|known|^quest\.|^seen\.|^flag\.|^vault1\.|^shadow_cellar\.|^saltwood\.(lesson|enclave|staff|vault2)|\.trust$)/i.test(
        p.fact,
      )
    );
  });
}

function localeUsesPlayerName(key: string): boolean {
  for (const locale of ['en', 'it'] as const) {
    const entry = localeLookup[locale].get(key);
    if (!entry) continue;
    const texts = typeof entry === 'string' ? [entry] : [entry.m, entry.f];
    if (texts.some((t) => t.includes('{playerName}'))) return true;
  }
  return false;
}

for (const rule of allRules) {
  if (rule.isFollowupNode) continue;
  if (!localeUsesPlayerName(rule.textKey)) continue;
  if (hasFamiliarityPredicate(rule.when)) continue;
  const msg = `[PSYCHIC_STRANGER] Rule "${rule.id}" (${rule.packId ?? 'unknown'}) interpolates {playerName} without a met/familiarity/quest condition.`;
  if (rule.packId === 'alderbrook') {
    warn(msg);
  } else {
    err(msg);
  }
}

for (const npc of Object.values(NPC_REGISTRY)) {
  for (const bark of npc.ambientBarks ?? []) {
    if (!localeUsesPlayerName(bark.textKey)) continue;
    if (hasFamiliarityPredicate(bark.when)) continue;
    err(
      `[PSYCHIC_STRANGER] NPC "${npc.id}" ambientBark "${bark.id}" interpolates {playerName} without a familiarity condition.`,
    );
  }
}

// =============================================================================
// 5b. OFF-DUTY SERVICE GUARD ([OFF_DUTY_SERVICE] — hard fail)
//     1) Any NPC spawned inside a tavern (*_inn_int) cannot offer openForge/openShop/openTailor
//        without a non-inn core.mapId guard or strictly higher-priority inn off-duty override.
//     2) Daytime village merchants (safe-zone daytime merchants like npc_bram, npc_corin, npc_toma;
//        excluding nocturnal/underground fences like npc_brack) cannot offer services at dusk
//        without a non-dusk core.timePhase guard or strictly higher-priority dusk closed override.
// =============================================================================
const SERVICE_EFFECT_TYPES = new Set<string>(['openForge', 'openShop', 'openTailor']);

function ruleReachesService(ruleId: string, visited = new Set<string>()): boolean {
  if (visited.has(ruleId)) return false;
  visited.add(ruleId);
  const r = getRuleById(ruleId);
  if (!r) return false;
  if (r.onEnterEffects?.some((ef) => SERVICE_EFFECT_TYPES.has(ef.type))) return true;
  for (const c of r.choices) {
    if (c.effects?.some((ef) => SERVICE_EFFECT_TYPES.has(ef.type))) return true;
    if (c.nextNodeId && ruleReachesService(c.nextNodeId, visited)) return true;
    for (const ef of c.effects ?? []) {
      if (ef.type === 'rollDiceWager') {
        if (
          ruleReachesService(ef.winNodeId, visited) ||
          ruleReachesService(ef.tieNodeId, visited) ||
          ruleReachesService(ef.loseNodeId, visited)
        ) {
          return true;
        }
      }
    }
  }
  return false;
}

function guardsOutMap(preds: FactPredicate[] | undefined, mapId: string): boolean {
  if (!preds?.length) return false;
  return preds.some(
    (p) =>
      p.fact === 'core.mapId' &&
      ((p.op === 'neq' && p.value === mapId) ||
        (p.op === 'eq' && p.value !== mapId) ||
        (p.op === 'in' && Array.isArray(p.value) && !p.value.includes(mapId))),
  );
}

function guardsOutDusk(preds: FactPredicate[] | undefined): boolean {
  if (!preds?.length) return false;
  return preds.some(
    (p) =>
      p.fact === 'core.timePhase' &&
      ((p.op === 'neq' && p.value === 'dusk') ||
        (p.op === 'eq' && p.value !== 'dusk') ||
        (p.op === 'in' && Array.isArray(p.value) && !p.value.includes('dusk'))),
  );
}

const rulesBySpeaker = new Map<string, typeof allRules>();
for (const r of allRules) {
  if (r.isFollowupNode) continue;
  const list = rulesBySpeaker.get(r.speaker) ?? [];
  list.push(r);
  rulesBySpeaker.set(r.speaker, list);
}

// Check 1: Tavern interiors (*_inn_int)
for (const map of Object.values(MAP_REGISTRY)) {
  if (!map.id.endsWith('_inn_int')) continue;
  const innNpcIds = new Set(map.npcs.map((n) => n.npcId));
  for (const npcId of innNpcIds) {
    const entryRules = rulesBySpeaker.get(npcId) ?? [];
    const serviceRules = entryRules.filter(
      (r) => ruleReachesService(r.id) && !guardsOutMap(r.when, map.id),
    );
    if (serviceRules.length === 0) continue;

    const maxServicePrio = Math.max(...serviceRules.map((r) => r.priority));
    const hasInnOverride = entryRules.some(
      (r) =>
        !r.once &&
        !(r.cooldown && r.cooldown > 0) &&
        r.priority > maxServicePrio &&
        !ruleReachesService(r.id) &&
        Boolean(r.when?.length) &&
        r.when!.every((p) => p.fact === 'core.mapId' && p.op === 'eq' && p.value === map.id),
    );
    if (!hasInnOverride) {
      const ids = serviceRules.map((r) => `${r.id}(p=${r.priority})`).join(', ');
      err(
        `[OFF_DUTY_SERVICE] NPC "${npcId}" spawns inside tavern "${map.id}" with reachable service rule(s) [${ids}] and no strictly higher-priority core.mapId==="${map.id}" off-duty override.`,
      );
    }
  }
}

// Check 2: Daytime village merchants (all safe-zone daytime merchants + explicit core roster; excludes underground fences like npc_brack)
const EXPLICIT_DAYTIME_MERCHANTS = new Set(['npc_bram', 'npc_corin', 'npc_toma']);
const EXEMPT_NOCTURNAL_FENCES = new Set(['npc_brack']);
const daytimeMerchants = new Set<string>(EXPLICIT_DAYTIME_MERCHANTS);

for (const map of Object.values(MAP_REGISTRY)) {
  const isDaytimeSafeZone =
    Boolean(map.isSafeZone) &&
    !map.id.endsWith('_inn_int') &&
    map.lightingPreset !== 'coastal_night' &&
    map.lightingPreset !== 'cellar_undercroft';
  if (!isDaytimeSafeZone) continue;
  for (const sp of map.npcs) {
    if (EXEMPT_NOCTURNAL_FENCES.has(sp.npcId)) continue;
    const entryRules = rulesBySpeaker.get(sp.npcId) ?? [];
    if (entryRules.some((r) => ruleReachesService(r.id))) {
      daytimeMerchants.add(sp.npcId);
    }
  }
}

for (const npcId of daytimeMerchants) {
  if (EXEMPT_NOCTURNAL_FENCES.has(npcId)) continue;
  const entryRules = rulesBySpeaker.get(npcId) ?? [];
  const serviceRules = entryRules.filter(
    (r) => ruleReachesService(r.id) && !guardsOutDusk(r.when),
  );
  if (serviceRules.length === 0) continue;

  const maxServicePrio = Math.max(...serviceRules.map((r) => r.priority));
  const hasDuskOverride = entryRules.some(
    (r) =>
      !r.once &&
      !(r.cooldown && r.cooldown > 0) &&
      r.priority > maxServicePrio &&
      !ruleReachesService(r.id) &&
      Boolean(r.when?.length) &&
      r.when!.every(
        (p) =>
          p.fact === 'core.timePhase' &&
          ((p.op === 'eq' && p.value === 'dusk') ||
            (p.op === 'in' && Array.isArray(p.value) && p.value.includes('dusk'))),
      ),
  );
  if (!hasDuskOverride) {
    const ids = serviceRules.map((r) => `${r.id}(p=${r.priority})`).join(', ');
    err(
      `[OFF_DUTY_SERVICE] Daytime village merchant "${npcId}" has reachable service rule(s) [${ids}] during dusk without a strictly higher-priority core.timePhase==="dusk" closed override.`,
    );
  }
}

// =============================================================================
// 6. SPATIAL MAP SANITY CHECK (bounds, impassable tiles, prop/lintel clips, portals)
// =============================================================================
const spatial = validateWorldSpatial(MAP_REGISTRY);
for (const w of spatial.warnings) warn(w);
for (const e of spatial.errors) err(e);

// =============================================================================
// REPORT
// =============================================================================
const packIds = Object.keys(PACK_REGISTRY);
console.log('============================================================');
console.log('Oath & Vault — Narrative & i18n Validator');
console.log('============================================================');
console.log(`Packs scanned:    ${packIds.length} (${packIds.join(', ')})`);
console.log(`Dialogue rules:   ${allRules.length}`);
console.log(`NPCs / Quests:    ${Object.keys(NPC_REGISTRY).length} NPCs · ${Object.keys(QUEST_REGISTRY).length} Quests`);
console.log(`Maps scanned:     ${Object.keys(MAP_REGISTRY).length}`);
console.log(`Locale keys:      ${enKeys.size} EN / ${itKeys.size} IT`);
console.log(`Warnings:         ${warnings.length}`);
console.log(`Errors:           ${errors.length}`);

if (warnings.length > 0) {
  console.log('\nWarnings:');
  for (const w of warnings) console.log(`  ! ${w}`);
}

if (errors.length > 0) {
  console.error('\nErrors:');
  for (const e of errors) console.error(`  ✗ ${e}`);
  process.exit(1);
}

console.log('\n✓ Narrative rules, references, and EN/IT locale parity passed with 0 errors.');
