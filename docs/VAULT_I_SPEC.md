# DLC Pack Spec: `pack-region1-vault1` — *Old Mill Woods* & *Vault I: The Sunken Cistern*

> **Status:** Approved Blueprint Spec (Implementing Refinements 1–6)  
> **Guardrails:** `AGENTS.md`, `docs/ADDING_CONTENT.md` (DLC Pack Spec Template), `docs/SPRITE_SYSTEM.md` (strict pixel grid, stepped light halos, zero mixels), `en` + `it` `registerLocaleSlice`, zero edits to unrelated packs or Parked Future DLCs.

---

### DLC Pack Spec Summary
- **Pack ID:** `pack-region1-vault1` (lives in `src/data/packs/region1Vault1/`)
- **Player Fantasy & Opt-In Loop:** Follow the damp clay tracks north out of Alderbrook Hills through mossy aqueduct woods into a *Minish Cap* / *Tomb Raider*-style flooded subterranean Vault—solving 3 tactile Rune & water-level spatial puzzles across 6 interconnected rooms, dueling scarce telegraphed guardians, and uncovering the stark visual truth behind Sir Haldor’s death.
- **Map / Portal Hook:** `alderbrook_hills` (`portal_to_old_mill` at northern Stone Arch) ↔ `old_mill_woods` (`south_pass` / `portal_enter_vault1`) ↔ `vault1_cistern` (`vault_entry` / `portal_vault1_exit`).
- **Dialogue & Pixel Craft Check:** Max ~18–25 words per dialogue box, 1-sentence-max environmental inspections, `32×40` layered sprites + decoupled `40×40` weapon poses, stepped 2-ring pixel torch halos (zero smooth blurs).

---

## 1. Optional Combat Tweaks From Playtest
- None requested — current real-time combat cadence (`F` multi-phase swings, `Space` Perfect Dodge Riposte, `Q` Rune synergies) locked cleanly for Vault I.

---

## 2. Seamless World Flow (`Alderbrook Hills → Old Mill Woods → Vault I`)

- **Visual Trailhead & Environmental Guiding (No Map-Icon Spam):**
  - Passing north through `Alderbrook Hills`'s mossy Stone Arch opens directly into **Old Mill Woods (`44×28`, Golden Hour dappled canopy)**:
    - **Damp river-clay footprints** continue off the dirt road, crossing a timber bridge over a woodland millrace.
    - **Mossy limestone aqueduct arches** and a **broken oak waterwheel** frame the western mill clearing—visually teaching the player that the millstream feeds underground cisterns ahead.
    - A **cold relic-hunter camp / cracked tremor fissure** beside the northern forecourt draws the eye straight up to the cracked bronze-sealed **Vault I Stone Archway**.
    - An **Ember Rune Pedestal** beside the ruined mill hearth lets any traveler attune **Fire (`Q`)** cleanly before stepping inside (zero soft-locks).
- **1 Hidden Off-Path Discovery (Pure Visual Landmark):**
  - Tucked along an unmarked mossy footpath winding behind the broken waterwheel sits an **overgrown millstone alcove** concealing an ironbound chest: rewards curiosity with the **`Cistern Oathblade`** (curved gilded Vault-steel longsword with `animStyle: "longsword"` & winged guard) + `40g` + `Hearth Honey Bread`.

---

## 3. Vault I Room-by-Room Blueprint (*The Sunken Cistern*, `42×36`, Torchlit Dusk)

Six interconnected chambers wrap around a **Central Flooded Atrium** that physically transforms when drained and loops back via **2 physical iron shortcuts**:

```text
                [6. Sanctum of the First Oath]
                   (Boss + Stark Visual Twist)
                              ▲
                   [Portcullis + Latch #2]
                              ▲
                [5. Lower Sunken Crypt]  ◄── Shadow Pedestal + Pressure Plate
                              ▲
                   (Drained Stone Causeway)
                              ▲
[4. West Millrace] ◄──► [2. Central Flooded Atrium] ◄──[Shortcut #1]──► [3. East Brazier Gallery]
(Frost Freeze-Gate        (Flooded -> Drained                             (2 Fire Braziers +
 + Main Sluice Wheel)      Central Causeway)                               Frost Pedestal Alcove)
                              ▲
                              ▼
                   [1. South Entry Vestibule]
                    (Chiselled Oath Relief)
```

### Room-by-Room & 3 Tactile Spatial Puzzles (Zero Word Riddles, Zero Diary Dumps)

