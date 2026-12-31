# Architecture Guide

This document explains how **Oath & Vault** is structured so any contributor or AI agent can navigate directly to the right boundary without scanning the entire repository.

---

## 1. Core Engine vs. Pluggable "Personal DLC" Architecture

**Oath & Vault** is designed to grow iteratively through self-contained **"Personal DLC" packs** (regions, dungeons, buyable houses, companions, questlines, or life-sim hobbies such as fishing, cooking, foraging, farming, and camping) without accumulating cross-feature spaghetti.

### Core Engine Layer (Stable, Content-Agnostic)
The engine owns **only reusable mechanics** and never hardcodes region IDs, NPC IDs, hobby IDs, or quest names:
- **Time / Weather & Lighting** (`LightingSystem.ts`, `AmbianceSystem.ts`)
- **Player Movement & Sprites** (`WorldScene.ts`, `characterCompositor.ts`)
- **Map Transitions & Portals** (`WorldScene.ts`)
- **Interaction & Spatial Puzzles** (`WorldScene.ts`, `PuzzleSystem.ts`)
- **Inventory, Visible Gear, Dyes & Forging** (`gameStore.ts`, `InventoryModal.tsx`, `TailorModal.tsx`, `ForgeModal.tsx`)
- **Real-Time Action Combat & Direct Rune Casting** (`ActionCombatSystem.ts`, `HudOverlay.tsx`)
- **Procedural Web Audio / SFX** (`AudioSystem.ts`)
- **Modular Multi-Language (`i18n`) Layer** (`src/i18n/`, `registerLocaleSlice()`, gender-agreement `{m|f}` + EN/IT dictionaries, dev warnings on missing keys)
- **Pack-Scoped PNG/JSON Asset & Palette-Swap Pipeline** (`src/systems/assets/`, `public/assets/packs/{core,alderbrook,region1Vault1,shadowCellarShinobi}/`, offline baker `scripts/assets/`)
- **Reusable Discipline Ability Spine & Vendor Registry** (`src/systems/abilities/` `registerDisciplineTrack()`, `src/data/shops.ts` `registerShop()`)
- **Fact Blackboard & Rule-Scored Dialogue Engine** (`src/systems/narrative/`, `registerDialogueRules()`, live derived `player.equipTags` & `ability.*`, composable `NarrativeEffect`s, `window.__OATH_DEBUG__`)
- **Save / Load & Hydration** (`gameStore.ts`, `schemaVersion: 6`, automatic legacy migration into `facts` blackboard & ability defaults)
- **UI Shell** (`HudOverlay.tsx`, `DialogueOverlay.tsx`, `JournalModal.tsx` People Directory, `VisualShopModal.tsx`)

### Content & Expansion Packs Layer (Pluggable)
- **Shared core data** (`palettes.ts`, `ancestries.ts`, `items.ts`, and `registries.ts`) lives at the root of `src/data/`.
- **All scenario content—including Alderbrook—lives vertically under `src/data/packs/<packId>/`** (`alderbrook/`, `region1Vault1/`, and future packs). Each pack owns its own maps, NPCs, enemies, quests, split dialogue rule files, plain-object `locales.ts`, and default save slice, wiring into the engine solely via its `index.ts` and `REGISTERED_PACKS` in **`src/data/registries.ts`**.
- **Declarative TypeScript data rule:** Dialogue rules and locale dictionaries stay in **purely declarative, typed `.ts` data files** exporting plain `const` objects/arrays (straight ASCII `'` / `"` quotes, no embedded `if/else` logic, no Phaser or store imports). Pack `index.ts` files handle `registerLocaleSlice(...)` and `registerDialogueRules(...)`. Simple string IDs across packs are validated at build time by `npm run validate:narrative`.
- **Isolation rule:** Adding, editing, or disabling a pack must **never** require editing unrelated packs. Cross-pack connections happen only through declarative data hooks (e.g., a portal targeting a `mapId` + `spawnId`, a shared fact/item ID, or a central registry entry).

