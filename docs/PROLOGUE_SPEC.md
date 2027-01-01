# Prologue Blueprint & `SceneDirector` Specification — *Oath & Vault*

> **Status:** Pass 2A.5 Implemented (Core `SceneDirector` + Living Copper Kettle Beat 1); Passes 2B & 2C Queued
> **Scope:** Declarative, pack-agnostic `SceneDirector` engine (`src/systems/sceneDirector/`) + 3-beat playable Alderbrook Prologue replacing the frame-1 text spoiler popup.
> **Design Pillars:** Show, don't tell (*Blood & Wine* x *Zelda* x *RDR2* agency); punchy prose (`<= 25` words/box, `en` + `it` straight ASCII quotes); 100% save-safe checkpointing (`facts['prologue.stage']`, zero schema bump); 1-click `Skip Scene` anytime without soft-locks; zero cross-pack coupling (`npm run check:health` clean).

---

## 1. Core `SceneDirector` Architecture & Contracts

The `SceneDirector` lives strictly in the core engine layer (`src/systems/sceneDirector/`) with **zero Phaser imports, zero React imports, and zero pack imports**. Scenario packs register declarative sequences via `registerSceneSequence(def)` inside their `index.ts`.

### 1.1 Module Boundaries

| Layer | File(s) | Responsibility |
| :--- | :--- | :--- |
| **Pure Engine** | `src/systems/sceneDirector/{types,registry,runner,index}.ts` | Sequence registry, step union, deterministic state machine, timer & skip lifecycle, host adapter interface. |
| **State Bridge** | `src/store/gameStore.ts` | Binds `SceneDirector` to `facts`, `timeOfDay`, `travelToMap`, `isWorldInputLocked()`, and `activeScene` UI slice; handles save-safe hydration & reload recovery. |
| **Phaser Camera Bridge** | `src/game/scene/SceneCameraBridge.ts` | Thin listener for `scene:panCamera` / `scene:cancelCamera` (`WorldScene.ts` stays lean); guards `RESIZE` during active pans and restores `startFollow(player)` cleanly on finish/skip/shutdown. |
| **UI Overlay** | `src/ui/SceneDirectorOverlay.tsx` + `src/ui/HudOverlay.tsx` | Renders cross-map fade curtain, crisp caption plaque, speaker `say` dialog reusing `.dialogue-box`/portrait styling, styled `Skip Scene` (`[Esc]`) button, and single-line `awaitTrigger` HUD objective. |
| **Pack Content** | `src/data/packs/alderbrook/prologueSequence.ts` | Declarative `seq_alderbrook_prologue` step list + `skipResolution` using strictly localized keys. |

### 1.2 Declarative Step Primitives

**Pass 2A Primitives (Implemented):**
- `lockInput` / `unlockInput` — Locks/unlocks player movement and world hotkeys (`I/K/J/T/R/H/V`) cleanly while preserving `Skip Scene`.
- `fade` (`direction: 'in' | 'out'`, `durationMs?`) — Cross-map persistent curtain rendered in UI so `WorldScene.scene.restart()` never flickers or drops fades.
- `caption` (`textKey`) — Centered atmospheric 1-line plaque; advances on click, `Space`, or `Enter`.
- `setTimePhase` (`timeOfDay`) — Updates world time phase (`'afternoon' | 'golden_hour' | 'dusk'`, plus `'night'` in Pass 2B) and emits `world:timeChanged`.
- `transitionMap` (`mapId`, `spawnId`, `fadeMs?`) — Travels cleanly via `travelToMap` and waits for `WorldScene.create()` to signal `notifyWorldSceneReady(mapId)` (eliminating restart race conditions).
- `panCamera` (`target: { tileX, tileY } | 'player'`, `durationMs?`, `snap?`) — Stops follow, pans pixel-snapped camera to tile or back to player, and restores follow when returning to `'player'`.
- `say` (`speakerId?`, `textKey`, `choices?`) — Speaker dialogue with pixel portrait (or narrator card) and 0–3 optional choices (each choice may apply `FactValue` effects).
- `setFact` (`fact`, `value`) — Writes directly to the Fact Blackboard (e.g. `prologue.stage`, `npc.npc_mirella.met`).
- `awaitTrigger` (`onMapId?`, `onFact?`, `objectiveKey?`) — Unlocks real player control until entering `onMapId` or matching `onFact`, showing a crisp single-line HUD objective override.