| Room | What the Player Sees | Tactile Action / Solution | Physical World Change |
| :--- | :--- | :--- | :--- |
| **1. South Entry Vestibule** | Limestone **Bas-Relief** depicting 5 carved Oathkeepers + a violently chiselled-out 6th figure. Open archway north to Atrium; side passage east. | Inspect relief (1-line visual clue); head east. | Records `clue_erased_sixth`, advances Chapter 1 objective. |
| **2. Central Flooded Atrium** | Deep cistern water submerging the central causeway while the **south rim stays dry and walkable across `West ↔ South Vestibule ↔ East`**; glowing blue **Frost Pedestal** glints visibly through iron bars on the east wall. | Return after East & West rooms to cross the drained causeway. | Drains visibly (`waterLevel: "high" -> "low"`), removing water overlays & colliders to reveal the dry central stone causeway. |
| **3. East Brazier Gallery** *(Puzzle 1 — Fire)* | Two cold resin-filled oil braziers flanking a locked northern iron portcullis (with glowing blue **Frost Pedestal** visible behind bars) and a locked west shortcut gate. | Cast **Fire Rune (`Q`)** to ignite both braziers. | Braziers flare with stepped warm pixel halos; **Shortcut Gate #1** grinds open into the Atrium AND the Frost Alcove opens (attune **Frost `Q`**). |
| **4. West Millrace** *(Puzzle 2 — Frost + Sluice)* | Rushing icy spillway marked with a **glowing blue Frost glyph** on its stone lip; **`Cistern Shade-Warden`** patrols only the **south/near bank** (never chasing across ice); bronze **Main Sluice Wheel** sits on the north bank beside a side chest. | Cycle to **Frost (`R`)**, cast **Frost Rune (`Q`)** at the spillway to freeze it solid (~8.5s with thaw flash), sprint across, and turn the **Main Sluice Wheel (`E`)**. | Turning the wheel permanently drains/calms **both** the Central Flooded Atrium **and** the West Millrace spillway (making exit & side chest effortless). |
| **5. Lower Sunken Crypt** *(Puzzle 3 — Shadow)* | Across the drained causeway: a **Shadow Pedestal** (west), a violet stone floor **Pressure Plate** (east), and the heavy **Sanctum Portcullis** (north) that rises only while weighted. | Attune **Shadow (`Q`)**, stand on the violet plate, cast **Shadow Rune (`Q`)** to leave a weighted **Shadow Echo** (~14.5s duration with gentle end fade) holding the plate down, and cross cleanly. | Portcullis stays raised while Echo stands on plate; pulling the far-side **Portcullis Latch (`E`)** permanently opens **Shortcut #2**. |
| **6. Sanctum of the First Oath** *(Boss + Visual Twist)* | Towering brass guardian (in Haldor’s Watchtower slate/crimson colors) blocking a lived-in velvet hearth room with warm teacup, snapped key clasp, blank wax seal, unmarked coins, and an ajar iron grate beside scratched wall tallies & a worn Watchtower crest. | Defeat **The Ironbound Automaton**, inspect the keepsakes & ajar tunnel grate, then **climb straight up** through the hidden floor trapdoor into **Sir Haldor’s Watchtower**. | Drops **`Ironbound Brass Core`** + **`Cistern Warden’s Coat`**; opens a **persistent two-way trapdoor shortcut** between Vault I’s Sanctum and Sir Haldor’s Watchtower in Alderbrook. |

### Scarce, Non-Respawning Combat Encounters (4 Total Across Pack — 3 Inside Vault)
1. **Old Mill Woods (Exterior Forecourt):** 1 camp pair (`Cutthroat Relic-Looter` [Shielded] + `Briar Goblin Scout` [Flanker]) guarding the cracked Vault steps.
2. **Vault I — East Gallery:** 1 **`Cistern Brass-Construct`** (`archetype: "shielded"`, `maxPosture: 4`, weak to **Fire**) — teaches Fire guard-break right beside the Fire braziers.
3. **Vault I — West Millrace:** 1 **`Cistern Shade-Warden`** (`archetype: "charger"`, `maxPosture: 3`, weak to **Frost**) — rewards Frost chill + **Shatter** finisher.
4. **Vault I — Sanctum Boss:** ***The Ironbound Automaton*** (`archetype: "charger"`, `hasFrontalGuard: true`, `maxPosture: 5`, weak to **Frost**, top-center Boss HP bar) — heavy telegraphed ground lanes + radial slam that actively rewards **Perfect Dodge Riposte (`Space` → `F`)**, **Fire/Shadow guard-breaking**, and **Frost Shatter**.

### Environmental Storytelling & The Stark Visual Twist (No Exposition Dump)
- **Room 1 Relief (1 line):** *"Five knights stand carved in limestone. Beside them, a sixth figure has been violently chiselled out."*
- **Sanctum Visual Twist:** Beyond the guardian lies **no monster cage and no treasure hoard**—only a worn velvet armchair beside a **still-warm cedar hearth**, a **warm teacup with a snapped key clasp & blank wax-stamped seal** beside freshly chiselled unmarked silver coins, and an **ajar stone tunnel grate** framed by **scratched wall tally marks and a worn Watchtower crest** (zero exposition plaque!).
- **Real Two-Way Escape Shortcut:** Climbing the ajar grate transitions directly up through a hidden stone trapdoor inside **Sir Haldor’s Watchtower** in Alderbrook, staying open both ways in save state—letting the architecture itself deliver the reveal.

---

## 4. Crisp Chapter 1 Main Quest Chain (`mq_ironbound_silence` — EN + IT)

Flows directly from Watchtower physical clues → Hills → Old Mill Woods → Vault I (zero talking to 6 villagers for alibis):

