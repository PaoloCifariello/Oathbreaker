# Adding Content & "Personal DLC" Guide

**Oath & Vault** is built so adding a new **DLC pack** (region, dungeon, buyable cottage, life-sim hobby like fishing/cooking/foraging/farming/camping, companion, questline, or gear set) requires **zero cross-feature spaghetti**—author a self-contained data module and register it through `src/data/registries.ts`.

---

## 1. Core Content Guardrails (Apply to Every Addition)

- **Self-contained packs:** Put all scenario content (regions, dungeons, towns, hobbies) vertically under `src/data/packs/<packId>/` and wire them through `REGISTERED_PACKS` in `src/data/registries.ts`. Adding or disabling a pack must **never** require editing unrelated packs.
- **Pure declarative `.ts` data files:** Export plain typed `const` objects/arrays for locales (`satisfies LocaleSlice`), dialogue rules (`DialogueRule[]`), maps, NPCs, quests, and enemies—zero `if/else` branching, zero Phaser/store imports, straight ASCII `'` / `"` quotes only. Call `registerLocaleSlice(...)` and `registerDialogueRules(...)` inside the pack's `index.ts`.
- **Save-safe by default:** Any new persistent state belongs in `packs[packId]` with a `defaultSaveState()` hydrator so existing saves load seamlessly with characters, gear, gold, homes, and quest progress intact.
- **No chores or spam:** Hobbies, homes, and side quests are opt-in and tactile—no forced deadlines, no punishing daily decay meters, no cluttered map-icon spam.
- **Anti-bloat prose:** Keep dialogue boxes to **~18–25 words max** and **2–3 choices max**. Deliver clues visually/environmentally (props, tracks, braziers, levers) rather than notebook essays.
- **No unprovoked human aggro on public roads:** Humans on open routes must warn, extort, or challenge before fighting (giving pay/bluff/avoid/fight agency via `hostileWhenFact` + `triggers`); reserve instant aggro on sight for monsters, constructs, and restricted trespass zones.
- **No psychic strangers:** Never interpolate `{playerName}` or grant instant confidant trust from an NPC who has not met or verified the player yet; gate familiarity behind a pack-scoped intro fact (`met<Npc>`).
- **Puzzles first, scarce combat:** Favor spatial exploration and Fire/Frost/Shadow rune puzzles. Enemies placed on maps are visible, fast (~30–60s), and **non-respawning by default** (tracked via `defeatedSpawns`) unless tied to an explicit repeatable activity.
- **Pixel-art & `.png` + `.json` asset pipeline:** Never hardcode new character, NPC, enemy, boss, or weapon pixel matrices inside runtime `src/`. Author or bake them into `public/assets/packs/<packId>/{sheets,manifests}/` (using the fixed Key-Color table in [docs/SPRITE_SYSTEM.md](SPRITE_SYSTEM.md) for customizable/dyeable layers, or `"source": "external"` for hand-drawn/AI-polished sheets), register them via `registerAssetPack(...)` in your pack's `index.ts`, and run `npm run validate:assets`. Keep lights/halos stepped and pixel-aligned (no smooth blurred vector glows).

---

## 2. Adding a New Side Quest

1. Create or edit a quest file in `src/data/quests/` or inside your pack (`src/data/packs/<packId>/quests.ts`).
2. Define a `QuestDefinition` with **short, single-line stage objectives** (so the HUD tracker stays crisp and tuckable):
   ```ts
   export const lostLocketQuest: QuestDefinition = {
     id: 'sq_lost_locket',
     title: 'The Tarnished Locket',
     category: 'side', // 'main' | 'side' | 'companion' | 'contract'
     region: 'Alderbrook',
     summary: 'Old Marta’s locket vanished near the eastern footbridge.',
     stages: [
       { id: 'search_bridge', text: 'Check the wet stones beneath Alderbrook Bridge.' },
       { id: 'confront_thief', text: 'Decide whether to return Marta’s locket.' },
     ],
   };
   ```
3. Register it in `src/data/registries.ts` under `QUEST_REGISTRY`.
4. Trigger quest updates from dialogue or interactable props using `effects` (`startQuest`, `advanceQuest`, `completeQuest`, `setFlag`).

---

## 3. Adding a New NPC (or Recurring Companion)

