# Blueprint Spec: `pack-shadow-cellar-shinobi` & Minimal Ability Spine (`feature-levelup-abilities`)

> **Status:** Implemented (Pass A + Pass B Complete & Verified)
> **Scope:** Reusable `src/systems/abilities/` spine (Shadow/Shinobi track only for now) + self-contained 2-map coastal stealth slice (`Saltwood Quay — Back Alley` & `The Shadow Cellar`).
> **Design Pillars:** *Tenchu 2* × *Metin 2* × *Ghost of Tsushima* tactile stealth and techniques; zero `+2%` filler; zero instant-fail missions; zero daily chores; anti-bloat prose (<= 25 words/box, 1-line inspections); strict stepped pixel lighting; 100% save-safe; `en` + `it` parity with straight ASCII quotes and gender-aware Italian.

---

## 0. DLC Pack Spec Summary (Template Contract)

- **Pack ID:** `pack-shadow-cellar-shinobi` (lives vertically in `src/data/packs/shadowCellarShinobi/`, assets in `public/assets/packs/shadowCellarShinobi/`)
- **Core Engine Spine Added:** `src/systems/abilities/` (`registerDisciplineTrack`, save-safe technique state, HUD/Modal integration) + dynamic toggleable lights in `LightingSystem` + opt-in stealth cones/awareness in `ActionCombatSystem` (zero impact on existing Alderbrook / Vault I enemies).
- **Player Fantasy & Opt-In Loop:** Slip into a rain-slicked teal-night dockside alley beneath Saltwood, learn four tangible Shinobi techniques from a masked mentor, snuff lanterns to carve your own shadow pockets, and outwit or duel patrolling cellar lookouts—completely opt-in with zero instant-fail resets and zero consumable-farming chores.
- **Map / Portal Hooks:**
  - `saltwood_quay_alley` (`32x22`) connects northeast via `cellar_bulkhead` -> `shadow_cellar` (`36x28`, `entry_steps`), plus a one-way unlockable shortcut grate (`alley_grate_north`).
  - `saltwood_quay_alley` includes a locked west coastal arch stub (`harbor_arch_stub`) reserved for future `pack-region2-saltwood-coast` / `pack-world-map-signposts`.
  - Immediate playtest access via **`DEV: Jump Shadow Cellar`** on `CharacterCreator` and `window.__OATH_DEBUG__.jumpShadowCellar()` (isolated `devSaveMode: true` save slot).
- **Data Registries Touched:**
  - `REGISTERED_PACKS` (`PACK_REGISTRY` -> auto-merges `MAP_REGISTRY`, `NPC_REGISTRY`, `QUEST_REGISTRY`, `ENEMY_REGISTRY`, `ITEM_REGISTRY`)
  - `registerDisciplineTrack` (new core ability registry in `src/systems/abilities/`)
  - `registerShop` (lightweight data-driven vendor registry reusing `VisualShopModal`)
  - `registerDialogueRules`, `registerLocaleSlice`, `registerAssetPack`
- **Save-State Slices & Migration Defaults (`schemaVersion: 6`):**
  - Core Ability Spine fields on `GameState`:
    ```ts
    unlockedTechniques: [] as string[],
    equippedTechniques: [null, null, null] as [string | null, string | null, string | null],
    techniqueTiers: {} as Record<string, AbilityVfxTier>,
    ```
  - Pack slice `packs['pack-shadow-cellar-shinobi']` (fact namespace alias: `shadow_cellar.*`):
    ```ts
    {
      alleyGrateOpen: false,
      snuffedLanternIds: [] as string[],
      lesson1Done: false,
      lesson2Done: false,
      lesson3Done: false,
      trialCleared: false,
    }
    ```
- **Quick Manual Test Steps (2-Minute Playtest):**
  1. Load an **existing v5 save** (Alderbrook / Post-Vault I): verify character, gold, gear, runes, and quests hydrate with 0 errors and zero HUD clutter while no techniques are unlocked.
  2. Launch **`DEV: Jump Shadow Cellar`** (confirm main save untouched): sneak past the quay lookout, browse Brack's 2-piece fence shop, enter *The Shadow Cellar*, unlock techniques via Kestrel or `window.__OATH_DEBUG__.unlockTrack('shadow_shinobi')`, snuff a lantern with `Snuff Kunai`, backstab a guard, drop a `Smoke Bomb`, and clear the final trial.
  3. Save mid-cellar (< 2s), reload, and confirm unlocked techniques, equipped slots, snuffed lanterns, shortcut grate, and gear persist cleanly.

---

## 1. Minimal Reusable Ability Spine (`src/systems/abilities/`)

Designed as the smallest clean engine foundation so future mentor packs (`pack-region2-saltwood-coast` Arcane, `pack-monster-contracts` Warrior/Hunter, `pack-region3-amberpine-ridge` Ranger) register tracks in one declarative file with zero core edits.

### 1.1 Declarative Typed Data Shape (`src/systems/abilities/types.ts` & `registry.ts`)

