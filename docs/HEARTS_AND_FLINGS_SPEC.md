# Blueprint Spec: `dlc-hearts-and-flings` — Mature Romance, Flings & Scandal (*Witcher 3* x *Fable*)

> **STATUS: PLANNED / DO NOT BUILD YET**
> Parked in [docs/ROADMAP.md](ROADMAP.md) until explicitly promoted into an active milestone. **Do not implement or pull this pack into current tasks** (must not derail *Saltwood Coast* Pass B).
>
> **Design Pillars:** Mature / R-rated (*Witcher 3* / *HBO* / *Kingdom Come* x *Fable*) adult romance and comedy; anti-bloat prose (`<= 18-25` words per dialogue box, 2-3 choices max, straight ASCII `'` / `"` quotes, gender-aware `en` + `it` `{ m, f }`); zero chores (no daily decay meters, pause/save anywhere in ~2s, skippable scenes anytime); strict stepped pixel lighting (zero mixels / zero smooth blurs); 4-stat ceiling (`ATK`, `DEF`, `RUNE`, signed `STEALTH`); strict pack isolation (`npm run check:health`) and 100% save-safe hydration.

---

## 1. Tone, Content Boundary & Visual Division of Labor

- **Mature / R-Rated Direction (*Witcher 3* / *HBO* / *Kingdom Come* x *Fable*):**
  - Confident, consenting adults with sharp double-entendres, subtext over exposition, candid morning-after honesty, morally grey rival flings, and comedic social fallout.
  - Artistic **bare-shoulder** morning-after staging and **backlit silhouette** choreography carry genuine sensual heat.
  - **Hard Content Boundary:** Strictly **no explicit sexual anatomy or graphic sex acts** in pixel art, silhouettes, or dialogue prose.
- **Visual Division of Labor (Locked):**
  - **`32x40` Chibi Sprites:** Carry swagger, expressive walk/embrace beats, shed-gear trails, stolen hats/cloaks, dawn bedhead, and *Fable*-style hallway comedy.
  - **`160x90` Backlit Silhouettes + Adult Writing + Muffled Audio:** Sleeker, realistically proportioned pixel-art silhouettes, sharp adult dialogue, and low-pass muffled ambience carry the *Witcher*-style R-rated heat.
- **External Art Compatibility:** All generated sheets live under `public/assets/packs/heartsAndFlings/` and obey the `"source": "external"` override contract in [docs/SPRITE_SYSTEM.md](SPRITE_SYSTEM.md).

---

## 2. DLC Pack Spec Contract (`docs/ADDING_CONTENT.md` Template)

- **Pack ID:** `dlc-hearts-and-flings` (vertical code under `src/data/packs/heartsAndFlings/`, baked/external assets under `public/assets/packs/heartsAndFlings/`).
- **Player Fantasy & Opt-In Loop:** Engage in sharp, opt-in flings or slow-burn companion arcs across Aurelia without daily upkeep chores, forced deadlines, or map-icon spam. Steer each encounter's vibe (`[Teasing]` / `[Bold]` / `[Tender]`), navigate playful morning-after fallout and town gossip, claim character-flavored Afterglow buffs, or toggle `sceneStyle: "quick_fade"` anytime.
- **Map / Portal Hooks (Zero Cross-Pack Edits):**
  - Uses declarative hooks on existing rooms and exteriors (no direct edits to unrelated pack source files):
    - *The Copper Kettle* upstairs loft / existing inn interior (`alderbrook`) for interior scenes + hallway cutaway camera beat.
    - Diegetic upstairs window light prop (`LightingSystem.ts`) lit at `Dusk` / `Night` when a Midnight Rendezvous invite is active (zero quest-marker nag).
    - Village fountain examine hook (`alderbrook`) clears the temporary 60s Dawn Bedhead state on splash.
    - Existing companion/fling NPCs (`npc_sera`, `npc_rowan`, `npc_maren`, `npc_mirella`, plus future pack NPCs like rival `Dorian`) receive rules purely via `registerDialogueRules('dlc-hearts-and-flings', ...)`.
- **Data Registries Touched:**
  - `PACK_REGISTRY` (`REGISTERED_PACKS`), `registerDialogueRules`, `registerLocaleSlice` (`en` + `it` with `{ m, f }` gender agreement), `registerAssetPack`.
  - New content-agnostic core registry: `registerRomanceProfile(packId, profile)` (under `src/systems/romance/`) and reusable `RomanticSceneDirector` (under `src/game/systems/`).
