# Pixel Art & Sprite System Guide

**Oath & Vault** uses a **high-craft procedural layered pixel-art pipeline** built on offscreen HTML5 canvases converted into crisp nearest-neighbor Phaser textures (`pixelArt: true`, integer `2×` zoom, zero mixels).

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
