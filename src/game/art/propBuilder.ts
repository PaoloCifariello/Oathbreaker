import Phaser from 'phaser';
import { INK_DARK, WORLD_PALETTE } from '@/data/palettes';
import { PixelCanvas } from './pixelCanvas';
import { registerCoastalProps } from './props/coastalProps';
import { registerHamletProps } from './props/hamletProps';

/**
 * Generates handcrafted pixel props, 4 distinct organic tree silhouettes,
 * blacksmith yard equipment, riverbank foliage, and quantized stepped pixel light halos
 * (strictly zero smooth blurred vector gradients or mixels!).
 */
export function buildPropTextures(scene: Phaser.Scene): void {
  const register = (
    key: string,
    w: number,
    h: number,
    draw: (p: PixelCanvas, shadowCanvas?: PixelCanvas) => void,
    outline = true,
  ) => {
    if (scene.textures.exists(key)) return;
    const final = new PixelCanvas(w, h);
    const body = new PixelCanvas(w, h);
    draw(body, final);
    if (outline) {
      body.outlineRegion(0, 0, w, h, INK_DARK);
    }
    final.blitFrom(body, 0, 0, w, h, 0, 0);
    const tex = scene.textures.addCanvas(key, final.canvas);
    tex?.setFilter(Phaser.Textures.FilterMode.NEAREST);
  };

  const W = WORLD_PALETTE;

  // =========================================================================
  // 4 DISTINCT ORGANIC TREE SILHOUETTES (Golden Hour top-left light + SE shadow)
  // =========================================================================

  // 1. Broad Village Oak (52x56 — gnarled flared roots, asymmetric 3-tone leafy clusters)
  register('prop_oak_tree', 52, 56, (p, sh) => {
    // Stepped Southeast cast canopy shadow on ground
    sh?.ellipse(29, 46, 17, 7, W.shadowCast);
    sh?.ellipse(24, 45, 11, 5, W.shadowContact);

    // Tapered bark trunk with root flare
    p.rect(19, 28, 8, 17, W.woodMid);
    p.rect(20, 28, 2, 16, W.woodLight);
    p.rect(25, 29, 2, 16, W.woodDark);
    // Flared roots
    p.rect(16, 42, 4, 3, W.woodMid);
    p.px(16, 42, W.woodLight);
    p.rect(26, 42, 4, 3, W.woodDark);
    p.rect(21, 44, 4, 2, W.woodMid);

    // Overlapping asymmetric leafy clusters (cool shaded underside -> warm sunlit top-left!)
    p.ellipse(23, 24, 17, 11, W.leafDeep);
    p.ellipse(29, 22, 11, 9, W.leafDark);
    p.ellipse(15, 21, 11, 9, W.leafDark);
    p.ellipse(21, 17, 14, 10, W.leafMid);
    p.ellipse(14, 15, 9, 7, W.leafMid);
    p.ellipse(28, 16, 9, 7, W.leafMid);
    p.ellipse(18, 11, 10, 6, W.leafLight);
    p.ellipse(26, 12, 7, 5, W.leafLight);
    // Golden-hour sunlit leaf crown clusters
    p.ellipse(15, 9, 6, 3, W.leafSun);
    p.ellipse(22, 8, 5, 3, W.leafSun);
    p.rect(11, 13, 3, 2, W.leafSun);
    // Leaf cluster texture accents
    p.rect(27, 21, 3, 2, W.leafDeep);
    p.rect(18, 24, 4, 2, W.leafDark);
  });

  // 2. Layered Valley Pine / Conifer (44x56 — tiered scalloped boughs & golden west rim)
  register('prop_pine_tree', 44, 56, (p, sh) => {
    sh?.ellipse(26, 47, 13, 6, W.shadowCast);
    sh?.ellipse(20, 46, 8, 4, W.shadowContact);

    // Trunk & flared base
    p.rect(17, 37, 6, 10, W.woodDark);
    p.rect(18, 37, 2, 9, W.woodMid);
    p.rect(15, 45, 3, 2, W.woodDark);
    p.rect(22, 45, 3, 2, W.woodDark);

    // 4 overlapping scalloped evergreen tiers
    const drawTier = (cy: number, rx: number, ry: number) => {
      p.ellipse(20, cy + 2, rx, ry, W.pineDeep);
      p.ellipse(19, cy, rx - 1, ry - 1, W.pineDark);
      p.ellipse(17, cy - 1, Math.max(3, rx - 4), Math.max(2, ry - 2), W.pineMid);
      p.ellipse(15, cy - 2, Math.max(2, rx - 7), Math.max(1, ry - 3), W.pineLight);
      p.px(14, cy - 2, W.pineSun);
    };
    drawTier(34, 14, 6);
    drawTier(26, 12, 6);
    drawTier(18, 9, 5);
    drawTier(10, 6, 5);
    p.rect(18, 4, 3, 4, W.pineLight);
    p.px(18, 4, W.pineSun);
  });

  // 3. Mediterranean Cypress (32x56 — Blood & Wine sunlit valley spire + long SE shadow)
  register('prop_cypress_tree', 32, 56, (p, sh) => {
    sh?.ellipse(19, 48, 10, 4, W.shadowCast);
    sh?.ellipse(14, 47, 6, 3, W.shadowContact);

    p.rect(12, 40, 4, 8, W.woodDark);
    p.vline(12, 40, 7, W.woodMid);

    // Irregular tapered cypress needle puffs
    p.ellipse(14, 31, 7, 12, W.pineDeep);
    p.ellipse(13, 27, 6, 12, W.pineDark);
    p.ellipse(12, 22, 5, 10, W.pineMid);
    p.ellipse(11, 14, 4, 8, W.pineLight);
    p.ellipse(12, 7, 2, 4, W.pineSun);
    p.px(10, 20, W.pineSun);
    p.px(9, 28, W.pineLight);
  });

  // 4. Golden-Leaf Silver Birch (44x52 — pale marked bark & airy golden-olive foliage)
  register('prop_birch_tree', 44, 52, (p, sh) => {
    sh?.ellipse(26, 44, 13, 5, W.shadowCast);
    sh?.ellipse(21, 43, 8, 3, W.shadowContact);

    // Pale silver-white birch trunk with dark horizontal bark notches
    p.rect(18, 25, 5, 19, '#dfd6c5');
    p.vline(18, 25, 18, '#f5efe2');
    p.vline(22, 26, 18, '#aba091');
    p.hline(19, 30, 3, '#453e3d');
    p.hline(18, 35, 2, '#453e3d');
    p.hline(20, 39, 3, '#453e3d');
    p.rect(16, 42, 3, 2, '#aba091');
    p.rect(22, 42, 3, 2, '#8a8075');

    // Airy autumn-kissed golden-olive clusters
    p.ellipse(21, 21, 13, 9, W.birchDeep);
    p.ellipse(15, 18, 9, 7, W.birchMid);
    p.ellipse(26, 19, 8, 6, W.birchMid);
    p.ellipse(19, 13, 10, 6, W.birchLight);
    p.ellipse(15, 10, 6, 4, W.birchSun);
    p.ellipse(24, 13, 4, 3, W.birchSun);
  });

  // =========================================================================
  // VILLAGE LANDMARKS, BLACKSMITH YARD & RIVERBANK PROPS
  // =========================================================================

  // 5. Wrought-Iron Street Lantern (18x34 with SE shadow & crisp warm flame)
  register('prop_lantern', 18, 34, (p, sh) => {
    sh?.ellipse(11, 30, 5, 2, W.shadowCast);
    p.rect(6, 27, 4, 4, '#363c4a');
    p.rect(7, 8, 2, 20, '#464e61');
    p.vline(7, 8, 19, '#6e7a94');
    p.hline(7, 7, 7, '#464e61');
    p.px(13, 8, '#464e61');
    p.rect(11, 9, 5, 6, '#2b303d');
    p.rect(12, 10, 3, 4, '#ffb940');
    p.rect(13, 11, 1, 2, '#fff9d1');
  });

  // 6. Larger Crafted Village Stone Fountain (56x46 — calmer steel-blue river water so hero pops!)
  for (let frame = 0; frame < 2; frame++) {
    register(`prop_fountain_${frame}`, 56, 46, (p, sh) => {
      sh?.ellipse(31, 31, 23, 12, W.shadowCast);
      // Stepped limestone outer rim
      p.ellipse(27, 29, 23, 12, W.stoneWallShadow);
      p.ellipse(27, 26, 23, 11, W.stoneWallMid);
      p.ellipse(27, 25, 22, 10, W.stoneWallLight);
      // Calmer steel-blue river palette basin water
      p.ellipse(27, 25, 18, 8, W.waterDeep);
      p.ellipse(27, 25, 15, 6, W.waterMid);
      p.ellipse(26, 24, 10, 3, '#4c8fa1');
      // Sculpted center pedestal & double tier bowl
      p.rect(23, 11, 8, 15, W.stoneWallMid);
      p.vline(24, 11, 14, W.stoneWallLight);
      p.vline(30, 12, 13, W.stoneWallShadow);
      p.ellipse(27, 13, 9, 3, W.stoneWallLight);
      p.ellipse(27, 12, 7, 2, W.waterMid);
      p.rect(25, 7, 4, 5, W.stoneWallLight);
      // Subtle steel-blue & soft foam water arcs (never blinding white!)
      const dy = frame === 0 ? 0 : 1;
      p.px(26, 4 + dy, '#9ec9d1');
      p.px(27, 3 + dy, '#c7e3e8');
      p.px(28, 4 + dy, '#9ec9d1');
      p.vline(20, 14 + dy, 8, '#9ec9d1');
      p.vline(33, 14 + dy, 8, '#9ec9d1');
      p.hline(17, 24 + dy, 4, '#9ec9d1');
      p.hline(32, 25 - dy, 4, '#9ec9d1');
      p.px(24, 27 - dy, W.waterLight);
      p.px(30, 23 + dy, W.waterLight);
    });
  }

  // 7. Notice Board (30x30 with SE shadow & red-sealed parchments)
  register('prop_notice_board', 30, 30, (p, sh) => {
    sh?.ellipse(17, 26, 11, 3, W.shadowCast);
    p.rect(5, 16, 3, 11, W.woodDark);
    p.rect(20, 16, 3, 11, W.woodDark);
    p.rect(3, 5, 22, 14, W.woodMid);
    p.rect(4, 6, 20, 12, W.woodLight);
    p.rect(2, 3, 24, 3, W.roofs.terracotta.mid);
    p.hline(2, 3, 24, W.roofs.terracotta.light);
    p.rect(6, 8, 5, 6, '#f5e8cc');
    p.px(8, 8, '#c93842');
    p.rect(13, 7, 5, 5, '#ede0c2');
    p.px(15, 7, '#c93842');
    p.rect(16, 11, 6, 5, '#fff4db');
    p.px(19, 11, '#3b7dc9');
  });

  // 8. Signpost & Modest For Sale Sign (with SE shadow)
  register('prop_signpost', 18, 24, (p, sh) => {
    sh?.ellipse(10, 20, 5, 2, W.shadowCast);
    p.rect(7, 9, 2, 11, W.woodDark);
    p.rect(2, 5, 12, 6, W.woodMid);
    p.hline(3, 6, 10, W.woodLight);
    p.hline(4, 8, 7, W.woodDark);
  });

  register('prop_for_sale_sign', 20, 24, (p, sh) => {
    sh?.ellipse(11, 20, 6, 2, W.shadowCast);
    p.rect(8, 10, 2, 10, W.woodDark);
    p.rect(2, 4, 14, 8, W.woodMid);
    p.rect(3, 5, 12, 6, '#f7ebd0');
    p.rect(5, 8, 4, 3, '#b8533b');
    p.px(6, 7, '#b8533b');
    p.rect(11, 7, 3, 3, '#e8b943');
    p.px(11, 7, '#fff2a6');
  });

  // 9. Barrel, Crate & Flower Cart (with SE shadows)
  register('prop_barrel', 18, 22, (p, sh) => {
    sh?.ellipse(10, 17, 6, 3, W.shadowCast);
    p.rect(4, 5, 8, 12, W.woodMid);
    p.rect(3, 7, 10, 8, W.woodMid);
    p.vline(5, 6, 10, W.woodLight);
    p.hline(3, 8, 10, '#464e61');
    p.hline(3, 13, 10, '#464e61');
    p.ellipse(8, 5, 3.5, 1.5, W.woodTrim);
  });

  register('prop_crate', 18, 20, (p, sh) => {
    sh?.ellipse(10, 16, 6, 3, W.shadowCast);
    p.rect(2, 3, 12, 12, W.woodMid);
    p.rect(3, 4, 10, 10, W.woodLight);
    p.rect(4, 5, 8, 8, W.woodMid);
    p.hline(2, 3, 12, W.woodTrim);
    p.hline(2, 14, 12, W.woodDark);
  });

  register('prop_flower_cart', 36, 26, (p, sh) => {
    sh?.ellipse(20, 21, 13, 4, W.shadowCast);
    p.ellipse(8, 18, 4, 4, W.woodDark);
    p.ellipse(8, 18, 2, 2, W.woodTrim);
    p.rect(10, 10, 18, 8, W.woodMid);
    p.hline(10, 10, 18, W.woodLight);
    p.rect(26, 17, 2, 4, W.woodDark);
    const blooms = ['#f26d6d', '#ffe169', '#8cd4f5', '#f7a6d2', '#fff7e0'];
    for (let i = 0; i < 14; i++) {
      const fx = 11 + (i % 7) * 2;
      const fy = 6 + Math.floor(i / 7) * 3;
      p.rect(fx, fy, 2, 2, W.grassMid);
      p.px(fx, fy, blooms[i % blooms.length]!);
    }
  });

  // 10. Upgraded Blacksmith Forge Brazier & Unmistakable Horned Anvil on Thick Oak Stump (42x32)
  for (let frame = 0; frame < 2; frame++) {
    register(`prop_anvil_forge_${frame}`, 42, 32, (p, sh) => {
      sh?.ellipse(22, 27, 17, 5, W.shadowCast);
      // Stone coal brazier hearth on left
      p.rect(2, 8, 17, 17, W.stoneWallMid);
      p.rect(3, 9, 15, 4, W.stoneWallLight);
      p.rect(15, 9, 4, 15, W.stoneWallShadow);
      p.rect(5, 13, 11, 7, '#261a1d');
      // Glowing coals & live flame tongue
      p.rect(6, 16, 9, 4, '#d94824');
      p.rect(7, 15 - frame, 7, 3, '#ff9833');
      p.rect(9, 15 - frame, 3, 2, '#fff099');

      // Thick flared oak stump on right (unmistakable wood grain & roots)
      p.rect(25, 18, 10, 9, W.woodDark);
      p.rect(26, 18, 7, 8, W.woodMid);
      p.vline(27, 18, 7, W.woodLight);
      p.rect(24, 25, 3, 2, W.woodDark);
      p.rect(33, 25, 3, 2, W.woodDark);
      p.hline(26, 17, 8, '#c9a679'); // pale cut stump top

      // Classic horned blacksmith anvil seated squarely on the stump!
      p.rect(26, 15, 8, 3, '#343b4a'); // anvil waist/base
      p.rect(23, 11, 14, 4, '#4e586e'); // heavy anvil body
      p.hline(21, 11, 16, '#9eabbf'); // gleaming top striking face + pointed horn left
      p.hline(22, 12, 3, '#6d7a94'); // tapered horn underside
      p.rect(35, 12, 3, 2, '#3c4457'); // anvil heel
    });
  }

  // 10b. Dark Staved Water Quench Bucket (18x20)
  register('prop_quench_bucket', 18, 20, (p, sh) => {
    sh?.ellipse(10, 16, 6, 3, W.shadowCast);
    p.rect(4, 6, 10, 10, '#3d281f');
    p.vline(5, 6, 9, W.woodMid);
    p.vline(12, 6, 9, '#2b1b16');
    p.hline(4, 8, 10, '#2c3240');
    p.hline(4, 13, 10, '#2c3240');
    p.ellipse(9, 6, 4.5, 2, W.waterDeep);
    p.hline(7, 6, 4, W.waterLight);
  });

  // 10c. Stacked Firewood Pile (24x18)
  register('prop_woodpile', 24, 18, (p, sh) => {
    sh?.ellipse(13, 14, 9, 3, W.shadowCast);
    const logs: Array<[number, number]> = [
      [3, 10],
      [8, 10],
      [13, 10],
      [5, 6],
      [10, 6],
      [8, 3],
    ];
    for (const [lx, ly] of logs) {
      p.rect(lx, ly, 6, 4, W.woodMid);
      p.hline(lx, ly, 5, W.woodLight);
      p.rect(lx + 4, ly + 1, 2, 2, '#d9ba8c'); // cut pale log end
    }
  });

  // 10d. Forged Weapon & Tool Rack (24x24)
  register('prop_weapon_rack', 24, 24, (p, sh) => {
    sh?.ellipse(13, 20, 9, 3, W.shadowCast);
    // Timber frame
    p.rect(4, 5, 2, 16, W.woodDark);
    p.rect(18, 5, 2, 16, W.woodDark);
    p.hline(3, 7, 18, W.woodMid);
    p.hline(3, 15, 18, W.woodMid);
    // Two gleaming swords & smithing tongs resting upright
    p.rect(8, 3, 2, 14, '#9eb1cc');
    p.vline(8, 3, 12, '#e3efff');
    p.hline(7, 14, 4, '#d9a441');
    p.rect(14, 4, 2, 13, '#8c97ab');
    p.vline(14, 4, 11, '#dce8f7');
    p.hline(13, 14, 4, '#c7933b');
  });

  // 10e. Village Garden Planter Box (28x18)
  register('prop_planter', 28, 18, (p, sh) => {
    sh?.ellipse(15, 14, 12, 3, W.shadowCast);
    p.rect(3, 7, 22, 7, W.woodMid);
    p.hline(3, 7, 22, W.woodTrim);
    p.hline(3, 13, 22, W.woodDark);
    p.rect(4, 5, 20, 4, W.grassDark);
    p.rect(5, 4, 18, 3, W.grassMid);
    p.px(7, 4, '#ffe169');
    p.px(11, 5, '#f2726f');
    p.px(16, 4, '#ffe169');
    p.px(20, 5, '#b8d4f2');
  });

  // 10f. Riverbank Reeds & Cattails (seated into dark shoreline mud/water shadow!)
  register('prop_reeds', 18, 24, (p, sh) => {
    sh?.ellipse(9, 20, 7, 3, W.shadowContact);
    sh?.hline(4, 21, 10, W.waterDeep);
    p.vline(5, 8, 13, W.grassDark);
    p.vline(6, 9, 12, W.grassLight);
    p.rect(5, 5, 2, 4, '#6b422b'); // cattail head
    p.vline(10, 10, 11, W.grassMid);
    p.vline(12, 7, 14, W.grassDark);
    p.rect(12, 4, 2, 4, '#6b422b');
    p.px(8, 13, W.grassSun);
    p.hline(5, 20, 8, W.bankMud); // wet mud root base
  });

  // 10g. Floating Lilypad with Blossom (16x14)
  register(
    'prop_lilypad',
    16,
    14,
    (p) => {
      p.ellipse(7, 7, 5, 3, W.grassDark);
      p.ellipse(7, 6, 4, 2, W.grassLight);
      p.px(11, 6, W.waterMid); // classic lilypad notch
      // Tiny cream lotus bloom
      p.rect(6, 5, 2, 2, '#fff5db');
      p.px(7, 5, '#f7c566');
    },
    false,
  );

  // 10h. Smooth River Boulder (16x14)
  register('prop_river_rock', 16, 14, (p) => {
    p.ellipse(8, 8, 5, 3, W.stoneWallShadow);
    p.ellipse(7, 7, 4, 2, W.stoneWallMid);
    p.hline(6, 6, 3, W.stoneWallLight);
    p.hline(4, 11, 8, W.waterFoam);
  });

  // 11. Slatted Wooden Village Bench (30x18 with SE shadow)
  register('prop_bench', 30, 18, (p, sh) => {
    sh?.ellipse(16, 14, 12, 3, W.shadowCast);
    p.rect(4, 10, 2, 5, W.woodDark);
    p.rect(22, 10, 2, 5, W.woodDark);
    p.rect(2, 7, 24, 4, W.woodMid);
    p.hline(2, 7, 24, W.woodTrim);
    p.rect(3, 3, 22, 3, W.woodLight);
    p.hline(3, 3, 22, W.woodTrim);
  });

  // 12. Flowering Shrub (18x18 with SE shadow)
  register('prop_shrub', 18, 18, (p, sh) => {
    sh?.ellipse(10, 13, 6, 3, W.shadowCast);
    p.ellipse(8, 9, 6, 5, W.leafDark);
    p.ellipse(8, 7, 5, 4, W.leafMid);
    p.ellipse(7, 6, 3, 2, W.leafLight);
    p.px(5, 6, '#ffe169');
    p.px(10, 8, '#f58c84');
  });

  // 13. Stone Trail Archway (52x40 with SE shadow & golden keystone rune)
  register('prop_stone_arch', 52, 40, (p, sh) => {
    sh?.rect(10, 32, 12, 5, W.shadowCast);
    sh?.rect(39, 32, 12, 5, W.shadowCast);
    p.rect(4, 10, 9, 25, W.stoneWallMid);
    p.rect(35, 10, 9, 25, W.stoneWallMid);
    p.vline(5, 10, 24, W.stoneWallLight);
    p.vline(36, 10, 24, W.stoneWallLight);
    p.vline(12, 11, 23, W.stoneWallShadow);
    p.vline(43, 11, 23, W.stoneWallShadow);
    p.rect(2, 4, 44, 8, W.stoneWallMid);
    p.hline(2, 4, 44, W.stoneWallLight);
    p.hline(2, 11, 44, W.stoneWallShadow);
    p.rect(21, 3, 6, 9, W.stoneWallLight);
    p.px(23, 6, '#f2ca5c');
    p.px(24, 7, '#f2ca5c');
    p.rect(7, 8, 4, 3, W.grassMid);
    p.rect(38, 13, 3, 4, W.grassDark);
  });

  // 14. Ironbound Treasure Chest (closed & opened with SE shadow)
  register('prop_chest_closed', 20, 18, (p, sh) => {
    sh?.ellipse(11, 14, 7, 3, W.shadowCast);
    p.rect(2, 4, 14, 10, W.woodMid);
    p.rect(3, 5, 12, 4, W.woodLight);
    p.hline(2, 8, 14, '#363c4a');
    p.vline(5, 4, 10, '#464e61');
    p.vline(12, 4, 10, '#464e61');
    p.rect(8, 7, 2, 3, '#f2ca5c');
    p.px(8, 7, '#fff4b8');
  });
  register('prop_chest_open', 20, 18, (p, sh) => {
    sh?.ellipse(11, 14, 7, 3, W.shadowCast);
    p.rect(2, 2, 14, 5, W.woodDark);
    p.rect(3, 3, 12, 3, '#1f1615');
    p.rect(2, 7, 14, 7, W.woodMid);
    p.vline(5, 7, 7, '#464e61');
    p.vline(12, 7, 7, '#464e61');
    p.rect(8, 8, 2, 2, '#d9a441');
  });

  // =========================================================================
  // INTERIOR & TRAILHEAD STORYTELLING PROPS
  // =========================================================================

  // Crackling Stone Hearth Fireplace (32x30 — 2 animated flame frames!)
  for (let frame = 0; frame < 2; frame++) {
    register(`prop_hearth_fire_${frame}`, 32, 30, (p) => {
      p.rect(3, 2, 26, 25, W.stoneWallMid);
      p.rect(2, 2, 28, 4, W.stoneWallLight);
      p.rect(24, 6, 5, 21, W.stoneWallShadow);
      p.rect(8, 12, 16, 13, '#211618');
      // Logs & warm crackling flame
      p.rect(10, 21, 12, 3, W.woodDark);
      p.rect(11, 17 - frame, 10, 5, '#d94c25');
      p.rect(13, 15 - frame, 6, 5, '#ff9c38');
      p.rect(15, 17 - frame, 3, 3, '#fff0a6');
      // Stone hearth lip
      p.rect(2, 25, 28, 3, W.stoneWallLight);
    });
  }

  // Watchtower Study Table with Wax Coin Seal & Parchment Map (34x24)
  register('prop_table_clues', 34, 24, (p, sh) => {
    sh?.ellipse(18, 19, 15, 4, W.shadowCast);
    p.rect(4, 14, 3, 7, W.woodDark);
    p.rect(27, 14, 3, 7, W.woodDark);
    p.rect(2, 5, 30, 11, W.woodMid);
    p.hline(2, 5, 30, W.woodTrim);
    p.hline(2, 15, 30, W.woodDark);
    // Unrolled parchment map + crimson wax seal + gleaming silver coin glint!
    p.rect(6, 7, 11, 7, '#f2e4c4');
    p.hline(8, 9, 6, '#9c7352');
    p.hline(8, 11, 4, '#b8323e');
    p.rect(21, 8, 5, 5, '#b8323e'); // wax puddle
    p.rect(22, 9, 3, 3, '#dce6f5'); // unmarked silver coin imprint!
    p.px(23, 9, '#ffffff');
  });

  // Overturned Oak Chair (18x18 — environmental clue in Watchtower)
  register('prop_tipped_chair', 18, 18, (p, sh) => {
    sh?.ellipse(10, 13, 7, 3, W.shadowCast);
    p.rect(3, 8, 11, 4, W.woodMid);
    p.hline(3, 8, 11, W.woodTrim);
    p.rect(3, 4, 3, 9, W.woodDark);
    p.rect(12, 11, 4, 2, W.woodDark);
    p.rect(11, 5, 4, 2, W.woodDark);
  });

  // Damp River-Clay Muddy Boot Prints (20x16 — environmental visual clue!)
  register(
    'prop_muddy_prints',
    20,
    16,
    (p) => {
      // Pair of distinct wet muddy boot prints
      p.rect(3, 8, 4, 5, '#4d3a30');
      p.rect(4, 9, 2, 3, '#695043');
      p.rect(3, 13, 4, 2, '#3b2b23');
      p.rect(11, 2, 4, 5, '#4d3a30');
      p.rect(12, 3, 2, 3, '#695043');
      p.rect(11, 7, 4, 2, '#3b2b23');
      p.px(8, 10, '#695043');
    },
    false,
  );

  // Stocked Timber Wall Shelf (30x24)
  register('prop_wall_shelf', 30, 24, (p) => {
    p.rect(2, 2, 26, 20, W.woodDark);
    p.rect(3, 3, 24, 18, '#36231b');
    p.hline(2, 10, 26, W.woodMid);
    p.hline(2, 17, 26, W.woodMid);
    // Colorful bottles, dye jars & rolled scrolls
    p.rect(5, 5, 3, 5, '#588c53');
    p.rect(10, 6, 3, 4, '#c94b3b');
    p.rect(16, 5, 4, 5, '#5a789c');
    p.rect(22, 6, 3, 4, '#e3ad42');
    p.rect(6, 12, 5, 5, '#f2e4c4');
    p.rect(14, 12, 4, 5, '#854987');
    p.rect(21, 13, 4, 4, '#bf8b60');
  });

  // Cozy Round Tavern Table with Pewter Mugs & Bread (28x24)
  register('prop_inn_table', 28, 24, (p, sh) => {
    sh?.ellipse(15, 19, 12, 4, W.shadowCast);
    p.rect(12, 14, 4, 7, W.woodDark);
    p.ellipse(14, 11, 11, 6, W.woodMid);
    p.ellipse(14, 10, 10, 5, W.woodLight);
    // Loaf & foaming mugs
    p.ellipse(11, 10, 3, 2, '#d99e4c');
    p.rect(17, 8, 3, 4, '#8c97ab');
    p.hline(17, 8, 3, '#fff6e0');
    p.rect(7, 11, 3, 3, '#8c97ab');
  });

  // Tapped Spiced Apple Cider Cask (22x22)
  register('prop_cider_cask', 22, 22, (p, sh) => {
    sh?.ellipse(12, 17, 9, 3, W.shadowCast);
    p.rect(3, 6, 16, 11, W.woodMid);
    p.hline(3, 7, 16, W.woodTrim);
    p.vline(7, 6, 11, '#c76434'); // copper hoop
    p.vline(14, 6, 11, '#c76434');
    p.rect(18, 11, 3, 2, '#e3ad42'); // brass tap
  });

  // Innkeeper Guest Ledger Counter Desk (34x22)
  register('prop_ledger_desk', 34, 22, (p, sh) => {
    sh?.ellipse(18, 18, 15, 3, W.shadowCast);
    p.rect(2, 6, 30, 12, W.woodMid);
    p.hline(2, 6, 30, W.woodTrim);
    p.hline(2, 17, 30, W.woodDark);
    // Open guestbook ledger + white feather quill
    p.rect(10, 8, 12, 7, '#f7ebd0');
    p.vline(16, 8, 7, '#b5a490');
    p.hline(11, 10, 4, '#473028');
    p.hline(17, 11, 4, '#473028');
    p.px(23, 7, '#ffffff');
    p.px(22, 8, '#f0e6d2');
  });

  // Woven Doorway Exit Mat (22x12)
  register(
    'prop_door_mat',
    22,
    12,
    (p) => {
      p.rect(1, 2, 20, 8, '#7a573d');
      p.rect(2, 3, 18, 6, '#a68262');
      p.hline(3, 4, 16, '#bf9b77');
      p.hline(3, 7, 16, '#87674d');
    },
    false,
  );

  // Cozy Oak Guest Bed with Cream Pillow & Burgundy Quilt (22x28)
  register('prop_inn_bed', 22, 28, (p, sh) => {
    sh?.ellipse(11, 24, 9, 3, W.shadowCast);
    // Solid oak bedposts & headboard
    p.rect(2, 2, 3, 8, W.woodDark);
    p.rect(17, 2, 3, 8, W.woodDark);
    p.rect(3, 3, 16, 6, W.woodMid);
    p.hline(3, 3, 16, W.woodTrim);
    p.hline(4, 5, 14, W.woodDark);
    // Oak side rails & footboard
    p.rect(3, 8, 16, 17, W.woodMid);
    p.vline(3, 8, 17, W.woodDark);
    p.vline(18, 8, 17, W.woodDark);
    p.rect(2, 23, 18, 3, W.woodDark);
    p.hline(3, 23, 16, W.woodTrim);
    // Plump cream linen pillow
    p.rect(5, 8, 12, 5, '#dfd0b2');
    p.rect(6, 8, 10, 4, '#f5ebd3');
    p.hline(6, 8, 10, '#fff9eb');
    // Folded cream sheet turn-down
    p.rect(4, 13, 14, 2, '#f0e3c7');
    p.hline(4, 14, 14, '#cfc0a3');
    // Warm quilted burgundy wool blanket
    p.rect(4, 15, 14, 8, '#7d2332');
    p.rect(5, 16, 12, 6, '#9c3242');
    p.hline(5, 16, 12, '#b84656');
    p.hline(4, 21, 14, '#591823');
    p.px(8, 18, '#c78c38');
    p.px(13, 18, '#c78c38');
    p.px(10, 20, '#c78c38');
  });

  // Oak Interior Guest Room Door with Iron Hinges & Brass Latch (22x26)
  register('prop_inn_door', 22, 26, (p) => {
    // Timber frame surround
    p.rect(2, 2, 18, 22, W.woodDark);
    p.hline(2, 2, 18, W.woodTrim);
    // Planked oak door slab
    p.rect(4, 4, 14, 19, W.woodMid);
    p.vline(8, 4, 19, W.woodDark);
    p.vline(13, 4, 19, W.woodDark);
    p.hline(4, 4, 14, W.woodTrim);
    // Wrought-iron strap hinges
    p.rect(4, 8, 6, 2, '#3b353c');
    p.rect(4, 17, 6, 2, '#3b353c');
    p.px(8, 8, '#665e69');
    p.px(8, 17, '#665e69');
    // Brass latch ring & keyhole plate
    p.rect(14, 12, 3, 4, '#b8832c');
    p.px(15, 13, '#f2cf66');
    p.px(15, 15, '#261a1e');
    // Oak threshold sill
    p.rect(2, 23, 18, 2, '#694730');
  });

  // Bedside Oak Candle Stand with Warm Tallow Flame (14x20)
  register('prop_inn_candle', 14, 20, (p, sh) => {
    sh?.ellipse(7, 17, 5, 2, W.shadowCast);
    // Small oak nightstand
    p.rect(3, 11, 8, 7, W.woodDark);
    p.rect(4, 11, 6, 6, W.woodMid);
    p.hline(3, 11, 8, W.woodTrim);
    p.px(6, 14, '#e3ad42'); // tiny brass drawer pull
    // Brass candle saucer + cream wax pillar + bright pixel flame
    p.rect(4, 9, 6, 2, '#c99034');
    p.rect(6, 5, 2, 4, '#f5ebd3');
    p.px(6, 6, '#dfd0b2');
    p.rect(6, 3, 2, 2, '#ff9c38');
    p.px(6, 2, '#fff5b8');
  });

  // Overturned Relic-Hunter Cart (38x26 — Alderbrook Hills visual storytelling!)
  register('prop_broken_cart', 38, 26, (p, sh) => {
    sh?.ellipse(20, 21, 16, 4, W.shadowCast);
    // Tilted wooden cart bed
    p.rect(6, 9, 22, 10, W.woodMid);
    p.hline(6, 9, 22, W.woodTrim);
    p.vline(12, 9, 10, W.woodDark);
    p.vline(19, 9, 10, W.woodDark);
    // Detached splintered wooden wheel
    p.ellipse(30, 18, 5, 5, W.woodDark);
    p.ellipse(30, 18, 3, 3, W.woodTrim);
    p.px(30, 18, W.woodDark);
    // Spilled canvas sack & rope
    p.ellipse(10, 20, 5, 3, '#c7b89c');
    p.px(9, 19, '#e6d8c0');
  });

  // Ancient Cracked Oath Standing Stone (24x36 — Alderbrook Hills landmark!)
  register('prop_oath_stone', 24, 36, (p, sh) => {
    sh?.ellipse(14, 31, 9, 3, W.shadowCast);
    p.rect(6, 6, 12, 25, W.stoneWallMid);
    p.rect(8, 3, 8, 4, W.stoneWallLight);
    p.vline(7, 6, 24, W.stoneWallLight);
    p.vline(16, 7, 23, W.stoneWallShadow);
    // Jagged tremor crack + faint warm rune glyph
    p.vline(12, 10, 7, '#261a1e');
    p.vline(11, 16, 7, '#261a1e');
    p.px(10, 13, '#f2ca5c');
    p.px(13, 14, '#f2ca5c');
    p.rect(6, 26, 4, 4, W.grassDark);
  });

  // Jagged Hillside Tremor Fissure (44x16 — visual proof of the Vault tremor!)
  register(
    'prop_tremor_fissure',
    44,
    16,
    (p) => {
      p.rect(4, 7, 14, 3, '#261a1e');
      p.rect(16, 5, 16, 4, '#261a1e');
      p.rect(30, 8, 10, 2, '#261a1e');
      p.hline(5, 6, 12, W.bankMud);
      p.hline(17, 4, 14, W.bankMud);
      p.hline(17, 9, 13, W.stoneWallDark);
      p.px(21, 6, '#e3ad42'); // faint warm shimmer deep in fissure
      p.px(25, 7, '#7cb3bf');
    },
    false,
  );

  // Weathered Relic-Hunter Camp Tent & Cold Fire Ring (36x28)
  register('prop_camp_tent', 36, 28, (p, sh) => {
    sh?.ellipse(19, 23, 15, 4, W.shadowCast);
    for (let y = 0; y < 17; y++) {
      const span = 4 + Math.floor(y * 1.4);
      const sx = 17 - Math.floor(span / 2);
      p.hline(sx, 5 + y, span, y % 5 === 0 ? '#9e8562' : '#c4aa82');
      p.hline(sx, 5 + y, Math.max(2, Math.floor(span / 2)), '#d9c29c');
    }
    // Dark tent flap opening
    p.rect(14, 13, 6, 9, '#2b1e1b');
    // Small stone fire ring to the right
    p.ellipse(30, 21, 4, 2, W.stoneWallDark);
    p.rect(29, 20, 3, 2, '#3d3638');
  });

  // Collapsed Limestone & Timber Trail Barricade (52x30 — sealed entrance to Old Mill Woods)
  register('prop_sealed_gate', 52, 30, (p, sh) => {
    sh?.ellipse(28, 25, 22, 4, W.shadowCast);
    // Fallen mossy boulders
    p.ellipse(15, 19, 10, 7, W.stoneWallMid);
    p.ellipse(13, 17, 7, 4, W.stoneWallLight);
    p.ellipse(35, 18, 11, 8, W.stoneWallDark);
    p.ellipse(33, 16, 8, 5, W.stoneWallMid);
    p.ellipse(25, 14, 9, 7, W.stoneWallMid);
    p.ellipse(24, 12, 6, 4, W.stoneWallLight);
    // Timber warning crossbeam
    p.rect(6, 20, 40, 4, W.woodMid);
    p.hline(6, 20, 40, W.woodTrim);
    p.rect(9, 16, 3, 11, W.woodDark);
    p.rect(40, 16, 3, 11, W.woodDark);
  });

  // 15. Ginger Village Cat (18x16 — grounded with crisp contact shadow & tail-flick!)
  for (let frame = 0; frame < 2; frame++) {
    register(`wildlife_cat_${frame}`, 18, 16, (p, sh) => {
      sh?.ellipse(9, 12, 6, 2.5, W.shadowContact);
      p.ellipse(8, 10, 5, 3, '#d97a36');
      p.ellipse(7, 9, 4, 2, '#f09c54');
      p.rect(4, 5, 5, 4, '#f09c54');
      p.px(4, 4, '#d97a36');
      p.px(8, 4, '#d97a36');
      p.px(5, 7, INK_DARK);
      p.px(7, 7, INK_DARK);
      p.px(6, 8, '#ffbfa8');
      if (frame === 0) {
        p.hline(12, 10, 3, '#c46325');
      } else {
        p.px(12, 9, '#c46325');
        p.px(13, 8, '#f09c54');
        p.px(14, 7, '#fff0d6');
      }
    });
  }

  // 16. Village Sparrow & Butterfly
  register('wildlife_bird_0', 10, 10, (p, sh) => {
    sh?.ellipse(5, 8, 3, 1, W.shadowSoft);
    p.rect(3, 4, 4, 3, '#8c684d');
    p.rect(4, 3, 3, 2, '#b58d6b');
    p.px(6, 4, '#26191b');
    p.px(7, 4, '#f0b848');
    p.px(2, 5, '#5e4432');
  });
  register('wildlife_bird_1', 10, 10, (p) => {
    p.rect(3, 5, 4, 2, '#8c684d');
    p.rect(2, 2, 3, 3, '#b58d6b');
    p.rect(5, 2, 3, 3, '#b58d6b');
    p.px(7, 5, '#f0b848');
  });

  register(
    'wildlife_butterfly_0',
    8,
    8,
    (p) => {
      p.rect(1, 2, 2, 3, '#ffe173');
      p.rect(5, 2, 2, 3, '#ffe173');
      p.vline(3, 2, 4, '#473028');
    },
    false,
  );
  register(
    'wildlife_butterfly_1',
    8,
    8,
    (p) => {
      p.rect(2, 2, 1, 3, '#f7b74a');
      p.rect(4, 2, 1, 3, '#f7b74a');
      p.vline(3, 2, 4, '#473028');
    },
    false,
  );

  // 17. Crisp Pixel FX (Dust, Pixel Smoke, Hearts, Notes)
  register('fx_pixel', 2, 2, (p) => p.rect(0, 0, 2, 2, '#ffffff'), false);

  register(
    'fx_smoke_0',
    6,
    6,
    (p) => {
      p.rect(1, 1, 4, 4, '#efe7d8');
      p.hline(2, 0, 2, '#faf4e8');
      p.hline(2, 5, 2, '#d4c9b8');
    },
    false,
  );
  register(
    'fx_smoke_1',
    8,
    8,
    (p) => {
      p.rect(2, 1, 4, 6, '#e8dfd0');
      p.rect(1, 2, 6, 4, '#f2eadc');
    },
    false,
  );

  register('fx_heart', 9, 8, (p) => {
    p.rect(1, 1, 2, 2, '#f25c6e');
    p.rect(5, 1, 2, 2, '#f25c6e');
    p.rect(1, 2, 6, 2, '#f25c6e');
    p.rect(2, 4, 4, 2, '#d43d51');
    p.rect(3, 6, 2, 1, '#d43d51');
    p.px(2, 2, '#ffb3be');
  });

  register('fx_note', 8, 9, (p) => {
    p.vline(5, 1, 6, '#ffe58f');
    p.hline(5, 1, 2, '#ffe58f');
    p.rect(2, 5, 3, 3, '#ffd059');
  });

  // Distinct crisp pixel overhead NPC badges (Story Diamond vs. Shop Coin-Pouch)
  register('fx_badge_story', 9, 9, (p) => {
    p.px(4, 1, '#fff3b8');
    p.rect(3, 2, 3, 5, '#f2b844');
    p.rect(2, 3, 5, 3, '#e09b2b');
    p.px(4, 3, '#fff6c7');
    p.px(4, 7, '#b36b1d');
  });

  register('fx_badge_shop', 10, 10, (p) => {
    // Tiny warm gold pouch / merchant glint
    p.hline(4, 2, 2, '#c98849');
    p.rect(3, 4, 4, 4, '#d9a441');
    p.rect(2, 5, 6, 3, '#c78c32');
    p.px(4, 5, '#fff3b8');
    p.hline(3, 3, 4, '#754b32');
  });

  // 18. STRICT CRISP 2-RING STEPPED PIXEL LIGHT HALOS (Zero blurred fades or mixels!)
  const buildPixelHalo = (key: string, size: number) => {
    if (scene.textures.exists(key)) return;
    const p = new PixelCanvas(size, size);
    const cx = Math.floor(size / 2);
    const cy = Math.floor(size / 2);
    const rOuter = Math.floor(size * 0.44);
    const rInner = Math.floor(size * 0.24);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const d = Math.hypot(x - cx, y - cy);
        if (d <= rInner) {
          p.px(x, y, 'rgba(255, 220, 128, 0.28)');
        } else if (d <= rOuter) {
          p.px(x, y, 'rgba(255, 178, 74, 0.14)');
        }
      }
    }
    const tex = scene.textures.addCanvas(key, p.canvas);
    tex?.setFilter(Phaser.Textures.FilterMode.NEAREST);
  };

  buildPixelHalo('fx_halo_sm', 40);
  buildPixelHalo('fx_halo_md', 62);
  buildPixelHalo('fx_halo_lg', 82);

  // =========================================================================
  // REAL-TIME ACTION COMBAT & RUNE FX (Strict Pixel Grid, Zero Blur!)
  // =========================================================================

  // Crescent sword slash arc (22x26 facing right)
  register(
    'fx_slash_arc',
    22,
    26,
    (p) => {
      for (let i = 0; i < 18; i++) {
        const t = -1.1 + (i / 17) * 2.2;
        const x = Math.round(6 + Math.cos(t) * 12);
        const y = Math.round(13 + Math.sin(t) * 11);
        p.rect(x - 1, y - 1, 3, 2, '#d6e6ff');
        p.px(x + 1, y, '#ffffff');
      }
    },
    false,
  );

  // Golden 3rd-hit finisher crescent arc
  register(
    'fx_slash_finisher',
    24,
    28,
    (p) => {
      for (let i = 0; i < 20; i++) {
        const t = -1.2 + (i / 19) * 2.4;
        const x = Math.round(6 + Math.cos(t) * 13);
        const y = Math.round(14 + Math.sin(t) * 12);
        p.rect(x - 2, y - 1, 4, 3, '#f2a83b');
        p.rect(x, y, 2, 2, '#fff4b8');
      }
    },
    false,
  );

  // Bow arrow & Staff arcane bolt
  register('fx_projectile_arrow', 14, 6, (p) => {
    p.hline(1, 3, 10, '#c49664');
    p.rect(10, 2, 3, 3, '#dce8f7');
    p.px(12, 3, '#ffffff');
    p.px(1, 2, '#d95b5b');
    p.px(1, 4, '#d95b5b');
  });

  register('fx_projectile_arcane', 12, 12, (p) => {
    p.ellipse(6, 6, 4, 4, '#5a94e8');
    p.ellipse(6, 6, 2, 2, '#bfe6ff');
    p.px(5, 5, '#ffffff');
  });

  // Direct Fire & Frost Rune projectiles
  register('fx_rune_fire', 14, 10, (p) => {
    p.ellipse(8, 5, 4, 3, '#d94824');
    p.ellipse(8, 5, 3, 2, '#ff9833');
    p.rect(8, 4, 3, 2, '#fff2a6');
    p.rect(2, 4, 3, 2, '#ff7326');
    p.px(1, 5, '#ffd466');
  });

  register('fx_rune_frost', 16, 10, (p) => {
    p.rect(2, 4, 11, 2, '#4cc4f0');
    p.rect(5, 3, 7, 4, '#8ce6ff');
    p.rect(10, 4, 4, 2, '#ffffff');
    p.px(7, 2, '#c7f5ff');
    p.px(7, 7, '#c7f5ff');
  });

  // Translucent Violet Shadow Echo silhouette (24x32 — stands on dungeon plates!)
  register('fx_shadow_echo', 24, 32, (p) => {
    p.ellipse(12, 28, 7, 3, '#3b1c5c');
    p.rect(7, 13, 10, 14, '#5c2c8a');
    p.rect(8, 14, 8, 12, '#8b4ad4');
    p.ellipse(12, 9, 5, 5, '#7238b0');
    p.ellipse(11, 8, 4, 4, '#a864f5');
    p.px(10, 9, '#f0d9ff');
    p.px(14, 9, '#f0d9ff');
  });

  // =========================================================================
  // DUNGEON PUZZLE & VAULT I STORYTELLING PROPS
  // =========================================================================

  // Cold & Lit Oil-Trough Brazier (20x24)
  register('prop_brazier_off', 20, 24, (p, sh) => {
    sh?.ellipse(10, 20, 7, 3, W.shadowCast);
    p.rect(6, 14, 8, 7, '#3c4352');
    p.rect(4, 9, 12, 6, '#4f586b');
    p.hline(4, 9, 12, '#7d8a9e');
    p.rect(6, 10, 8, 3, '#261a1d');
  });
  for (let f = 0; f < 2; f++) {
    register(`prop_brazier_on_${f}`, 20, 24, (p, sh) => {
      sh?.ellipse(10, 20, 7, 3, W.shadowCast);
      p.rect(6, 14, 8, 7, '#3c4352');
      p.rect(4, 9, 12, 6, '#4f586b');
      p.hline(4, 9, 12, '#99a8bf');
      p.rect(5, 6 - f, 10, 6, '#d94824');
      p.rect(6, 4 - f, 8, 6, '#ff9833');
      p.rect(8, 5 - f, 4, 4, '#fff2a6');
    });
  }

  // Rushing & Frozen Millrace Waterfall / Turbine (32x24) with subtle glowing blue Frost glyph on stone lip!
  for (let f = 0; f < 2; f++) {
    register(`prop_waterfall_${f}`, 32, 24, (p) => {
      // Stone spillway lip at top with carved glowing blue Frost rune glyph!
      p.rect(1, 0, 30, 5, W.stoneWallMid);
      p.hline(1, 0, 30, W.stoneWallLight);
      // Glowing cyan Frost snowflake glyph centered on lip
      p.px(16, 1, '#ffffff');
      p.hline(14, 2, 5, '#7ae2ff');
      p.vline(16, 1, 3, '#9eeeff');
      p.px(15, 1, '#7ae2ff');
      p.px(17, 3, '#7ae2ff');
      // Rushing spillway torrent below lip
      p.rect(2, 5, 28, 17, W.waterDeep);
      p.rect(4, 5, 24, 16, W.waterMid);
      for (let x = 5; x < 27; x += 4) {
        const yOff = (x + f * 3) % 5;
        p.vline(x, 5 + yOff, 11, W.waterLight);
        p.vline(x + 1, 7 + yOff, 7, '#c7edf5');
      }
      p.hline(3, 19 + f, 26, '#dff5fa');
    });
  }
  register('prop_waterfall_frozen', 32, 24, (p) => {
    p.rect(1, 0, 30, 5, W.stoneWallLight);
    p.hline(14, 2, 5, '#dff7ff');
    p.vline(16, 1, 3, '#ffffff');
    p.rect(2, 5, 28, 17, '#59a6c4');
    p.rect(4, 6, 24, 15, '#8ed9f0');
    p.rect(6, 8, 20, 11, '#c7f4ff');
    p.hline(6, 10, 8, '#ffffff');
    p.hline(16, 15, 8, '#ffffff');
  });
  register('prop_waterfall_calm', 32, 24, (p) => {
    p.rect(1, 0, 30, 5, W.stoneWallMid);
    p.hline(1, 0, 30, W.stoneWallLight);
    p.rect(3, 5, 26, 16, W.stoneWallShadow);
    p.rect(5, 7, 22, 12, W.stoneWallDark);
    p.hline(6, 18, 20, W.waterDeep);
  });

  // Sluice Valve Wheel (22x22)
  register('prop_valve_off', 22, 22, (p, sh) => {
    sh?.ellipse(11, 18, 8, 3, W.shadowCast);
    p.rect(7, 11, 8, 8, W.stoneWallMid);
    p.ellipse(11, 9, 7, 6, '#464e61');
    p.ellipse(11, 9, 5, 4, '#6d7a94');
    p.ellipse(11, 9, 3, 2, '#2b2426');
    p.hline(5, 9, 12, '#9eabbf');
    p.vline(11, 4, 10, '#9eabbf');
  });
  register('prop_valve_on', 22, 22, (p, sh) => {
    sh?.ellipse(11, 18, 8, 3, W.shadowCast);
    p.rect(7, 11, 8, 8, W.stoneWallMid);
    p.ellipse(11, 9, 7, 6, '#b88332');
    p.ellipse(11, 9, 5, 4, '#e6b84c');
    p.ellipse(11, 9, 3, 2, '#2b2426');
    p.hline(5, 9, 12, '#fff0a6');
    p.vline(11, 4, 10, '#fff0a6');
  });

  // Stone Floor Pressure Plate (up & depressed)
  register(
    'prop_plate_up',
    16,
    16,
    (p) => {
      p.rect(1, 1, 14, 14, '#363238');
      p.rect(2, 2, 12, 11, '#7a757e');
      p.hline(2, 2, 12, '#a39ea8');
      p.rect(5, 5, 6, 5, '#544f59');
      p.px(7, 7, '#a864f5');
      p.px(8, 7, '#a864f5');
    },
    false,
  );
  register(
    'prop_plate_down',
    16,
    16,
    (p) => {
      p.rect(1, 1, 14, 14, '#242029');
      p.rect(2, 3, 12, 11, '#5d477a');
      p.rect(4, 5, 8, 7, '#9348e8');
      p.rect(6, 7, 4, 3, '#e8ccff');
    },
    false,
  );

  // Iron Portcullis / Shortcut Gate (16x16 per tile)
  register('prop_iron_gate_closed', 16, 18, (p) => {
    p.rect(1, 1, 14, 15, '#2b303d');
    p.hline(1, 2, 14, '#6e7a94');
    p.hline(1, 14, 14, '#464e61');
    for (let x = 2; x <= 12; x += 3) {
      p.vline(x, 2, 14, '#8d9cb5');
    }
  });
  register(
    'prop_iron_gate_open',
    16,
    18,
    (p) => {
      p.rect(1, 1, 14, 3, '#464e61');
      p.hline(1, 1, 14, '#8d9cb5');
    },
    false,
  );

  // Rune Attunement Pedestals (Fire / Frost / Shadow)
  const makePedestal = (key: string, glow: string, bright: string) => {
    register(key, 20, 28, (p, sh) => {
      sh?.ellipse(10, 24, 7, 3, W.shadowCast);
      p.rect(5, 13, 10, 11, W.stoneWallMid);
      p.rect(4, 11, 12, 3, W.stoneWallLight);
      p.rect(4, 22, 12, 3, W.stoneWallShadow);
      p.ellipse(10, 7, 4, 5, glow);
      p.ellipse(10, 6, 2, 3, bright);
      p.px(9, 5, '#ffffff');
    });
  };
  makePedestal('prop_pedestal_fire', '#e05224', '#ffd066');
  makePedestal('prop_pedestal_frost', '#3da9d9', '#c7f5ff');
  makePedestal('prop_pedestal_shadow', '#823cc9', '#e6c2ff');

  // Vault I Storytelling Props
  // 1. Cracked Stone Oath Relief (5 carved knights, 6th chiselled out!)
  register('prop_oath_relief', 48, 28, (p, sh) => {
    sh?.ellipse(24, 24, 21, 3, W.shadowCast);
    p.rect(2, 3, 44, 21, W.stoneWallMid);
    p.hline(2, 3, 44, W.stoneWallLight);
    p.hline(2, 23, 44, W.stoneWallShadow);
    // 5 intact carved figures
    for (let i = 0; i < 5; i++) {
      const fx = 6 + i * 6;
      p.rect(fx, 8, 4, 11, W.stoneWallLight);
      p.rect(fx + 1, 6, 2, 2, '#f2e8d5');
    }
    // 6th figure roughly chiselled away into dark gouge!
    p.rect(37, 6, 6, 14, '#2b2426');
    p.px(39, 9, '#4a4042');
    p.px(41, 14, '#4a4042');
  });

  // 2. Worn Sanctum Living Chair (twist centerpiece!)
  register('prop_sanctum_chair', 18, 22, (p, sh) => {
    sh?.ellipse(9, 18, 6, 3, W.shadowCast);
    p.rect(4, 3, 10, 9, W.woodMid);
    p.rect(5, 4, 8, 7, '#8f303c'); // warm wine-red velvet cushion!
    p.rect(4, 11, 10, 5, W.woodLight);
    p.rect(4, 16, 2, 4, W.woodDark);
    p.rect(12, 16, 2, 4, W.woodDark);
  });

  // 3. Stack of Freshly Chiselled Unmarked Silver Coins (18x16)
  register('prop_coin_stack', 18, 16, (p, sh) => {
    sh?.ellipse(9, 12, 7, 3, W.shadowCast);
    p.rect(4, 6, 5, 6, '#9eabbf');
    p.hline(4, 6, 5, '#ffffff');
    p.rect(10, 8, 5, 4, '#9eabbf');
    p.hline(10, 8, 5, '#edf4ff');
    p.rect(7, 10, 4, 3, '#c4d2e3');
    p.px(8, 10, '#ffffff');
  });

  // 4. Unbolted Stone Tunnel Grate with Scratched Wall Tally Marks & Worn Watchtower Crest (34x24 — zero text plaque!)
  register('prop_tunnel_grille', 34, 24, (p) => {
    p.rect(1, 2, 32, 20, W.stoneWallMid);
    p.hline(1, 2, 32, W.stoneWallLight);
    // Scratched vertical tally marks gouged on left stone frame
    for (let tx = 3; tx <= 7; tx += 2) {
      p.vline(tx, 6, 4, '#261a1e');
      p.vline(tx, 12, 4, '#261a1e');
    }
    p.hline(3, 8, 5, '#473a3c');
    p.hline(3, 14, 5, '#473a3c');
    // Open dark tunnel shaft + swung-ajar iron grate
    p.rect(9, 5, 16, 16, '#171112');
    p.rect(9, 6, 6, 14, '#464e61');
    p.vline(11, 6, 14, '#8d9cb5');
    p.vline(13, 6, 14, '#8d9cb5');
    // Iron ladder rungs rising upward inside the shaft!
    p.hline(18, 8, 5, '#7a879e');
    p.hline(18, 12, 5, '#68748a');
    p.hline(18, 16, 5, '#596378');
    // Worn slate-blue & crimson Watchtower crest carved on right stone frame
    p.rect(26, 7, 5, 6, '#394561');
    p.rect(27, 8, 3, 4, '#993b50');
    p.px(28, 9, '#f2ca5c');
  });

  // 4b. Warm Teacup, Snapped Key Clasp & Blank Wax-Stamped Seal on Low Side Table (24x20)
  register('prop_sanctum_keepsakes', 24, 20, (p, sh) => {
    sh?.ellipse(12, 16, 9, 3, W.shadowCast);
    p.rect(3, 7, 18, 8, W.woodMid);
    p.hline(3, 7, 18, W.woodTrim);
    p.rect(4, 14, 2, 4, W.woodDark);
    p.rect(18, 14, 2, 4, W.woodDark);
    // Warm ceramic teacup with tiny steam wisps
    p.rect(6, 5, 4, 4, '#efe4cc');
    p.px(10, 6, '#d9cbb2');
    p.px(7, 3, 'rgba(255, 248, 232, 0.7)');
    p.px(8, 2, 'rgba(255, 248, 232, 0.5)');
    // Snapped bronze key clasp + blank crimson wax seal
    p.rect(12, 8, 3, 2, '#d9a441');
    p.px(15, 9, '#a67526');
    p.rect(16, 7, 4, 4, '#b8323e');
    p.rect(17, 8, 2, 2, '#e35d6c');
  });

  // 4c. Hidden Watchtower Stone Floor Trapdoor with Iron Ladder Rungs (22x20)
  register(
    'prop_watchtower_trapdoor',
    22,
    20,
    (p) => {
      p.rect(2, 2, 18, 16, W.stoneWallShadow);
      p.rect(3, 3, 16, 14, '#171112');
      // Folded-back timber/iron trapdoor lid on top edge
      p.rect(2, 0, 18, 4, W.woodMid);
      p.hline(2, 0, 18, W.woodTrim);
      // Iron ladder rungs descending cleanly down into Vault I
      p.vline(6, 5, 11, '#5b6475');
      p.vline(15, 5, 11, '#5b6475');
      p.hline(6, 7, 10, '#8d9cb5');
      p.hline(6, 11, 10, '#78849c');
      p.hline(6, 14, 10, '#5b6475');
    },
    false,
  );

  // 4d. Iron-Barred Dungeon Viewport (lets Frost Pedestal glint visibly from Central Atrium!)
  register('prop_barred_viewport', 16, 16, (p) => {
    p.rect(1, 2, 14, 12, '#1a2433');
    // Subtle cyan glint visible through the bars
    p.rect(5, 5, 6, 6, 'rgba(111, 214, 255, 0.36)');
    p.rect(7, 7, 2, 2, '#c7f5ff');
    p.hline(1, 2, 14, '#6e7a94');
    p.hline(1, 13, 14, '#464e61');
    for (let x = 2; x <= 12; x += 3) {
      p.vline(x, 2, 12, '#8d9cb5');
    }
  });

  // 5. Mossy Ruined Watermill Wheel (34x32 — Old Mill Woods landmark!)
  register('prop_mill_wheel', 34, 32, (p, sh) => {
    sh?.ellipse(17, 27, 14, 4, W.shadowCast);
    p.ellipse(17, 15, 13, 12, W.woodDark);
    p.ellipse(17, 15, 11, 10, W.woodMid);
    p.ellipse(17, 15, 7, 6, '#261a1d');
    p.hline(6, 15, 22, W.woodLight);
    p.vline(17, 4, 22, W.woodLight);
    p.rect(15, 13, 4, 4, '#596375');
    // Moss tufts on old timber
    p.rect(8, 6, 5, 3, W.grassMid);
    p.rect(21, 18, 4, 4, W.grassDark);
  });

  // =========================================================================
  // COASTAL QUAY & SHADOW CELLAR PROPS (Snuffable Lanterns, Mooring, Grate, Dummy, Arch)
  // =========================================================================

  // 6a. Hanging Iron Lantern (Lit — warm stepped amber flame inside iron cage, 16x24)
  register('prop_hanging_lantern_lit', 16, 24, (p, sh) => {
    sh?.ellipse(8, 21, 5, 2, W.shadowCast);
    // Iron post & curved bracket arm
    p.rect(7, 3, 2, 18, '#38404f');
    p.vline(7, 3, 17, '#58647a');
    p.hline(7, 3, 6, '#58647a');
    p.px(12, 4, '#38404f');
    // Lantern housing & warm amber flame
    p.rect(9, 5, 6, 2, '#2d3340');
    p.rect(10, 7, 4, 5, '#ff9c38');
    p.rect(11, 8, 2, 3, '#ffe27a');
    p.px(11, 8, '#fff8d6');
    p.rect(9, 12, 6, 2, '#2d3340');
    p.rect(6, 20, 4, 2, '#2d3340');
  });

  // 6b. Hanging Iron Lantern (Snuffed — dark cold glass + subtle smoke wisp, 16x24)
  register('prop_hanging_lantern_snuffed', 16, 24, (p, sh) => {
    sh?.ellipse(8, 21, 5, 2, W.shadowCast);
    p.rect(7, 3, 2, 18, '#2d3442');
    p.vline(7, 3, 17, '#465063');
    p.hline(7, 3, 6, '#465063');
    p.px(12, 4, '#2d3442');
    p.rect(9, 5, 6, 2, '#242936');
    p.rect(10, 7, 4, 5, '#333b4d');
    p.px(11, 8, '#5a667d');
    p.rect(9, 12, 6, 2, '#242936');
    p.rect(6, 20, 4, 2, '#242936');
    // Tiny stepped smoke wisp above snuffed lantern
    p.px(11, 2, '#8b97ab');
    p.px(12, 1, '#b8c5d9');
  });

  // 7. Harbor Mooring Post with Coiled Hemp Rope (20x22)
  register('prop_mooring_post', 20, 22, (p, sh) => {
    sh?.ellipse(9, 18, 6, 3, W.shadowCast);
    p.rect(6, 5, 6, 13, '#4a3b34');
    p.vline(6, 5, 13, '#6e5c50');
    p.vline(11, 6, 12, '#332824');
    p.rect(5, 4, 8, 2, '#7d6a5c');
    // Wrapped hemp mooring rope & trailing line
    p.rect(5, 10, 8, 2, '#b89b6e');
    p.hline(5, 10, 8, '#d9bf91');
    p.rect(5, 13, 8, 2, '#a3855a');
    p.rect(12, 14, 3, 2, '#b89b6e');
    p.rect(14, 16, 3, 2, '#94774e');
  });

  // 8a. Lockable Iron Alley Grate (Closed — heavy vertical bars + brass latch, 24x24)
  register('prop_alley_grate_closed', 24, 24, (p) => {
    p.rect(2, 2, 20, 20, '#2a303d');
    p.rect(4, 4, 16, 16, '#151821');
    for (let x = 5; x <= 17; x += 3) {
      p.vline(x, 4, 16, '#6e7a94');
      p.vline(x + 1, 4, 16, '#464e61');
    }
    p.hline(4, 9, 16, '#58647a');
    p.hline(4, 15, 16, '#464e61');
    // Brass padlock stud
    p.rect(15, 11, 3, 3, '#d9a441');
    p.px(16, 11, '#ffe27a');
  });

  // 8b. Lockable Iron Alley Grate (Open — swung ajar cleanly, 24x24)
  register('prop_alley_grate_open', 24, 24, (p) => {
    p.rect(2, 2, 20, 4, '#3d4557');
    p.rect(2, 2, 4, 20, '#3d4557');
    p.rect(18, 2, 4, 20, '#3d4557');
    // Swung-open iron wing on left side
    p.rect(5, 5, 4, 15, '#58647a');
    p.vline(6, 5, 15, '#8d9cb5');
    p.vline(8, 5, 15, '#464e61');
  });

  // 9. Shinobi Practice Training Dummy (20x28 — cloth-wrapped post with crimson target)
  register('prop_training_dummy', 20, 28, (p, sh) => {
    sh?.ellipse(10, 24, 6, 3, W.shadowCast);
    // Wooden stake & base
    p.rect(8, 17, 4, 8, W.woodDark);
    p.vline(9, 17, 8, W.woodMid);
    p.rect(6, 23, 8, 2, W.woodMid);
    // Cross-arm spar
    p.rect(3, 10, 14, 3, W.woodMid);
    p.hline(3, 10, 14, W.woodTrim);
    // Straw-stuffed wrapped torso & head
    p.rect(6, 8, 8, 10, '#cbb792');
    p.vline(6, 8, 10, '#e3d3b1');
    p.vline(13, 8, 10, '#9e8b6a');
    // Cross hemp straps & crimson target badge
    p.hline(6, 12, 8, '#6e523a');
    p.rect(9, 10, 2, 2, '#c93842');
    // Hooded sack head
    p.rect(7, 3, 6, 5, '#b8a480');
    p.hline(7, 3, 6, '#e3d3b1');
    p.rect(7, 6, 6, 2, '#3a3e4f');
  });

  // 10. Locked Saltwood Harbor Coastal Stone Arch Stub (36x32 — Region II portal hook!)
  register('prop_harbor_arch_stub', 36, 32, (p, sh) => {
    sh?.ellipse(18, 28, 15, 4, W.shadowCast);
    // Sea-weathered slate-stone pillars & arch crown
    p.rect(3, 4, 30, 6, '#465463');
    p.hline(3, 4, 30, '#6a7d91');
    p.rect(3, 10, 7, 19, '#3a4654');
    p.vline(4, 10, 18, '#5a6c80');
    p.rect(26, 10, 7, 19, '#3a4654');
    p.vline(27, 10, 18, '#5a6c80');
    // Barred iron tide-gate inside archway
    p.rect(10, 10, 16, 18, '#131d26');
    for (let x = 12; x <= 22; x += 3) {
      p.vline(x, 10, 18, '#58677a');
    }
    p.hline(10, 16, 16, '#465363');
    p.hline(10, 22, 16, '#465363');
    // Salt-teal sea moss & brass harbor crest at keystone
    p.rect(16, 5, 4, 4, '#d9a441');
    p.px(17, 6, '#ffe27a');
    p.rect(5, 25, 4, 3, '#2c5f6b');
    p.rect(27, 24, 4, 3, '#2c5f6b');
  });

  // 11. Region II sunlit coastal props & drifting gull sprites
  registerCoastalProps(register);

  // 12. Cozy hamlet clutter props (fences, low stone walls, market stall, laundry line, stools)
  registerHamletProps(register);
}