---

## 2. Directory Structure

```text
src/
  types/                 # Pure domain interfaces (character, world, dialogue, quest, item, pack contracts)
  data/                  # Shared core data + vertical scenario/DLC packs
    palettes.ts          # Cohesive curated warm fantasy color ramps (skin, hair, outfits, stone, foliage)
    ancestries.ts        # Shared visual sprite anatomies & skin ramps (used by CharacterCreator & characterCompositor)
    items.ts             # Shared core weapons, armor, headgear, cloaks, consumables, materials & runes
    registries.ts        # Central typed lookup tables merging REGISTERED_PACKS + shared core items
    packs/               # Self-contained vertical scenario packs (including base Alderbrook)
      alderbrook/        # Base Region I pack: index.ts, locales.ts, npcs.ts, quests.ts, enemies.ts, maps/, dialogues/
      region1Vault1/     # Expansion pack: index.ts, locales.ts, dialogueRules.ts, enemies.ts, items.ts, maps.ts
  systems/
    assets/              # Pack-scoped PNG/JSON asset loader, preload barrier, indexed RGBA palette-key swapper & cache
    narrative/           # Scoped Fact Blackboard, predicate evaluator, rule-scored dialogue selector & effect runner
  i18n/                  # Modular EN/IT localization engine (registerLocaleSlice, gender agreement, fallback, dev warnings)
  store/
    gameStore.ts         # Zustand state: player, bodyFrame, locale, pins, gear/dyes, runes, facts blackboard, quests, pack slices, v5 saves
  game/
    events.ts            # Typed event bus (appearance, travel, time, direct rune casts & shadow echo)
    art/
      pixelCanvas.ts     # Low-level crisp pixel drawing helpers (shading, outlines, palettes)
      characterCompositor.ts  # Runtime 32x40 PNG + indexed palette-key compositor (Phaser + React previews)
      weaponRenderer.ts       # Manifest-driven 40x40 weapon rig + 60x60 slash-smear PNG palette swapper
      tilesetBuilder.ts  # Hand-crafted 16x16 terrain tiles, roofs, walls, animated water, windows
      propBuilder.ts     # Hand-crafted props (trees, forge, fountain, chests, puzzle & Vault props, FX)
    systems/
      AmbianceSystem.ts  # Footstep dust, rustling grass, startling birds, butterflies, smoke, sparks
      LightingSystem.ts  # Time-of-day tint + pixel-aligned stepped light halos/masks
      NpcSystem.ts       # Y-sorted NPCs, idle micro-behaviors, head-turning, ambient chatter
      ActionCombatSystem.ts # Minish Cap-style real-time melee/ranged combat, dodge-roll & Fire/Frost/Shadow casts
      PuzzleSystem.ts    # Reusable Fire braziers, Frost freeze-gates, water-level sluices, Shadow plates & pedestals
      AudioSystem.ts     # Procedural Web Audio synthesizer (surface footsteps, doors, combat, runes, puzzles, mute)
    scenes/
      BootScene.ts       # Generates core tileset/prop atlases once and boots into WorldScene
      WorldScene.ts      # Data-driven map loader, seamless portals/interiors, chests, movement & systems
    PhaserGame.tsx       # React wrapper that mounts/destroys Phaser cleanly
  ui/
    CharacterCreator.tsx # Single-row identity creator (Name, Male/Female, 5 visual hair thumbnails, 4/5/6/4 swatches, EN/IT)
    HudOverlay.tsx       # Minimal HP/location plaque, tuckable 1-line objective, action/rune strip, Boss HP, settings/EN-IT popover
    DialogueOverlay.tsx  # Punchy EN/IT gender- & look-reactive dialogue box with pixel portrait & 2–3 choices max
    InventoryModal.tsx   # Gear & Satchel with live paper-doll preview and visible equipment swapping
    VisualShopModal.tsx  # Reusable visual try-on shop shell (live Front/Side/Back + Idle/Drawn mirror, real pixel icons, stat deltas)
    TailorModal.tsx      # Corin's Outfitter & Dye Vat (thin data-driven wrapper over VisualShopModal)
    ForgeModal.tsx       # Bram's Hearth & Anvil (+1 to +5 visual reforging & Fire/Frost/Shadow runes)
    JournalModal.tsx     # Quests, visual clues, and scalable People Directory (filters, region, focus-safe search, pins, detail card)
    styles.css           # Warm parchment & iron pixel-fantasy styling
```

