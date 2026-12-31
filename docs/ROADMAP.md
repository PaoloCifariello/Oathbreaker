# Roadmap & DLC Backlog — *Oath & Vault*

This document tracks active milestones, locked lightweight architecture decisions, and the **Parked Future DLC Backlog**.

> [!IMPORTANT]
> Every pack listed in **Section 3 (Parked Future DLC Backlog)** is **parked until explicitly promoted into an active milestone by the user**. Never implement or pull parked items into current tasks unless explicitly requested.

---

## 1. Core Milestones (Sequenced to Expand Beyond Alderbrook First)

| Milestone | Scope | Status |
| :--- | :--- | :--- |
| **Milestone 1** | Core engine scaffold, agent docs, classless Character Creator, Alderbrook village slice & Chapter 1 opening hook | Complete |
| **Milestone 2** | `32×40` high-detail chibi art, seamless on-map timed-hit combat, Alderbrook Hills, Inventory/Visible Gear, Corin’s Outfitter & Dye Vat, Bram’s `+1..+5` Forge & Elemental Runes | Complete |
| **Milestone 2.5** | Alderbrook Visual & HUD Craft Overhaul, unified modal suite, enterable interiors, stateful dialogues & Alderbrook Hills trailhead storytelling | Complete |
| **Milestone 3** | Real-time *Minish Cap*-style action combat, decoupled weapon animations & tactical duels, reusable `PuzzleSystem`, self-contained `pack-region1-vault1` (`Old Mill Woods` + `Vault I: The Sunken Cistern` + two-way Watchtower shortcut twist) | Complete |
| **Milestone 3.5** | **`pack-audio-sfx`** refinement pass (surface footsteps, per-`animStyle` swings, parry/shatter chimes, river/forge/cistern ambience) | Complete |
| **Milestone 4** | **Stealth & Discipline Spine Vertical Slice:** Minimal `feature-levelup-abilities` spine (`src/systems/abilities/`, Shadow/Shinobi track only) + self-contained **`pack-shadow-cellar-shinobi`** (`Saltwood Quay — Back Alley` + `The Shadow Cellar`, stealth loop, Under-Dock Fence, masked mentor). See [docs/SHADOW_CELLAR_SPEC.md](SHADOW_CELLAR_SPEC.md) | Complete |
| **Milestone 5 (Active Planning)** | **Escape Alderbrook:** `pack-world-map-signposts` (World Map parchment + crossroads signposts + 3 skippable roadside vignettes) -> `pack-region2-saltwood-coast` (`Saltwood Cliff Road`, `Saltwood Harbor`, sea-cave *Vault II: The Tide-Sunken Sanctum*, seamless link to `Saltwood Quay Alley`) + Track #2 **`arcane_rune`** & live `RUNE` stat. See [docs/SALTWOOD_COAST_SPEC.md](SALTWOOD_COAST_SPEC.md) | Active Planning (Blueprint Ready) |
| **Milestone 6** | **Living World & Companions (Independent Optional Packs):** `FollowerSystem` (sporadic recurring companions), Region I morally grey side quests, and **`pack-maple-cottage`** (modest *Fable*-style Maple Lane Cottage purchase/furnishing) | Parked |
| **Milestone 7+** | **Highlands, Full Contracts & Lifestyle Expansions:** `pack-region3-amberpine-ridge` (Ranger mentorship), full `pack-monster-contracts`, remaining `feature-levelup-abilities` tracks (`Warrior`, `Ranger`), `dlc-living-world-basics`, `dlc-hearts-and-flings` | Parked |

---

## 2. Locked Lightweight Technical Decisions