```ts
export type DisciplineTrackId = 'shadow_shinobi' | 'arcane_rune' | 'warrior_hunter' | 'ranger_bow' | string;

export type TechniqueKind = 'active' | 'passive_form';

export interface TechniqueTierNote {
  tier: AbilityVfxTier; // 1 | 2 | 3
  summaryKey: string;   // i18n key (short 1-line description of tangible upgrade)
}

export interface TechniqueDef {
  id: string;                     // e.g. 'tech_smoke_bomb'
  trackId: DisciplineTrackId;
  kind: TechniqueKind;            // 'passive_form' always active once unlocked; 'active' equips into slots 1..3
  nameKey: string;                // i18n key
  shortDescKey: string;           // i18n key (max ~15 words)
  iconId: string;                 // pixel icon key in PixelIcons / pack sprite
  unlockFact: string;             // e.g. 'shadow_cellar.lesson2Done'
  cooldownMs: number;             // 0 for passive_form; short cooldown for active moves
  synergyAnimStyles?: WeaponAnimStyle[]; // e.g. ['daggers_dual'] for bonus feel/damage, never hard-locked
  allowInStealth?: boolean;       // true for Smoke Bomb & Snuff Kunai (do not break crouch)
  tierNotes: [TechniqueTierNote, TechniqueTierNote, TechniqueTierNote];
}

export interface DisciplineTrackDef {
  id: DisciplineTrackId;
  packId: string;
  mentorNpcId: string;
  nameKey: string;
  taglineKey: string;
  accentHex: string;              // stepped pixel badge accent (e.g. '#8e5ce6' for Shadow)
  techniques: TechniqueDef[];     // strictly 3-4 tangible techniques, zero '+2% stat' filler
}
```

**Registry API (`src/systems/abilities/registry.ts`):**
- `registerDisciplineTrack(packId: string, track: DisciplineTrackDef): void`
- `getDisciplineTracks(): DisciplineTrackDef[]`
- `getTechniqueById(id: string): TechniqueDef | undefined`
- `getAllTechniques(): TechniqueDef[]`

**Narrative & Fact Blackboard Integration:**
- Add `'ability.'` and `'shadow_cellar.'` to `ALLOWED_FACT_PREFIXES` in `src/systems/narrative/types.ts` (so `npm run validate:narrative` validates them strictly).
- Add `'pack-shadow-cellar-shinobi': 'shadow_cellar'` to `PACK_NAMESPACE_ALIASES` in `src/systems/narrative/blackboard.ts`.
- Derive live facts inside `buildLiveBlackboard(...)`:
  - `ability.<techId>` (`boolean`): whether technique is unlocked (e.g., `ability.tech_shadow_crouch`).
  - `ability.unlockedCount` (`number`): total unlocked techniques.
  - `ability.track.<trackId>.count` (`number`): count unlocked in that track (lets Kestrel react cleanly when all 4 are mastered!).
- Add composable `NarrativeEffect` variant: `{ type: 'unlockTechnique'; techniqueId: string; autoEquip?: boolean }` (also sets its `tier` to `1` if unset and auto-slots into the first empty slot `0..2` when `kind === 'active'`).

### 1.2 Keybindings Audit & Zero-Conflict Proposal

| Key | Current Binding (`WorldScene.ts` / `App.tsx`) | Proposed Addition | Conflict Check |
| :--- | :--- | :--- | :--- |
| `WASD` / `Arrows` | 8-way movement | Unchanged | None |
| `E` / `Enter` | Interact / confirm / dismiss examine | Unchanged | None |
| `F` / `Left-Click` | Primary weapon strike / combo / Riposte | Triggers `BACKSTAB!` automatically when behind unaware/suspicious/smoke-blinded foe (if `tech_shadow_crouch` unlocked) | Zero conflict; natural single-button feel |
| `Space` | Dodge roll (or interact when focused) | Breaks crouch cleanly on roll | None |
| `Q` / `Right-Click` | Cast active Elemental Rune | Unchanged | None |
| `R` | Cycle active Elemental Rune | Unchanged | None |
| `H` | Quick-heal consumable | Unchanged | None |
| `V` | Cycle `abilityVfxTier` (dev/preview) | **Dev-only / preview gate** (`import.meta.env.DEV` or explicit preview flag so normal players cannot toggle Tier 3 VFX for free mid-fight) | None |
| `I` | Toggle `InventoryModal` (Gear & Satchel) | Houses new compact **`Techniques`** tab (4th tab) | None |
| `J` | Toggle `JournalModal` | Unchanged | None |
| `T` | Cycle Time of Day | Unchanged | None |
| `M` | Global audio mute (`App.tsx`) | Unchanged | None |
| `Esc` | Close active modal | Unchanged | None |
| **`C`** *(NEW)* | *Unused* | **Toggle Shadow Crouch / Stealth Form** (only active once `tech_shadow_crouch` is unlocked; `enableCapture = false`, ignored while locked or editing DOM inputs) | Zero conflict; ergonomic beside `Space`/`F` |
| **`1`, `2`, `3`** *(NEW in world)* | Used *only* inside `DialogueOverlay` (when `isWorldInputLocked() === true`) | **Trigger Equipped Active Technique Slots 1 / 2 / 3** during live play (`!isWorldInputLocked()`, `enableCapture = false`, guarded against DOM inputs) | Zero conflict: `WorldScene` ignores input during dialogue/modals |
| **`K`** *(NEW)* | *Unused* | **Quick-open `Techniques` tab** inside `InventoryModal` (only active once >= 1 technique is unlocked or in dev mode; `enableCapture = false`, guarded against DOM inputs) | Zero conflict; keeps top-right HUD free of extra buttons |

### 1.3 Minimal HUD & `TECHNIQUES` Modal UX (Zero Action-Bar Bloat)

- **Zero clutter before unlock:** If `unlockedTechniques.length === 0`, the HUD looks **100% identical** to today (no empty slots, no locked icons).
- **Compact HUD Pips (once unlocked, outside safe-zone dialogue):**
  - Inside the existing bottom-right `.action-strip`, show only unlocked equipped active slots (max 3 small `22x22` pixel-beveled pills with keycap `[1]`/`[2]`/`[3]`, pixel icon, and stepped vertical cooldown fill).
  - When `tech_shadow_crouch` is unlocked, show a single tiny **`[C]` Stealth-Eye Pip** beside the strip (closed violet eye = hidden in shadow; half-open amber eye = crouched in light; open crimson eye = spotted; dimmed = standing).
