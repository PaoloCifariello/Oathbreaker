# Roadmap & DLC Backlog — *Oath & Vault*

This document tracks the core build milestones and the **Parked Future DLC Backlog**.

> [!IMPORTANT]
> Items in the **Parked Future DLC Backlog** are documented for architectural planning only. **Never implement or pull parked DLC items into active tasks unless explicitly requested by the user.**

---

## 1. Core Milestones

| Milestone | Scope | Status |
| :--- | :--- | :--- |
| **Milestone 1** | Core engine scaffold, agent docs, classless Character Creator, Alderbrook village slice & Chapter 1 opening hook | Complete |
| **Milestone 2** | `32×40` high-detail chibi art, seamless on-map timed-hit combat, Alderbrook Hills, Inventory/Visible Gear, Corin’s Outfitter & Dye Vat, Bram’s `+1..+5` Forge & Elemental Runes | Complete |
| **Milestone 2.5** | Alderbrook Visual & HUD Craft Overhaul, unified modal suite, enterable interiors, stateful dialogues & Alderbrook Hills trailhead storytelling | Complete |
| **Milestone 3** | Real-time *Minish Cap*-style action combat, decoupled weapon animations & tactical duels, reusable `PuzzleSystem`, self-contained `pack-region1-vault1` (`Old Mill Woods` + `Vault I: The Sunken Cistern` + two-way Watchtower shortcut twist) | Complete |
| **Milestone 3.5** | **`pack-audio-sfx`** refinement pass (surface footsteps, per-`animStyle` swings, parry/shatter chimes, river/forge/cistern ambience) right after Vault I and before Region 2 | Complete |
| **Milestone 4** | Sporadic recurring companions (`FollowerSystem`), Region I morally grey side quests & modest *Fable*-style Maple Lane Cottage purchase/furnishing | Planned |
| **Milestone 5** | World Map signposts, Region 2 (`Saltwood Coast`) & discipline mentorship expansions (see Backlog below) | Planned |

---

## 2. Parked Future DLC Backlog (Post-Core — Do Not Implement Until Requested)

Every entry below is designed as a self-contained **Personal DLC Pack** under `src/data/packs/<packId>/` obeying the Save-Safe Expansion Contract in [docs/ARCHITECTURE.md](ARCHITECTURE.md), the **Gear Economy & Anti-Bloat Guardrails**, and the **DLC Pack Spec Template** in [docs/ADDING_CONTENT.md](ADDING_CONTENT.md).

---

### 1. `dlc-living-world-basics` — Alderbrook Leisure & Camp (*RDR2*-Style Hangouts)
- **STATUS: PLANNED / DO NOT BUILD YET**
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

### 2. `dlc-hearts-and-flings` — Romance, Flirting & World Flings (*Witcher 3* × *Fable*)
- **STATUS: PLANNED / DO NOT BUILD YET**
- **Design Intent:** Steamy, romantic, playful PG-13 / soft-R adult romance supporting both lighthearted world flings and slow-burn companion arcs (culminating in optional move-in at Maple Lane Cottage)—tasteful and suggestive with **no explicit NSFW anatomy or graphic prose**.
- **Reusable Cutscene Director — Multi-Beat `RomanticSceneSequence` (~8–15s, Skippable/Pause-Safe Anytime, Strict Stepped Pixel Lighting / Zero Mixels):**
  1. **Door & Approach:** Both characters enter the inn room or bedroom; door latches shut, curtains draw gently, with an optional hearth/wine toast beat for slow-burn arcs.
  2. **Disarm & Gear Props:** Player visibly sheds equipped cloak, hat/mask, weapon, and boots—rendering those **actual equipped item sprites/icons** draped across a chair and floor mat inside the room.
  3. **Embrace & Kiss (Dedicated `32×40` Frames):** Custom 2–3 frame close-contact lean/kiss animation with closed eyes, optional loosened/hair-down look, warm blush pixels, and a subtle stepped heart/spark cue.
  4. **Dimmed Curtain Silhouette Transition (Replaces Abrupt Solid Black):** Bedside candle steps down through quantized amber rings while a warm backlit **pixel-art silhouette panel** (`~128×72` / `160×90` virtual grid) plays briefly behind the inn screen/curtain—two intertwined shadows leaning together, gentle curtain sway, candle puffing out, and subtle time advance (`Dusk -> Dawn`).
  5. **Morning-After Staging:** Both characters wake **tucked under a rumpled quilt together** (never standing stiffly at the doorway) with messy/bedhead hair variants, angled sunrise dust shafts, melted candle stub, wine glasses/gear resting on the chair, a playful or tender **`EN`/`IT` gender-reactive (`bodyFrame`)** morning-after quip, and a temporary **`Well Rested`** buff. Stepping out of bed cleanly re-equips the player's outfit.
