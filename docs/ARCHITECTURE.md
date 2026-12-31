# Architecture Guide

This document explains how **Oath & Vault** is structured so you can navigate directly to the right file without scanning the entire repository.

---

## 1. Directory Structure

```text
src/
  types/                 # Pure domain interfaces (character, world, dialogue, quest, item)
  data/                  # Declarative, expandable game content
    palettes.ts          # Cohesive curated warm fantasy color ramps (skin, hair, outfits, stone, foliage)
    ancestries.ts        # Visual anatomies & skin ramps (used for heroes and diverse world NPCs)
    items.ts             # Weapons, armor, headgear, cloaks, consumables, materials & runes
    enemies.ts           # Roaming enemy archetypes, stats, drops & layered visuals
    npcs/                # Modular NPC & companion definitions (one file per region or major cast)
    dialogues/           # Branching dialogue scripts with condition/effect DSL
    quests/              # Main & side quest definitions + stage objectives
    maps/                # Data-driven region maps (alderbrook.ts, alderbrookHills.ts, etc.)
    registries.ts        # Central typed lookup tables for maps, NPCs, enemies, dialogues, quests
  store/
    gameStore.ts         # Zustand state: player, HP, gear/inventory/dyes, combat, quests, clues, saves
  game/
    events.ts            # Typed event bus (appearance, travel, time, combat actions & timing taps)
    art/
      pixelCanvas.ts     # Low-level crisp pixel drawing helpers (shading, outlines, palettes)
      characterCompositor.ts  # High-detail 32x40 layered chibi spritesheet + portrait generator
      tilesetBuilder.ts  # Hand-crafted 16x16 terrain tiles, roofs, walls, animated water, windows
      propBuilder.ts     # Hand-crafted props (trees, forge, fountain, chests, cat, lanterns, signs)
    systems/
      AmbianceSystem.ts  # Footstep dust, rustling grass, startling birds, butterflies, smoke, sparks
      LightingSystem.ts  # Time-of-day golden-hour/dusk tint + warm flickering radial lantern/forge glow
      NpcSystem.ts       # Y-sorted NPCs, idle micro-behaviors, head-turning, ambient chatter
      CombatSystem.ts    # Seamless on-map Chrono Trigger / Sea of Stars turn-based + timed-hit combat
    scenes/
      BootScene.ts       # Generates core tileset/prop atlases once and boots into WorldScene
      WorldScene.ts      # Data-driven map loader, seamless portals, chests, smooth movement & systems
    PhaserGame.tsx       # React wrapper that mounts/destroys Phaser cleanly
  ui/
    CharacterCreator.tsx # Streamlined classless traveler creator (Name + Look)
    HudOverlay.tsx       # Compact HP/location plaque, quick buttons, interaction prompt & toasts
    CombatOverlay.tsx    # Snappy 4-action battle bar + golden Timed Crit & cyan Timed Parry gauge
    DialogueOverlay.tsx  # Branching Witcher-style dialogue box with pixel portrait & tone badges
    InventoryModal.tsx   # Gear & Satchel with live paper-doll preview and visible equipment swapping
    TailorModal.tsx      # Corin's Outfitter & Dye Vat (buy weapons/outfits/hats/cloaks + re-dye gear)
    ForgeModal.tsx       # Bram's Hearth & Anvil (+1 to +5 visual reforging & Fire/Frost/Shadow runes)
    JournalModal.tsx     # Quests, Detective Clues, and People/Bonds sheet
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

- **Milestone 3 (Vault I Dungeon, Puzzles & Chapter 1 Quests):**
  - `src/game/systems/PuzzleSystem.ts` — Reusable Zelda-style dungeon mechanics (Fire-rune braziers, Frost-rune water switches, pressure plates, cracked walls, locked gates) driven by map object properties.
  - `src/data/maps/sunkenCistern.ts` — Vault I dungeon with mini-boss & Chapter 1 mystery resolution.
- **Milestone 4 (Sporadic Companions, Romance & Modest Cottage):**
  - `src/game/systems/FollowerSystem.ts` — Trail-following path recorder for temporary mission companions + Dual-Tech combat combos.
  - `src/data/cottage.ts` + `src/ui/CottageModal.tsx` — Modest Fable-style Maple Lane cottage purchase, furnishings & partner cohabitation.
