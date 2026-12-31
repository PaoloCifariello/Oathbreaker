# Pixel Art & Sprite System Guide

**Oath & Vault** uses a **high-craft procedural layered pixel-art pipeline** built on offscreen HTML5 canvases converted into crisp nearest-neighbor Phaser textures (`pixelArt: true`, integer scaling).

---

## 1. Aesthetic Rules (RDR2-Level Care in 16-Bit Chibi Form)

1. **Colored Dark Outlines:** Never outline sprites with pure `#000000`. Use warm deep umber (`#26191a`) or midnight indigo (`#1e1b2e`) so sprites feel rich and painterly like classic SNES/modern indie chibi art.
2. **4-Tone Color Ramps:** Every material (skin, wood, stone, foliage, hair, cloth, steel) uses a curated ramp of `[outline, shadow, base, highlight]` defined in `src/data/palettes.ts`.
3. **High-Detail Chibi Proportions (32×40 Character Canvas):**
   - Large expressive sculpted head (16×13 px) with eyebrows, 3×3 detailed eyes (white sclera, colored iris, pupil, specular catchlight + blinking frame), warm cheek blush, clean natural chin/expression, and distinct ancestry silhouettes for world NPCs (elf ears, dwarf braided beards, orc tusks, goblin wide ears, dragonkin horns/tail, tiefling curved horns & tail).
   - Detailed layered torso with linen collar, shaded tunic folds, leather belt + gilded buckle + side pouch, cuffed sleeves, cuffed leather boots, optional steel pauldrons, and flowing cloaks.
   - Grounded soft elliptical shadow beneath every entity and prop.
4. **Directional & Expressive Animation Sheet Layout (32×40 per frame, 4 columns × 4 rows):**
   - **Rows:** `0 = Down`, `1 = Left`, `2 = Right`, `3 = Up`
   - **Columns:**
     - `0 = Idle A` (resting posture)
     - `1 = Walk Step A` (left foot forward, 1px vertical bounce, opposite arm swing)
     - `2 = Idle B / Blink` (subtle 1px breathing bob + eye blink for living idles!)
     - `3 = Walk Step B` (right foot forward, 1px bounce, opposite arm swing)
   - Specialized idle animations (e.g., `smith` hammering sparks, `bard` strumming lute with floating notes, `cat` curled tail-flick) layer additional frame effects or particles via `NpcSystem`.

---

## 2. Character Layer Stack (`src/game/art/characterCompositor.ts`)

Layers are composited back-to-front per direction and frame:
1. Soft ground shadow
2. Back cloak / cape & ancestry tail (dragonkin / tiefling)
3. Boots & animated legs
4. Tunic / armor torso + belt buckle + shoulder pauldrons (when armored)
5. Head base + ancestry ears / horns / snout + shaded cheek blush
6. Face (eyes with blink support, orc tusks, dwarf beard)
7. Hair (back + bangs/crown, multiple sculpted styles)
8. Headgear / Accessory (wanderer hat, shinobi mask/hood, woodland hood, scarf, circlet, eyepatch)
9. Equipped Weapon & Rune Glow (sword, dagger, staff, bow, hammer, lute) & optional Knight steel pauldrons

> **Design Note:** **Oath & Vault** is **classless** (*Fable* × *Zelda* style). Players start in the Character Creator with just their Name, Skin Tone, Hair Style, and Hair Color in grounded traveler gear. Weapons (swords, dirks, staves, bows), hats, hoods, masks, cloaks, pauldrons, and outfit dyes are earned, bought, and forged in-world.

---

## 3. World Tiles & Micro-Details (`tilesetBuilder.ts` & `propBuilder.ts`)

- **Tile Size:** `16×16` logical pixels, rendered at crisp **`2×` integer zoom** alongside `32×40` high-detail chibi character sprites (baked static ground canvas for zero camera tile seams).
- **Organic Variety:** Grass, cobble, and dirt each generate **4 seeded visual variants** (tiny pebbles, wildflower specks, mossy mortar cracks, clover tufts) so no floor ever looks like a flat repeating checkerboard.
- **Depth & Overhangs:** Buildings draw grounded shadows, timber-framed stone walls, glowing shuttered windows, flower boxes, and pitched shingle roofs whose upper eaves sort *above* the player when walking behind them.
- **Living Props:**
  - Swaying oak & cypress trees with dappled ground shadows
  - Animated stone fountain with shimmering water droplets
  - Glowing blacksmith forge with rising ember sparks
  - Hanging iron street lanterns with warm flickering radial light pools
  - Rustling tall-grass clumps & startled rooftop/roadside sparrows
  - Pettable ginger village cat curled by the inn steps
