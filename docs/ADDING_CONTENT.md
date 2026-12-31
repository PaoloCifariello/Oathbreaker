# Adding Content Guide

**Oath & Vault** is designed so adding a new quest, NPC, dialogue, item, or entire dungeon requires **zero engine changes**—just add a typed data module and register it.

---

## 1. Adding a New Side Quest

1. Create or edit a quest file in `src/data/quests/` (e.g., `src/data/quests/region1Quests.ts`).
2. Define a `QuestDefinition`:
   ```ts
   export const lostLocketQuest: QuestDefinition = {
     id: 'sq_lost_locket',
     title: 'The Tarnished Locket',
     category: 'side', // 'main' | 'side' | 'companion' | 'contract'
     region: 'Alderbrook',
     summary: 'Old Marta claims a river-sprite stole her wedding locket near the stone bridge.',
     stages: [
       { id: 'search_bridge', text: 'Inspect the mossy stones beneath Alderbrook Bridge.' },
       { id: 'confront_thief', text: 'Decide whether to return the locket or keep the secret you found inside.' },
     ],
   };
   ```
3. Register it in `src/data/registries.ts` under `QUEST_REGISTRY`.
4. Trigger quest start / stage updates from any dialogue node using `effects`:
   ```ts
   effects: [
     { type: 'startQuest', questId: 'sq_lost_locket', stageId: 'search_bridge' },
     { type: 'setFlag', flag: 'met_marta', value: true },
   ]
   ```

---

## 2. Adding a New NPC (or Recurring Companion)

1. Add an `NpcDefinition` in `src/data/npcs/` (e.g., `src/data/npcs/alderbrookNpcs.ts`):
   ```ts
   export const newNpc: NpcDefinition = {
     id: 'npc_brennan',
     name: 'Brennan',
     title: 'Relic Appraiser',
     role: 'merchant', // 'villager' | 'companion' | 'merchant' | 'romance'
     appearance: {
       ancestry: 'dwarf',
       skinIndex: 1,
       hairStyle: 'braided',
       hairColorIndex: 2,
       eyeColorIndex: 1,
       outfitColorIndex: 4,
       cloakColorIndex: 1,
       accessory: 'none',
       weapon: 'hammer',
     },
     behavior: 'idle', // 'idle' | 'smith' | 'bard' | 'patrol' | 'cat'
     defaultDialogueId: 'dlg_brennan',
     ambientLines: [
       'Vault-steel holds an edge like nothing forged since the war.',
       'Mind the dust—some relics bite back.',
     ],
   };
   ```
2. Register the NPC in `src/data/registries.ts` (`NPC_REGISTRY`).
3. Place a spawn entry for `npc_brennan` inside any map file's `npcs` array (`src/data/maps/*.ts`), optionally with `condition` flags so recurring companions only appear in a town at the right point in the story!

---

## 3. Adding a Branching Dialogue

1. Add a `DialogueScript` in `src/data/dialogues/`.
2. Each node supports:
   - `speakerName`, `speakerTitle`, `portraitAppearance` (automatically renders a live 32×32 pixel portrait!).
   - `text` (supports `{playerName}` and `{ancestry}` interpolation).
   - `choices`: each choice can specify:
     - `condition` (`hasFlag`, `notFlag`, `ancestryIs`, `questStage`, `affinityAtLeast`)
     - `tag` (`'flirt' | 'insight' | 'oath' | 'blunt' | 'quest'`) — rendered as a crisp subtle RPG tone badge!
     - `effects` (`setFlag`, `startQuest`, `advanceQuest`, `completeQuest`, `changeAffinity`, `addGold`, `addClue`)
     - `nextNodeId` (`null` closes dialogue).
3. Register in `DIALOGUE_REGISTRY` (`src/data/registries.ts`).

---

## 4. Adding a New Region, Interior, or Dungeon Map

1. Create a new `MapDefinition` file in `src/data/maps/` (e.g., `src/data/maps/sunkenCistern.ts`).
2. Define:
   - `width`, `height` (in 16×16 tiles)
   - `lightingPreset` (`'golden_hour' | 'daylight' | 'dusk' | 'cave_torchlit' | 'interior_warm'`)
   - `groundGrid` / `detailGrid` / `waterGrid` (or build cleanly with the provided map painter helpers in `src/data/maps/mapBuilder.ts`)
   - `buildings` (procedural cottages, smithies, inns, ruins with auto-colliders, overhanging roofs, lit windows, and chimney smoke emitters!)
   - `props` (trees, lanterns, signs, barrels, chests, flowers, forge anvils, interactive examine points)
   - `wildlife` (perched birds that scatter when approached, drifting butterflies, pettable cats)
   - `npcs` and `portals` (connections to other maps)
3. Register in `MAP_REGISTRY` (`src/data/registries.ts`).
4. Link to it from another map via a `PortalDefinition`.

---

## 5. Adding Weapons, Armor, Outfits, Dyes & Enemies

1. **Items & Gear:** Add an `ItemDefinition` in `src/data/items.ts`. Weapons can set `visualWeapon` (`sword`, `dagger`, `staff`, `bow`, `hammer`), `skillName`, and `attackBonus`; armor/headgear/cloaks set `visualOutfitColorIndex`, `visualPauldrons`, `visualAccessory`, or `visualCloakColorIndex`. To stock an item at **Corin’s Outfitter**, add its ID to `TAILOR_SHOP_STOCK`.
2. **Roaming Enemies:** Add an `EnemyDefinition` in `src/data/enemies.ts` (automatically registered in `ENEMY_REGISTRY`), then drop spawn entries into any map’s `enemies` array (`src/data/maps/*.ts`) — `CombatSystem` spawns, patrols, and runs seamless on-map timed-hit battles automatically!