- **`feature-levelup-abilities` Direction:** Commit to compact **active stance/technique unlocks** (*Ghost of Tsushima* / *Sekiro*-inspired — 3–4 tangible learnable moves per discipline track wired into `abilityVfxTier` `1 -> 3`, zero `+2%` spreadsheet filler) so every future mentor plugs into one uniform interface.
- **Region 2+ Map Format:** Keep simple interiors, Vault puzzle rooms, and `Saltwood Coast` as compact pack-scoped TypeScript `MapDefinition` modules (reusing our autotiler, surface footsteps, and `PuzzleSystem`); evaluate an optional **Tiled `.tmj` JSON** importer only for large organic outdoor biomes (e.g., `Amberpine Ridge`+) if declarative TS grids start feeling cramped.
- **`dlc-hearts-and-flings` Art Scope Guard:** Use **1 shared tousled/bedhead hair tweak rule + live palette swap** across the player and NPCs rather than hand-authoring separate custom sprite sheets per hairstyle × NPC combo.
- **Anti-Bloat Shop vs. Earned Gear Split:** Regular village/harbor shops hold **at most 2–3 unique regional pieces** (plus dyes/consumables); remaining pack gear is earned via Vault chests, mini-boss drops, or mentor quests—never dumped onto one vendor screen.
- **4-Stat Ceiling + Weapon-Native Burst Rule:** Character/armor gear scales on 4 visible stats only (**`ATK`**, **`DEF`**, **`RUNE`**, signed **`STEALTH`**)—never add a general `CRIT` stat to armor or cloaks. Burst/crit identities live natively on weapons (daggers/tanto -> backstab/ambush burst, longswords -> riposte, greatswords -> posture break, bows -> charged-shot burst, staves -> Rune power/reach).
- **Gear Archetype Trade-Off Rule:** Specialized sets trade real weaknesses for strengths (plain-language `Traits` tags only when non-neutral): **Shadow/Shinobi** = high ambush/stealth, **low `DEF`**, weak frontal brawl; **Heavy Warrior** = high `DEF`/guard, **louder noise / worse stealth**; **Ranger/Bow** *(deferred to Region 3)* = mobility + ranged/outer-cone edge, **moderate-low `DEF`**; **Arcane/Runesmith** *(deferred to Region 2)* = Rune reach/control, **fragile at melee range**.

---

## 3. Parked Future DLC Backlog (Parked Until Explicitly Promoted Into an Active Milestone)

Every entry below is designed as a self-contained **Personal DLC Pack** under `src/data/packs/<packId>/` obeying the Save-Safe Expansion Contract in [docs/ARCHITECTURE.md](ARCHITECTURE.md), the **Gear Economy & Anti-Bloat Guardrails**, and the **DLC Pack Spec Template** in [docs/ADDING_CONTENT.md](ADDING_CONTENT.md).

---

### 1. `pack-world-map-signposts` — World Map Fast-Travel & Road Encounters *(Milestone 5 — Pass A)*
- **STATUS: ACTIVE PLANNING (Promoted to Milestone 5) — See [docs/SALTWOOD_COAST_SPEC.md](SALTWOOD_COAST_SPEC.md)**
- **Design Intent:** Seamless, uncluttered travel between discovered regions, towns, and Vaults using physical crossroads signposts and a crisp pixel-art World Map parchment overlay (zero map-icon spam).
- **Planned Features:**
  - Interactive crossroads signposts unlock regional fast-travel pins as you discover them (`Alderbrook`, `Vault I`, `Saltwood Coast`, `Amberpine Ridge`, etc.).
  - 2–3 compact, optional roadside vignettes/encounters (wandering peddler, broken shrine, campfire rumor) that can be skipped cleanly when you just want to travel.
- **Technical Contract:**
  - Isolated save slice (`packs.pack_world_map_signposts`) tracking `discoveredNodes` and one-shot road encounters with safe default hydration.

---

### 2. `pack-region2-saltwood-coast` — Saltwood Coast, Sea-Cave Vault II & Arcane Mentorship *(Milestone 5 — Passes B & C)*
- **STATUS: ACTIVE PLANNING (Promoted to Milestone 5) — See [docs/SALTWOOD_COAST_SPEC.md](SALTWOOD_COAST_SPEC.md)**
- **Chapter 2 Story Thread:** Runesmith **Maren Kael**'s coastal scholar contacts trace the *snapped Vault-Key clasp* and the erased **Sixth Oathkeeper** trail from Alderbrook straight to Saltwood's tide-shifted sea cave (**Vault II**).
- **Design Intent:** Second major biome—sun-bleached turquoise coastal cliffs, a lantern-lit fishing harbor (which also anchors the hidden entrance to `pack-shadow-cellar-shinobi`), tide-shifted sea-cave **Vault II**, and Arcane mentorship.
- **Gear Pool & Anti-Bloat Split (4 items total — max 2 in harbor shop):**
  - *Harbor Outfitter (2 pieces + dyes/consumables):* `Wide-Brimmed Witch Hat`, `Starlight Circlet`.
  - *Earned via Arcane Mentor / Vault II Chest (2 pieces):* `Ashwood Focus Staff`, `Runesmith's Coat` (`availability: 'arcane_mentor' | 'region2'`).