- **`TECHNIQUES` View inside existing `InventoryModal` (`[I]` / `[K]`):**
  - Reuses the exact `.rpg-sheet-modal` shell and `.sheet-tabs` strip: `All | Gear | Items | Techniques`.
  - Left column: keeps the hero preview + **3 Equipped Technique Slots (`[1]`, `[2]`, `[3]`)** (click to clear or swap) + active Passive Forms list (`[C] Shadow Crouch`).
  - Right column: clean per-track cards grouped by Discipline (`Shadow / Shinobi`, ready for future `Arcane`, `Warrior`, `Ranger` tabs/headers). Each card shows pixel icon, name, `Tier 1/2/3` pips, short 1-line description, cooldown, and a single `Equip [1/2/3]` or `Active Form` badge. Locked moves show only a subtle silhouette + 1-line mentor hint.

### 1.4 Save-Safe Hydration & `window.__OATH_DEBUG__`

- **Schema Migration (`SCHEMA_VERSION: 5 -> 6`):**
  - Loading any v2–v5 save defaults `unlockedTechniques: []`, `equippedTechniques: [null, null, null]`, `techniqueTiers: {}`, and hydrates `packs['pack-shadow-cellar-shinobi']` via `defaultSaveState()`.
  - Equip hydration strips any unknown/unowned technique IDs safely so disabling a pack never crashes an existing save.
- **Effective VFX Tier Rule:**
  - Each technique reads `Math.max(techniqueTiers[id] ?? 1, abilityVfxTier)` so natural mentor upgrades (`1 -> 2 -> 3`) persist per technique while `[V]` / settings `T1/T2/T3` still lets players or devs preview all 3 tiers anytime.
- **New `window.__OATH_DEBUG__` Methods:**
  - `unlockTechnique(id: string)` / `lockTechnique(id: string)` / `toggleTechnique(id: string)`
  - `unlockTrack(trackId: string)` (unlocks all 4 moves in the track and equips the 3 actives to slots `1..3`)
  - `setTechniqueTier(id: string, tier: 1 | 2 | 3)`
  - `jumpShadowCellar()` (starts isolated `devSaveMode: true` session at `saltwood_quay_alley`)

---

## 2. Shadow / Shinobi Track (Track #1 — 4 Concrete *Tenchu 2 / Metin 2* Moves)

All 4 moves start **locked** on normal saves until learned in *The Shadow Cellar* (or toggled via `window.__OATH_DEBUG__`). Zero weapon hard-locks: any blade works, while `daggers_dual` (`Duskwood Dirk`, `Twin Night-Steel Tanto`) receives crisp visual & crit synergy.

| # | ID & Name | Kind | Key / Slot | Cooldown / Cost | Unlock Beat | Core Gameplay Feel | `abilityVfxTier` `1 -> 3` Scaling |
| :- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `tech_shadow_crouch` **Shadow Crouch & Backstab** | `passive_form` | `C` toggle + `F` behind foe | None (toggle) | `shadow_cellar.lesson1Done` (Kestrel intro) | Quiet muffled footsteps (no dust), `62%` walk speed, tiny pixel crouch squash. In shadow pockets (`isPointInShadow`), guard sight radius shrinks `88px -> 28px`. Striking an `unaware`, `suspicious`, or `smoke_blinded` foe from behind triggers **`BACKSTAB!`** (`2.4x` dmg, instant posture break, `65ms` hitstop). | **T1:** `2.4x` crit + violet spark burst.<br>**T2:** `72%` crouch speed + wider stepped slash flash.<br>**T3:** `2.7x` crit + crimson-violet X-flash + brief `0.4s` shadow fade on kill. |
| 2 | `tech_smoke_bomb` **Smoke Bomb** | `active` | Slot `1`/`2`/`3` | **12s cooldown** *(recommended — see note below)* | `shadow_cellar.lesson2Done` (Training alcove) | Drops a stepped pixel smoke cloud (`42px` radius, `4.5s`) at the player's feet without breaking crouch. Immediately breaks enemy LOS, drops `alert -> suspicious`, applies `smoke_blinded` (`2.5s`) to foes inside so you can re-stealth, flank-backstab, or disengage cleanly. | **T1:** `42px` cloud (`4.5s`).<br>**T2:** `52px` bilayer cloud (`5.5s`) + brief enemy cough stagger.<br>**T3:** `58px` violet-ash cloud (`6.0s`) that also **snuffs lanterns** inside its radius. |
| 3 | `tech_snuff_kunai` **Snuff Kunai** | `active` | Slot `1`/`2`/`3` | **4.5s cooldown** | `shadow_cellar.lesson3Done` (Pre-patrol lesson) | Defaults to **facing direction + gentle narrow-cone snap** to nearest lit lantern/guard ahead (`128px` range, usable from crouch; uses pointer only when actively aiming/clicking).<br>- **Hits lit lantern:** snuffs it (`LightingSystem.setLightEnabled(id, false)`), expanding your shadow pocket & drawing nearest guard's gaze for `3.5s`.<br>- **Hits wall/crate/floor:** metallic *clink* lure turns nearest `unaware` guard toward the spot (`4s`).<br>- **Hits enemy:** `0.5x` chip dmg + interrupts active `telegraph`! | **T1:** Single pixel kunai.<br>**T2:** Faster throw + glint trail + `1s` stun on telegraph interrupt.<br>**T3:** Twin-fan kunai (can snuff 2 adjacent lanterns or interrupt + expose). |
| 4 | `tech_night_step` **Night-Step Ambush** | `active` | Slot `1`/`2`/`3` | **9s cooldown** | `shadow_cellar.trialCleared` (Final trial mastery) | Snappy `64px` shadow-blink lunge with collision-safe placement chain (**`behind target -> left/right flank -> front melee range`** so blinking near walls/crates/water never clips out of bounds!) into a rapid cross-slash (`1.65x` ATK, unblockable from rear, `+20%` synergy with `daggers_dual` weapons `Duskwood Dirk` / `Twin Night-Steel Tanto`). | **T1:** 1 violet afterimage + crisp cross-slash smear.<br>**T2:** 2 afterimages + wide twin crescent smear + `3` posture break.<br>**T3:** 3 phantom afterimages + wide violet-white X-smear + stepped pixel ring burst. |