| Stage ID | English Objective (`en`, 1 short line) | Italian Objective (`it`, 1 short line) | Trigger |
| :--- | :--- | :--- | :--- |
| `gather_threads` | Ask Rowan to unbar Haldor’s tower | Chiedi a Rowan di aprire la torre | Start of game |
| `inspect_tower` | Search inside Sir Haldor’s watchtower | Esamina la torre di Sir Haldor | Rowan breaks wax seal |
| `follow_north_trail` | Follow clay tracks north to Vault I | Segui le impronte a nord verso il Vault I | Inspect muddy footprints in Watchtower |
| `uncover_sanctum` | Drain Vault I’s atrium and search its Sanctum | Drena l’atrio del Vault I ed esplora il Sacrario | Inspect chiselled Oath Relief in Vault I |
| *(Completed)* | Chapter 1 resolved (`clue_vault1_twist` + brief epilogue quips from Rowan, Sera & Maren) | Capitolo 1 concluso (`clue_vault1_twist` + brevi reazioni di Rowan, Sera e Maren) | Inspect ajar Watchtower Tunnel Grate |

---

## 5. Side Quest Teasers (2 One-Liners Only — Do NOT Build Yet)
1. ***The Miller’s Forged Deed*:** The ruined watermill’s ledger proves Alderbrook’s beloved magistrate stole the mill land during the Vault treaty—hand it to him for hush gold, or leak it to the village square.
2. ***Drowned Looters*:** A trapped relic-hunter clings to a broken cistern ledge clutching a stolen family signet—spend a Fire/Frost charge to save them and split their map, or let them drop and claim the ring cleanly.

---

## 6. Save-Safe Contract & Registries

- **Registries Touched (`src/data/registries.ts` + `src/i18n/index.ts`):**
  - `PACK_REGISTRY`: registers `pack-region1-vault1` (merging `maps`, `enemies`, `items` automatically into `MAP_REGISTRY`, `ENEMY_REGISTRY`, `ITEM_REGISTRY`).
  - `registerLocaleSlice('pack-region1-vault1', { en, it })`: registers localized Vault I map names, inspectable lines, quest stage strings, and epilogue quips cleanly without editing unrelated packs.
  - `alderbrook_hills`: single declarative portal hook `{ targetMapId: 'old_mill_woods', targetSpawnId: 'south_pass' }`.
- **Save-State Slice & Default Migration (`packs['pack-region1-vault1']`):**
  ```ts
  defaultSaveState: () => ({
    waterLevel: 'high',           // 'high' | 'low' (persists drained Atrium + calmed West Millrace)
    braziersLit: [],              // string[] (persists Fire Rune braziers)
    shortcutGatesOpen: [],        // string[] (persists Shortcut #1 & Sanctum Latch #2)
    bossDefeated: false,          // boolean (persists Ironbound Automaton defeat)
    twistWitnessed: false,        // boolean (persists Watchtower tunnel discovery)
    watchtowerShortcutOpen: false // boolean (persists two-way Watchtower <-> Sanctum trapdoor)
  })
  ```
- **Isolation Guarantee:** Zero edits to unrelated packs or any Parked Future DLC (`dlc-living-world-basics`, `dlc-hearts-and-flings`, `feature-levelup-abilities`). Existing saves hydrate missing keys safely with zero loss of character, gold, gear, runes, or quests.

---

## 7. Roadmap Note — Post-Vault I Audio Pass (`pack-audio-sfx`)

Immediately after Vault I polish and **before Region 2**, schedule a lightweight **`pack-audio-sfx`** refinement pass expanding our procedural Web Audio layer (`AudioSystem.ts`):
- **Surface Footsteps:** Distinct grass, packed dirt, cobble, timber bridge, and echoing cistern stone foley.
- **Per-`animStyle` Combat SFX:** Light steel whistle (`longsword`), twin crisp zip (`daggers_dual`), heavy low whoosh (`greatsword`), resonant arcane hum (`staff`), bowstring draw & twang (`bow`).
- **Tactical Duel Chimes:** Metallic frontal `GUARD` clang, dramatic `PERFECT!` dodge chime, crisp `BREAK!` posture shatter, icy `SHATTER!` crystal burst.
- **Ambient Beds:** Gentle procedural brook/millrace water murmur, distant forge hearth crackle, and hollow subterranean cistern drip (all toggled cleanly by the HUD mute switch).

---

### Quick 2-Minute Manual Playtest Checklist (Once Approved)
1. Load an **existing save** and confirm zero errors and intact gold/gear/appearance.
2. Walk `Alderbrook Hills` → `Old Mill Woods`, grab the hidden chest behind the waterwheel, attune **Fire (`Q`)**, and enter **Vault I**.
3. Solve **Fire Braziers** → attune **Frost** → freeze **West Millrace** & drain **Central Atrium** → attune **Shadow** → hold plate with **Shadow Echo** & latch **Shortcut #2** → duel **The Ironbound Automaton** → witness the Watchtower Tunnel twist.
4. Save mid-Vault (<2s), reload the browser, and confirm drained water, lit braziers, open shortcuts, and defeated guardians persist cleanly.
