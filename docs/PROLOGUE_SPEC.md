# Prologue Blueprint & `SceneDirector` Specification — *Oath & Vault*

> **Status:** Passes 2A.5, 2B & 2C Implemented (Full 3-Beat Playable Prologue Complete)
> **Scope:** Declarative, pack-agnostic `SceneDirector` engine (`src/systems/sceneDirector/`) + 3-beat playable Alderbrook Prologue replacing the frame-1 text spoiler popup, progressive main-quest title/summary discovery, and global `[PSYCHIC_STRANGER]` hard-fail enforcement.
> **Design Pillars:** Show, don't tell (*Blood & Wine* x *Zelda* x *RDR2* agency); punchy prose (`<= 25` words/box, `en` + `it` straight ASCII quotes); 100% save-safe checkpointing (`facts['prologue.stage']`, zero schema bump); beat-only `Skip Scene` without warping across playable gameplay; zero cross-pack coupling (`npm run check:health` clean).

---

## 1. Core `SceneDirector` Architecture & Contracts

The `SceneDirector` lives strictly in the core engine layer (`src/systems/sceneDirector/`) with **zero Phaser imports, zero React imports, and zero pack imports**. Scenario packs register declarative sequences via `registerSceneSequence(def)` inside their `index.ts`.

### 1.1 Module Boundaries

| Layer | File(s) | Responsibility |
| :--- | :--- | :--- |
| **Pure Engine** | `src/systems/sceneDirector/{types,registry,runner,index}.ts` | Sequence registry, step union, deterministic state machine, timer & beat-only skip lifecycle, host adapter interface. |
| **State Bridge** | `src/store/gameStore.ts` | Binds `SceneDirector` to `facts`, `timeOfDay`, `advanceQuest`, `travelToMap`, `isWorldInputLocked()`, and `activeScene` UI slice; handles save-safe hydration & reload recovery for Beats 1–3. |
| **Phaser Bridges** | `src/game/scene/SceneCameraBridge.ts` + `src/game/scene/SceneActorBridge.ts` | Thin listeners for camera pans, live `32x40` compositor actors, waypoint walking, and stepped pixel FX bursts (`WorldScene.ts` stays lean); auto-cleanup on map change, skip, or sequence completion. |
| **UI Overlay** | `src/ui/SceneDirectorOverlay.tsx` + `src/ui/HudOverlay.tsx` | Renders cross-map fade curtain, crisp caption plaque, speaker `say` dialog reusing `.dialogue-box`/portrait styling, styled beat-only `Skip Scene` (`[Esc]`) button, and single-line `awaitTrigger` HUD objective. |
| **Pack Content** | `src/data/packs/alderbrook/prologueSequence.ts` | Declarative `seq_alderbrook_prologue` step list + `skipResolution` using strictly localized keys. |

### 1.2 Declarative Step Primitives (All Implemented)

- `lockInput` / `unlockInput` — Locks/unlocks player movement and world hotkeys (`I/K/J/T/R/H/V`) cleanly while preserving beat-only `Skip Scene`.
- `fade` (`direction: 'in' | 'out'`, `durationMs?`) — Cross-map persistent curtain rendered in UI so `WorldScene.scene.restart()` never flickers or drops fades.
- `caption` (`textKey`) — Centered atmospheric 1-line plaque; advances on click, `Space`, or `Enter`.
- `setTimePhase` (`timeOfDay`) — Updates world time phase (`'afternoon' | 'golden_hour' | 'dusk' | 'night'`) and emits `world:timeChanged`.
- `transitionMap` (`mapId`, `spawnId`, `fadeMs?`) — Travels cleanly via `travelToMap` and waits for `WorldScene.create()` to signal `notifyWorldSceneReady(mapId)`.
- `panCamera` (`target: { tileX, tileY } | 'player'`, `durationMs?`, `snap?`) — Stops follow, pans pixel-snapped camera to tile or back to player, and restores follow when returning to `'player'`.
- `spawnActor` / `despawnActor` — Spawns/removes live `32x40` compositor actors (or pre-baked `assetId` NPCs) on the active map with auto-cleanup on map change or sequence end.
- `moveActor` (`actorId`, `waypoints`, `speedPx?`, `endFacing?`, `awaitArrival?`) — Animates pixel-snapped walk/idle frames along waypoints and snaps cleanly on beat-only skip.
- `playFx` (`fx: 'window_shatter' | 'smoke_bomb' | 'bell_toll'`, `tileX?`, `tileY?`) — Fires stepped pixel bursts above facades/bridges + procedural `AudioSystem` cues.
- `say` (`speakerId?`, `textKey`, `choices?`) — Speaker dialogue with pixel portrait (or narrator card) and 0–3 optional choices.
- `setFact` (`fact`, `value`) — Writes directly to the Fact Blackboard (and emits `world:syncNpcs` when `prologue.stage` changes).
- `advanceQuest` (`questId`, `stageId`) — Advances a quest stage with stage-aware progressive title toasts.
- `awaitTrigger` (`onMapId?`, `onFact?`, `onTileRect?`, `objectiveKey?`) — Unlocks real player control until entering `onMapId`, matching `onFact`, or stepping into `onTileRect`, showing a single-line HUD objective override.

### 1.3 Save-Safe Checkpointing & Beat-Only `Skip` Contract