> **Recommendation on Smoke Bomb (Cooldown vs. Consumable Restock):**
> **Choose Short Cooldown (`12s`) with zero mandatory ammo consumption.** Under our zero-chore guardrail, finite smoke bombs create "too good to use" hoarding and force tedious vendor runs if a player runs dry mid-cellar. Instead, Brack's Under-Dock Fence can sell an optional **Ash-Vial** consumable (`20g`) that instantly refreshes all active technique cooldowns for aggressive chain plays. *(Listed in Section 6 for your confirmation.)*

---

## 3. Two-Map Slice & Tactile Stealth Loop

### 3.1 Immediate Visual & Audio Palette Shift (Zero Mixels / Zero Smooth Blurs)

- **New `LightingPreset` values in `src/types/game.ts` & `LightingSystem.ts`:**
  - `'coastal_night'` (*Saltwood Quay — Back Alley*): Deep teal sea-mist wash (`#102430`, alpha `0.54`), stepped warm amber hanging lantern halos (`fx_halo_sm` / `fx_halo_md`, `#ffad4a`), contrasted against cool blue-violet unlit alley shadow pockets (`#15122b`).
  - `'cellar_undercroft'` (*The Shadow Cellar*): Soot-indigo cellar shade (`#121122`, alpha `0.52`), crisp stepped candle/lantern pools (`#ffa642`), stark dark pockets behind crates and beneath catwalks.
- **Dynamic Toggleable Lights (`LightingSystem` upgrade):**
  - `addWarmLight(x, y, radius, opts?: { id?: string; enabled?: boolean })` registers toggleable light handles with **map-prefixed IDs** (`quay_L1`, `cellar_L2`..`cellar_L7`, plus `cellar_practice_L0`) so T3 Smoke Bomb snuffs never collide across maps.
  - `setLightEnabled(id: string, enabled: boolean)` toggles a lantern's stepped pixel halo immediately (persisted in `packs['pack-shadow-cellar-shinobi'].snuffedLanternIds`).
  - `isPointInShadow(x: number, y: number): boolean` performs a fast geometric check against active lights (`dist > radius * 0.82` for all enabled lights on night/cellar maps) — zero slow canvas pixel reads, 100% deterministic. When `isPointInShadow(player.x, player.y)` is true, apply a subtle cool/dark stealth tint on the player sprite for immediate shadow-pocket readability.
- **New `AmbientSceneProfile` beds in `AudioSystem.ts`:**
  - `'coastal_alley'`: soft harbor tide lap + distant creaking mooring timber + light drizzle hush.
  - `'shadow_cellar'`: muffled subterranean drip + low candle-draft hum.
- **New Stealth SFX hooks:** muffled cloth crouch footsteps (`stealth: true`), `smoke_poof`, `kunai_throw`, `kunai_clink`, `lantern_snuff`, `backstab_crit`, `guard_suspicious` (low woodblock pip), `guard_alert` (sharp steel sting).

### 3.2 Stealth Awareness & Zero-Instant-Fail Rules

Only enemies with an optional `stealthProfile` on `EnemyDefinition` / `MapEnemySpawn` (Cellar Watch & Quay Lookout) use patrol waypoints and vision cones—existing Alderbrook and Vault I encounters remain untouched.

1. **Two-Band Stepped Pixel Vision Cone (`depth: 4`, shared foot-hitbox origin):** Drawn in two discrete bands from the exact same `getFeetCenter` origin and range constants as detection math (blocked by `int_wall`, solid crates, and pillars using a `~7px` vision-ray margin, and hidden while `smoke_blinded`):
   - **Inner close band (`0 -> 55%`, `~3.0` tiles / `48px` on Watch, `51px` on Captain):** brighter fill + 1px stepped arc edge — always dangerous, even crouched in shadow!
   - **Outer band (`55% -> 100%`, `3.0 -> 5.5` tiles):** fainter fill — safe to skirt crouched in shadow, risky when standing or lit.
2. **State Machine (`unaware` -> `suspicious` -> `alert`, `TILE_SIZE = 16`):**
   - **Standing (`100%` cone, `88px`/`5.5` tiles):** fast `~0.40s` fill (+ `2.0`-tile / `32px` upright rear hearing).
   - **Crouched in light (`80%` cone, `70px`/`4.4` tiles):** moderate `~0.75s` fill (`~0.30s` face-to-face within `2.25` tiles / `36px`).
   - **Crouched in shadow (`55%` inner band, `48px`/`3.0` tiles):** outer band safely skirtable; inner rim fills in `~1.05s`; close face-to-face (`<= 2.25` tiles / `36px`) fills fast in `~0.30s`.
   - **360° Moving Bump Check (`0.875` tiles / `14px`):** brushing into a guard while moving raises `?` cleanly without clipping through them (leaving generous `~24–32px` rear melee reach for `BACKSTAB!`).
   - **Zero Instant-Fail:** Reaching `alert` (`!`) transitions cleanly into duel combat; **Smoke Bomb** breaks sight even point-blank and drops `alert -> suspicious` (`smoke_blinded` `2.5s`), or breaking LOS (`> 150px` for `4s`) resets patrol.
   - **Non-Respawning by Default:** Defeated guards are recorded in `defeatedSpawns` per our core rule (with an optional repeatable sparring toggle via Kestrel after clearing the trial if the player wants to practice moves).

