# Architecture Guide

This document explains how **Oath & Vault** is structured so you can navigate directly to the right file without scanning the entire repository.

---

## 1. Directory Structure

```text
src/
  types/                 # Pure domain interfaces (character, world, dialogue, quest, item)
  data/                  # Declarative, expandable game content
    palettes.ts          # Cohesive curated warm fantasy color ramps (skin, hair, outfits, stone, foliage)
    classes.ts           # 4 playable hero classes (Knight, Witch/Wizard, Assassin, Ranger)
    ancestries.ts        # Visual anatomies & skin ramps (used for heroes and diverse world NPCs)
    origins.ts           # Background hooks for character creation
    items.ts             # Weapons, armor, headgear, accessories, runes (extensible registry)
    npcs/                # Modular NPC & companion definitions (one file per region or major cast)
    dialogues/           # Branching dialogue scripts with condition/effect DSL
    quests/              # Main & side quest definitions + stage objectives
    maps/                # Data-driven region maps (tiles, buildings, props, wildlife, spawns, portals)
    registries.ts        # Central typed lookup tables for maps, NPCs, dialogues, quests, items
  store/
    gameStore.ts         # Zustand state: screen phase, player, flags, quests, relationships, time, saves
  game/
    events.ts            # Typed event bus for imperative game actions (toast, portrait, camera shake, etc.)
    art/
      pixelCanvas.ts     # Low-level crisp pixel drawing helpers (shading, dither, outlines, palettes)
      characterCompositor.ts  # 24x32 layered chibi spritesheet + 32x32 dialogue portrait generator
      tilesetBuilder.ts  # Hand-crafted 16x16 terrain tiles, roofs, walls, animated water, windows
      propBuilder.ts     # Hand-crafted multi-tile props (trees, forge, fountain, cat, lanterns, signs)
    systems/
      AmbianceSystem.ts  # Footstep dust, rustling grass, startling birds, butterflies, chimney smoke, forge sparks
      LightingSystem.ts  # Time-of-day golden-hour/dusk tint + warm flickering radial lantern/forge glow
      NpcSystem.ts       # Y-sorted NPCs, idle micro-behaviors (hammering, strumming, tail-flick), head-turning, ambient chatter
      InteractionSystem.ts # Proximity detection, crisp floating prompt badge, examine/dialogue/portal triggers
    scenes/
      BootScene.ts       # Generates core tileset/prop atlases once and boots into WorldScene
      WorldScene.ts      # Data-driven map loader, smooth player movement, camera, collisions, systems orchestration
    PhaserGame.tsx       # React wrapper that mounts/destroys Phaser cleanly
  ui/
    CharacterCreator.tsx # Live animated preview character customization + origin hook
    HudOverlay.tsx       # Minimal atmospheric HUD (location plaque, time, active objective, quick keys)
    DialogueOverlay.tsx  # Branching Witcher-style dialogue box with pixel portrait, choices & reputation badges
    JournalModal.tsx     # Quest log, clues/lore notes, relationships tracker
    ExamineToast.tsx     # Atmospheric literary narration bar for examining world objects
    styles.css           # Warm parchment & iron pixel-fantasy styling
```

---

## 2. Data Flow & Communication Boundaries

```text
[src/data/*] ──(read-only definitions)──> [Phaser WorldScene & Systems]
                                                    │  ▲
                                       read/write   │  │  subscribe (appearance, map, pause)
                                                    ▼  │
                                            [Zustand gameStore]
                                                    │  ▲
                                       render UI    │  │  dispatch choices, save/load, creator confirm
                                                    ▼  │
                                            [React UI Overlays]
```

### Rules of Thumb
- **Input locking:** Whenever a React modal (`dialogue`, `journal`, `character-creator`) is open, `gameStore.isWorldInputLocked()` returns `true` and `WorldScene` pauses player movement smoothly while keeping world ambiance (water, smoke, lantern flicker) alive!
- **Sprites on demand:** Calling `ensureCharacterSheet(scene, appearance)` generates and caches a Phaser spritesheet keyed by a deterministic hash of the character's appearance + equipped gear. Updating gear or appearance simply swaps the texture key seamlessly.
- **Map transitions:** Portals in map data specify `{ targetMapId, targetSpawnId }`. Changing maps only swaps data inside `WorldScene`—no scene-per-region boilerplate needed.

---

## 3. Planned Milestone Extensions (Where Future Systems Plug In)

- **Milestone 2 (Combat, Gear, Smithing & Dyes):**
  - `src/game/systems/CombatSystem.ts` — On-map Chrono Trigger / Sea of Stars turn-based + timed-hit controller attached to `WorldScene`.
  - `src/ui/CombatOverlay.tsx`, `src/ui/InventoryModal.tsx`, `src/ui/ForgeModal.tsx`, `src/ui/TailorModal.tsx` (buy new gear/cloaks/hats & recolor/dye equipped outfits in towns!).
- **Milestone 3 (Dungeons & Puzzles):**
  - `src/game/systems/PuzzleSystem.ts` — Reusable dungeon mechanics (Fire-rune braziers, Frost-rune water switches, pressure plates, cracked walls, locked gates) driven by map object properties.
- **Milestone 4 (Companions & Cottage):**
  - `src/game/systems/FollowerSystem.ts` — Trail-following path recorder for active mission companions.
  - `src/data/cottage.ts` + `src/ui/CottageModal.tsx` — Modest Fable-style cottage furnishings & partner cohabitation state.