- **Mood Profiles, Settings & Audio Hooks:**
  - **`mood: "playful_fling" | "slowburn_romance"`:** Flings play brisk and cheeky (kicked-off boots, snappy pacing); slow-burn arcs add the hearth toast beat, gentler pacing, and closer morning-after framing.
  - **Preference Toggle:** `sceneStyle: "cinematic" | "quick_fade"` in UI preferences so players can toggle between the full pixel vignette and a brisk shortcut anytime.
  - **Audio Hook Placeholders (`AudioSystem` / `pack-audio-sfx`):** `door_latch`, `cloak_rustle`, `candle_puff`, `floor_bed_creak`, `hearth_crackle`, and `dawn_chime`.
- **Technical & Modularity Contract:**
  - **Universal Palette-Swap Reuse:** Silhouette panel, embrace frames, and bedhead/quilt staging dynamically sample the live player (`bodyFrame`, skin, hair color/style) and any NPC/DLC partner's `CharacterAppearance` so future companions, flings, and homes (`Maple Lane Cottage`) inherit the cutscene director with zero hand-authored duplicates.
  - Data-driven **`RomanceProfile`** registry (`kind: "fling" | "slowburn"`, mood default, attraction tags, `en`/`it` gender-aware flirt/banter/morning-after keys via `registerLocaleSlice`).
  - Clean relationship state flow: `stranger -> intrigued -> flirting -> fling_seen | dating -> partner`, plus subtle town gossip reactions across Alderbrook.
  - Isolated save slice (`packs.dlc_hearts_and_flings`, including `sceneStyle: "cinematic"` default) with save-safe migration/hydration for existing saves.
  - Zero grindy HUD meters—surface only a subtle pixel-heart icon on flirt dialogue options.

---

### 3. `feature-levelup-abilities` — Organic Ability & Discipline Tracks (Linked to Mentors)
- **STATUS: PLANNED / DO NOT BUILD YET**
- **Design Intent:** Reward exploring Vaults and discovering discipline mentors across Aurelia with **3–4 tangible moves/forms per track** (**zero `+2% damage` filler**), while keeping the game **strictly classless** (every move/technique is freely learnable and swappable regardless of starter appearance).
- **Linked Discipline Mentor Tracks:**
  - **Arcane / Runesmith Track** *(unlocked via `pack-region2-saltwood-coast`)*: Expanded `Fire` / `Frost` / `Shadow` Rune forms (`abilityVfxTier` 1->3 hooks) + `Ashwood Focus Staff` mastery.
  - **Ranger / Bow Track** *(unlocked via `pack-region3-amberpine-ridge`)*: Charged piercing shot, volley fan, evasive step-shot + `Yew Recurve Bow` mastery.
  - **Shadow / Shinobi Track** *(unlocked via `pack-shadow-cellar-shinobi`)*: Crouched backstab crit, smoke-bomb disengage, shadow-step ambush + `Duskwood Dirk` / `Twin Night-Steel Tanto` mastery.
  - **Warrior & Monster-Hunter Track** *(unlocked via `pack-monster-contracts` / regional sellsword mentors)*: Guard-crushing heavy cleave, counter-parry riposte, silvered rune oil prep + `Sellsword's Greatsword` / `Silvered Hunter's Blade` mastery.
- **Open Design Options (To Pick When Ready):**
  - ***Witcher 3* style:** Compact active equipped move slots to prevent menu bloat.
  - ***Ghost of Tsushima* style:** Unlockable combat **stances / technique forms** earned through mentors, shrines, and Vault milestones.
- **Technical Contract:**
  - Isolated progression save slice with safe default hydration so existing saves transition smoothly without resetting gear, gold, or quests.

---

### 4. `pack-world-map-signposts` — World Map Fast-Travel & Road Encounters
- **STATUS: PLANNED / DO NOT BUILD YET**
- **Design Intent:** Seamless, uncluttered travel between discovered regions, towns, and Vaults using physical crossroads signposts and a crisp pixel-art World Map parchment overlay (zero map-icon spam).
- **Planned Features:**
  - Interactive crossroads signposts unlock regional fast-travel pins as you discover them (`Alderbrook`, `Vault I`, `Saltwood Coast`, `Amberpine Ridge`, etc.).
  - 2–3 compact, optional roadside vignettes/encounters (wandering peddler, broken shrine, campfire rumor) that can be skipped cleanly when you just want to travel.
- **Technical Contract:**
  - Isolated save slice (`packs.pack_world_map_signposts`) tracking `discoveredNodes` and one-shot road encounters with safe default hydration.