**Pass 2B Reserved Primitives (Deferred — Do Not Implement in 2A):**
- `spawnActor` (`actorId`, `appearance` or `assetId`, `tileX`, `tileY`, `facing`) — Spawns a temporary scripted actor (e.g., `cloaked_runner` leaping from Haldor's tower window).
- `despawnActor` (`actorId`) — Removes a scripted actor cleanly on exit or skip.
- `moveActor` (`actorId`, `waypoints`, `speedPx`) — Steps a scripted actor smoothly across tiles with pixel-aligned animations.
- `playFx` (`fxKind`, `tileX`, `tileY`, `sfxKind?`) — Fires stepped pixel visual/audio beats (e.g., `window_shatter`, `smoke_bomb` escape puff).

### 1.3 Save-Safe Checkpointing & 1-Click `Skip` Contract

- **Checkpoint Fact:** `facts['prologue.stage']` holds `'dusk_arrival' | 'night_pursuit' | 'dawn_wakeup' | 'complete'`. Uses existing persisted `facts` map (**zero `schemaVersion` bump**; `prologue.` is registered in `ALLOWED_FACT_PREFIXES`).
- **Pre-Existing Save Hydration:** Any save loaded without `facts['prologue.stage']` hydrates cleanly to `'complete'` so existing characters are **never** hijacked into the prologue.
- **Mid-Prologue Reload Recovery:**
  - Reloading while `prologue.stage === 'dusk_arrival'` spawns safely at `alderbrook` (`south_gate`, `'dusk'`) with **unlocked input**, no black curtain, and resumes at Beat 1's playable `awaitTrigger` (`prologue.obj.dusk`).
  - *(Pass 2B)* Reloading while `prologue.stage === 'night_pursuit'` resumes cleanly at Beat 2's safe checkpoint outside The Copper Kettle.
  - *(Pass 2C)* Reloading while `prologue.stage === 'dawn_wakeup'` resumes cleanly outside The Copper Kettle at Dawn (`golden_hour`).
- **1-Click `Skip Scene` (`[Esc]` or styled button):** Immediately clears active timers/captions/says, emits `scene:cancelCamera` (restoring `startFollow(player)`), applies `skipResolution` (`facts`, `timeOfDay`, `mapId`, `spawnId`), forces `fadeAlpha = 0`, and unlocks input.

---

## 2. Beat 1 — Dusk Arrival -> The Living Copper Kettle & Paid Bed Sleep *(Implemented in Pass 2A.5)*

**Goal:** Let the player *feel* quiet, lived-in Alderbrook at dusk and enjoy a warm, lively, *RDR2*-style evening inside *The Copper Kettle* with **zero movie railroading**—entering the tavern never locks input or auto-fades to morning.

1. **Setup:** New Game (or `DEV: Play Prologue` in an isolated dev save slot) starts at `alderbrook` (`south_gate`, `timeOfDay: 'dusk'`), sets `prologue.stage = 'dusk_arrival'`, `prologue.slept_dusk = false`, and `flag.inn_room_paid = false`, snaps camera to Sir Haldor's quiet Watchtower `(21, 6)`, and fades in.
2. **Establishing Pan + Caption:** Smoothly pans down to the player at `south_gate`, displays `prologue.caption.dusk`, and immediately unlocks input.
3. **Playable Dusk Stroll & Living Taproom (`awaitTrigger` on `flag.inn_room_paid === true`):** Single-line HUD objective `prologue.obj.dusk` (`'Get a room at The Copper Kettle'` / `'Cerca una stanza al Paiolo di Rame'`). Player enters the expanded `26x16` `alderbrook_inn_int` with **full control**:
   - **Taproom:** Crackling hearth, Mirella behind the bar, drinkable `2g` spiced cider tap (`inn_cask`, `+20 HP`, 2nd+ mug triggers subtle ~9s warm camera sway), dusk-only `inn_ledger` entry (no dawn spoiler), Pip strumming with floating `♪` notes + gentle lute plucks, Bram & Sera as evening patrons, plus tavern regulars **Old Barnaby** (`npc_barnaby`, tipsy sway) and **Tamsin** (`npc_tamsin`).
   - **East Guest Wing (3 Named Rooms):** **The Crow's Alcove** (bolted at dusk with cedar smoke under the sill; unlatched with grey cedar ash after dawn), **The Hearth Bunk** (loud snoring rattling the latch), and **The Amber Room** (player's rentable oak bed).