### 3.3 Map 1 — `saltwood_quay_alley` (*Saltwood Quay — Back Alley*, `32x22`)

- **Flags:** `isSafeZone: false`, `isInterior: false`, `lightingPreset: 'coastal_night'`.
- **Theme:** Wet slate cobbles, weathered timber pier planks over animated dark harbor water along south (`y = 18..21`), swaying mooring ropes, rain-mist pixel particles, warm amber hanging lanterns vs. indigo shadow alcoves.

```text
   0         10        20        31
 0 ################################  <- Dark Warehouse Walls
 2 ##  [Shortcut Grate]##  [Cellar]  <- NE: Hidden Cellar Bulkhead (x=27,y=5)
 5 ##  (Locked w/in)   ##  Bulkhead     Scratched crescent-blade mark + lantern
 7 ##..[Crate Shadow]..####..####..
 9 [Harbor Arch Stub]        [L1]    <- [L1] Snuffable hanging lantern
11  (West Spawn)  -->  prints  G1    <- G1: Quay Lookout patrolling pier choke
13 ##..[Crates].......[Crate Shadow]
15 ## [Brack: Fence]  [Pier Planks]  <- SW Shadow Alcove: Under-Dock Fence shop
17 ~~~~~~[Mooring]~~~~~~[Mooring]~~  <- Timber edge + swaying ropes
19 ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~  <- Animated dark sea water (teal-indigo)
21 ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
```

- **Environmental Storytelling (Zero Text Dumps):**
  - West: Locked stone arch (`harbor_arch_stub`) -> 1-line inspect: *"Saltwood Harbor gate — barred until the coastal road opens."* (future portal to `pack-region2-saltwood-coast`).
  - Breadcrumbs: Wet bootprints (`muddy_prints`) + a snagged crimson scarf thread on a dock crate + dim blue-chalk crescent mark beside the NE bulkhead.
  - Shortcut Loop: `alley_grate_north` opens from the cellar's upper drainage passage, cutting future trips from the quay to the mentor alcove in half.

### 3.4 Map 2 — `shadow_cellar` (*The Shadow Cellar*, `36x28`)

- **Camera Note:** Set **`isInterior: false`** (just like `vault1_cistern`!) with `int_wall` borders and `lightingPreset: 'cellar_undercroft'` so `WorldScene`'s follow-camera tracks the player smoothly across all `36x28` tiles without edge clipping.
- **Multi-Route Sandbox (NOT a Linear Hallway):**
  - **Entry Steps (SW, `x=5, y=24`)** -> opens directly into the quiet **Mentor Alcove & Training Room (West, `x=3..12, y=14..25`)**, where **Kestrel** waits beside a **Practice Dummy** (`training_dummy`), a **harmless relightable practice lantern (`cellar_practice_L0`)** for testing `Snuff Kunai`, and a low brazier.
  - **Out-of-Order Lesson Safety:** Beating the Cellar Captain early never locks out Kestrel's earlier lesson rewards (`wpn_dusk_dirk`, `tech_shadow_crouch`, `tech_smoke_bomb`, `tech_snuff_kunai`)—Kestrel's dialogue rules always grant any missing lesson moves/dirk cleanly.
  - **Central Undercroft Vault (Center/East, `x=13..32, y=11..25`):** Three distinct paths through 2–3 patrolling **Cellar Watch** guards (`G2`, `G3`, optional `G4`) with 4 map-prefixed snuffable hanging lanterns (`cellar_L2..cellar_L5`) and crate shadow islands:
    1. **Upper Wooden Catwalk Loop (North-Center):** Raised timber walkway with a side iron grate leading to the **Hidden Grate Alcove Chest** (`arm_shadow_garb` — *Shadow-Strap Shinobi Wrap*) and the back-latch to `alley_grate_north`.
    2. **Mid Crate-and-Lantern Floor:** Snuff `cellar_L2`/`cellar_L3` with `Snuff Kunai`, lure `G2` with a wall clink, and chain `BACKSTAB!` takedowns or slip past unseen.
    3. **South Flooded Drain Bypass:** Tight dark stone rim hugging the shadow wall where crouching keeps detection at `28px`.
  - **Final Stealth-Duel Trial Chamber (NE, `x=24..33, y=2..9`):** Pillar-ringed candlelit sparring pit with 2 snuffable corner lanterns (`cellar_L6`, `cellar_L7`) and the nimble masked **Cellar Captain** (`enemy_cellar_captain`, `isBoss: true`).
  - **Optional Post-Trial Sparring:** After `shadow_cellar.trialCleared`, Kestrel offers a `[Practice Spar]` choice that resets the Cellar Captain and relights `cellar_L6`/`cellar_L7` with zero duplicate reward drops.

```text
   0          12         24         35
 0 ####################################
 2 ## [Exit->Alley]  [Grate Chest]   ##  <- Chest: Shadow-Strap Shinobi Wrap
 4 ##  (Shortcut)    ====Catwalk==== ##  <- [Final Trial Arena: x=24..33, y=2..9]
 7 ##        +-------+  [L4]  +----+ ##     Masked Cellar Captain (Boss Duel)
 9 ######### |  [G2]          [L5] | ##     2 snuffable corner lanterns + pillars
11 ##        |  [Crates]   [G3]    | ##
14 ## [Kestrel]  [L2]    [Crates]  | ##  <- West: Quiet Mentor Alcove (Safe spot)
17 ## [Dummy]                      | ##     Practice Backstab/Smoke/Kunai safely
20 ## [Brazier]  [L3]   [Drain Rim]| ##  <- South dark drain bypass route
24 ## [Entry Steps] ###############  ##  <- Portal back to Saltwood Quay Alley
27 ####################################
```