---

### 5. `pack-region2-saltwood-coast` — Saltwood Coast, Sea-Cave Vault II & Arcane Mentorship
- **STATUS: PLANNED / DO NOT BUILD YET**
- **Design Intent:** Second major biome—sun-bleached turquoise coastal cliffs, a lantern-lit fishing harbor, tide-shifted sea-cave **Vault II**, and deep ties to Runesmith Maren Kael's scholar network.
- **Planned Features:**
  - Coastal town + cliffside trail + tide-level **Vault II** spatial puzzles (zero hallway mob grinding).
  - **Arcane / Runesmith Mentorship:** Unlocks first access to `Ashwood Focus Staff`, `Runesmith's Coat`, `Wide-Brimmed Witch Hat`, `Starlight Circlet` (`availability: 'arcane_mentor' | 'region2'`), and links directly into the **Arcane / Runesmith** track of `feature-levelup-abilities` (3–4 tangible Rune/staff moves).
  - Harbor shop obeys the anti-bloat cap (max 2–3 unique coastal pieces + dyes/consumables).
- **Technical Contract:**
  - Self-contained pack under `src/data/packs/region2SaltwoodCoast/` with save-safe state slice and `en` + `it` `registerLocaleSlice`.

---

### 6. `pack-region3-amberpine-ridge` — Amberpine Ridge Highlands & Ranger Mentorship
- **STATUS: PLANNED / DO NOT BUILD YET**
- **Design Intent:** Third major biome—crisp autumn birch forests, wind-carved stone peaks, vertical overlooks, and frontier watch-cabins.
- **Planned Features:**
  - Elevated ridge paths, rope bridges, scenic vista discoveries, and scarce deliberate highland encounters.
  - **Ranger / Bow Mentorship:** Unlocks first access to `Yew Recurve Bow` (`availability: 'ranger_mentor'`, `regionTier: 3`) and links directly into the **Ranger / Bow** track of `feature-levelup-abilities` (3–4 tangible bow/charged-shot moves).
- **Technical Contract:**
  - Self-contained pack under `src/data/packs/region3AmberpineRidge/` with save-safe state slice and `en` + `it` `registerLocaleSlice`.

---

### 7. `pack-shadow-cellar-shinobi` — Lantern Alleys, Shadow Cellar & Shinobi Mentorship
- **STATUS: PLANNED / DO NOT BUILD YET**
- **Design Intent:** Gritty lantern-lit back alleys and a hidden rogue cellar (*Tenchu 2* × *Metin 2* vibe) introducing lightweight tactile stealth without frustrating instant-fail missions.
- **Planned Features:**
  - Shadow-pocket stealth awareness (stepped pixel light-cone / shadow cover), crouched backstab crits, smoke bombs, and lockable alley grates.
  - **Shadow / Shinobi Mentorship:** Unlocks first access to `Duskwood Dirk`, `Twin Night-Steel Tanto`, `Shadowblade Mask & Cowl`, `Fluttering Shinobi Scarf`, `Shadow-Strap Shinobi Wrap`, and `Midnight Cape` (`availability: 'shadow_mentor'`), linking directly into the **Shadow / Shinobi** track of `feature-levelup-abilities` (3–4 tangible dual-dagger & stealth moves).
- **Technical Contract:**
  - Self-contained pack under `src/data/packs/shadowCellarShinobi/` with save-safe state slice and `en` + `it` `registerLocaleSlice`.

---

### 8. `pack-monster-contracts` — Regional Hunt Boards (*Witcher*-Style Contracts)
- **STATUS: PLANNED / DO NOT BUILD YET**
- **Design Intent:** Reusable village notice-board hunts (**1–2 bespoke contracts per region**—never repetitive radiant fetch quests) rewarding preparation, Rune counters, and morally grey choices.
- **Planned Features:**
  - Crisp 5-step tactile loop: inspect 1 visual clue at the scene -> follow tracks -> prep the right Rune / forged gear -> duel a unique non-respawning mini-boss -> **slay or spare** resolution with short town reactivity.
  - Unlocks Monster-Hunter & heavy sellsword mentor rewards (`Silvered Hunter's Blade`, `Wolf-Studded Longcoat`, `Weathered Hunter's Cowl`, `Hunter's Shoulder Cape`, `Sellsword's Greatsword`, `Oathguard Brigandine` via `availability: 'hunter_mentor' | 'warrior_mentor'`), linking cleanly into `feature-levelup-abilities`.
- **Technical Contract:**
  - Self-contained pack under `src/data/packs/monsterContracts/` with save-safe contract status slice and `en` + `it` `registerLocaleSlice`.