- **Checkpoint Fact:** `facts['prologue.stage']` holds `'dusk_arrival' | 'night_pursuit' | 'dawn_wakeup' | 'complete'`. Uses existing persisted `facts` map (**zero `schemaVersion` bump**).
- **Pre-Existing Save Hydration:** Any save loaded without `facts['prologue.stage']` hydrates cleanly to `'complete'` and preserves its existing quest stage (`gather_threads`+).
- **Mid-Prologue Reload Recovery:**
  - `prologue.stage === 'dusk_arrival'` -> spawns safely at `alderbrook` (`south_gate`, `'dusk'`) unlocked at Beat 1's `awaitTrigger`.
  - `prologue.stage === 'night_pursuit'` -> spawns safely at `alderbrook_inn_int` (`amber_bed`, `'night'`) unlocked at Beat 2A's `awaitTrigger` with zero stuck fade.
  - `prologue.stage === 'dawn_wakeup'` -> resumes Beat 3 outside `alderbrook` (`from_inn`, `'golden_hour'`).
- **Beat-Only `Skip Scene` (`[Esc]` or styled button):** Only active during locked non-interactive cutscene beats—never during playable `awaitTrigger` free-roam. Fast-forwards state mutations (`setFact`, `advanceQuest`, `setTimePhase`, `transitionMap`, actor snaps) through the current locked block and stops cleanly at the next `unlockInput` / `awaitTrigger`.

---

## 2. Beat 1 — Dusk Arrival -> The Living Copper Kettle & Paid Bed Sleep *(Implemented — Pass 2A.5)*

1. New Game (or `DEV: Play Prologue`) starts at `alderbrook` (`south_gate`, `'dusk'`), with `mq_ironbound_silence` at stage `'dusk_arrival'` (**`A Room at Alderbrook` / `Una Stanza ad Alderbrook`**—zero murder spoilers).
2. Watchtower establishing pan + `prologue.caption.dusk` -> unlocked evening stroll into the `26x16` Copper Kettle taproom (Mirella behind the bar, cider tap, Tamsin's bone dice, Pip, Bram, Sera, plus the 3 east-wing rooms: *The Crow's Alcove*, *The Hearth Bunk*, and *The Amber Room*).
3. Renting *The Amber Room* (`flag.inn_room_paid = true`) and choosing **Sleep** (`prologue.slept_dusk = true`) transitions seamlessly into Beat 2.

---

## 3. Beat 2 — Midnight Break-In, Tower Drop & Bridge Chase *(Implemented — Pass 2B & 2C)*

1. Fade out -> `prologue.stage = 'night_pursuit'`, `mq_ironbound_silence` advances to `'night_pursuit'` (**`The Runner at Midnight` / `L'Ombra di Mezzanotte`**), `timeOfDay = 'night'`, `window_shatter` SFX + `prologue.caption.night` over black -> wake unlocked in the dark, empty Copper Kettle beside *The Amber Room* bed (*The Crow's Alcove* is already unlatched).
2. **Playable Beat 2A (`onMapId: 'alderbrook'`):** Walk out into silent, moonlit Alderbrook (daytime villagers hidden; north/east portals and inn re-entry guarded during `night_pursuit`).
3. **Tower Drop Witness (short locked beat):** Pan to Haldor's Watchtower `(21, 8)` -> `window_shatter` glass shards at `(21, 6)` -> `cloaked_runner` spawns at `(21, 10)` and sprints to the brook bridge `(27, 14)` -> pan back to player -> unlock.
4. **Playable Beat 2B (`onTileRect` at bridge):** Sprint across moonlit cobbles to confront the runner (`prologue.runner.bridge`), who vanishes in a stepped `smoke_bomb` cloud. Rowan rushes over (`prologue.rowan.midnight`, marking `npc.npc_rowan.met/spoken`) and bolts back to the watchtower steps.
5. **Playable Beat 2C (`onTileRect` at tower steps):** Follow Rowan ~4s back to Haldor's bolted door (`prologue.rowan.tower_bolted`) -> fade out to Beat 3.

---

## 4. Beat 3 — Watch-Bell, Dawn Aftermath & Stranger Hygiene *(Implemented — Pass 2C)*

1. **Watch-Bell & Dawn Reveal (`prologue.stage = 'dawn_wakeup'`):** Over black, `bell_toll` SFX + `prologue.caption.dawn` -> `timeOfDay = 'golden_hour'` -> `mq_ironbound_silence` advances to `'gather_threads'` (revealing **`The Ironbound Silence` / `Il Silenzio Ferreo`**) -> fade in outside *The Copper Kettle* (`from_inn`).
2. **Mirella Dawn Whisper:** `mirella_dawn` steps up at `(10, 10)` with `prologue.mirella.dawn` (pointing to *The Crow's Alcove* guest vanishing before sunrise), despawns cleanly as `prologue.stage = 'complete'` syncs live village NPCs, and unlocks full open-world play.
3. **Global `[PSYCHIC_STRANGER]` Hard-Fail:** All 4 remaining Alderbrook unmet stranger `{playerName}` leaks (`rowan_intro_shinobi`, `sera_first_meet`, `mirella_intro`, `corin_return_shop`) are cleaned up, and `scripts/validateNarrative.ts` enforces `[PSYCHIC_STRANGER]` as a hard error across all packs.