### 3.5 Anti-Bloat Boss / Trial Design: Masked Cellar Captain (`enemy_cellar_captain`)

- **Duration:** Fast, tense **~35–55s** duel (`maxHp: 115`, `maxPosture: 4`, `hasFrontalGuard: true`, `archetype: 'flanker'`, `weakElement: 'shadow'`).
- **Tactical Counter Loop (Rewards Every Learned Technique):**
  - Blocks mindless frontal spam with twin parrying steel (`GUARD`).
  - **Snuff Kunai** on either corner lantern (`L6`/`L7`) darkens half the pit, letting you crouch into shadow and slip behind for a `BACKSTAB!` posture shatter.
  - **Smoke Bomb** cancels his rapid dash-telegraph and leaves him `smoke_blinded` (`2.5s`) — wide open for a guaranteed flank punish!
  - **Perfect Dodge Riposte (`Space -> F`)** or **Shadow Rune (`Q`)** also cracks his guard cleanly, so players can win with pure combat mastery OR pure stealth tactics.
- **Rewards:** Drops `clk_midnight` (**Midnight Cape**) + `60g`, sets `shadow_cellar.trialCleared = true`, and triggers Kestrel's final mastery dialogue granting **`tech_night_step`** + **`wpn_twin_tanto`** (**Twin Night-Steel Tanto**).

### 3.6 Cast, Quest & Declarative EN/IT Narrative Sample

- **NPCs (2 new, grounded Aurelian tone):**
  1. **`npc_kestrel`** — **Kestrel** (*Cellar Blade / Shadow Mentor*, `role: 'companion'`, `behavior: 'watch'`). Crisp, laconic, dry humor; speaks in light-and-breath metaphors.
  2. **`npc_brack`** — **Brack** (*Under-Dock Fence*, `role: 'merchant'`, `behavior: 'idle'`). Raspy salt-stained smuggler who hates bright lanterns and respects quiet boots.
- **Side Quest (`sq_shadow_cellar_trial`, `category: 'side'`, `region: 'Saltwood Quay'`):**
  - Stage 1 (`find_cellar`): *"Follow the damp prints along Saltwood Quay to the hidden cellar."*
  - Stage 2 (`learn_basics`): *"Meet Kestrel in the Shadow Cellar and test your footing."*
  - Stage 3 (`pass_trial`): *"Reach the inner pit and best the Cellar Captain."*
- **EN + IT Sample Lines (Straight ASCII Quotes, <= 25 Words, Gender-Aware IT `{ m, f }`):**
  - `dlg.kestrel.intro`:
    - EN: `"Quiet boots. Good. Lanterns make cowards brave, {playerName}--snuff the flame and watch them blink."` (16 words)
    - IT: `{ m: "Passi leggeri. Bene, {playerName}. Sei pronto a spegnere qualche lanterna?", f: "Passi leggeri. Bene, {playerName}. Sei pronta a spegnere qualche lanterna?" }` (11 words)
  - `dlg.brack.intro`:
    - EN: `"Keep your hood low and coin dry. I stock two fine pieces--no questions, no receipts."` (15 words)
    - IT: `{ m: "Tieni il cappuccio basso, straniero. Ho solo due pezzi buoni--niente domande.", f: "Tieni il cappuccio basso, straniera. Ho solo due pezzi buoni--niente domande." }` (12 words)

---

## 4. Anti-Bloat Gear Split, Shop Hook & Asset Audit

### 4.1 Strict 6-Item Shinobi Gear Distribution (Max 2 Gear Pieces in Shop!)

All 6 Shinobi gear items **already exist in `src/data/items.ts`** (`availability: 'shadow_mentor'`) and **all 6 already have baked PNG + JSON sprite sheets in `public/assets/packs/core/`**. Zero new gear clones needed!

| Source | Item ID | Item Name | Slot | Existing Core PNG/JSON Reused |
| :--- | :--- | :--- | :--- | :--- |
| **Under-Dock Fence Shop (Brack)** *(Gear 1/2)* | `hat_shinobi` | Shadowblade Mask & Cowl | `headgear` | `acc_shinobi_mask` |
| **Under-Dock Fence Shop (Brack)** *(Gear 2/2)* | `clk_flutter_scarf` | Fluttering Shinobi Scarf | `cloak` | `cloak_long_scarf_front/back` |
| **Under-Dock Fence Shop (Brack)** *(Consumables)* | `cons_brine_tonic` *(new)*, `cons_ash_vial` *(new, optional)* | Saltwood Herbal Tonic (+30 HP, 18g), Ash-Vial (resets tech cooldowns, 20g) | `consumable` | PixelIcon only (no character sheet) |
| **Under-Dock Fence Shop (Brack)** *(Dark Coastal Dyes)* | Dye Vat tab (2 curated tones) | **Sea-Mist Teal** & **Abyssal Ink** (append-only indices in `palettes.ts`, 14g) | `dye` | Existing palette-swap pipeline |
| **Earned: Entry / Lesson 1 Reward (Kestrel)** | `wpn_dusk_dirk` | Duskwood Dirk | `weapon` | `wpn_dusk_dirk`, `held_dagger`, `sheath_dagger`, `smear_daggers_dual` |
| **Earned: Hidden Grate Alcove Chest** | `arm_shadow_garb` | Shadow-Strap Shinobi Wrap | `armor` | `body_male_shinobi_wrap`, `body_female_shinobi_wrap` |
| **Earned: Final Stealth-Duel Trial Drop** | `clk_midnight` | Midnight Cape | `cloak` | `cloak_cape_front/back` |
| **Earned: Shadow Track Completion (Kestrel)** | `wpn_twin_tanto` | Twin Night-Steel Tanto | `weapon` | `wpn_twin_tanto`, `held_dual_daggers`, `sheath_dual_daggers`, `smear_daggers_dual` |

