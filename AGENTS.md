# AGENTS.md — Contributor & AI Agent Onboarding Guide

Welcome to **Oath & Vault**, a 2D pixel-art fantasy RPG built with **TypeScript (strict) + Vite + Phaser 3 + React + Zustand**.

Read this file first before modifying code. You do **not** need to read the entire codebase to contribute safely—follow the architecture boundaries, registries, and guardrails documented below.

---

## 1. Documentation Map (Read Only What You Need)

| Document | Read this when you want to... |
| :--- | :--- |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Understand core engine vs. pluggable DLC pack boundaries, Save-Safe schema rules, Phaser ↔ React ↔ Zustand bridge, and rendering/UX guardrails. |
| [docs/ADDING_CONTENT.md](docs/ADDING_CONTENT.md) | Add a new **DLC Pack**, **Region / Dungeon**, **House / Hobby**, **NPC / Companion**, **Quest**, **Dialogue**, **Item / Rune**, or **Enemy**—includes the mandatory **DLC Pack Spec Template**. |
| [docs/SPRITE_SYSTEM.md](docs/SPRITE_SYSTEM.md) | Work with the `32×40` layered chibi pixel renderer, gear layers, animations, or custom tiles/props without placeholder art. |
| [docs/STORY_BIBLE.md](docs/STORY_BIBLE.md) | Write punchy dialogue, environmental clues, open-world life-sim moments, quests, or companion/romance arcs (*Blood & Wine* × *Zelda* × *Fable* × *RDR2* agency). |
| [docs/WRITING_AND_PLAYTEST_GUARDRAILS.md](docs/WRITING_AND_PLAYTEST_GUARDRAILS.md) | Follow permanent Writer/Producer & Builder rules: zero foreshadowing soup, beat-only cutscene Skip, real NPC agency, honest shop hours, input hygiene, and candid mutual pushback. |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Check core milestone progress and the **Parked Future DLC Backlog** (planned packs that must NOT be built until requested). |

---

## 2. Commands

```bash
npm run dev                # Start local dev server (http://localhost:5173)
npm run typecheck          # Strict TypeScript check (must pass with 0 errors)
npm run validate:narrative # Validate Fact Blackboard rules, references, economy, jargon & spatial sanity
npm run validate:world     # Validate map bounds, impassable spawns, prop/arch collisions & portals
npm run assets:export      # Bake deterministic PNG sheets & sorted JSON manifests offline
npm run validate:assets    # Validate pack PNGs, bounds, anchors, palette keys & registry links
npm run check:health       # Check pack isolation, core cycles & non-blocking size advisories
npm run build              # Typecheck + production bundle
```

---

## 3. Non-Negotiable Architecture & Design Guardrails

1. **Strict Separation of Core Engine vs. Pluggable "Personal DLC" Packs:**
   - **Core Engine** (`src/systems/`, `src/game/`, `src/store/`, `src/ui/`) stays strictly decoupled from content:
     - `src/types/` — Pure TypeScript domain types (no Phaser or React imports).
     - `src/systems/` — Reusable pure engine systems (e.g., Fact Blackboard & rule-scored dialogue engine).
     - `src/data/` — Shared core data (`registries.ts`, `palettes.ts`, `ancestries.ts`, `items.ts`) plus vertical scenario packs under `src/data/packs/<packId>/` (including `alderbrook/` and `region1Vault1/`). **Zero rendering, store, or DOM logic here.**
     - `src/store/` — Zustand state, quest/flag evaluation, inventory, relationships, save/load. **Zero Phaser imports here.**
     - `src/game/` — Phaser 3 scenes, pixel renderer, movement, ambiance, wildlife, lighting, combat. Communicates with UI exclusively via `src/store/` and `src/game/events.ts`.
     - `src/ui/` — React pixel-art overlays. Never manipulates Phaser internals directly.
   - **No Cross-Feature Spaghetti:** Every region or expansion (including Alderbrook, dungeons, buyable cottages, life-sim hobbies, companions, or questlines) lives vertically under `src/data/packs/<packId>/` and registers via `src/data/registries.ts`. Adding or disabling a pack must **never** require editing unrelated packs.
   - Before implementing any new DLC/expansion, fill out the **DLC Pack Spec Template** in [docs/ADDING_CONTENT.md](docs/ADDING_CONTENT.md).