---

## 3. Data Flow & Communication Boundaries

```text
[src/data/* & packs/*] ──(registries.ts)──> [Phaser WorldScene & Core Systems]
                                                    │  ▲
                                       read/write   │  │  subscribe (appearance, map, pause)
                                                    ▼  │
                                            [Zustand gameStore]
                                                    │  ▲
                                       render UI    │  │  dispatch choices, save/load, modals
                                                    ▼  │
                                            [React UI Overlays]
```

### Rules of Thumb
- **Input locking & 2-second pause/save:** Whenever any React modal (`dialogue`, `journal`, `inventory`, `tailor`, `forge`, pause menu) is open, `gameStore.isWorldInputLocked()` returns `true` and `WorldScene` pauses player movement while keeping ambient world life running. Players must be able to **pause or save anywhere in ~2 seconds** (supporting short play sessions cleanly).
- **Sprites on demand:** Calling `ensureCharacterSheet(scene, appearance)` generates and caches a `32×40` spritesheet keyed by a deterministic appearance + gear hash. Equipping, dyeing, upgrading, or socketing runes swaps the texture live.
- **Map transitions:** Portals specify `{ targetMapId, targetSpawnId }`. Changing maps swaps data inside `WorldScene`—no per-region scene boilerplate.

---

## 4. Fact Blackboard & Rule-Scored Dialogue Contract

All NPC conversations and reactive world beats run through `src/systems/narrative/` instead of monolithic hardcoded dialogue maps:

- **Scoped Fact Blackboard (`state.facts` + live derived facts):**
  - Persisted namespaced keys: `seen.<ruleId>`, `flag.<name>`, `npc.<id>.met`, `npc.<id>.trust`, and pack-scoped keys (e.g., `vault1.waterLevel`, `vault1.twistWitnessed`).
  - Live derived keys (never saved stale): `core.timePhase`, `core.mapId`, `player.bodyFrame`, `player.equipTags` (computed live from currently equipped gear such as `shinobi_mask`, `style_shinobi`, `style_spellsword`, `weapon_drawn`), `quest.<id>.stage`, and `quest.<id>.completed`.
- **Pluggable Per-Pack Rules (`registerDialogueRules(packId, rules)`):**
  - Each pack registers its own `DialogueRule[]` (`id`, `speaker`, `priority`, optional `once`/`cooldown`, `when` predicates, required `textKey`, and 1–3 `choices` with required `labelKey`, semantic `tag` such as `shop | forge | lead | insight | flirt | leave | action | blunt | oath | origin`, optional `nextNodeId`, and composable `effects`).
  - On talk, the engine filters eligible entry rules for `speaker`, skips exhausted `once` rules and cooldowns, selects the highest `priority` (deterministic tie-break by `id`), marks `seen.<id>`, and runs choice effects cleanly.
- **Validation & Dev Testing:**
  - `npm run validate:narrative` (`scripts/validateNarrative.ts`) verifies zero duplicate rule IDs, zero broken `nextNodeId` / item / quest / clue references, zero wrong shop/forge tags, valid fact prefixes, and strict 100% EN ↔ IT key parity.
  - `window.__OATH_DEBUG__` exposes `getFacts()`, `getLastMatch()`, `setFact()`, `setBodyFrame()`, `setLocale()`, and `inspectSpeaker(npcId)` for instant playtesting.