### 4.2 Reusable Data-Driven Shop Hook (Zero Duplicate Modals)

- Generalize `openShop` in `src/systems/narrative/types.ts` from `shopId: 'tailor'` to `shopId: string` validated against a small `SHOP_REGISTRY` (containing `'tailor'` and `'shadow_fence'`, plus future regional vendors).
- Add optional `allowedOutfitDyeIndices?: number[]` and `allowedCloakDyeIndices?: number[]` props to `VisualShopModal.tsx` so Brack's Dye Vat shows **only** the 2 curated dark coastal dyes (keeping Corin's full Alderbrook palette distinct!).
- Append 2 dark coastal ramps to the **end** of `OUTFIT_RAMPS` (indices `8, 9`) and `CLOAK_RAMPS` (indices `4, 5`) in `src/data/palettes.ts`—strictly append-only so zero existing save indices ever shift.

### 4.3 Asset Reuse vs. Genuinely New Assets

- **Reused As-Is from `public/assets/packs/core/` (0 new work):**
  - All 6 Shinobi gear layers & weapon sheets (`wpn_dusk_dirk`, `wpn_twin_tanto`, `body_*_shinobi_wrap`, `acc_shinobi_mask`, `cloak_long_scarf_*`, `cloak_cape_*`, `smear_daggers_dual`, `held_*`, `sheath_*`).
  - Existing props (`crate`, `barrel`, `muddy_prints`, `prop_chest_closed/open`, `fx_halo_sm/md/lg`, `fx_pixel`).
- **Genuinely New Pack-Scoped PNG + JSON Assets (`public/assets/packs/shadowCellarShinobi/{sheets,manifests}/`):**
  1. `npc_kestrel` (`32x40`, 4x4) — Masked Shinobi Mentor sheet & manifest.
  2. `npc_brack` (`32x40`, 4x4) — Under-Dock Fence sheet & manifest.
  3. `enemy_cellar_watch` (`32x40`, 4x4) — Patrol Lookout enemy sheet & manifest.
  4. `enemy_cellar_captain` (`32x40`, 4x4) — Masked Cellar Captain trial boss sheet & manifest.
  5. `fx_smoke_cloud` (`32x32`, 4 frames) — Stepped pixel smoke puff & lingering ring (no blur!).
  6. `fx_kunai` (`16x16`, 4 frames) — Crisp thrown kunai & steel glint.
  7. `fx_stealth_eye` (`16x12`, 3 frames) — Closed / half-open / alert pixel eye pip.
- **Minimal Tile/Prop Additions (`tilesetBuilder.ts` & `propBuilder.ts`):**
  - Reusable coastal/cellar ground tiles (`wet_cobble`, `dock_plank`, `deep_sea_water`, `catwalk_wood`) — directly reusable by future `pack-region2-saltwood-coast`!
  - Props (`hanging_lantern_lit` / `hanging_lantern_snuffed`, `mooring_post`, `alley_grate_closed` / `alley_grate_open`, `training_dummy`, `harbor_arch_stub`).
  - All baked via `npm run assets:export` and verified with `npm run validate:assets`.

---

## 5. Fast Access, Pack Isolation & Two-Pass Implementation Plan

### 5.1 Reachability & Dev Fast-Jump

- **`DEV: Jump Shadow Cellar`** button on `CharacterCreator.tsx` (visible in `DEV` mode beside `DEV: Jump Post-Vault I`) + `window.__OATH_DEBUG__.jumpShadowCellar()`:
  - Sets `devSaveMode: true` (writes only to `oath_and_vault_dev_save_v1`, never overwriting `oath_and_vault_save_v3`).
  - Spawns at `saltwood_quay_alley` (`west_harbor_arch`) with `Traveler's Iron Blade`, `Roadside Tunic`, `120g`, 2 ciders, and all 4 Shadow techniques **still locked** (so the natural unlock flow is testable immediately, while `window.__OATH_DEBUG__.unlockTrack('shadow_shinobi')` unlocks all 4 in 1 console call!).
- **Future World Integration (Zero Rework Later):**
  - When `pack-world-map-signposts` and `pack-region2-saltwood-coast` ship, Saltwood Harbor's under-dock grate portal targets `{ targetMapId: 'saltwood_quay_alley', targetSpawnId: 'west_harbor_arch' }` and unlocks `harbor_arch_stub` declaratively—zero edits to `shadowCellarShinobi` internals.

### 5.2 Pack File Layout (Strict Vertical Isolation)

```text
src/systems/abilities/
  types.ts               # DisciplineTrackDef, TechniqueDef, TechniqueKind
  registry.ts            # registerDisciplineTrack(), lookup helpers
  index.ts

src/data/packs/shadowCellarShinobi/
  index.ts               # PackDefinition + registerDisciplineTrack + registerShop + registerLocaleSlice + registerDialogueRules + registerAssetPack
  track.ts               # Shadow / Shinobi 4-technique declarative track definition
  maps.ts                # saltwood_quay_alley (32x22) + shadow_cellar (36x28)
  npcs.ts                # npc_kestrel, npc_brack
  enemies.ts             # enemy_cellar_watch, enemy_cellar_captain (with stealthProfile)
  items.ts               # cons_brine_tonic, cons_ash_vial (reuses 6 Shinobi gear items from src/data/items.ts)
  quests.ts              # sq_shadow_cellar_trial
  dialogueRules.ts       # Pure declarative DialogueRule[] (Kestrel lessons, trial, Brack fence)
  locales.ts             # Pure declarative EN + IT dictionary (straight ASCII, gender-aware IT)

public/assets/packs/shadowCellarShinobi/
  manifests/             # npc_kestrel, npc_brack, enemy_cellar_watch, enemy_cellar_captain, fx_smoke_cloud, fx_kunai, fx_stealth_eye
  sheets/                # Baked deterministic PNGs
```