- **Save-State Slice & Migration Defaults:**
  - Namespace: `packs.dlc_hearts_and_flings`
  - Fact prefix alias: `romance.*` (registered in `ALLOWED_FACT_PREFIXES` & `PACK_NAMESPACE_ALIASES` when promoted).
  - Default hydrated state shape (older saves hydrate cleanly with zero loss to character, gear, dyes, gold, quests, or other packs):
    ```ts
    {
      sceneStyle: 'cinematic' as 'cinematic' | 'quick_fade',
      relationships: {} as Record<string, 'stranger' | 'intrigued' | 'flirting' | 'fling_seen' | 'dating' | 'partner'>,
      unlockedKeepsakes: [] as string[],
      unlockedReplays: [] as string[],
      activeRendezvousNpcId: null as string | null,
      stolenGearByNpc: {} as Record<string, { slot: 'headgear' | 'cloak'; itemId: string }>,
      activeAfterglow: null as { npcId: string; buffId: string; expiresAtMs: number } | null,
      dawnBedheadUntilMs: 0,
      // Pack-safe cross-region summary counters/flags (projected read-only to Fact Blackboard)
      flingsCount: 0,
      keptMaskOn: false,
      doubleBooked: false,
      honestOpen: false,
    }
    ```

---

## 3. MVP Scope (v1 Core — Locked Decisions)

### 3.1 Two Parameterized `160x90` Vignette Templates + Cutaway Gag
Never hand-author bespoke scene backdrops per NPC. Build **exactly 2 reusable `160x90` virtual-grid templates** (`NEAREST` filtering, quantized stepped lighting, zero smooth blurs):
1. **`dimmed_interior`:** Shuttered timber loft/chamber with bedside candle or hearth wall; parameterized via live palette swaps + toggleable overlay props (`hearth_flicker`, `floating_rune_motes`, `wine_table`, `rain_shutters`).
2. **`moonlit_outdoor`:** Slate rooftop / night terrace overlooking cool moonlit silhouettes; parameterized via live palette swaps + overlay props (`cloak_blanket`, `wine_flask`, `shooting_star`, `lantern_glow`).

Both templates drive:
- **3-Beat Animated Silhouette Choreography:** Sleeker, realistically proportioned `160x90` backlit silhouettes (dynamically tinted/proportioned from live player `bodyFrame` + partner `CharacterAppearance`): *(1) stepping close against doorframe/wall -> (2) hands interlaced / chin tilt leaning in -> (3) candle or rune motes stepping down with curling pixel smoke ribbon* (`Dusk -> Dawn` transition).
- ***Fable* Hallway Cutaway Gag (Playful Flings / `[Teasing]` Steer):** Brief camera pan outside the bolted door—floorboard creak, 1px wall sconce sway, single pixel spark/heart drifting through the keyhole, and a passing NPC (Pip or Cinder the inn cat) pausing with a `?` bubble before moving on.

### 3.2 Compositor Staging, Shed Gear & Overworld Comedy
All staging reuses `characterCompositor.ts` live layers and **1 shared tousled/bedhead hair tweak rule + live palette swap** (zero per-hairstyle x NPC sprite matrices):
- **Trail of Shed Equipped Gear:** During approach, the player's **actual equipped item sprites** (boots, cloak, headgear/mask, weapon, plus a folded tunic prop) scatter in a brisk trail across the floorboards from the bolted door to the bed/rug. Stepping out of bed cleanly restores the equipped outfit.
- **"Mask Stays On" Toggle:** If the player wears a mask, hood, or witch hat when starting an encounter, offer a quick cheeky toggle to keep it on—rendering that exact headgear layer live during the `32x40` embrace/kiss and morning-after staging and setting `romance.keptMaskOn = true`.
- **Contrasting Morning-After Stagers:**
  - **Bare-Shoulder Tangled Quilt (Slow-Burn / Warm Fling):** Both characters wake tucked beneath a rumpled quilt with bare shoulders/collarbones above the sheet line, tousled hair, melted candle stub, wine glasses, and angled dawn light shafts.
  - **"Slipped Out Before Dawn" (Rogues / Rival Flings, e.g. Dorian or early Sera):** Player wakes alone beside a warm empty pillow indent with a dagger pinning a cheeky `<= 15`-word note (or returned coin) to the bedpost.