1. Define an `NpcDefinition` in `src/data/npcs/` or your pack:
   ```ts
   export const newNpc: NpcDefinition = {
     id: 'npc_brennan',
     name: 'Brennan',
     title: 'Relic Appraiser',
     role: 'merchant', // 'villager' | 'companion' | 'merchant' | 'romance' | 'guard'
     appearance: {
       ancestry: 'dwarf',
       skinIndex: 1,
       hairStyle: 'braided',
       hairColorIndex: 2,
       eyeColorIndex: 2,
       outfitColorIndex: 2,
       cloakColorIndex: 1,
       accessory: 'none',
       weapon: 'hammer',
     },
     behavior: 'idle', // 'idle' | 'smith' | 'bard' | 'patrol' | 'watch' | 'cat'
     defaultDialogueId: 'dlg_brennan',
     ambientLines: [
       'Vault-steel holds an edge like nothing forged since the war.',
       'Mind the dust—some relics bite back.',
     ],
   };
   ```
2. Register in `NPC_REGISTRY` (`src/data/registries.ts`).
3. Place spawn entries inside a map's `npcs` array (optionally gated by `condition` flags so recurring companions appear organically at the right story beats).

---

## 4. Adding Declarative Dialogue Rules (Fact Blackboard + i18n)

Never write prose strings or nested `if/else` branching inside NPC dialogue code. Every pack plugs in declarative rules via `registerDialogueRules(packId, rules)` and localized strings via `registerLocaleSlice(packId, { en, it })`:

```ts
// Example: plugging a side quest or future `dlc-hearts-and-flings` beat into an existing NPC
registerDialogueRules('my-pack-id', [{
  id: 'mirella_dusk_toast', speaker: 'npc_mirella', priority: 60, once: true,
  when: [
    { fact: 'core.timePhase', op: 'eq', value: 'dusk' },
    { fact: 'npc.npc_mirella.trust', op: 'gte', value: 2 },
  ],
  textKey: 'dlg.mirella.dusk_toast',
  choices: [
    { labelKey: 'dlg.mirella.dusk_toast.c0', tag: 'flirt', nextNodeId: null,
      effects: [{ type: 'adjustBond', npcId: 'npc_mirella', delta: 1 }, { type: 'set', fact: 'flag.mirella_toast_done', value: true }] },
    { labelKey: 'dlg.mirella.dusk_toast.c1', tag: 'leave', nextNodeId: null },
  ],
}]);
```

- **Priority ladder:** `90+` pack epilogues > `70–85` quest stages > `50–60` live `player.equipTags` / romance beats > `30–40` first-meet intros (`once: true`) > `10–25` context-aware return barks.
- **Semantic choice tags:** Always tag merchant shops with `'shop'`, blacksmith forging with `'forge'`, exits with `'leave'`, and story clues/objectives with `'lead'` (never tag a shop button `'lead'`).
- **Gender agreement (`en` + `it`):** Use `{ m: '...', f: '...' }` entries in `registerLocaleSlice` for player-directed greetings/adjectives (e.g., `Benvenuto`/`Benvenuta`).
- **Raw Registry-ID Key Convention:** Fact and locale keys always embed the exact literal entity ID without stripping prefixes—e.g. `npc.<npcId>.met` (`npc.npc_corin.met`), `npc.<npcId>.title` (`npc.npc_sera.title`), `quest.<questId>.title`, `clue.<clueId>.title`, `pedestal.<pedestalId>.title`. Keeping raw IDs uniform avoids fragile prefix-stripping logic and stays migration-free as new packs add arbitrary IDs.
- **Straight ASCII Quotes & Parity:** Use straight ASCII `'` and `"` (never curly `’` / `“` / `”`) so monospace and pixel fonts never render missing-glyph boxes. Simple string IDs across packs are fine as long as `npm run validate:narrative` passes with 0 errors.
- **Validate before committing:** Run `npm run validate:narrative` to verify rule IDs, `nextNodeId` links, fact prefixes, quest/item/clue references, straight ASCII quotes, and strict EN/IT parity.

---

## 5. Adding a Region, Interior, House, or Dungeon Map