2. **Save-Safe Expansion Contract:**
   - All persistence (`localStorage` + JSON export/import) must use a versioned save schema (`schemaVersion`) with automatic default hydration for newly added pack state slices.
   - Adding a new DLC pack must **preserve existing characters, gear, gold, homes, relationships, and quest progress** cleanly without forcing a new save.
3. **Open-World "RDR2-Style" Agency Without Chores:**
   - Players must be free to ignore the main mystery indefinitely—buy/furnish a modest home, hang out in town, fish, forage, cook, farm, camp, pet animals, dye gear, or wander off into ruins.
   - Keep side activities tactile and opt-in: **no forced deadlines, no daily chore meters that punish skipping, and no cluttered map-icon spam.**
4. **Anti-Bloat / Zero Wall-of-Text & Declarative Narrative Rule:**
   - Dialogue must stay punchy and cinematic: **max ~18–25 words per box** and **2–3 choices max**.
   - **Keep dialogues and locales in purely declarative, typed `.ts` data files** (plain exported `const` objects/arrays, straight ASCII `'` / `"` quotes, zero embedded `if/else` branching, zero Phaser/store imports; simple string IDs across packs are fine because `npm run validate:narrative` verifies every link and `en` + `it` parity). Call `registerDialogueRules` / `registerLocaleSlice` from each pack's `index.ts`.
   - Prefer visual/environmental clues (footprints, props, locked levers, lit braziers) over text dumps or notebook homework.
   - Keep the HUD objective pinned to a **single short line**, with the ability to tuck/hide the tracker away when freely roaming or living in the world.
5. **Exploration & Spatial Puzzles First, Scarce Intentional Combat:**
   - Prioritize *Zelda* / *Tomb Raider*-style spatial exploration and elemental Rune puzzles (`Fire`, `Frost`, `Shadow`) over repetitive trash-mob grinding.
   - Keep combat encounters deliberate, fast (**~30–60s**), visible on the map, and **non-respawning by default** unless tied to a specific repeatable activity.
6. **Short-Session Friendly & Consistent Pixel Craft:**
   - Players must be able to **save or pause anywhere in ~2 seconds**.
   - **Pack-scoped `.png` + `.json` sprite rule:** Never hardcode new character, NPC, enemy, boss, or weapon pixel matrices inside runtime `src/`. Author/bake them via `scripts/assets/` (`npm run assets:export`) or drop `"source": "external"` PNG/JSON assets into `public/assets/packs/<packId>/`, register via `registerAssetPack(...)`, and verify with `npm run validate:assets`.
   - Every character uses the `32×40` PNG + palette-key compositor (`src/game/art/characterCompositor.ts`) with warm dark colored outlines (`#261a1e`, never flat untextured placeholders or harsh `#000` boxes).
   - **Strict pixel-art lighting consistency:** Never layer smooth blurred vector glows over pixel art; use **stepped, pixel-aligned lighting masks/halos** matching the virtual pixel resolution.
7. **Keep Docs & Git Hygiene Clean:**
   - Update `docs/ARCHITECTURE.md` and `docs/ADDING_CONTENT.md` whenever adding a core system or DLC pack contract. Commit changes in small, atomic feature commits.
8. **Respect the Parked Future Backlog:**
   - **Never pull items from the Parked Future DLC & Feature Backlog in [docs/ROADMAP.md](docs/ROADMAP.md) (`dlc-living-world-basics`, `dlc-hearts-and-flings`, `feature-levelup-abilities`) into current tasks unless explicitly asked.**

---

## 4. Git & Commit Discipline