---

## 5. Save-Safe Expansion Contract (Versioned Hydration)

Because new DLC packs will be added iteratively over time, **saves must never break or lose player progress** when a new pack ships:

1. **Versioned Envelope (`localStorage` + JSON export/import):**
   - Every save payload carries an integer `schemaVersion` alongside core fields (`playerName`, `appearance`, `gold`, `hp`, `inventory`, `equipped`, `dyes`, `flags`, `quests`, `clues`, `affinities`, `defeatedSpawns`, `currentMapId`, `spawnPointId`).
2. **Namespaced Pack State (`packs` record):**
   - Each DLC pack stores its own persistent state under a dedicated key in `packs[packId]` (e.g., `packs.maple_cottage`, `packs.fishing_hobby`) instead of scattering ad-hoc top-level properties across `GameState`.
3. **Automatic Default Hydration & Migration:**
   - On load, `hydrateSave(raw)` runs sequential version migrations if needed, deep-merges missing core defaults, and hydrates every registered pack's `defaultSaveState()` when `packs[packId]` is absent or partially populated.
   - If a pack is later disabled or removed, unknown `packs[packId]` keys are preserved passively (never crashed on or deleted), and invalid `currentMapId` values safely fall back to `'alderbrook'` (`'south_gate'`).

---

## 5. Gameplay, UX & Pixel-Art Rendering Guardrails

- **Open-World Agency Without Chores:** All hobbies, homes, and side activities are opt-in and tactile. Never introduce forced quest deadlines, punishing daily chore/hunger/decay meters, or cluttered map-icon spam.
- **Anti-Bloat HUD & Dialogue:**
  - Pin the HUD objective to **one short line** and allow players to **tuck/hide the tracker** when freely living in the world.
  - Keep dialogue boxes to **~18–25 words max** and **2–3 choices max**.
- **Exploration & Spatial Puzzles First, Scarce Intentional Combat:**
  - Prioritize *Zelda* / *Tomb Raider*-style spatial puzzles (`Fire`, `Frost`, `Shadow` runes, levers, pressure plates, cracked walls, visual clues) over filler mob grinding.
  - Keep combat visible on the map, fast (**~30–60 seconds**), and **non-respawning by default** (tracked via `defeatedSpawns`) unless explicitly attached to an opt-in repeatable activity.
- **Strict Pixel-Art Lighting Consistency:**
  - Never render smooth, blurred CSS/canvas vector radial gradients or anti-aliased glows over crisp pixel art.
  - All light halos, torch pools, shadows, and dusk masks must use **stepped, pixel-aligned rings/dithered masks** generated at the virtual pixel resolution (`NEAREST` filtering).

---

## 6. Implemented & Planned Expansion Plug-In Points

- **Milestone 3 (Implemented — `pack-region1-vault1`):**
  - Core `src/game/systems/PuzzleSystem.ts` (Fire braziers, Frost freeze-gates, water-level sluices, Shadow Echo plates, Rune pedestals) + `src/game/systems/ActionCombatSystem.ts` + `src/game/systems/AudioSystem.ts` + self-contained pack `src/data/packs/region1Vault1/` (`Old Mill Woods` + `Vault I: The Sunken Cistern`, boss guardian, Chapter 1 Watchtower tunnel twist).
- **Milestone 4 (Maple Lane Cottage & Sporadic Companions Packs):**
  - Core `src/game/systems/FollowerSystem.ts` (temporary mission companions + Dual-Tech combos) + `src/data/packs/mapleCottage/` (modest *Fable*-style house purchase, furnishings, partner cohabitation).
- **Optional Life-Sim Hobby Packs (Pluggable Anytime):**
  - Independent packs under `src/data/packs/` for fishing, foraging, campfire cooking, modest gardening/farming, or camping—each bringing its own interactables, items, and `packs[packId]` save slice.