1. Create a `MapDefinition` in `src/data/maps/` or `src/data/packs/<packId>/map.ts`:
   - `width`, `height` (in `16×16` tiles), `lightingPreset`, `spawnPoints`, and `ground` (`GroundTileType[][]`).
   - `buildings`, `props` (supports `examineText`, `openModal`, `onExamineFlag`, `onExamineEffects`, and stepped pixel-aligned `lightRadius`), `chests`, `puzzles` (`MapPuzzleConfig` for Fire braziers, Frost freeze-gates, water-level sluices, Shadow Echo pressure plates, and Rune pedestals), `wildlife`, `npcs`, optional scarce `enemies`, and `portals`.
2. Register the pack in `REGISTERED_PACKS` (`PACK_REGISTRY`) inside `src/data/registries.ts` (merges `maps`, `npcs`, `dialogues`, `quests`, `enemies`, and `items` automatically, and hydrates `defaultSaveState()` on load).
3. Connect it to an existing map via a declarative `PortalDef` (`{ targetMapId, targetSpawnId }`).

---

## 6. Adding Items, Outfits, Dyes & Scarce Enemies

### Gear Economy & Anti-Bloat Guardrails
- **Max 2–3 unique regional gear pieces per regular village shop** (plus dyes, consumables, and crafting materials)—never dump duplicate full armories in every town.
- **Target ~20–30 distinct weapon/armor silhouettes across the whole game.** Scale power vertically via Bram's forge upgrades (`+1..+5`), elemental Runes, and boss/Vault relics rather than endless `+1` vendor clones.
- **Earned classless playstyles:** Keep character creation strictly classless (zero class locks), and gate first access to specialized weapon archetypes (*Bow*, *Focus Staff*, *Dual Daggers / Shinobi*, *Heavy Warrior*, *Monster-Hunter*) behind discovering mentors, factions, or ruins across Aurelia. Tag every item with optional `availability` (`'starter' | 'shadow_mentor' | 'ranger_mentor' | 'arcane_mentor' | 'warrior_mentor' | 'hunter_mentor' | 'region2' | 'region3' | 'vault_reward'`), `unlockTag`, and `regionTier` (`1 | 2 | 3`) so existing saves stay 100% compatible while shops stay lean.
- **4-Stat Ceiling + Weapon-Native Burst Rule:**
  - Character and armor/headgear/cloak gear scales on **4 visible stats only**: **`ATK`**, **`DEF`**, **`RUNE`**, and signed **`STEALTH`** (positive = quieter/harder to spot, negative = heavy noisy steel). **Never add a general `CRIT` stat to armor or cloaks.**
  - **Burst/crit characteristics belong natively on weapons** so weapon choice changes how you fight rather than chasing spreadsheet crit% on hats:
    - *Daggers / Tanto* -> backstab & ambush burst
    - *Longswords* -> riposte counter burst
    - *Greatswords* -> heavy posture break
    - *Bows* -> charged-shot burst
    - *Staves* -> Rune power & reach
- **Gear Archetype Trade-Off Rule (Zero Strictly-Better Sets):** Every specialized archetype trades real weaknesses for its strengths (surfaced as plain-language `Traits` pills only when non-neutral):
  - **Shadow / Shinobi:** High ambush & stealth margin, quieter steps (`noiseMult < 1`), **low `DEF`**, and weaker frontal guard-break/brawl.
  - **Heavy Warrior:** High `DEF` & frontal guard-crush, **louder footsteps (`noiseMult > 1`) and worse stealth (`stealthBonus < 0`)**.
  - **Ranger / Bow** *(deferred to Region 3 pack)*: Mobility + ranged/outer-cone edge, **moderate-low `DEF`**.
  - **Arcane / Runesmith** *(deferred to Region 2 pack)*: Rune reach & elemental control, **fragile at melee range**.
