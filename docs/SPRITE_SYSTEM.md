# Pixel Art & Sprite System Guide

**Oath & Vault** uses a **pack-scoped `.png` + `.json` Asset & Animation Pipeline** for characters, NPCs, enemies, bosses, decoupled `40×40` weapons, and slash smears (baked offline via `scripts/assets/` and loaded through `src/systems/assets/`), paired with our existing crisp nearest-neighbor terrain/building/prop renderer (`pixelArt: true`, integer zoom, zero mixels).

---

## 0. Pack-Scoped `.png` + `.json` Pipeline (`src/systems/assets/` & `scripts/assets/`)

- **Directory Layout (mirrors `src/data/packs/`):**
  ```text
  public/assets/packs/
    core/            # Hero 32x40 customizable layers (body/hair/cloak/acc/sheath/held), 40x40 core weapons, 60x60 slash smears
      sheets/*.png
      manifests/*.json
    alderbrook/      # 7 Alderbrook NPCs + 3 Alderbrook Hills enemies
    region1Vault1/   # Cistern Oathblade (40x40) + Vault I enemies & Ironbound Automaton boss
  ```
- **Commands:**
  - `npm run assets:export` — runs offline pure-Node bakers (`scripts/assets/`) to emit deterministic RGBA PNGs and sorted JSON manifests.
  - `npm run validate:assets` — validates every registered manifest, PNG integrity/bounds, frame indices, required directional animations, `hitFrame`/`anchors`, palette key hexes, and registry coverage.
- **One Shared Pipeline for Phaser & React UI:** `App.tsx` and `BootScene.ts` share one deduplicated `preloadAssetPacks()` barrier; React modals (`CharacterCreator`, `InventoryModal`, `JournalModal`, `DialogueOverlay`, `ForgeModal`, `VisualShopModal`, `PixelIcons`) subscribe via `useAssetsReady()` and composite directly from the loaded PNGs using `swapPaletteCached()` (`imageSmoothingEnabled = false`, Phaser `NEAREST`).

### Fixed Key-Color Hex Ramp Table (`src/systems/assets/paletteKeys.ts`)

Dynamic layers (Hero body/hair/tunic/cloak/eyes, weapons, and slash smears) are painted with these exact, non-colliding key hexes so runtime RGBA substitution stays pixel-exact with zero anti-aliasing haloing:

| Slot | Role | `outline` / `core` | `shadow` / `glow` | `base` / `trail` | `highlight` / `spark` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `skin` | Hero skin tone | `#520024` | `#a8004a` | `#e00063` | `#ff4da6` |
| `hair` | Hero hair & brows | `#003838` | `#007a7a` | `#00b8b8` | `#5ef2f2` |
| `eye` | Hero iris (`color` / `iris`) | — | — | `#0044aa` (`color`) | `#44bbff` (`iris`) |
| `tunic` | Starter tunic / outfit | `#0a3a0a` | `#187518` | `#2cc42c` | `#7ef57e` |
| `dyePrimary` | Cloak / Woodland Hood | `#380054` | `#7300ad` | `#b01aff` | `#dc85ff` |
| `dyeAccent` | Tunic sash / trim | — | `#4d2b00` | `#9e5900` | `#f59e00` |
| `metal` | Blade steel / tier / pauldrons | `#101854` | `#283ba3` | `#4c6ef5` | `#a5b8ff` |
| `rune` | Rune glow & slash smear | `#fff500` (`core`) | `#ff8800` (`glow`) | `#ff00cc` (`trail`) | `#00ffaa` (`spark`) |

### Declarative `.json` Manifest Schema

```json
{
  "id": "wpn_oathbreaker_edge",
  "packId": "pack-region1-vault1",
  "category": "weapon",
  "source": "generated",
  "sheet": "sheets/wpn_oathbreaker_edge.png",
  "frameWidth": 40,
  "frameHeight": 40,
  "columns": 8,
  "rows": 1,
  "animStyle": "longsword",
  "paletteKeyMap": { "metal": { "...": "..." }, "rune": { "...": "..." } },
  "animations": { "idle_down": { "frames": [1], "fps": 4, "loop": true }, "swing_down": { "frames": [0, 3, 4], "fps": 12, "loop": false, "hitFrame": 1 } },
  "anchors": { "down": { "handPivot": { "x": 7, "y": -10 }, "headPivot": { "x": 0, "y": -22 }, "backSheathPivot": { "x": 6, "y": -18 }, "smearOffset": { "x": 0, "y": 17 }, "zOrder": 2, "vfxTierAnchor": { "x": 0, "y": 19 } } }
}
```