- **Stolen Hat / Cloak Gag (Zero Stat Loss):** On select morning-afters, the partner **cosmetically wears the player's equipped hat or cloak** in the overworld until teased back in a 1-line exchange. Equipped item stats remain 100% intact the entire time (pure visual comedy).
- **60s Dawn Bedhead Walk-of-Shame:** Exiting at dawn keeps the shared tousled hair on the player's overworld sprite for **60 seconds** (cleared early by splashing the village fountain). Triggers punchy 1-line roasts from **Pip** (improvised lute verse), **Bram** (forge bell comment), and **Corin** (offering to press your wrinkled cloak for 5g).

### 3.3 Three-Tone Scene Steer (`[Teasing]` / `[Bold]` / `[Tender]`)
One crisp pre-vignette choice steers camera/cutaway, lighting/audio pacing, and the morning-after line (still `<= 3` choices):
- **`[Teasing]`:** Snappy banter, kicked-off gear trail, *Fable* hallway cutaway gag, playful morning quip.
- **`[Bold]`:** Closer framing, brisk candle dim, extended 3-beat doorframe/firelight silhouette, charged morning line.
- **`[Tender]`:** Hearth/wine toast beat, gentle brow-to-brow `32x40` embrace, softer sunrise pacing, warm morning quip.

### 3.4 Audio & Diegetic World Atmosphere (`AudioSystem.ts` / `LightingSystem.ts`)
- **Muffled Low-Pass Filter:** The instant the door bolt latches shut, apply a Web Audio **low-pass filter** to town/tavern ambient audio so outside chatter/lute music turns warmly muffled behind heavy timber.
- **Dedicated Procedural SFX Hooks:** `door_bolt`, `cloth_rustle`, `candle_puff`, `floor_bed_creak`, `rain_shutters`, `hearth_crackle`, `dawn_chime`.
- **Diegetic Midnight Rendezvous Cue:** When a fling or companion extends a night invite, light a warm stepped-amber **upstairs window candle** at `Dusk` / `Night` instead of plastering a map icon or HUD nag.

### 3.5 Fact Blackboard, Rival Leverage & Relationship Consequences
All dialogue rules stay declarative in `src/data/packs/heartsAndFlings/` (`<= 18-25` words/box, `2-3` choices max, straight ASCII quotes, `en` + `it` `{ m, f }` parity):
- **Secret Wardrobe Turn-Ons (`player.equipTags`):** Each romanceable NPC notices specific live gear/dye/rune tags (e.g., Mirella -> crimson/wine dye or forged blade; Sera -> `shinobi_mask` / `style_shinobi`; Maren -> active Fire/Frost weapon rune; Rowan -> tailored cloak / Oathguard steel) unlocking a bonus flirt opener.
- **Morally Grey Rival Leverage:** Rival flings include a real world stake—e.g., spotting Dorian's cellar key or cipher parchment on the nightstand during a morning-after beat: **`[Pocket quietly]`** (real dungeon shortcut or loot lead) vs. **`[Leave it]`** (mutual respect and future favor).
- **"Double-Booked at The Copper Kettle" Scandal:** Secretly promising commitment to two slow-burn partners triggers a playable confrontation where both show up at the same table, lock eyes, toast each other, stick you with the tab, and drop trust until mended.
- **Honest-Open vs. Exclusive Companion Boundaries:** Being upfront instead of lying produces character-distinct responses (**Maren** open to an honest arrangement, **Rowan** holding firm on devotion, **Sera** valuing honesty above exclusivity and punishing lies).
- **Relationship Flow:** `stranger -> intrigued -> flirting -> fling_seen | dating -> partner` (zero numeric grind bars; surface only a subtle pixel-heart icon on flirt dialogue options).

### 3.6 Pack-Safe Cross-Region Facts (Zero Cross-Pack Code Imports)
To keep `npm run check:health` strictly green, `dlc-hearts-and-flings` projects **4 read-only blackboard facts** from `packs.dlc_hearts_and_flings`:
- `romance.flingsCount` (`number`)
- `romance.keptMaskOn` (`boolean`)
- `romance.doubleBooked` (`boolean`)
- `romance.honestOpen` (`boolean`)

Future packs (such as *Saltwood Coast* or *Amberpine Ridge*) may reference these facts inside declarative `DialogueRule.when` predicates for dry 1-line reactivity with **zero cross-pack TypeScript imports**.