- **Dev Wardrobe Preview:** During local testing, use `window.__OATH_DEBUG__.toggleDebugShopAll()` (opens all silhouettes at Corin's mirror) or `window.__OATH_DEBUG__.unlockAllGear()` (adds all gear + 500g to your satchel) without touching live shop stock.

### Discipline Tracks & Mentor Progression (No Skill Vending Machines)
- **Never chain unlocks in a single conversation:** Mentors must never unlock multiple techniques back-to-back inside one dialogue tree, and dialogue choices must never use meta labels like `(Lesson 1)` / `(Lezione 2)`—always use grounded in-world phrasing.
- **Standard 4-step mentor cadence:** Gate each track tier behind a short, tactile in-world proof (zero grind):
  1. **Entry Aptitude Proof** (e.g., lighting a courtyard brazier with Fire Rune `Q`, sneaking past a lantern)
  2. **Live Practice Drill** (e.g., landing `3/3` Focus Pulse hits on a courtyard target dummy with the mentor's weapon)
  3. **Field / Reagent Proof** (e.g., bringing `2x Raw Runeshard` via `itemCost` from ruins or Vault chests)
  4. **Vault / Boss Capstone** (e.g., clearing a Vault reveal or master trial)

### Implementation Steps
1. **Items & Gear:** Add an `ItemDefinition` in `src/data/items.ts` (or register via your pack) with `availability`, `unlockTag`, and `regionTier`. Weapons set `visualWeapon`, `animStyle` (`'longsword' | 'daggers_dual' | 'greatsword' | 'staff' | 'bow'`), and a `bladeProfile` (`length`, `width`, `tip`, `guard`, `primaryHex`, `edgeHex`, `highlightHex`, `guardHex`) so the decoupled `PlayerWeaponRig` & pixel smear arcs render a distinct silhouette and swing cadence automatically (scaling across `abilityVfxTier: 1 | 2 | 3`). Armor/headgear/cloaks set `visualOutfitColorIndex`, `visualOutfitStyle`, `visualPauldrons`, `visualAccessory`, `visualCloakColorIndex`, or `visualCloakStyle`.
2. **Scarce Intentional Enemies & Duel Archetypes:** Add an `EnemyDefinition` in `src/data/enemies.ts` (or pack `enemies.ts`) with `archetype` (`'flanker' | 'shielded' | 'charger'`), `maxPosture`, optional `hasFrontalGuard: true`, and `weakElement`. Guarded foes render a compact shield badge + posture pips and block frontal light hits until cracked by Fire Rune (`Q`), Shadow flank-step (`Q`), Perfect Dodge Riposte (`Space` → `F`), Greatsword/3rd-hit finisher, or Frost **Shatter**; all telegraphs project crisp pixel-aligned ground strike zones. Enemies remain visible on the map and **do not respawn** once recorded in `defeatedSpawns`.

---

## 7. DLC Pack Spec Template

See [docs/ROADMAP.md](ROADMAP.md) for the **Parked Future DLC Backlog** (never implement parked DLCs unless explicitly asked). Whenever a new "Personal DLC" (region, dungeon, house, life-sim hobby, companion arc, or side questline) is requested, fill out this concise spec **before writing code**:

```markdown
### DLC Pack Spec: <Pack Name>

- **Pack ID:** `<snake_case_pack_id>` (lives in `src/data/packs/<pack_id>/`)
- **Player Fantasy & Opt-In Loop:** 1–2 sentences on why it's fun, tactile, and chore-free (no deadlines / decay meters / icon spam).
- **Map / Portal Hook:** Which existing map(s) connect to it (or which existing map gains a new interactable/NPC) via `{ targetMapId, targetSpawnId }` or declarative spawn hook.
- **Data Registries Touched:** Exact registries updated (`MAP_REGISTRY`, `NPC_REGISTRY`, `registerDialogueRules`, `registerLocaleSlice`, `registerAssetPack`, `QUEST_REGISTRY`, `ENEMY_REGISTRY`, `ITEM_REGISTRY`, `PACK_REGISTRY`).
- **Save-State Slice & Migration Defaults:**
  - Namespace: `packs.<pack_id>`
  - Default hydrated state shape (guarantees older saves load cleanly with zero data loss):
    `{ ... }`
- **Interactables, Spatial Puzzles & Activities:**
  - Props / Rune puzzles (`Fire` / `Frost` / `Shadow`) / visual environmental clues / scarce non-respawning encounters (if any).
  - Dialogue budget check: ≤ 25 words/box, ≤ 3 choices/prompt.
  - Pixel craft check: `32×40` sprites, stepped pixel-aligned lighting (no smooth blurred glows).
- **Quick Manual Test Steps (2-Minute Playtest):**
  1. Load an **existing save** and confirm character, gold, gear, and quests hydrate cleanly with no errors.
  2. Walk to the pack hook / portal and trigger the core interactable or puzzle.
  3. Save mid-activity (<2s), reload the page, and confirm pack progress persists cleanly.
```