- **One logical change per commit:** Keep commits small and single-purpose—never bundle unrelated refactors, formatting sweeps, docs, or new features into a bugfix commit.
- **Explicit staging:** Stage files explicitly by path (or `git add -p` when one file mixes two changes); avoid blind `git add -A` / `git add .`.
- **Conventional Commit subjects:** Keep subjects concise (`type(scope): imperative summary`, `<= 72` chars), adding a short body only when explaining *why*.
- **Verify before finalizing:** Run `npm run check:health`, `npm run typecheck`, relevant validators (`validate:narrative`, `validate:assets`), and `npm run build` before finalizing commits, and confirm `git status` is clean at the end of a task.
- **Safety boundaries:** Never commit `.env`, secrets, build artifacts, or stray debug files; never run `git push`, amend published commits, or rewrite history unless explicitly requested.

---

## 5. Code Health & Modularity Guardrails

- **Run `npm run check:health` before finishing any task** (alongside `typecheck`, `validate:assets`, `validate:narrative`, and `build`). It enforces real architectural boundaries (**hard fail** on cross-pack imports between `src/data/packs/<A>` and `src/data/packs/<B>`, core/UI direct imports of pack internals outside `src/data/registries.ts`, and circular dependencies within `src/systems/` and `src/store/`) and reports large logic/UI files (`> 900` lines) and long functions (`> 120` lines) as quiet, **non-blocking** advisories.
- **Split by distinct responsibility, not arbitrary line counts:** Extract a focused module when adding a genuinely distinct subsystem (e.g., `src/game/combat/arcaneTechniques.ts`, `src/game/scene/stealthOverlay.ts`, `src/store/slices/...`) rather than bolting unrelated features onto a 3k-line orchestrator. **Never** fragment cohesive game code, strip helpful comments, or create junk helper files just to satisfy a line count.
- **Readability hygiene:** Prefer early returns over deep nesting, avoid silent helper duplication across packs, and avoid untyped `any` casts without an explicit reason.
- **Never mix large refactors with feature commits:** Splitting a legacy orchestrator must be its own zero-behavior-change pass with small, atomic commits.

---

## 6. Player Sanity & Design Guardrails

- **Spatial Realism:** Chokepoints, tolls, and guarded gates must be sealed edge-to-edge by impassable terrain/walls—never leave open walkable grass around a roadblock, and verify enemy/NPC sprites never clip behind props or wide arch lintels (`npm run validate:world`).
- **Grounded Humans & Strangers:** No silent unprovoked human aggro on public roads (challenge/extort/warn first via `hostileWhenFact` + `triggers`); never interpolate `{playerName}` or grant instant confidant trust before an introduction.
- **No Skill Vending Machines:** Never unlock 2+ techniques inside a single conversation or use meta labels like `(Lesson 1)` / `(Lezione 2)`; gate each tier behind a short in-world proof (Entry Proof -> Live Drill -> Field/Reagent Proof -> Vault Capstone).
- **4-Stat & Combat Discipline:** Strictly `ATK`, `DEF`, `RUNE`, signed `STEALTH` (+ weapon-native burst)—zero `TRAITS` pill rows; enforce sane cooldown floors so abilities/Runes cannot be spammed unconditionally.
- **Visual Affordances & Styled UI:** Every interactive prop/state change (crouch, shadow, snuffable light, target dummy) must read visually on the canvas; every button must use shared game UI styles (never raw default browser buttons).
- **Mutual Pushback:** Both Writer/Producer and Builder must push back candidly (1–2 lines + trade-off) whenever a request introduces scope bloat, pacing traps, continuity leaks, or fragile UX—see [docs/WRITING_AND_PLAYTEST_GUARDRAILS.md](docs/WRITING_AND_PLAYTEST_GUARDRAILS.md).
- **Response Brevity:** Keep all chat replies and final reports under 6 short bullets (concise, scannable, no walls of text).
- **Mandatory Report Self-Check:** When a task adds or edits maps, encounters, NPCs, combat, or UI, include a brief 3–5 line **Adversarial Playtest Check** in the final summary confirming chokepoint cross-sections, cooldowns, stranger intros, and UI styling.
