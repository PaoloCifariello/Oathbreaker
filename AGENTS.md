# AGENTS.md — Contributor & AI Agent Onboarding Guide

Welcome to **Oath & Vault**, a 2D pixel-art fantasy RPG built with **TypeScript (strict) + Vite + Phaser 3 + React + Zustand**.

Read this file first before modifying code. You do **not** need to read the entire codebase to contribute safely—follow the architecture boundaries and registries documented below.

---

## 1. Documentation Map (Read Only What You Need)

| Document | Read this when you want to... |
| :--- | :--- |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Understand module boundaries, game loop, Phaser ↔ React ↔ Zustand bridge, and strict code hygiene rules. |
| [docs/ADDING_CONTENT.md](docs/ADDING_CONTENT.md) | Add a new **Region / Map / Dungeon**, **NPC / Companion**, **Side Quest**, **Dialogue**, **Item / Weapon / Rune**, or **Interactive Prop** step-by-step. |
| [docs/SPRITE_SYSTEM.md](docs/SPRITE_SYSTEM.md) | Add ancestries, hairstyles, armor/weapon visual layers, animations, or custom tiles/props without placeholder art. |
| [docs/STORY_BIBLE.md](docs/STORY_BIBLE.md) | Write dialogue, quests, companions, romance scenes, or lore that stays consistent with the world tone (*Blood & Wine* × *Zelda* × *Fable*). |

---

## 2. Commands

```bash
npm run dev        # Start local dev server (http://localhost:5173)
npm run typecheck  # Strict TypeScript check (must pass with 0 errors)
npm run build      # Typecheck + production bundle
```

---

## 3. Non-Negotiable Code Hygiene & Craft Rules

1. **Strict separation of concerns:**
   - `src/types/` — Pure TypeScript domain types (no Phaser or React imports).
   - `src/data/` — Pure, declarative game content (maps, NPCs, dialogues, quests, items, palettes). **Zero rendering or DOM logic here.**
   - `src/store/` — Zustand state, quest/flag evaluation, inventory, relationships, save/load. **Zero Phaser imports here.**
   - `src/game/` — Phaser 3 scenes, procedural layered pixel-art renderer, movement, ambiance, wildlife, lighting, combat. Communicates with UI exclusively through `src/store/` and `src/game/events.ts`.
   - `src/ui/` — React pixel-art overlays (Character Creator, Dialogue, HUD, Journal, Inventory). Never manipulates Phaser internals directly.
2. **Registry-based extensibility:**
   - Never hardcode NPC IDs, quest checks, or map names inside engine loops. Register content in `src/data/registries.ts` (and each domain index) so new content works automatically.
3. **No placeholder art or throwaway prose:**
   - Every character uses the multi-tone shaded 24×32 layered chibi pixel renderer (`src/game/art/characterCompositor.ts`) with warm dark colored outlines (never flat untextured rectangles or harsh `#000` boxes).
   - Every interactive prop and NPC should have authored, evocative flavor text and ambient life (idle animations, head-turning, particles, or sound cues).
4. **Update docs when expanding systems:**
   - Whenever you add a new game system (e.g., Combat in Milestone 2, Cottage upgrades in Milestone 4), add a concise section to `docs/ARCHITECTURE.md` and a copy-paste template to `docs/ADDING_CONTENT.md`.