4. **Mirella Check-In & Paid Room (`mirella.ts`):** Talking to Mirella during `dusk_arrival` offers two `3g` choices (plus a `0g` tab fallback if `player.gold < 3` so broke players can never soft-lock), setting `flag.inn_room_paid = true`, `npc.npc_mirella.met = true`, and `npc.npc_mirella.spoken = true`. HUD smoothly updates to `prologue.obj.dusk_sleep` (`'Turn in at The Amber Room whenever you\'re ready'`).
5. **Interactive Paid Bed Sleep (`awaitTrigger` on `prologue.slept_dusk === true`):** Trying `inn_bed` before paying shows `inn.bed.unrented`. Once paid, `[E]` Sleep opens a styled choice prompt (`Sleep until morning` vs `Stay up a little longer`). Choosing **Sleep** consumes `flag.inn_room_paid = false`, restores full HP, clears ale sway, and sets `prologue.slept_dusk = true`.
6. **Pass 2A.5 Handoff Endpoint:** On `prologue.slept_dusk`, `SceneDirector` locks input -> fades out -> sets `prologue.stage = 'complete'` & `timeOfDay = 'golden_hour'` -> wakes player beside The Amber Room bed (`alderbrook_inn_int`, `amber_bed`) -> fades in and unlocks controls (ready for Pass 2B to wake them at midnight instead!). Post-prologue, Mirella offers `Rent The Amber Room for the night (3g)` whenever `!flag.inn_room_paid`.
7. **`skipResolution`:** Sets `prologue.stage = 'complete'`, `prologue.slept_dusk = true`, `flag.inn_room_paid = false`, `npc.npc_mirella.met = true`, `npc.npc_mirella.spoken = true`, moves to `alderbrook` (`from_inn`, `'golden_hour'`), unlocks controls immediately.

---

## 3. Planned Beat 2 — Midnight Pursuit *(Queued for Pass 2B)*

- **New Lighting & Primitives:** Add `'night'` time-of-day preset (deep cool-indigo stepped dusk/night veil + warm lantern pools) and `SceneDirector` actor/FX steps (`spawnActor`, `despawnActor`, `moveActor`, `playFx`).
- **Sequence (`prologue.stage = 'night_pursuit'`):**
  1. Woken past midnight by a sharp glass shatter (`window_shatter` FX + SFX) from Haldor's Watchtower.
  2. Step outside `copper_kettle_inn` into quiet moonlit Alderbrook: spot the **`cloaked_runner`** dropping from the tower slit and sprinting north toward the Stone Arch.
  3. Short playable midnight chase across the square -> runner pops a crisp stepped **`smoke_bomb`** at the Northern Arch and vanishes north, leaving fresh river-clay footprints (`north_mud_trail_1`).
  4. Transition into Beat 3 (`prologue.stage = 'dawn_wakeup'`).

---

## 4. Planned Beat 3 — Dawn Aftermath & Stranger Intro Hygiene *(Queued for Pass 2C)*

- **Dawn Reveal (`prologue.stage = 'dawn_wakeup'` -> `'complete'`):**
  1. Wake outside The Copper Kettle at `golden_hour` as Watch bells settle; Rowan seals Haldor's Watchtower steps and the square buzzes with the morning's murder.
  2. Dynamic quest-title progression: start Chapter 1 cleanly as an arrival lead during Beat 1 and flip into *The Ironbound Silence* (`mq_ironbound_silence`) once Haldor's murder breaks at Dawn.
- **Alderbrook Stranger-Name Hygiene:**
  - Rewrite the 4 remaining Alderbrook `[PSYCHIC_STRANGER]` intro rules (`rowan_intro_shinobi`, `sera_first_meet`, `mirella_intro`, `corin_return_shop`) so no stranger uses `{playerName}` before an introduction, and promote `[PSYCHIC_STRANGER]` in `scripts/validateNarrative.ts` from warning to hard error across all packs.
