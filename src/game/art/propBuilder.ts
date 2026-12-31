import Phaser from 'phaser';
import { INK_DARK, WORLD_PALETTE } from '@/data/palettes';
import { PixelCanvas } from './pixelCanvas';

/**
 * Generates hand-crafted pixel props, foliage, interactive objects, and ambient wildlife.
 */
export function buildPropTextures(scene: Phaser.Scene): void {
  const register = (key: string, w: number, h: number, draw: (p: PixelCanvas) => void, outline = true) => {
    if (scene.textures.exists(key)) return;
    const p = new PixelCanvas(w, h);
    draw(p);
    if (outline) {
      p.outlineRegion(0, 0, w, h, INK_DARK);
    }
    const tex = scene.textures.addCanvas(key, p.canvas);
    tex?.setFilter(Phaser.Textures.FilterMode.NEAREST);
  };

  const W = WORLD_PALETTE;

  // 1. Lush Oak Tree (40x48 with canopy highlight clusters & dappled shadow)
  register('prop_oak_tree', 40, 48, (p) => {
    // Trunk
    p.rect(16, 26, 8, 16, W.woodMid);
    p.rect(17, 26, 2, 15, W.woodLight);
    p.rect(22, 26, 2, 16, W.woodDark);
    // Roots
    p.rect(14, 39, 3, 3, W.woodMid);
    p.rect(23, 39, 3, 3, W.woodDark);

    // Rich layered canopy puffs
    p.ellipse(20, 21, 16, 12, W.grassDark);
    p.ellipse(14, 17, 10, 9, W.grassMid);
    p.ellipse(26, 18, 10, 8, W.grassMid);
    p.ellipse(20, 12, 11, 8, W.grassLight);
    p.ellipse(16, 10, 6, 4, W.grassSun);
    p.ellipse(24, 12, 5, 3, W.grassSun);
    // Leaf cluster dither dots
    p.px(11, 15, W.grassSun);
    p.px(27, 15, W.grassLight);
    p.px(19, 24, W.grassMid);
  });

  // 2. Mediterranean Cypress Tree (24x48 — Blood & Wine sunlit valley vibe!)
  register('prop_cypress_tree', 24, 48, (p) => {
    p.rect(10, 36, 4, 8, W.woodDark);
    p.rect(10, 36, 2, 7, W.woodMid);
    p.ellipse(12, 25, 7, 14, '#244a32');
    p.ellipse(11, 21, 5, 13, '#366943');
    p.ellipse(10, 15, 3, 9, '#538c56');
    p.ellipse(11, 7, 2, 4, '#73ad68');
  });

  // 3. Wrought-Iron Street Lantern (16x32 with warm glowing glass)
  register('prop_lantern', 16, 32, (p) => {
    p.rect(6, 26, 4, 4, '#363c4a');
    p.rect(7, 8, 2, 19, '#464e61');
    p.vline(7, 8, 18, '#66718a');
    // Curved arm
    p.hline(7, 7, 6, '#464e61');
    p.px(12, 8, '#464e61');
    // Lantern housing + glowing candle core
    p.rect(10, 9, 5, 6, '#2b303d');
    p.rect(11, 10, 3, 4, '#ffb940');
    p.rect(12, 11, 1, 2, '#fff9d1');
  });

  // 4. Village Stone Fountain (48x40 — 2 water frames!)
  for (let frame = 0; frame < 2; frame++) {
    register(`prop_fountain_${frame}`, 48, 40, (p) => {
      // Basin stone rim
      p.ellipse(24, 24, 20, 11, W.stoneWallDark);
      p.ellipse(24, 22, 20, 10, W.stoneWallLight);
      // Shimmering basin water
      p.ellipse(24, 22, 16, 7, W.waterMid);
      p.ellipse(24, 22, 13, 5, W.waterLight);
      // Center sculpted pillar & bowl
      p.rect(20, 10, 8, 14, W.stoneWallMid);
      p.vline(21, 10, 13, W.stoneWallLight);
      p.ellipse(24, 10, 8, 3, W.stoneWallLight);
      p.ellipse(24, 9, 6, 2, W.waterLight);
      // Animated water arcs & foam
      const dy = frame === 0 ? 0 : 1;
      p.px(23, 5 + dy, W.waterFoam);
      p.px(24, 4 + dy, '#ffffff');
      p.px(25, 5 + dy, W.waterFoam);
      p.vline(19, 11 + dy, 7, W.waterFoam);
      p.vline(28, 11 + dy, 7, W.waterFoam);
      p.hline(16, 21 + dy, 4, W.waterFoam);
      p.hline(28, 22 - dy, 4, W.waterFoam);
    });
  }

  // 5. Notice Board (28x28 with pinned parchment contracts & red wax seals!)
  register('prop_notice_board', 28, 28, (p) => {
    p.rect(5, 16, 3, 10, W.woodDark);
    p.rect(20, 16, 3, 10, W.woodDark);
    p.rect(3, 5, 22, 14, W.woodMid);
    p.rect(4, 6, 20, 12, W.woodLight);
    // Small roof eaves
    p.rect(2, 3, 24, 3, W.roofs.terracotta.mid);
    p.hline(2, 3, 24, W.roofs.terracotta.light);
    // Pinned parchment notices
    p.rect(6, 8, 5, 6, '#f5e8cc');
    p.px(8, 8, '#c93842'); // wax seal
    p.rect(13, 7, 5, 5, '#ede0c2');
    p.px(15, 7, '#c93842');
    p.rect(16, 11, 6, 5, '#fff4db');
    p.px(19, 11, '#3b7dc9');
  });

  // 6. Wooden Signpost (16x22)
  register('prop_signpost', 16, 22, (p) => {
    p.rect(7, 9, 2, 11, W.woodDark);
    p.rect(2, 5, 12, 6, W.woodMid);
    p.hline(3, 6, 10, W.woodLight);
    p.hline(4, 8, 7, W.woodDark);
  });

  // 7. Modest "For Sale" Cottage Deed Sign (18x22 — Fable charm!)
  register('prop_for_sale_sign', 18, 22, (p) => {
    p.rect(8, 10, 2, 10, W.woodDark);
    p.rect(2, 4, 14, 8, W.woodMid);
    p.rect(3, 5, 12, 6, '#f7ebd0');
    // Tiny painted house + gold coin emblem
    p.rect(5, 8, 4, 3, '#b8533b');
    p.px(6, 7, '#b8533b');
    p.rect(11, 7, 3, 3, '#e8b943');
    p.px(11, 7, '#fff2a6');
  });

  // 8. Oak Barrel (16x20)
  register('prop_barrel', 16, 20, (p) => {
    p.rect(4, 5, 8, 12, W.woodMid);
    p.rect(3, 7, 10, 8, W.woodMid);
    p.vline(5, 6, 10, W.woodLight);
    p.hline(3, 8, 10, '#464e61');
    p.hline(3, 13, 10, '#464e61');
    p.ellipse(8, 5, 3.5, 1.5, W.woodTrim);
  });

  // 9. Wooden Crate (16x18)
  register('prop_crate', 16, 18, (p) => {
    p.rect(2, 3, 12, 12, W.woodMid);
    p.rect(3, 4, 10, 10, W.woodLight);
    p.rect(4, 5, 8, 8, W.woodMid);
    p.hline(2, 3, 12, W.woodTrim);
    p.hline(2, 14, 12, W.woodDark);
  });

  // 10. Vibrant Flower Cart (32x24)
  register('prop_flower_cart', 32, 24, (p) => {
    // Wooden wheel & body
    p.ellipse(8, 18, 4, 4, W.woodDark);
    p.ellipse(8, 18, 2, 2, W.woodTrim);
    p.rect(10, 10, 18, 8, W.woodMid);
    p.hline(10, 10, 18, W.woodLight);
    p.rect(26, 17, 2, 4, W.woodDark);
    // Overflowing flowers
    const blooms = ['#f26d6d', '#ffe169', '#8cd4f5', '#f7a6d2', '#fff7e0'];
    for (let i = 0; i < 14; i++) {
      const fx = 11 + (i % 7) * 2;
      const fy = 6 + Math.floor(i / 7) * 3;
      p.rect(fx, fy, 2, 2, W.grassMid);
      p.px(fx, fy, blooms[i % blooms.length]!);
    }
  });

  // 11. Blacksmith Forge & Anvil (36x28 — glowing coal hearth + heavy iron anvil)
  for (let frame = 0; frame < 2; frame++) {
    register(`prop_anvil_forge_${frame}`, 36, 28, (p) => {
      // Stone forge hearth on left
      p.rect(2, 6, 18, 18, W.stoneWallMid);
      p.rect(3, 7, 16, 4, W.stoneWallLight);
      p.rect(5, 11, 12, 8, '#2b1e21');
      // Glowing coals & flames
      p.rect(6, 14, 10, 5, '#d94c25');
      p.rect(7, 13 - frame, 8, 4, '#ff9833');
      p.rect(9, 14 - frame, 4, 2, '#fff099');
      // Heavy iron anvil on oak stump on right
      p.rect(24, 18, 8, 7, W.woodMid);
      p.rect(25, 18, 2, 6, W.woodLight);
      p.rect(22, 13, 11, 4, '#4b5366');
      p.hline(21, 13, 12, '#8692ad');
      p.rect(26, 16, 4, 3, '#333947');
    });
  }

  // 12. Wooden Village Bench (28x16)
  register('prop_bench', 28, 16, (p) => {
    p.rect(4, 10, 2, 4, W.woodDark);
    p.rect(22, 10, 2, 4, W.woodDark);
    p.rect(2, 7, 24, 4, W.woodMid);
    p.hline(2, 7, 24, W.woodTrim);
    p.rect(3, 3, 22, 3, W.woodLight);
    p.hline(3, 3, 22, W.woodTrim);
  });

  // 13. Flowering Shrub (16x16)
  register('prop_shrub', 16, 16, (p) => {
    p.ellipse(8, 9, 6, 5, W.grassDark);
    p.ellipse(8, 7, 5, 4, W.grassMid);
    p.ellipse(7, 6, 3, 2, W.grassLight);
    p.px(5, 6, '#ffe169');
    p.px(10, 8, '#f58c84');
  });

  // 14. Stone Trail Archway (48x36 — northern gate toward Vault I Hills!)
  register('prop_stone_arch', 48, 36, (p) => {
    p.rect(4, 10, 9, 24, W.stoneWallMid);
    p.rect(35, 10, 9, 24, W.stoneWallMid);
    p.vline(5, 10, 23, W.stoneWallLight);
    p.vline(36, 10, 23, W.stoneWallLight);
    p.rect(2, 4, 44, 8, W.stoneWallMid);
    p.hline(2, 4, 44, W.stoneWallLight);
    p.hline(2, 11, 44, W.stoneWallDark);
    // Ancient mossy keystone with subtle golden rune glint
    p.rect(21, 3, 6, 9, W.stoneWallLight);
    p.px(23, 6, '#e8be5a');
    p.px(24, 7, '#e8be5a');
    p.rect(7, 8, 4, 3, W.grassMid);
    p.rect(38, 13, 3, 4, W.grassDark);
  });

  // 14b. Ironbound Treasure Chest (closed & opened!)
  register('prop_chest_closed', 18, 16, (p) => {
    p.rect(2, 4, 14, 10, W.woodMid);
    p.rect(3, 5, 12, 4, W.woodLight);
    p.hline(2, 8, 14, '#363c4a');
    p.vline(5, 4, 10, '#464e61');
    p.vline(12, 4, 10, '#464e61');
    p.rect(8, 7, 2, 3, '#f2ca5c'); // gold clasp
    p.px(8, 7, '#fff4b8');
  });
  register('prop_chest_open', 18, 16, (p) => {
    p.rect(2, 2, 14, 5, W.woodDark);
    p.rect(3, 3, 12, 3, '#1f1615');
    p.rect(2, 7, 14, 7, W.woodMid);
    p.vline(5, 7, 7, '#464e61');
    p.vline(12, 7, 7, '#464e61');
    p.rect(8, 8, 2, 2, '#d9a441');
  });

  // 15. Ginger Village Cat (16x14 — 2 frames: curled tail-flick!)
  for (let frame = 0; frame < 2; frame++) {
    register(`wildlife_cat_${frame}`, 16, 14, (p) => {
      // Curled warm ginger body
      p.ellipse(8, 9, 5, 3, '#d97a36');
      p.ellipse(7, 8, 4, 2, '#f09c54');
      // Head & tiny pointy ears
      p.rect(4, 4, 5, 4, '#f09c54');
      p.px(4, 3, '#d97a36');
      p.px(8, 3, '#d97a36');
      p.px(5, 6, INK_DARK);
      p.px(7, 6, INK_DARK);
      p.px(6, 7, '#ffbfa8'); // pink nose
      // Flicking tail
      if (frame === 0) {
        p.hline(12, 9, 3, '#c46325');
      } else {
        p.px(12, 8, '#c46325');
        p.px(13, 7, '#f09c54');
        p.px(14, 6, '#fff0d6');
      }
    });
  }

  // 16. Village Sparrow (10x10 — perched & flying frames!)
  register('wildlife_bird_0', 10, 10, (p) => {
    p.rect(3, 4, 4, 3, '#8c684d');
    p.rect(4, 3, 3, 2, '#b58d6b');
    p.px(6, 4, '#26191b');
    p.px(7, 4, '#f0b848'); // beak
    p.px(2, 5, '#5e4432'); // tail
  });
  register('wildlife_bird_1', 10, 10, (p) => {
    p.rect(3, 5, 4, 2, '#8c684d');
    p.rect(2, 2, 3, 3, '#b58d6b'); // wings up!
    p.rect(5, 2, 3, 3, '#b58d6b');
    p.px(7, 5, '#f0b848');
  });

  // 17. Butterfly (8x8 — 2 frames)
  register('wildlife_butterfly_0', 8, 8, (p) => {
    p.rect(1, 2, 2, 3, '#ffe173');
    p.rect(5, 2, 2, 3, '#ffe173');
    p.vline(3, 2, 4, '#473028');
  }, false);
  register('wildlife_butterfly_1', 8, 8, (p) => {
    p.rect(2, 2, 1, 3, '#f7b74a');
    p.rect(4, 2, 1, 3, '#f7b74a');
    p.vline(3, 2, 4, '#473028');
  }, false);

  // 18. Crisp tiny particle textures (dust, smoke, spark, note, heart, glow)
  register('fx_pixel', 2, 2, (p) => {
    p.rect(0, 0, 2, 2, '#ffffff');
  }, false);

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

  // Soft warm radial light glow texture (64x64)
  if (!scene.textures.exists('fx_light_glow')) {
    const c = document.createElement('canvas');
    c.width = 96;
    c.height = 96;
    const ctx = c.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(48, 48, 4, 48, 48, 48);
      grad.addColorStop(0, 'rgba(255, 214, 128, 0.55)');
      grad.addColorStop(0.45, 'rgba(255, 168, 76, 0.22)');
      grad.addColorStop(1, 'rgba(255, 140, 48, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 96, 96);
    }
    scene.textures.addCanvas('fx_light_glow', c);
  }
}
