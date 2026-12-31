# Blueprint Spec: World Map (`pack-world-map-signposts`), Region II (`pack-region2-saltwood-coast`) & Arcane Track (`arcane_rune`)

> **Status:** Approved Blueprint (Pass A Implementing Now; Pass B & C Queued)
> **Scope:** Reusable Crossroads Signpost & Pixel Parchment World Map (`pack-world-map-signposts`) + Region II Biome (`Saltwood Cliff Road`, `Saltwood Harbor`, `Vault II: The Tide-Sunken Sanctum`) + Discipline Track #2 (`arcane_rune` plugging into `src/systems/abilities/`) + activating the `RUNE` stat cleanly across existing Arcane gear.
> **Design Pillars:** *Blood & Wine* sunlit coastal contrast × *Zelda* tide-lock spatial puzzles × *RDR2* chore-free freedom; anti-bloat prose (`<= 25` words/box, 1-line inspections); strict stepped pixel lighting (zero smooth blurs); 4-stat ceiling (`ATK`, `DEF`, `RUNE`, signed `STEALTH`) + weapon-native burst; `en` + `it` `registerLocaleSlice` parity (straight ASCII quotes, gender-aware Italian); 100% save-safe (`schemaVersion: 6 -> 7`).

---

## 1. Map Scale & Format Recommendation (Answer First)

We want Region II to feel genuinely larger and airier than earlier `32x22` / `36x28` test pockets:
- **Saltwood Cliff Road:** `56x36` tiles (`896x576` virtual px — 2.8x the area of `saltwood_quay_alley`)
- **Saltwood Harbor:** `44x32` tiles (`704x512` virtual px — terraced coastal town + piers)
- **Vault II — The Tide-Sunken Sanctum:** `44x36` tiles (`704x576` virtual px, `isInterior: false` for smooth follow-camera)

### Comparison: Layered Declarative TS Modules vs. Tiled `.tmj` JSON

| Dimension | Option A: Layered Declarative TS + Compact ASCII Grid Helper | Option B: Tiled `.tmj` JSON Importer |
| :--- | :--- | :--- |
| **`tilesetBuilder.ts` Compatibility** | **Native 100% fit.** Feeds `GroundTileType[][]` directly into `bakeAutotiledGround()` (4 deterministic tile variants, 8-neighbor rounded borders, layered cliffs/beaches, animated water). | Requires exporting a static PNG tileset atlas for Tiled + mapping numeric GIDs back to `GroundTileType`, or bypassing our procedural autotiler. |
| **Authoring Speed & Readability** | A `56x36` terrain grid expressed via a 1-char legend (`parseTerrainGrid(rows, legend)`) is **36 visually readable lines** (a live ASCII mini-map in-editor — zero bloated TS array literals). | Fast visual painting in Tiled GUI for huge organic maps (`70x50+`), but adds external binary/GUI round-trips and JSON diff noise. |
| **`PuzzleSystem` & Type Safety** | Compile-time TypeScript validation on every `GroundTileType`, `PropKind`, `NpcId`, `EnemyId`, `PortalDef`, and tile coordinate used by `PuzzleSystem`. | Object-layer properties are untyped strings at edit time; requires writing a custom `.tmj` parser + schema validator. |
| **`validate:assets` & Pipeline Impact** | **Zero pipeline churn.** `scripts/validateAssets.ts` continues validating character/NPC/enemy/weapon/FX PNG+JSON manifests strictly. | Needs new tileset baking + `.tmj` validation hooks in `scripts/assets/` and `scripts/validateAssets.ts`. |

### Concrete Recommendation Before Pass B (Locked)

**Choose Option A: Layered Declarative TS Map Modules backed by a tiny shared `src/data/mapBuilder.ts` helper** (`parseTerrainGrid(rows, legend)` + `paintRect` / `paintStrip`), organizing each map file into clean declarative layers (`terrain`, `buildings`, `props`, `puzzles`, `npcs`, `enemies`, `chests`, `portals`).

- **Strict Validation Contract:** `parseTerrainGrid(rows, legend)` **must throw loudly** on any mismatched row width or unknown legend character so map authoring mistakes fail immediately at load/validation time.
- **Why:** It delivers genuinely large `56x36` / `44x36` maps immediately with **zero bloated TS literals**, keeps our 8-neighbor autotiler and `PuzzleSystem` 100% native, preserves strict `npm run typecheck` + `npm run validate:assets`, and defers Tiled `.tmj` evaluation cleanly to Region III (`pack-region3-amberpine-ridge`, `70x50+` highlands) if/when GUI authoring pays for itself.

---

## 2. Minimal World Map & Signposts (`pack-world-map-signposts`)

### 2.1 DLC Pack Spec Summary (Template Contract)