- **Discipline Link:** Unlocks the **Arcane / Runesmith** track of `feature-levelup-abilities` (3–4 tangible Rune/staff techniques).
- **Technical Contract:**
  - Self-contained pack under `src/data/packs/region2SaltwoodCoast/` with save-safe state slice, pack-scoped TS `MapDefinition` modules, and `en` + `it` `registerLocaleSlice`.

---

### 3. `pack-shadow-cellar-shinobi` — Saltwood Under-Dock Alleys, Shadow Cellar & Shinobi Mentorship
- **STATUS: IMPLEMENTED (Milestone 4) — See [docs/SHADOW_CELLAR_SPEC.md](SHADOW_CELLAR_SPEC.md)**
- **Physical Home:** Anchored as a **hidden lantern-alley & under-dock district beneath Saltwood Coast's fishing harbor** (`saltwood_quay_alley` + `shadow_cellar`), with a locked west harbor arch stub ready to link cleanly into `pack-region2-saltwood-coast` once built, and `DEV: Jump Shadow Cellar` for immediate playtesting.
- **Design Intent:** Gritty teal sea-mist back alleys and a candlelit rogue cellar (*Tenchu 2* × *Metin 2* vibe) introducing lightweight tactile stealth without frustrating instant-fail missions.
- **Planned Features:**
  - Dynamic shadow-pocket stealth awareness (stepped pixel light-cones & snuffable lanterns), crouched `BACKSTAB!` crits, smoke bombs, snuff/distract kunai, and lockable alley grates.
  - **Gear Pool & Anti-Bloat Split (6 items total — max 2 gear pieces at Under-Dock Fence):**
    - *Under-Dock Fence (2 gear pieces + coastal consumables + 2 dark coastal dyes):* `Shadowblade Mask & Cowl`, `Fluttering Shinobi Scarf`.
    - *Earned via Exploration & Shinobi Mentor Trials (4 pieces):* `Duskwood Dirk` (first lesson/entry), `Shadow-Strap Shinobi Wrap` (hidden grate alcove chest), `Midnight Cape` (final trial drop), `Twin Night-Steel Tanto` (Shadow/Shinobi track completion).
  - **Discipline Link:** Unlocks the **Shadow / Shinobi** track of `feature-levelup-abilities` (4 tangible stealth & dual-dagger moves).
- **Technical Contract:**
  - Self-contained pack under `src/data/packs/shadowCellarShinobi/` hooking cleanly into Saltwood Harbor's under-dock portal with save-safe state slice and `en` + `it` `registerLocaleSlice`.

---