### 5.3 Clean Pass Split

#### Pass A — Minimal Ability Spine, UI & Debug Hooks (Zero Map/Content Sprawl)
- **Scope:**
  1. Create `src/systems/abilities/{types,registry,index}.ts` with `registerDisciplineTrack`.
  2. Extend `src/store/gameStore.ts` (`schemaVersion: 6` save-safe hydration for `unlockedTechniques`, `equippedTechniques`, `techniqueTiers`; actions `unlockTechnique`, `lockTechnique`, `equipTechnique`, `unequipTechnique`, `setTechniqueTier`; `unlockTechnique` narrative effect; `window.__OATH_DEBUG__` helpers).
  3. Extend `src/systems/narrative/{types,blackboard}.ts` and `scripts/validateNarrative.ts` with `'ability.'` prefix, `SHOP_REGISTRY` check, and `unlockTechnique` effect validation.
  4. Wire `WorldScene.ts` keybindings (`C` crouch toggle, `1`/`2`/`3` active technique trigger, `K` quick-open Techniques tab) and core ability execution hooks in `ActionCombatSystem.ts` + `gameEvents.ts`.
  5. Add compact **`Techniques`** tab to `InventoryModal.tsx` and minimal unlocked-only pips + stealth-eye indicator to `HudOverlay.tsx`.
  6. Generalize `VisualShopModal.tsx` with `SHOP_REGISTRY` + `allowedOutfitDyeIndices` / `allowedCloakDyeIndices` and append 2 dark coastal dye ramps to `src/data/palettes.ts`.
- **Pass A Verification:** `npm run typecheck`, `npm run validate:narrative`, `npm run build`, plus verify existing v5 saves hydrate cleanly with zero visible HUD change when 0 techniques are unlocked.

#### Pass B — `pack-shadow-cellar-shinobi` (Maps, Dynamic Shadow Lighting, Stealth AI, Mentor & Assets)
- **Scope:**
  1. Upgrade `LightingSystem.ts` with `'coastal_night'` & `'cellar_undercroft'` presets, toggleable light handles (`setLightEnabled`), and `isPointInShadow(x, y)`.
  2. Add opt-in stealth AI (`unaware -> suspicious -> alert`, stepped pixel vision cones, `BACKSTAB!` crit, smoke-cloud LOS break, kunai lantern-snuff & lure) to `ActionCombatSystem.ts` and stealth SFX/ambient beds to `AudioSystem.ts`.
  3. Add minimal coastal/cellar ground tiles & props (`wet_cobble`, `dock_plank`, `deep_sea_water`, `catwalk_wood`, snuffable `hanging_lantern`, `mooring_post`, `alley_grate`, `training_dummy`, `harbor_arch_stub`) to `tilesetBuilder.ts`, `propBuilder.ts`, and `WorldScene.ts`.
  4. Bake the 7 new PNG/JSON assets into `public/assets/packs/shadowCellarShinobi/` via `scripts/assets/` (`npm run assets:export` + `npm run validate:assets`).
  5. Author the vertical pack under `src/data/packs/shadowCellarShinobi/` (track, 2 maps, 2 NPCs, 2 enemies, 2 consumables, 1 quest, declarative dialogue rules, EN+IT locales) and register in `src/data/registries.ts`.
  6. Add **`DEV: Jump Shadow Cellar`** to `CharacterCreator.tsx` and `window.__OATH_DEBUG__.jumpShadowCellar()`.
- **Pass B Verification:** `npm run assets:export`, `npm run validate:assets`, `npm run validate:narrative`, `npm run typecheck`, `npm run build`, plus full manual 2-minute stealth/duel/save-reload playtest.

---

## 6. Locked Decisions & Refinements

1. **Smoke Bomb Resource Model (Locked):** Short **`12s` cooldown** (zero ammo chores) + optional Fence-sold **`Ash-Vial` (`20g`)** consumable that refreshes active technique cooldowns.
2. **`Techniques` UI Placement (Locked):** **4th tab inside `InventoryModal` (`[I]`)** + direct shortcut **`[K]`** (active once >= 1 technique is unlocked or in dev mode). Zero extra top-right HUD buttons.
3. **NPC Names (Locked):** **Kestrel** (masked Shinobi Mentor) and **Brack** (Under-Dock Fence), kept untranslated as proper names in `en` and `it`.
4. **Post-Trial Sparring (Locked):** Optional `[Practice Spar]` rematch via Kestrel after `shadow_cellar.trialCleared` (resets Cellar Captain + relights `cellar_L6`/`cellar_L7`, zero duplicate drops).
5. **Implementation Refinements (Locked):**
   - `Snuff Kunai` defaults to facing direction + gentle narrow-cone snap to nearest lit lantern/guard ahead; pointer aiming used only on active pointer click/aim.
   - `Night-Step Ambush` uses collision-safe fallback placement (`behind target -> left/right flank -> front melee range`).
   - Lantern IDs are map-prefixed (`quay_L1`, `cellar_L2`..`cellar_L7`, `cellar_practice_L0`); vision rays use a `~6–8px` wall/crate margin; subtle cool/dark player tint renders when `isPointInShadow(x, y)` is true.
   - `[V]` `abilityVfxTier` cycling is gated behind dev/preview mode so normal players cannot toggle Tier 3 VFX for free; beating the Cellar Captain early never locks out earlier Kestrel lesson rewards.
   - `C`, `K`, `1`, `2`, `3` bypass Phaser `preventDefault()` captures (`enableCapture = false`) and ignore presses whenever `isWorldInputLocked()` or a DOM text input is focused.