### 3.7 Gameplay Payoffs (4-Stat Aligned, Zero Bloat)
- **Character-Flavored Afterglow Buffs:** Replace a generic `+HP` buff with short, opt-in buffs mapped strictly onto the 4-stat ceiling (`ATK`, `DEF`, `RUNE`, signed `STEALTH`) plus poise/parry grace (never adding `CRIT` or spreadsheet bloat):
  - **Mirella (*Spiced Morning Cup*):** Slight parry/dodge grace + inn discount.
  - **Sera (*Rooftop Rush*):** Temporary `+STEALTH` bump + brisk sprint.
  - **Rowan (*Oath-Ribbon*):** Temporary guard/poise stability.
  - **Maren (*Whispered Ward*):** Temporary `+RUNE` cadence boost + subtle stepped pixel fireflies orbiting the player.
- **Journal Keepsakes & Scene Replay Book:** Each fling or companion milestone unlocks a compact Keepsake entry in `JournalModal` (e.g., *Chipped Silver Coin*, *Pressed Red Clover*, *Silk Ribbon*, *Runed Wax Seal* — zero satchel clutter) that lets the player replay unlocked vignettes anytime.

---

## 4. `RomanceProfile` Data Contract (Planned Interface)

```ts
export interface RomanceProfile {
  npcId: string;
  kind: 'fling' | 'slowburn';
  defaultMood: 'playful_fling' | 'slowburn_romance';
  vignetteTemplate: 'dimmed_interior' | 'moonlit_outdoor';
  overlayProps: Array<'hearth_flicker' | 'floating_rune_motes' | 'wine_table' | 'rain_shutters' | 'cloak_blanket' | 'wine_flask' | 'shooting_star' | 'lantern_glow'>;
  morningVariant: 'tangled_quilt' | 'slipped_out';
  allowStolenGearGag?: boolean;
  turnOnEquipTags: string[];
  afterglowBuffId: string;
  keepsakeId: string;
  /** Reserved for future pack-maple-cottage partner cohabitation flair (unused in v1). */
  cottageDecorPropId?: string;
}
```

---

## 5. Explicit Cut List (Do Not Re-Add)

To protect pixel craft consistency and prevent scope creep, the following ideas are **explicitly cut** from this DLC:
1. **No `48x48` / `64x64` expressive dialogue portraits** — keeps dialogue UI uniform across the entire cast and avoids massive portrait-sheet authoring overhead.
2. **No 5-second tavern dance rhythm QTE** — replace with a punchy 2-choice banter beat while Pip plays instead.
3. **No 5 bespoke `160x90` backdrops** — stick strictly to the 2 parameterized templates (`dimmed_interior` + `moonlit_outdoor`) plus palette swaps and overlay props.
4. **No custom stealth-patrol bedroom map** for Caught-at-Dawn.

---

## 6. Stretch (v2) & Deferred Cross-Pack Hooks (Reserved Fields Only)

- **Stretch v2 (Only After v1 Ships Cleanly):**
  - **Flirt Sparring:** Reuse Kestrel's `[Practice Spar]` combat loop with charged parry banter (`Sera` / `Rowan`).
  - **Caught-at-Dawn Staging Beat:** Compact 3-choice morning escape beat (*alley roof teleport / wardrobe / brazen bluff*) — never a separate patrol map.
- **Deferred to Future Packs (Do Not Build Inside `dlc-hearts-and-flings`):**
  - **Tavern Wager Escalation** -> owned by `dlc-living-world-basics`.
  - **Steaming Cedar Bath Vignette** -> owned by a future coastal / hot-spring map pack.
  - **Maple Cottage Partner Flair** -> owned by `pack-maple-cottage` (consume reserved `RomanceProfile.cottageDecorPropId?: string`).

---

## 7. Quick Manual Test Steps (2-Minute Playtest When Promoted)

1. Load an **existing save** and confirm character, gear, dyes, gold, quests, and other pack slices hydrate cleanly with `packs.dlc_hearts_and_flings` defaults and zero console warnings.
2. Wear an NPC's `turnOnEquipTags` piece (and a mask/hat), verify the bonus flirt opener and `"Mask Stays On"` toggle, steer `[Teasing]` / `[Bold]` / `[Tender]`, verify low-pass audio muffling on door bolt, and confirm `Esc` skips/pauses cleanly (`sceneStyle: "cinematic"` and `"quick_fade"` both work).
3. Step outside at dawn with 60s bedhead, trigger a Pip/Bram/Corin roast, splash the fountain to clear bedhead, verify stolen hat/cloak is cosmetic-only (zero stat loss), and check that `romance.*` facts + Journal keepsake replay persist across a 2-second save/reload.
4. Run `npm run check:health`, `npm run typecheck`, `npm run validate:narrative`, `npm run validate:assets`, and `npm run build` with 0 errors.