### Swapping In Hand-Drawn or AI-Polished Art (`"source": "external"`)

1. Drop your crisp, transparent-background RGBA `.png` into `public/assets/packs/<packFolder>/sheets/<id>.png` matching the manifest's `frameWidth × columns` and `frameHeight × rows` (using the Key-Color table above if the sheet supports live dyes/customization).
2. Set `"source": "external"` in `public/assets/packs/<packFolder>/manifests/<id>.json`.
3. `npm run assets:export` automatically **skips** any manifest marked `"source": "external"` (unless `--force` is explicitly passed), protecting your polished art while `npm run validate:assets` still verifies its PNG bounds, anchors, and metadata.

---

## 1. Strict Pixel-Art & Color Palette Rules (No Mixels)

1. **One Virtual Pixel Grid:** All terrain tiles (`16×16`), buildings, props, trees, characters (`32×40`), particles (`fx_smoke_*`, `fx_pixel`), and light halos share one integer pixel grid rendered with `Phaser.Textures.FilterMode.NEAREST`. Never render smooth anti-aliased vector shapes or high-res CSS/canvas radial blurs over pixel art.
2. **Stepped, Quantized Pixel Light Halos (`LightingSystem.ts` & `propBuilder.ts`):**
   - Lanterns, forges, and windows use **3 concentric flat low-alpha amber rings** (`fx_halo_sm`, `fx_halo_md`, `fx_halo_lg`) with 1px pixel checkerboard dithering on the outer edge and quantized stepped flicker—never smooth `createRadialGradient` blurs.
3. **Hue-Shifted Golden Hour Palette (`src/data/palettes.ts`):**
   - **Highlights** shift warm (golden-amber / cream sun tips); **shadows** shift cool (slate-violet / deep pine-teal, e.g. `WORLD_PALETTE.shadowCast` `rgba(30, 26, 52, 0.34)`). Never use flat `#000000` outlines or noisy neutral gray.
   - **Colored Dark Outlines:** Use warm deep umber (`#261a1e`) so sprites feel painterly like *Minish Cap* / *Sea of Stars* / *Stardew Valley*.
   - **Calm Ground Values:** Keep grass, cobble mortar, and packed dirt low-noise and lower-contrast so heroes, NPCs, and interactive landmarks pop effortlessly.
4. **Directional Sunlight (Golden Hour):**
   - Primary light hits from the **northwest**; buildings, trees, benches, lanterns, chests, and bridges cast soft angled **southeast** cool-tinted shadows onto the ground/water.

---

## 2. Character Layer Stack & Town Stances (`characterCompositor.ts`)

- **Canvas:** `32×40` per frame (`4` columns × `4` rows: `down`, `left`, `right`, `up`; frames `idle A`, `walk A`, `idle B/blink`, `walk B`).
- **Proportions & Framing (`bodyFrame`):** Distinct `male` (broad 12px squared shoulders, 3px arms, angular jaw, straight brow & 3×3 focused eyes) vs. `female` (slimmer 10px shoulders, 2px sleeves, cinched 8px waist, flared 12px tunic skirt/hem, softer tapered chin, 4px tall eyes with winged outer lashes) pixel geometry, plus 5 boundary-breaking *Metin 2*-inspired hair silhouettes (`ponytail`, `spiky`, `long`, `topknot`, `tousled`) with rear hair layering and 3-tone glossy lock shading.
- **Bold Silhouette Apparel Layers:** Supports distinct `outfitStyle` (`tunic`, `shinobi_wrap` cross-straps + waist sash, `brigandine` riveted plates + pauldrons, `hunter_coat` high-collar studded longcoat + silver medallion), `cloakStyle` (`cape`, fluttering `long_scarf`, `fur_mantle`, asymmetric `shoulder_cape`), headgear (`shinobi_mask`, `half_helm`, `headband`, `hunter_cowl`, `wanderer_hat`, `hood`, `scarf`, `circlet`), and weapons (`sword`, `dagger`, `dual_daggers`, `greatsword`, `silver_sword`, `staff`, `bow`, `hammer`, `lute`).
- **Sheathed Town Stances (`isSafeZone: true`):**
  - On safe village maps, combat weapons are **peacefully sheathed** (hip scabbards, or **diagonal back-slung hilt peeking cleanly over the shoulder** for `silver_sword` / `greatsword`) while trade props (`lute`, `hammer`) remain held.
