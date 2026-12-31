import Phaser from 'phaser';
import { INK_DARK, WORLD_PALETTE } from '@/data/palettes';
import { PixelCanvas } from './pixelCanvas';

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

  // 6. Larger Crafted Village Stone Fountain (56x46 — 2 water frames + SE shadow)
  for (let frame = 0; frame < 2; frame++) {
    register(`prop_fountain_${frame}`, 56, 46, (p, sh) => {
      sh?.ellipse(31, 31, 23, 12, W.shadowCast);
      // Stepped limestone outer rim
      p.ellipse(27, 29, 23, 12, W.stoneWallShadow);
      p.ellipse(27, 26, 23, 11, W.stoneWallMid);
      p.ellipse(27, 25, 22, 10, W.stoneWallLight);
      // Basin water with golden-hour shimmer
      p.ellipse(27, 25, 18, 8, W.waterDeep);
      p.ellipse(27, 25, 16, 6, W.waterMid);
      p.ellipse(26, 24, 12, 4, W.waterLight);
      // Sculpted center pedestal & double tier bowl
      p.rect(23, 11, 8, 15, W.stoneWallMid);
      p.vline(24, 11, 14, W.stoneWallLight);
      p.vline(30, 12, 13, W.stoneWallShadow);
      p.ellipse(27, 13, 9, 3, W.stoneWallLight);
      p.ellipse(27, 12, 7, 2, W.waterLight);
      p.rect(25, 7, 4, 5, W.stoneWallLight);
      // Animated sparkling water arcs & splash rings
      const dy = frame === 0 ? 0 : 1;
      p.px(26, 4 + dy, W.waterFoam);
      p.px(27, 3 + dy, '#ffffff');
      p.px(28, 4 + dy, W.waterFoam);
      p.vline(20, 14 + dy, 8, W.waterFoam);
      p.vline(33, 14 + dy, 8, W.waterFoam);
      p.hline(17, 24 + dy, 5, W.waterFoam);
      p.hline(32, 25 - dy, 5, W.waterFoam);
      p.px(24, 27 - dy, W.waterSun);
      p.px(30, 23 + dy, W.waterSun);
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

  // 10. Upgraded Blacksmith Forge Brazier & Anvil on Thick Oak Stump (40x32)
  for (let frame = 0; frame < 2; frame++) {
    register(`prop_anvil_forge_${frame}`, 40, 32, (p, sh) => {
      sh?.ellipse(22, 26, 16, 5, W.shadowCast);
      // Stone coal brazier hearth
      p.rect(2, 7, 19, 18, W.stoneWallMid);
      p.rect(3, 8, 17, 4, W.stoneWallLight);
      p.rect(16, 8, 4, 16, W.stoneWallShadow);
      p.rect(5, 12, 13, 8, '#281c1f');
      // Glowing coals & live flame tongue
      p.rect(6, 15, 11, 5, '#d94824');
      p.rect(7, 14 - frame, 9, 4, '#ff9833');
      p.rect(9, 14 - frame, 5, 2, '#fff099');
      // Heavy iron horn anvil mounted on thick oak stump
      p.rect(25, 18, 9, 8, W.woodMid);
      p.rect(26, 18, 3, 7, W.woodLight);
      p.vline(33, 18, 8, W.woodDark);
      p.rect(23, 13, 12, 4, '#4c5569');
      p.hline(21, 13, 14, '#929eb8'); // gleaming anvil face & horn
      p.rect(27, 16, 5, 3, '#343b4a');
    });
  }

  // 10b. Blacksmith Water Quench Bucket (18x20)
  register('prop_quench_bucket', 18, 20, (p, sh) => {
    sh?.ellipse(10, 16, 6, 3, W.shadowCast);
    p.rect(4, 6, 10, 10, W.woodMid);
    p.vline(5, 6, 9, W.woodLight);
    p.hline(4, 8, 10, '#3e4554');
    p.hline(4, 13, 10, '#3e4554');
    p.ellipse(9, 6, 4.5, 2, W.waterMid);
    p.hline(7, 6, 4, W.waterFoam);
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

  // 10f. Riverbank Reeds & Cattails (16x22)
  register('prop_reeds', 16, 22, (p) => {
    p.vline(4, 7, 13, W.grassDark);
    p.vline(5, 8, 12, W.grassLight);
    p.rect(4, 5, 2, 4, '#6b422b'); // cattail head
    p.vline(9, 9, 11, W.grassMid);
    p.vline(11, 6, 14, W.grassDark);
    p.rect(11, 4, 2, 4, '#6b422b');
    p.px(7, 12, W.grassSun);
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

  // 18. STRICT PIXEL-ALIGNED STEPPED LIGHT HALOS (Zero blurred vector gradients!)
  // 3 concentric flat amber rings with subtle 1px pixel checkerboard dithering on outer edge
  const buildPixelHalo = (key: string, size: number) => {
    if (scene.textures.exists(key)) return;
    const p = new PixelCanvas(size, size);
    const cx = Math.floor(size / 2);
    const cy = Math.floor(size / 2);
    const rOuter = Math.floor(size * 0.46);
    const rMid = Math.floor(size * 0.30);
    const rCore = Math.floor(size * 0.16);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const d = Math.hypot(x - cx, y - cy);
        if (d <= rCore) {
          p.px(x, y, 'rgba(255, 224, 138, 0.34)');
        } else if (d <= rMid) {
          p.px(x, y, 'rgba(255, 186, 84, 0.20)');
        } else if (d <= rOuter) {
          // Crisp 1px checkerboard dither on the outermost pixel ring for warm retro falloff
          if (d <= rOuter - 2 || (x + y) % 2 === 0) {
            p.px(x, y, 'rgba(255, 154, 58, 0.11)');
          }
        }
      }
    }
    const tex = scene.textures.addCanvas(key, p.canvas);
    tex?.setFilter(Phaser.Textures.FilterMode.NEAREST);
  };

  buildPixelHalo('fx_halo_sm', 44);
  buildPixelHalo('fx_halo_md', 68);
  buildPixelHalo('fx_halo_lg', 92);
}
