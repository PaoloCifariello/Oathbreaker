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
| **Milestone 3** | Real-time *Minish Cap*-style action combat & direct Rune casting (`ActionCombatSystem`), reusable `PuzzleSystem`, self-contained `pack-region1-vault1` (`Old Mill Woods` + `Vault I: The Sunken Cistern` + Chapter 1 Watchtower tunnel twist) & procedural Web Audio SFX (`AudioSystem`) | Complete |
| **Milestone 4** | Sporadic recurring companions (`FollowerSystem`), Region I morally grey side quests & modest *Fable*-style Maple Lane Cottage purchase/furnishing | Planned |
| **Milestone 5** | Region 2 expansion, minimap & polish | Planned |

---

## 2. Parked Future DLC Backlog (Post-Core — Do Not Implement Until Requested)

Every entry below is designed as a self-contained **Personal DLC Pack** under `src/data/packs/<packId>/` obeying the Save-Safe Expansion Contract in [docs/ARCHITECTURE.md](ARCHITECTURE.md) and the **DLC Pack Spec Template** in [docs/ADDING_CONTENT.md](ADDING_CONTENT.md).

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
- **Design Intent:** Cheeky, mature, playful adult romance supporting both lighthearted world flings and slow-burn companion arcs (culminating in optional move-in at Maple Lane Cottage).
- **Staging & Tone:**
  - Classic *Fable*-style **fade-to-black** intimate scenes: dimming lantern/hearth glow, crisp pixel-heart cue, time advances to morning or dusk, a witty morning-after line, and a temporary **`Well Rested`** buff.
  - Tasteful and playful—**no explicit NSFW prose or sprites.**
- **Technical Contract:**
  - Data-driven **`RomanceProfile`** registry (`kind: "fling" | "slowburn"`, attraction tags, flirt/banter/morning-after quips).
  - Clean relationship state flow: `stranger -> intrigued -> flirting -> fling_seen | dating -> partner`.
  - Subtle town gossip reactions when choices ripple around Alderbrook.
  - Isolated `relationships` save slice (`packs.dlc_hearts_and_flings` / namespaced relationships record) with safe default migration.
  - Zero grindy HUD meters—surface only a subtle pixel-heart icon on flirt dialogue options.

---

### 3. `feature-levelup-abilities` — Organic Ability & Technique Upgrades (TBD Style)
- **STATUS: PLANNED / DO NOT BUILD YET**
- **Design Intent:** Reward leveling up and exploring Vaults with meaningful new moves/upgrades while keeping the game **strictly classless** (every move/technique learnable and swappable regardless of starter silhouette).
- **Open Design Options (To Pick When Ready):**
  - ***Witcher 3* style:** Modular slot-based upgrades across melee, rune signs, and alchemy/utility with a small set of active equipped perks to prevent menu bloat.
  - ***Ghost of Tsushima* style:** Unlockable combat **stances / technique forms** plus exploration utility moves earned through Vault milestones and shrines across Aurelia.
- **Technical Contract:**
  - Isolated progression save slice with safe default hydration so existing saves transition smoothly without resetting gear, gold, or quests.