- **Decoupled Combat Weapon & Pixel-Smear Layer (`weaponRenderer.ts`):**
  - On wild/combat maps, the `32×40` body stays clean (`hideDrawnWeapon: true`) while `PlayerWeaponRig` renders the equipped weapon independently on a crisp `40×40` `NEAREST` canvas anchored to the hand pivot across **8 discrete pixel-snapped pose angles** (zero smooth WebGL rotation blur), flipping behind the body when facing `up` and in front when facing `down`/`left`/`right`.
  - Every weapon defines an `animStyle` (`longsword` | `daggers_dual` | `greatsword` | `staff` | `bow`) and `bladeProfile` (`length`, `width`, `tip`, `guard`, `primaryHex`, `edgeHex`, `highlightHex`, `guardHex`, `glint`) plus custom stepped pixel-grid smear arcs (`ensureSmearArcTexture`) that weave socketed Fire/Frost/Shadow rune sparks and scale cleanly across `abilityVfxTier: 1 | 2 | 3`.
  - The player receives a subtle pixel-aligned warm ground highlight beneath their shadow for crisp figure-ground readability.
- **Living Idles:** NPCs gently glance around periodically when idle and turn naturally toward the player when approached.
- **Planned Cutscene Hooks (Parked `dlc-hearts-and-flings` — Do Not Build Yet):** When implemented, `characterCompositor.ts` will expose palette-swapped `32×40` close-embrace/kiss frames, optional loosened/bedhead hair variants for quilt wake-up staging, and a `~128×72` / `160×90` virtual-grid backlit curtain silhouette renderer—all strictly pixel-snapped (`NEAREST`, stepped candle rings, zero mixels) and driven dynamically from any player + NPC `CharacterAppearance`.

---

## 3. Autotiling Conventions (`tilesetBuilder.ts`)

All static ground tiles are baked into one seamless `NEAREST` texture via `bakeAutotiledGround(scene, map)`:
- **No Salt-and-Pepper Noise:** Terrain uses gentle `3×2` organic brushstroke patches, sparse clover/wildflower tufts, and low-contrast cobble mortar.
- **8-Neighbor Path Blending:** Whenever `cobble`, `stone_plaza`, or `dirt` meets grass, scalloped 2–3px grass blades creep softly across the border and outer corners are rounded—eliminating rigid 90° brick strips.
- **Winding Rivers & Layered Banks:** Water tiles animate beneath baked bank overhangs that automatically paint grass lips, damp dark mud (`bankMud`), bank stones (`bankStone`), and animated shoreline foam.
- **Crafted Bridges:** Bridges render spaced oak planks with nails, side handrails & sturdy vertical posts, stone/timber bank abutments, and a crisp southeast cast shadow on the water below.

---

## 4. Building, Smithy & Tree Craft Checklist

Whenever authoring a new village, camp, or region map:
- **Buildings (`ensureBuildingTexture`):**
  - [ ] Southeast cool-tinted cast shadow + wall-to-dirt contact shadow.
  - [ ] Deep eave overhang shadow (`plasterDeep`), sunlit west wall vs. shaded east wall, heavy corner timbers, stone foundation plinth, stepped flagstone threshold, shuttered windows + flower boxes.
  - [ ] Multi-tone clustered roof shingles (sunlit west slope / deeper east slope).
  - [ ] Worn packed-dirt wear path leading right up to the doorway.
  - [ ] Specialized exteriors for craft buildings (e.g., Smithy lean-to awning, glowing coal hearth, anvil on oak stump, quench bucket, stacked firewood, weapon rack, hanging forged sign).
- **Trees & Perimeter Framing (`propBuilder.ts`):**
  - [ ] Mix at least **3–4 distinct silhouettes** (`oak_tree`, `pine_tree`, `cypress_tree`, `birch_tree`) with tapered bark trunks, root flare, overlapping 3-tone foliage clusters, subtle wind sway, and stepped SE canopy shadows.
  - [ ] Place trees and shrubs in **uneven organic clumps** rather than uniform grid spacing.
- **River & Square Dressing:**
  - [ ] Frame banks with swaying `reeds`/cattails, floating `lilypad`s, and `river_rock`s.
  - [ ] Dress squares asymmetrically (planters, slatted benches, barrel/crate clusters, animated fountain) — avoid sterile mirroring.