### 4. `pack-monster-contracts` — Regional Hunt Boards (*Witcher*-Style Contracts)
- **STATUS: PLANNED / DO NOT BUILD YET** *(Parked until explicitly promoted)*
- **First Prototype Recommendation:** Start with **1 bespoke contract posted on Alderbrook's notice board (Region 1)** so Warrior / Monster-Hunter gear (`Silvered Hunter's Blade`, `Oathguard Brigandine`) can be earned early rather than stranded behind an unbuilt region.
- **Design Intent:** Reusable village notice-board hunts (**1–2 bespoke contracts per region**—never repetitive radiant fetch quests) rewarding preparation, Rune counters, and morally grey choices.
- **Planned Features:**
  - Crisp 5-step tactile loop: inspect 1 visual clue at the scene -> follow tracks -> prep the right Rune / forged gear -> duel a unique non-respawning mini-boss -> **slay or spare** resolution with short town reactivity.
  - **Gear Pool & Anti-Bloat Split (6 items total — max 2 at regional quartermaster):**
    - *Contract Quartermaster (2 pieces):* `Weathered Hunter's Cowl`, `Hunter's Shoulder Cape` (or `Iron-Clasp Headband`).
    - *Earned via Contract Mini-Boss Drops & Hunt Bounties (4 pieces):* `Silvered Hunter's Blade`, `Wolf-Studded Longcoat`, `Sellsword's Greatsword`, `Oathguard Brigandine` (`availability: 'hunter_mentor' | 'warrior_mentor'`).
  - **Discipline Link:** Unlocks the **Warrior & Monster-Hunter** track of `feature-levelup-abilities`.
- **Technical Contract:**
  - Self-contained pack under `src/data/packs/monsterContracts/` with save-safe contract status slice and `en` + `it` `registerLocaleSlice`.

---

### 5. `pack-region3-amberpine-ridge` — Amberpine Ridge Highlands & Ranger Mentorship
- **STATUS: PLANNED / DO NOT BUILD YET** *(Parked until explicitly promoted)*
- **Design Intent:** Third major biome—crisp autumn birch forests, wind-carved stone peaks, vertical overlooks, and frontier watch-cabins (candidate biome for evaluating an optional Tiled `.tmj` outdoor map importer).
- **Planned Features:**
  - Elevated ridge paths, rope bridges, scenic vista discoveries, and scarce deliberate highland encounters.
  - **Ranger / Bow Mentorship:** Unlocks first access to `Yew Recurve Bow` (`availability: 'ranger_mentor'`, `regionTier: 3`, earned via Ranger trial rather than village shop dump) and links into the **Ranger / Bow** track of `feature-levelup-abilities` (3–4 tangible bow/charged-shot moves).
- **Technical Contract:**
  - Self-contained pack under `src/data/packs/region3AmberpineRidge/` with save-safe state slice and `en` + `it` `registerLocaleSlice`.

---

### 6. `pack-maple-cottage` — Maple Lane Cottage Purchase & Modest Furnishing (*Fable*-Style)
- **STATUS: PLANNED / DO NOT BUILD YET** *(Parked until explicitly promoted)*
- **Design Intent:** Turn the empty stone-and-timber cottage across Alderbrook's eastern brook into an opt-in, cozy, chore-free player home (completing `sq_maple_cottage` without forced upkeep taxes or daily meters).
- **Planned Features:**
  - Deed purchase via Mirella, enterable cottage interior with modest furniture/trophy slots (display Vault relics, weapon rack, warm hearth rest, stash chest), and optional companion move-in hook for `dlc-hearts-and-flings`.
- **Technical Contract:**
  - Self-contained pack under `src/data/packs/mapleCottage/` with isolated `packs.pack_maple_cottage` save slice and safe default hydration.

---

### 7. `feature-levelup-abilities` — Organic Ability & Discipline Tracks (Linked to Mentors)
- **STATUS: MINIMAL SPINE + SHADOW TRACK IMPLEMENTED (Milestone 4); ARCANE TRACK PROMOTED TO ACTIVE PLANNING (Milestone 5) — See [docs/SHADOW_CELLAR_SPEC.md](SHADOW_CELLAR_SPEC.md) & [docs/SALTWOOD_COAST_SPEC.md](SALTWOOD_COAST_SPEC.md)** *(Warrior/Hunter and Ranger tracks remain parked until their mentor packs are promoted)*
- **Locked Direction:** Compact **active stance / technique unlocks** (*Ghost of Tsushima* / *Sekiro*-inspired — **3–4 tangible moves/forms per track** wired into `abilityVfxTier` `1 -> 3`, **zero `+2% damage` spreadsheet filler**), strictly classless and freely swappable regardless of starter appearance.
- **Linked Discipline Mentor Tracks:**
  - **Arcane / Runesmith Track** *(via `pack-region2-saltwood-coast`)*: Expanded `Fire` / `Frost` / `Shadow` Rune forms + `Ashwood Focus Staff` mastery.
  - **Shadow / Shinobi Track** *(via `pack-shadow-cellar-shinobi`)*: Crouched backstab crit, smoke-bomb disengage, shadow-step ambush + dual-dagger mastery.
  - **Warrior & Monster-Hunter Track** *(via `pack-monster-contracts`)*: Guard-crushing heavy cleave, counter-parry riposte, silvered rune prep + greatsword/silver blade mastery.
  - **Ranger / Bow Track** *(via `pack-region3-amberpine-ridge`)*: Charged piercing shot, volley fan, evasive step-shot + `Yew Recurve Bow` mastery.
- **Technical Contract:**
  - Isolated progression save slice with safe default hydration so existing saves transition smoothly without resetting gear, gold, or quests.

---

### 8. `dlc-living-world-basics` — Alderbrook Leisure & Camp (*RDR2*-Style Hangouts)
- **STATUS: PLANNED / DO NOT BUILD YET** *(Parked until explicitly promoted)*
- **Design Intent:** Optional, chore-free world activities that let the player slow down and inhabit Aurelia whenever they want—**no hunger/thirst punishments, no daily deadlines, and no map-icon spam.**
- **Planned Features:**
  - **1-Button River Fishing Minigame:** Cast by Alderbrook’s brook or hillside stream with a crisp timing pull; 4 common regional fish + 1 rare **`"Old Whisker"`** trophy fish.
  - **Three-Tone NPC Banter:** Lightweight `[Greet]`, `[Tease]`, and `[Smooth Over]` quick interactions delivering punchy 1-line character reactions.
  - **Tavern Wager Minigame:** One snappy ~2-minute tavern dice or quick-blade wager game at *The Copper Kettle* with an optional playful ale-sway screen cue.
  - **Campfire Rest & Flip-Grill:** Tactile roadside/brookside campfire spot to cycle time of day (`Dawn` / `Golden Hour` / `Dusk` / `Night`) and flip-grill caught fish for a mild temporary buff.
- **Technical Contract:**
  - Isolated save slice (`packs.dlc_living_world_basics`) with safe default hydration/migration for existing saves.
  - Strict anti-bloat dialogue budget (**max ~18–25 words per box**).
  - Zero edits to unrelated expansion packs.

---

### 9. `dlc-hearts-and-flings` — Romance, Flirting & World Flings (*Witcher 3* × *Fable*)
- **STATUS: PLANNED / DO NOT BUILD YET** *(Parked until explicitly promoted)*
- **Design Intent:** Steamy, romantic, playful PG-13 / soft-R adult romance supporting both lighthearted world flings and slow-burn companion arcs (culminating in optional move-in at `pack-maple-cottage`)—tasteful and suggestive with **no explicit NSFW anatomy or graphic prose**.
- **Reusable Cutscene Director — Multi-Beat `RomanticSceneSequence` (~8–15s, Skippable/Pause-Safe Anytime, Strict Stepped Pixel Lighting / Zero Mixels):**
  1. **Door & Approach:** Both characters enter the inn room or bedroom; door latches shut, curtains draw gently, with an optional hearth/wine toast beat for slow-burn arcs.
  2. **Disarm & Gear Props:** Player visibly sheds equipped cloak, hat/mask, weapon, and boots—rendering those **actual equipped item sprites/icons** draped across a chair and floor mat inside the room.
  3. **Embrace & Kiss (Dedicated `32×40` Frames):** Custom 2–3 frame close-contact lean/kiss animation with closed eyes, optional loosened/hair-down look, warm blush pixels, and a subtle stepped heart/spark cue.
  4. **Dimmed Curtain Silhouette Transition (Replaces Abrupt Solid Black):** Bedside candle steps down through quantized amber rings while a warm backlit **pixel-art silhouette panel** (`~128×72` / `160×90` virtual grid) plays briefly behind the inn screen/curtain—two intertwined shadows leaning together, gentle curtain sway, candle puffing out, and subtle time advance (`Dusk -> Dawn`).
  5. **Morning-After Staging:** Both characters wake **tucked under a rumpled quilt together** (never standing stiffly at the doorway) using **1 shared tousled/bedhead hair tweak rule + live palette swap** (never separate hand-authored sheets per hairstyle × NPC combo), angled sunrise dust shafts, melted candle stub, wine glasses/gear resting on the chair, a playful or tender **`EN`/`IT` gender-reactive (`bodyFrame`)** morning-after quip, and a temporary **`Well Rested`** buff. Stepping out of bed cleanly re-equips the player's outfit.
- **Mood Profiles, Settings & Audio Hooks:**
  - **`mood: "playful_fling" | "slowburn_romance"`:** Flings play brisk and cheeky (kicked-off boots, snappy pacing); slow-burn arcs add the hearth toast beat, gentler pacing, and closer morning-after framing.
  - **Preference Toggle:** `sceneStyle: "cinematic" | "quick_fade"` in UI preferences so players can toggle between the full pixel vignette and a brisk shortcut anytime.
  - **Audio Hook Placeholders (`AudioSystem` / `pack-audio-sfx`):** `door_latch`, `cloak_rustle`, `candle_puff`, `floor_bed_creak`, `hearth_crackle`, and `dawn_chime`.
- **Technical & Modularity Contract:**
  - **Universal Palette-Swap Reuse:** Silhouette panel, embrace frames, and bedhead/quilt staging dynamically sample the live player (`bodyFrame`, skin, hair color/style) and any NPC/DLC partner's `CharacterAppearance` so future companions, flings, and homes (`pack-maple-cottage`) inherit the cutscene director with zero hand-authored duplicates.
  - Data-driven **`RomanceProfile`** registry (`kind: "fling" | "slowburn"`, mood default, attraction tags, `en`/`it` gender-aware flirt/banter/morning-after keys via `registerLocaleSlice`).
  - Clean relationship state flow: `stranger -> intrigued -> flirting -> fling_seen | dating -> partner`, plus subtle town gossip reactions across Alderbrook.
  - Isolated save slice (`packs.dlc_hearts_and_flings`, including `sceneStyle: "cinematic"` default) with save-safe migration/hydration for existing saves.
  - Zero grindy HUD meters—surface only a subtle pixel-heart icon on flirt dialogue options.

---

### 10. `feature-rolled-loot-instances` — *Metin 2* × *Witcher 3* Rolled Loot Instances & Forge Salvage
- **STATUS: PLANNED / DO NOT BUILD YET** *(Parked until explicitly promoted; target activation alongside or right after `pack-region2-saltwood-coast` / `pack-monster-contracts` once enough zones and chests exist to loot)*
- **Design Intent:** Preserve our lean ~20–30 handcrafted visual gear silhouettes in `ITEM_REGISTRY` (baked PNGs, zero visual clutter) while making exploration chests, elites, and Monster Contracts exciting to loot via compact rolled **loot instances**—never village vendor spam.
- **Planned Data Separation:**
  - **Base Visual Templates (`ITEM_REGISTRY`):** ~20–30 distinct weapon/armor/headgear/cloak silhouettes with baked PNG/JSON layers.
  - **Rolled Loot Instances (`InventoryItemInstance` extension):** `{ baseItemId, rarity: 'common' | 'fine' | 'masterwork' | 'relic', affixes, upgradeLevel, runeId }` — existing plain items hydrate cleanly as `'common'` with `affixes: []`.
- **Rarity & Affix Rules:**
  - **`Fine` / `Masterwork` drops** come **exclusively from exploration chests, elites, and Monster Contracts** (regular village/harbor shops keep the strict 2-item cap with zero vendor affix spam), rolling **1–2 tangible bonuses** from a tight, readable pool:
    - Monster-type bane (vs. Constructs, Beasts, Bandits)
    - Posture break bonus
    - Combo speed
    - Ambush / weapon-native burst bonus
    - Elemental spark proc
    - Heal-on-finisher
  - **Named `Relic` drops** keep **fixed, handcrafted signature perks** (no random RNG disappointment on boss/Vault rewards).
- **Optional Forge Economy Hooks (Later):**
  - Salvage duplicate/unwanted rolled drops into forge ore/shards.
  - Bram 1-line affix re-roll at the forge (no bloated crafting tables).
- **Technical Contract:**
  - Strictly save-safe hydration on existing `InventoryItemInstance` entries (`rarity: 'common'`, `affixes: []` defaults) with EN + IT straight-ASCII affix labels.