- **Pack ID:** `pack-world-map-signposts` (lives vertically in `src/data/packs/worldMapSignposts/`, with tiny content-agnostic registry in `src/systems/worldMap/`)
- **Player Fantasy & Opt-In Loop:** Walk up to any physical wooden **Crossroads Signpost**, unfold a warm pixel-parchment map of discovered Aurelian landmarks (zero icon spam), and fast-travel cleanly between regions—with 3 brief, optional roadside vignettes you can stop for or skip in 1 click.
- **Map / Portal Hooks (Zero Cross-Pack Edits):**
  - Core `src/systems/worldMap/` exposes declarative hooks:
    - `registerWorldMapNode(packId, node)`
    - `registerSignpostBinding(mapId, propId, nodeId)`
    - `registerRoadVignette(packId, vignette)`
    - `registerPortalOverride(mapId, propId, portalDef)` *(used in Pass B to unlock `saltwood_quay_alley`'s `quay_harbor_arch` with zero edits to `shadowCellarShinobi`!)*
  - `WorldScene` checks `getSignpostBinding(map.id, prop.id)` on `[E]` interact -> discovers `nodeId` (if new) and opens `ActiveModal = 'world_map'`.
  - Walking onto any map linked to a `WorldMapNode` auto-discovers its pin with a brief parchment chime + toast.
  - **Node Simplicity (Locked):** `1 WorldMapNode = 1 targetMapId + 1 targetSpawnId` (no custom Cliff/Harbor sub-stop toggle UI).
  - Existing signposts bind declaratively without modifying their packs (verified at build/validation time in `scripts/validateNarrative.ts`):
    - `alderbrook` -> `south_signpost` (`(15, 22)`) -> **`node_alderbrook`** (`alderbrook`, `south_gate`)
    - `old_mill_woods` -> `woods_entry_sign` (`(18, 24)`) -> **`node_old_mill_woods`** (`old_mill_woods`, `south_pass`)
    - `saltwood_quay_alley` -> dedicated **`quay_dock_signpost`** -> **`node_saltwood_quay`** (`saltwood_quay_alley`, `west_harbor_arch`) — strictly separated from `quay_harbor_arch` (which becomes the Pass B portal to `saltwood_harbor`) so `[E]` never conflicts!
    - *(Pass B)* `saltwood_cliff_road` -> `cliff_crossroads_sign` -> **`node_saltwood_coast`** (`saltwood_cliff_road`, `west_crossroads`), and `saltwood_harbor` -> `harbor_pier_sign` -> **`node_saltwood_harbor`** (`saltwood_harbor`, `harbor_west_gate`).
- **Data Registries Touched:**
  - `PACK_REGISTRY` (`REGISTERED_PACKS`), `registerWorldMapNode`, `registerSignpostBinding`, `registerRoadVignette`, `registerLocaleSlice`.
  - `ActiveModal` adds `'world_map'`.
- **Save-State Slice & Migration Defaults (`schemaVersion: 6 -> 7`):**
  - Namespace: `packs['pack-world-map-signposts']` (fact alias: `world_map.*` added to `ALLOWED_FACT_PREFIXES` & `PACK_NAMESPACE_ALIASES`; `'saltwood.'` stays reserved for Pass B):
    ```ts
    {
      discoveredNodes: ['node_alderbrook'] as string[],
      seenVignettes: [] as string[],
      lastVisitedNode: 'node_alderbrook' as string,
      harborDiscovered: false,
      harborDyeDiscount: false,
    }
    ```
  - **Save-Safe v2–v6 Migration Hydration:**
    - Existing saves load with zero data loss (characters, gear, dyes, gold, runes, techniques, quests, pack slices untouched).
    - Auto-seeds `'node_old_mill_woods'` if existing save already has `vault1` facts, `old_mill_woods` defeated spawns, or `currentMapId` is `old_mill_woods`/`vault1_cistern`; auto-seeds `'node_saltwood_quay'` if existing save has `shadow_cellar` facts, `saltwood_quay_alley`/`shadow_cellar` defeated spawns, or `currentMapId` is `saltwood_quay_alley`/`shadow_cellar`.
    - In Pass B, `'node_saltwood_coast'` is open-world accessible from Alderbrook's signpost right away (zero forced Vault I gate).
- **Keybinding & Read-Only View Check:**
  - Keep World Map fast-travel grounded at **physical signposts** (`[E]` -> `'travel'` mode) plus a read-only `World Map` button inside `JournalModal` (`[J]` -> `'view'` mode with a 1-line hint to visit a signpost to travel; no teleporting from `[J]`). Keep `[M]` strictly as global audio mute in `App.tsx`.
- **Dev Quick-Starts Preserved:**
  - Existing `DEV: Jump Post-Vault I` and `DEV: Jump Shadow Cellar` remain untouched in isolated `devSaveMode: true` slots (`oath_and_vault_dev_save_v1`).

### 2.2 Pixel Parchment World Map Layout (Zero Map-Icon Spam)

```text
          [Vault I: Old Mill Woods]
                      |
               (North Trail)
                      |
              [Alderbrook Square]  ====(Coastal Cliff Road)====>  [Saltwood Coast]
                                                                  (Cliff Road / Harbor)
                                                                          |
                                                                   (Under-Dock Gate)
                                                                          v
                                                                 [Saltwood Quay Alley]
```

- **Visual Craft (`WorldMapModal.tsx`):** Crisp hand-styled pixel parchment panel (`#eadcc3` / `#261a1e` iron border matching `styles.css`), minimal ink coastline & ridge lines, **only 4 route pins** (plus locked/unvisited fog for undiscovered pins; Pass A shows the eastern coastal road stub clearly until Pass B activates it). Clicking a discovered pin shows its 1-line region subtitle + `[Travel]` button.

### 2.3 Three Optional, Cleanly Skippable Roadside Vignettes

Triggered **at most once each** when fast-traveling between regions via the World Map. Before moving, a compact parchment card offers the vignette choices plus **`[Keep Riding]`** (pressing `Esc` or `[Keep Riding]` skips cleanly, **records the vignette in `seenVignettes`** so skipped events never nag repeatedly, and completes travel without stranding input). Paid choices check `gold >= cost` and disable cleanly when unaffordable (never allowing negative gold):

| ID | Route Trigger | Vignette Beat (<= 25 Words) | Choices (2-3 Max) & Tangible Payoff |
| :--- | :--- | :--- | :--- |
| `vig_dye_peddler` | Coastal-bound routes (`node_saltwood_coast` / `node_saltwood_quay`) | A salt-dusted mule cart smelling of indigo and dried saffron sits tilted beside a milestone. | 1. **Buy bargain bundle (`10g`):** Grants `1x Spiced Apple Cider` + sets `harborDyeDiscount: true`.<br>2. **Ask about Saltwood:** 1-line rumor mentioning Magister Orla's enclave.<br>3. **Keep riding:** Records seen & completes travel cleanly. |
| `vig_wayfarer_shrine` | Any inter-region road trip | A salt-worn pre-kingdom mile-shrine holds a dry stone bowl and faded six-ring carving. | 1. **Offer `5g` coin:** Restores full HP + grants `1x Raw Runeshard` (once).<br>2. **Keep riding:** Records seen & completes travel cleanly. |
| `vig_rumor_campfire` | Coastal-bound routes (`node_saltwood_coast` / `node_saltwood_quay`) | Two off-duty harbor couriers roast mackerel by a cooling fire, trading whispers of under-dock blades. | 1. **Listen in:** 1-line clue hinting at the crescent-mark bulkhead beneath Saltwood's piers.<br>2. **Keep riding:** Records seen & completes travel cleanly. |

---

## 3. Region II: `pack-region2-saltwood-coast` (A Real Second Biome)

### 3.1 DLC Pack Spec Summary (Template Contract)

- **Pack ID:** `pack-region2-saltwood-coast` (lives vertically in `src/data/packs/region2SaltwoodCoast/`, assets in `public/assets/packs/region2SaltwoodCoast/`)
- **Player Fantasy & Opt-In Loop:** Leave Alderbrook's autumn valley for sun-bleached turquoise coastal cliffs and a living terracotta fishing harbor—browse a lean 2-piece coastal outfitter, descend seamlessly into Saltwood's under-dock Shadow Cellar, learn 4 tangible Arcane techniques from Maren Kael's scholar contact, or delve into the tide-shifted sea cave of **Vault II** at your own pace.
- **Map / Portal Hooks (Physically Walkable End-to-End):**
  - **Walk-Out East Road:** Alderbrook's Maple Lane continues east (`portal_east_coastal_road` at `x=46..47, y=13..15`) straight into `saltwood_cliff_road` (`west_crossroads`), and walking west out of `saltwood_cliff_road` walks straight back to `alderbrook` (`east_road` at `(44, 14)`). Stepping onto `saltwood_cliff_road` organically discovers `node_saltwood_coast` on the World Map (zero pre-unlocked fast-travel pins!).
  - `saltwood_cliff_road` (east arch) <-> `saltwood_harbor` (west arch), organically discovering `node_saltwood_harbor`.
  - `saltwood_cliff_road` (northeast cliff cove arch) <-> `vault2_tide_sanctum` (`cave_entry`).
  - `saltwood_harbor` (southeast **covered under-dock tunnel** `harbor_to_quay_tunnel`) <-> `saltwood_quay_alley` (`west_harbor_arch`), automatically unlocking `quay_harbor_arch` via `registerPortalOverride(...)` with **zero edits** to `src/data/packs/shadowCellarShinobi/`. Framing the transition as a covered under-dock tunnel makes the sunlit `coastal_day` -> dark `coastal_night` alley lighting shift feel grounded and seamless.
  - Post-boss two-way shortcut: `vault2_tide_sanctum` (`north_sea_stair`) <-> `saltwood_harbor` (`cliff_terrace_gate`).
- **Data Registries Touched:**
  - `PACK_REGISTRY`, `registerDisciplineTrack` (`arcane_rune`), `registerShop` (`saltwood_outfitter`), `registerWorldMapNode`, `registerSignpostBinding`, `registerPortalOverride`, `registerDialogueRules`, `registerLocaleSlice`, `registerAssetPack`.
- **Save-State Slice & Migration Defaults (`schemaVersion: 7`):**
  - Namespace: `packs['pack-region2-saltwood-coast']` (fact alias: `saltwood.*`):
    ```ts
    {
      waterLevel: 'high' as 'high' | 'low',
      braziersLit: [] as string[],
      shortcutGatesOpen: [] as string[],
      lesson1Done: false,
      lesson2Done: false,
      lesson3Done: false,
      vault2BossDefeated: false,
      vault2RevealWitnessed: false,
      vault2HarborShortcutOpen: false,
    }
    ```
  - Note: Matching `PuzzleSystem`'s `DefaultPuzzlePackState` (`waterLevel`, `braziersLit`, `shortcutGatesOpen`) means Vault II's tide locks, braziers, and shortcut gates plug into `PuzzleSystem` with zero custom persistence glue!

### 3.2 Visual & Audio Palette Shift (Zero Mixels / Zero Smooth Blurs)

- **Sunlit Coastal Palette (`LightingPreset: 'coastal_day'` & `'sea_cave'`):**
  - **Sun-bleached sandstone & limestone:** Warm cream-ochre cliff rock (`#d9c5a0` / `#b89c74` / `#856d54`), salt-white plaster walls (`#f2ebdc` / `#d6cbb8`), warm terracotta roofs (`#ab513a` / `#d67851`) + Scholar Enclave indigo roof (`#3a3466` / `#554f8f`).
  - **Turquoise coastal sea (`turquoise_sea`):** Crisp 3-frame animated Mediterranean teal (`#247e96` -> `#3aa6ba` -> `#7bd4d9`) with stepped white surf foam (`#eefaf7`) autotiled against cliffs and beach sand.
  - **Dusk Shift:** At `timeOfDay === 'dusk'`, `coastal_day` steps into warm apricot-indigo harbor twilight while dock lanterns and the **Saltwood Beacon** cast stepped pixel-aligned amber halos (`fx_halo_md` / `fx_halo_lg`).
  - **`sea_cave` (*Vault II*):** Deep tidal slate-teal shade (`#132630`, alpha `0.42`) pierced by stepped cyan tide-glints and warm brazier pools.
- **Reused + Minimal New Ground Tiles (`tilesetBuilder.ts`):**
  - *Reused as-is from Shadow Cellar:* `wet_cobble`, `dock_plank`, `deep_sea_water`.
  - *New reusable coastal/cave tiles (6):* `sandstone_road`, `coastal_sand`, `cliff_rock`, `turquoise_sea`, `sea_cave_floor`, `tidal_water`.
- **Ambiance & Procedural Audio (`AmbianceSystem.ts` & `AudioSystem.ts`):**
  - Drifting coastal gulls over sea tiles, 2x2 stepped white sea-spray flecks along cliff rock edges, flickering harbor lanterns at dusk.
  - New `AmbientSceneProfile` beds:
    - `'coastal_day'`: soft rhythmic ocean surf + airy cliff wind + sparse distant gull call.
    - `'sea_cave'`: echoing subterranean tide swell + resonant stone drips (shifts tone cleanly when `waterLevel` drops `'high' -> 'low'`).

### 3.3 Three Connected Maps

#### Map 1 — `saltwood_cliff_road` (*Saltwood Cliff Road*, `56x36`, `coastal_day`, `isSafeZone: false`)
- **Feel:** Sweeping sunlit ridge road hugging a turquoise sea drop-off to the south, with elevated sandstone overlooks, cypress windbreaks, a ruined smuggler watch-arch, and a northern cliff cove descending to **Vault II**.

```text
   0              16             32             46          55
 0 ^^^^^^^^^^^^^^^^   [Vault II Sea-Cave Arch]   ^^^^^^^^^^^^^  <- North Limestone Cliff Cove
 5 ^  (Cypress)    \___[Tide Construct]___/     (Olive Grove)
10                                                   |
14 [Signpost]====(Sandstone Cliff Road)====[Corsairs]===> [East Arch -> Saltwood Harbor]
18  (West Spawn)        |                 (Ruined Toll)
22               [Smuggler Ruin]               |
25              (Chest: 45g+2xShard)    [Spyglass Overlook]
29 ~~~~~~~~[Cliff Drop & Surf Foam]~~~~~~~~~~~~~~~~~~~~~~~~~~~  <- Animated Turquoise Sea
35 ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
```

- **Encounters (3 scarce, non-respawning, fast ~30-45s):**
  - 2 **Salt-Bandit Corsairs** (`enemy_salt_corsair`) loitering by the ruined sandstone toll arch (easily flanked or Rune-cast).
  - 1 **Tide-Shell Construct** (`enemy_tide_construct`) guarding the cove footpath to Vault II (telegraphs Fire weakness early).
- **Environmental Storytelling:**
  - `spyglass_plinth` overlooking the cove: *"Brass spyglass fixed on the sea-cave mouth. Someone scratched six tiny rings around its collar."*
  - Smuggler ruin side alcove chest (`chest_cliff_ruin`): `45g`, `2x Raw Runeshard`, `1x Saltwood Flatbread`.

#### Map 2 — `saltwood_harbor` (*Saltwood Harbor*, `44x32`, `coastal_day`, `isSafeZone: true`)
- **Feel:** Second living hub town—sun-warmed limestone plaza descending onto bustling timber piers, terracotta roofs, moored fishing skiffs, and a tall whitewashed beacon.

```text
   0          12          24          34         43
 0 ############[Terrace Gate<-Vault II]############  <- Post-boss shortcut from Vault II!
 4 ## [The Salt & Lantern]   [Scholar Enclave]   ##  <- NW: Bess's Inn | NE: Magister Orla (+ Maren!)
 9 ##   (Terracotta Inn)      (Indigo Roof)      ##     Practice brazier & courtyard target for Arcane drills
13 [West Arch]=====(Harbor Limestone Plaza)======##  <- West Arch <-> Saltwood Cliff Road
16  <- Cliff Rd     [Toma: Harbor Outfitter]     ##  <- Max 2 gear pieces + 2 consumables + 2 coastal dyes
20                  [Harbor Signpost]  [Tide-Gate]   <- SE Tide-Gate -> Saltwood Quay Alley (Shadow Cellar!)
23 [Beacon]=====(Timber Piers & Moored Skiffs)===##  <- SW: Saltwood Beacon Lighthouse
27 ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~  <- Sunlit Turquoise Harbor Sea + Drifting Gulls
31 ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
```

- **Cast (3 new grounded NPCs + 1 recurring companion hook):**
  1. **`npc_orla`** — **Magister Orla** (*Runesmith Archivist / Arcane Mentor*, `role: 'companion'`, `behavior: 'watch'`). Crisp, warm-dry coastal scholar; speaks in tide, glass, and resonance metaphors. Includes a **fallback greeting for early visitors arriving before `vault1.twistWitnessed`** (still offers Arcane mentorship & coastal lore cleanly without assuming Vault I is finished).
  2. **`npc_toma`** — **Toma** (*Harbor Outfitter*, `role: 'merchant'`, `behavior: 'idle'`). Sun-weathered textile & curio trader; stocks strictly **2 non-competing Arcane pieces** (`Wide-Brimmed Witch Hat` + `Runesmith's Coat`), 2 coastal consumables, and 2 bright coastal dyes (honoring `world_map.harborDyeDiscount`).
  3. **`npc_bess`** — **Bess** (*Innkeeper, The Salt & Lantern*, `role: 'villager'`, `behavior: 'idle'`). Cheerful dockside host offering crisp 1-line harbor rumors (including a hint about the under-dock tunnel and Vault II's tides) + free hearth rest heal.
  4. **Recurring Companion Continuity (`npc_maren`):** Appears in the Scholar Enclave courtyard once `vault1.twistWitnessed === true`—and in Pass B, add a matching `when: [{ fact: 'vault1.twistWitnessed', op: 'neq', value: true }]` guard on Alderbrook's `npc_maren` spawn (plus an optional 1-line note at East Brook) so Maren **never appears in two towns simultaneously**!

#### Map 3 — `vault2_tide_sanctum` (*Vault II: The Tide-Sunken Sanctum*, `44x36`, `sea_cave`, `isInterior: false`)
- **Camera Note:** `isInterior: false` (matching `vault1_cistern` & `shadow_cellar`) for smooth follow-camera across `44x36`.
- **Spatial Tide-Lock Loop (Reusing `PuzzleSystem` — all IDs prefixed `vault2_*`):**
  1. **South Sea-Cave Entry (`x=19..24, y=32..35`)** -> opens into the **Flooded Central Tidal Basin (`x=13..30, y=15..25`)**, where `waterLevel: 'high'` submerges the north causeway and central relic alcove.
  2. **East Sea-Spout Gallery (`x=31..40, y=15..29`):** A surging sea-spout (`vault2_freeze_spout`) blocks the stone crossing (`freezeGates`). Cast **Frost Rune (`Q`)** (or Frost `Rune Lance`) to freeze the spout, cross, clear 1 `enemy_tide_construct`, and turn **Main Tide Sluice Wheel (`vault2_valve_tide`)**.
  3. **Tide Drains (`high -> low`):** Exposes the Central Limestone Causeway + a tucked **West Tidal Alcove Chest** (`chest_vault2_starlight_circlet`: **`hat_silver_circlet` — Starlight Circlet**, `35g`, `1x Raw Runeshard`).
  4. **West Brazier & Counterweight Gallery (`x=4..12, y=14..26`):** Kindle 2 damp salt-crusted braziers (`vault2_brazier_north`, `vault2_brazier_south`) with **Fire Rune (`Q`)** and anchor the rune pressure plate (`vault2_pressure_gate`) with **Shadow Rune Echo (`Q`)** to unbar the Sanctum Spire gate (`vault2_gate_sanctum`).
  5. **Early-Visitor Anti-Softlock & Shadow Echo Check (Pass C):** Verify our reworked Shadow Rune (weighted Echo + `4.5s` cooldown) reliably holds `vault2_pressure_gate` open without timing friction, and place clear visual/rune hints (or optional temporary coastal attunement shards/pedestals if a player enters Region II before Vault I) so early open-world visitors are never soft-locked if missing Fire, Frost, or Shadow Runes.
  6. **North Sanctum Spire (`x=14..29, y=3..11`):** Ringed tidal chamber housing **The Brine-Warden** (`enemy_brine_warden`, `isBoss: true`), the **Chapter 2 Archive Lectern**, and the **North Sea-Stair Shortcut (`vault2_harbor_shortcut`)** climbing directly to Saltwood Harbor's cliff terrace!

```text
   0           13          29          43
 0 ######################################
 2 ##          [Shortcut->Harbor]      ##  <- Two-way sea stair to Saltwood Harbor!
 4 ##          [Archive Lectern]       ##  <- Clues: Matched Clasp Mold + Erased Ledger
 7 ##          [Boss: Brine-Warden]    ##  <- Ringed tidal arena (~40-60s tactical duel)
11 ############=====[Inner Gate]====#####
14 ## [Brazier]  (Drained Causeway)    ##  <- West: Fire Braziers + Shadow Plate
18 ## [Plate]   [Flooded/Drained Basin]##  <- Center: Flooded until East Sluice turned!
22 ## [Chest:     [Tide Construct]     ##  <- Chest: Starlight Circlet (unlocked at low tide)
25 ##  Circlet]      |        [Freeze] ##  <- East: Frost-freeze sea-spout -> Sluice Wheel
29 ################  |  ###  [Sluice]  ##
33 ##           [Cave Entry]           ##  <- Portal back to Saltwood Cliff Road Cove
35 ######################################
```

### 3.4 Boss Design: The Brine-Warden (`enemy_brine_warden`)

- **Stats & Feel:** Fast, non-spongy **~40-60s** duel (`maxHp: 145`, `attack: 14`, `defense: 3`, `maxPosture: 4`, `hasFrontalGuard: true`, `archetype: 'charger'`, `weakElement: 'fire'`).
- **Tactical Counter Loop:**
  - Braces behind a salt-crusted tower shield (`GUARD`) between lunges; telegraphs a stepped pixel **Tidal Slam** arc before charging.
  - **Fire Rune (`Q`) / Fire Rune Lance (`[1..3]`)** melts salt armor for `1.4x` dmg + `2` posture damage.
  - **Aegis Ward** absorbs the Tidal Slam cleanly and counter-staggers on shatter.
  - **Perfect Dodge Riposte (`Space -> F`)**, **Backstab**, or **Greatsword finisher** also shatter its posture cleanly—no mandatory build lock!
- **Rewards:** `85g`, `2x Raw Runeshard`, sets `saltwood.vault2BossDefeated = true`, opens the Archive Lectern & Harbor shortcut stair.

### 3.5 Chapter 2 Story Thread & Declarative EN/IT Sample

- **Quest (`mq_saltwood_tide`, `category: 'main'`, `region: 'Saltwood Coast'`):**
  - `seek_enclave`: *"Seek Maren's contact, Magister Orla, in Saltwood Harbor."*
  - `enter_vault2`: *"Find the sea-cave arch of Vault II along Saltwood Cliff Road."*
  - `drain_sanctum`: *"Drain Vault II's tidal basin and search the inner archive."*
  - `report_orla`: *"Bring the matched clasp findings back to Orla."*
- **Chapter 2 Mystery Payoff (2 Crisp Clues — Zero Lore Walls):**
  - **`clue_sixth_clasp_mold`** (*Matched Clasp Mold*): *"A bronze mold matching Vault I's snapped key clasp—stamped with six rings and Vespera's sea-seal."*
  - **`clue_sixth_oathkeeper_ledger`** (*The Erased Ledger*): *"Forty years of quiet supply tallies sent from Saltwood to Haldor's tower—signed by a scraped-out Sixth Seal, now bound for Amberpine Ridge."*
- **EN + IT Sample Lines (Straight ASCII Quotes, <= 25 Words, Gender-Aware IT `{ m, f }`):**
  - `dlg.orla.intro`:
    - EN: `"Maren wrote about a sharp eye from Alderbrook. Salt air ruins steel, {playerName}--learn to lean on Runes instead."` (19 words)
    - IT: `{ m: "Maren mi ha parlato di te, {playerName}. Qui la salsedine mangia il ferro: sei pronto a studiare le Rune?", f: "Maren mi ha parlato di te, {playerName}. Qui la salsedine mangia il ferro: sei pronta a studiare le Rune?" }` (19 words)
  - `dlg.toma.intro`:
    - EN: `"Fresh coastal cloth and two honest focus pieces. No junk, no haggling--try the mirror before you spend."` (18 words)
    - IT: `{ m: "Stoffe di costa e due pezzi arcani onesti, viaggiatore. Prova allo specchio prima di spendere.", f: "Stoffe di costa e due pezzi arcani onesti, viaggiatrice. Prova allo specchio prima di spendere." }` (15 words)

---

## 4. Arcane / Runesmith Track (`arcane_rune` — Track #2) & Anti-Bloat Gear Split

### 4.1 Four Tangible Techniques (`registerDisciplineTrack`)

Registered via `registerDisciplineTrack('pack-region2-saltwood-coast', ARCANE_RUNE_TRACK)` (`accentHex: '#3ec6e8'`, `mentorNpcId: 'npc_orla'`). Zero `+2%` filler; zero weapon hard-locks (`staff` gets crisp bonus synergy). Plugs directly into the existing `[1]`/`[2]`/`[3]` bar and `InventoryModal` `Techniques` tab.

| # | ID & Name | Kind | Key / Slot | Cooldown | Unlock Beat | Core Gameplay Feel | `abilityVfxTier` `1 -> 3` Scaling |
| :- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `tech_staff_focus` **Focus Pulse** | `passive_form` | Auto on `staff` combo / `Q` Rune | None (passive) | `saltwood.lesson1Done` (Orla Lesson 1 + grants `wpn_ashwood_staff`) | Every `staff` 2nd combo swing (or `Q` cast) emits a crisp stepped pixel shock-ring (`28px`) that nudges foes back and trims active Rune/technique cooldown by `0.5s` on hit; extends `Q` Rune reach by `+24px`. | **T1:** `28px` cyan ring + `+24px` Rune reach.<br>**T2:** `36px` ring + brief `0.8s` stagger on light foes.<br>**T3:** `44px` twin harmonic ring + marks struck foes for `+20%` next Rune hit. |
| 2 | `tech_rune_lance` **Rune Lance** | `active` | Slot `1`/`2`/`3` | `5.5s` | `saltwood.lesson2Done` (Orla courtyard drill) | Fires a fast piercing elemental spear (`168px`) matching your active Rune (`Fire` lights braziers & burns; `Frost` freezes sea-spouts & chills; `Shadow` leeches `4 HP`). Scales with `RUNE` (`10 + runePower * 2.2 + attack * 0.45`, `+20%` with `staff`). | **T1:** Pierces 1 foe cleanly.<br>**T2:** Pierces line + chains a `55%` spark to 1 nearby foe (`56px`).<br>**T3:** Wide stepped lance + chains to 2 nearby foes (`72px`) + `2` posture break vs. guards. |
| 3 | `tech_aegis_ward` **Aegis Ward** | `active` | Slot `1`/`2`/`3` | `14s` | `saltwood.lesson3Done` (Pre-Vault II lesson) | Raises a stepped hexagonal pixel barrier (`5.5s`) that **absorbs 1 full incoming hit** (protecting fragile Arcane armor!). Shattering triggers a `44px` knockback shockwave (`1` posture break). | **T1:** Absorbs 1 hit (`5.5s`) + knockback shatter.<br>**T2:** `7s` duration + shatter deals `runePower * 1.5` elemental dmg & slows/burns attacker.<br>**T3:** Absorbs up to 2 hits (`8s`) + shatter opens a `0.8s` Riposte window. |
| 4 | `tech_resonance_burst` **Resonance Burst** | `active` | Slot `1`/`2`/`3` | `10s` | `saltwood.vault2RevealWitnessed` (Vault II mastery) | Detonates a stepped `64px` elemental sigil around the caster after a `180ms` pulse: **Fire** detonates chilled foes (`1.6x` melt), **Frost** shatters burning foes (`1.6x`), **Shadow** drains `6 HP`/foe & strips `2` posture. | **T1:** Single `64px` stepped sigil nova.<br>**T2:** `76px` nova + brief `1.5s` elemental ground embers/frost.<br>**T3:** `88px` twin-ring nova + `3` boss posture break. |

### 4.2 Activating the `RUNE` Stat Cleanly (4-Stat Ceiling + Glass-Cannon Balance)

- **Combat Wiring (`ActionCombatSystem.ts`):**
  - Wire `stats.runePower` (already computed in `gameStore.ts`) into:
    1. Direct `Q` Rune casts (`Fire` / `Frost` / `Shadow`): `+Math.round(stats.runePower * 1.8)` damage and safe cooldown scaling (aligned with our reworked `3.5s / 4.0s / 4.5s` Rune cooldowns: max `25-30%` reduction and a strict **`>= 2000ms` floor**, never re-enabling Rune spam!).
    2. `arcane_rune` techniques (`Rune Lance`, `Aegis Ward` shatter, `Resonance Burst`).
    3. `staff` melee/pulse strikes: `+Math.round(stats.runePower * 0.8)` elemental resonance damage (`nativeBurstKey: 'burst.rune'`).
- **UI Wiring (`InventoryModal.tsx` & `VisualShopModal.tsx`):**
  - `InventoryModal.tsx` already surfaces `RUNE +N` in the header strip when `> 0`. Extend `VisualShopModal.tsx`'s `primaryStat` selector to support `'RUNE'` alongside `'ATK' | 'DEF' | 'STEALTH'`—strictly sticking to our clean **4-stat ceiling (`ATK`, `DEF`, `RUNE`, signed `STEALTH`) + weapon-native burst** (no extra `Traits` pill row in `VisualShopModal`).
- **Balanced Stat Pass on the 4 Existing Arcane Items in `src/data/items.ts` (Fragile at Melee Range!):**

| Source (Strict 2-Shop / 2-Earned Split) | Item ID & Name | Slot | Balanced Stats (4-Stat Ceiling) | Existing Core PNG/JSON Reused |
| :--- | :--- | :--- | :--- | :--- |
| **Harbor Outfitter — Toma** *(Gear 1/2)* | `hat_wanderer` **Wide-Brimmed Witch Hat** (`35g`) | `headgear` | `DEF +1`, **`RUNE +2`** | `acc_wanderer_hat` |
| **Harbor Outfitter — Toma** *(Gear 2/2)* | `arm_scholar_coat` **Runesmith's Coat** (`48g`) | `armor` | `DEF +2`, **`RUNE +3`** | `body_male_tunic`, `body_female_tunic` (indigo ramp `4`) |
| **Harbor Outfitter — Toma** *(Consumables & Dyes)* | `cons_salt_flatbread` (+36 HP, `20g`), `cons_tide_draught` (+50 HP, `32g`), + 2 coastal dyes (`14g`, discounted via `harborDyeDiscount`: **Sun-Bleached Ochre**, **Adriatic Turquoise**, append-only indices in `palettes.ts`) | `consumable` / `dye` | — | PixelIcon + existing palette-swap |
| **Earned: Magister Orla Lesson 1** *(Earned 1/2)* | `wpn_ashwood_staff` **Ashwood Focus Staff** | `weapon` | `ATK +5`, **`RUNE +4`**, `nativeBurstKey: 'burst.rune'` | `wpn_ashwood_staff`, `held_staff`, `sheath_staff`, `smear_staff` |
| **Earned: Vault II Drained Basin Chest** *(Earned 2/2)* | `hat_silver_circlet` **Starlight Circlet** | `headgear` | `ATK +1`, `DEF +0`, **`RUNE +3`** | `acc_circlet` |

- **Full-Set Balance Check:** Full Arcane set (`Staff + Coat + Circlet`) yields **`ATK +6`, `DEF +2`, `RUNE +10`, `STEALTH 0`** — high elemental reach & control, genuinely fragile in close melee compared to Warrior (`DEF 12+`, `STEALTH -5`) or Shinobi (`DEF 2-3`, `STEALTH +14`, high backstab).

### 4.3 Asset Audit — Only Genuinely New Sheets (`public/assets/packs/region2SaltwoodCoast/`)

- **Reused As-Is (0 new sprite work):**
  - All 4 Arcane gear layers, `wpn_ashwood_staff`, and `smear_staff` from `public/assets/packs/core/`.
  - `npc_maren` from `public/assets/packs/alderbrook/`.
  - `wet_cobble`, `dock_plank`, `deep_sea_water`, `mooring_post`, `hanging_lantern`, and all `PuzzleSystem` props (braziers, waterfalls, sluice valves, pressure plates, iron gates).
- **Genuinely New Pack-Scoped PNG + JSON Assets (`public/assets/packs/region2SaltwoodCoast/{sheets,manifests}/`, 8 total):**
  1. `npc_orla` (`32x40`, 4x4) — Magister Orla (Runesmith Scholar Mentor).
  2. `npc_toma` (`32x40`, 4x4) — Toma (Harbor Outfitter).
  3. `npc_bess` (`32x40`, 4x4) — Bess (*The Salt & Lantern* innkeeper).
  4. `enemy_salt_corsair` (`32x40`, 4x4) — Cliff-road smuggler corsair (`flanker`).
  5. `enemy_tide_construct` (`32x40`, 4x4) — Sea-cave coral-and-bronze guardian (`shielded`, weak to Fire).
  6. `enemy_brine_warden` (`32x40`, 4x4) — Vault II boss (*The Brine-Warden*, `charger`, `hasFrontalGuard`, weak to Fire).
  7. `fx_rune_lance` (`24x16`, 4 frames) — Stepped pixel elemental spear (tinted live per active Rune).
  8. `fx_aegis_ward` (`32x32`, 4 frames) — Stepped pixel hexagonal ward shield & shatter ring.
- **Minimal New Procedural Props (`propBuilder.ts`):** `lighthouse_beacon`, `spyglass_plinth`, `boat_skiff`, `sea_cave_arch`, `archive_lectern`. All pack sprites baked via `npm run assets:export` and verified with `npm run validate:assets`.

---

## 5. Clean Pass Split (Pass A / Pass B / Pass C)

### Pass A — `pack-world-map-signposts` (World Map Parchment + Signposts + Override Spine)
- **Scope:**
  1. Create core `src/systems/worldMap/` (`registerWorldMapNode`, `registerSignpostBinding`, `registerRoadVignette`, `registerPortalOverride`).
  2. Bump `SCHEMA_VERSION: 6 -> 7` in `src/store/gameStore.ts` with safe v2–v6 hydration (`packs['pack-world-map-signposts']` + auto-discovery migration for already-visited maps) and add `'world_map'` to `ActiveModal`.
  3. Add `'world_map.'` prefix to `ALLOWED_FACT_PREFIXES` and `PACK_NAMESPACE_ALIASES` (keep `'saltwood.'` for Pass B).
  4. Wire `WorldScene.ts` to honor `registerSignpostBinding(...)`, `registerPortalOverride(...)`, and auto-discover nodes on map entry, and add `validateNarrative.ts` assertions verifying every bound `mapId` + `propId` exists in `MAP_REGISTRY`.
  5. Build pixel-parchment `WorldMapModal.tsx` (4-pin layout, read-only `[J]` view mode vs. signpost `'travel'` mode, `gold >= cost` + `Esc` safe skippable vignette card) and author `src/data/packs/worldMapSignposts/` (nodes, 3 vignettes, EN+IT locales, plus `quay_dock_signpost` on `saltwood_quay_alley`) connecting `Alderbrook` <-> `Vault I (Old Mill Woods)` <-> `Saltwood Quay Alley` with the `Saltwood Coast` coastal-road stub ready for Pass B.
- **Verification:** `npm run typecheck`, `npm run validate:narrative`, `npm run build`, verify v6 -> v7 save load preserves all progress, test signpost travel + skipping a vignette + existing dev quick-starts.

### Pass B — `Saltwood Cliff Road` + `Saltwood Harbor` + `harbor_arch_stub` Unlock + `arcane_rune` Track & `RUNE` Stat Live
- **Scope:**
  1. Add shared `src/data/mapBuilder.ts` (`parseTerrainGrid`, `paintRect`, `paintStrip`).
  2. Extend `tilesetBuilder.ts`, `propBuilder.ts`, `LightingSystem.ts`, `AmbianceSystem.ts`, and `AudioSystem.ts` with sunlit coastal tiles (`sandstone_road`, `coastal_sand`, `cliff_rock`, `turquoise_sea`), props (`lighthouse_beacon`, `spyglass_plinth`, `boat_skiff`, `sea_cave_arch`), `'coastal_day'` lighting/audio, and gulls/sea spray.
  3. Activate `RUNE` stat in `ActionCombatSystem.ts` (direct `Q` Rune casts + `staff` pulse + Arcane techniques), `VisualShopModal.tsx` (`primaryStat: 'RUNE'`), and rebalance the 4 Arcane items in `src/data/items.ts`; append 2 bright coastal dyes to `src/data/palettes.ts`.
  4. Implement `arcane_rune` track (`tech_staff_focus`, `tech_rune_lance`, `tech_aegis_ward`, `tech_resonance_burst`) + Pass B assets (`npc_orla`, `npc_toma`, `npc_bess`, `enemy_salt_corsair`, `fx_rune_lance`, `fx_aegis_ward`) via `npm run assets:export`.
  5. Author `saltwood_cliff_road` (`56x36`) and `saltwood_harbor` (`44x32`, safe zone), register `saltwood_outfitter` (max 2 gear pieces), unlock `saltwood_quay_alley`'s `quay_harbor_arch` via `registerPortalOverride` (zero edits to `shadowCellarShinobi`), add `DEV: Jump Saltwood Coast`, and wire Maren + Orla Chapter 2 intro rules (`en` + `it`).
- **Verification:** `npm run assets:export`, `npm run validate:assets`, `npm run validate:narrative`, `npm run typecheck`, `npm run build`, plus full walk-through from Alderbrook -> Signpost -> Saltwood Cliff Road -> Saltwood Harbor -> Under-Dock Gate -> Saltwood Quay Alley -> Shadow Cellar!

### Pass C — `Vault II: The Tide-Sunken Sanctum` (Tide Puzzles, Brine-Warden Boss, Chapter 2 Reveal & Shortcut)
- **Scope:**
  1. Add `sea_cave_floor`, `tidal_water`, `archive_lectern`, `'sea_cave'` lighting, and dynamic tide-level `'sea_cave'` audio bed.
  2. Bake Vault II enemy sheets (`enemy_tide_construct`, `enemy_brine_warden`) via `npm run assets:export`.
  3. Author `vault2_tide_sanctum` (`44x36`, `isInterior: false`) with `vault2_*`-prefixed Frost/Sluice outer tide-lock (`PuzzleSystem`), Fire+Shadow inner gate puzzle (verified against reworked Shadow Rune + early-visitor anti-softlock), `chest_vault2_starlight_circlet` (`Starlight Circlet`), `enemy_brine_warden` boss duel, Chapter 2 Sixth Oathkeeper / snapped clasp clues, two-way sea-stair shortcut to Saltwood Harbor, and Orla/Maren Chapter 2 epilogue rules unlocking `tech_resonance_burst`.
- **Verification:** `npm run assets:export`, `npm run validate:assets`, `npm run validate:narrative`, `npm run typecheck`, `npm run build`, plus full Vault II puzzle -> boss -> reveal -> shortcut -> save/reload playtest.

---

## 6. Locked Decisions & Refinements

1. **Map Format (Locked):** Option A — **Layered Declarative TS + `parseTerrainGrid` ASCII helper** (throwing loudly on mismatched row widths or unknown legend chars) for Region II (`56x36` / `44x32` / `44x36`), deferring Tiled `.tmj` evaluation to Region III (`70x50+`).
2. **World Map Pace & Node Simplicity (Locked):** Open-world coastal access from Alderbrook's signpost in Pass B; `1 WorldMapNode = 1 targetMapId + 1 targetSpawnId` (no sub-stop toggle UI); `quay_dock_signpost` separated from `quay_harbor_arch`; `harborDyeDiscount: boolean` in `packs['pack-world-map-signposts']`; skipped vignettes recorded in `seenVignettes`.
3. **NPC Names & Continuity (Locked):** **Magister Orla**, **Toma**, and **Bess** kept untranslated across `en`/`it`; hide `npc_maren` in Alderbrook (or leave a 1-line note at East Brook) once `vault1.twistWitnessed` moves her to Saltwood Harbor; fallback Orla greeting for early pre-Vault I visitors.
4. **Arcane Split & Stat Discipline (Locked):** Toma stocks `Wide-Brimmed Witch Hat` (`headgear`) + `Runesmith's Coat` (`armor`); `Starlight Circlet` (`headgear`) moves into Vault II's drained-basin chest; zero `Traits` pill row in `VisualShopModal` (strict 4-stat ceiling + weapon-native burst); `RUNE` cooldown scaling capped at max `25-30%` reduction with a `>= 2000ms` floor; Vault II puzzle IDs prefixed `vault2_*`; `saltwood_harbor -> saltwood_quay_alley` framed as a covered under-dock tunnel.
