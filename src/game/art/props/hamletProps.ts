import { WORLD_PALETTE } from '@/data/palettes';
import type { PixelCanvas } from '@/game/art/pixelCanvas';

type RegisterPropFn = (
  key: string,
  w: number,
  h: number,
  draw: (p: PixelCanvas, sh?: PixelCanvas) => void,
  outline?: boolean,
) => void;

/**
 * Hand-crafted cozy hamlet props for Alderbrook Valley:
 * - Split-rail timber fence & low dry-stone field wall
 * - Striped canopy village market stall
 * - Fluttering linen laundry line
 * - Round oak tavern patio stool
 */
export function registerHamletProps(register: RegisterPropFn): void {
  const W = WORLD_PALETTE;

  // 1. Rustic Split-Rail Timber Fence (18x16)
  register('prop_wood_fence', 18, 16, (p, sh) => {
    sh?.rect(3, 12, 13, 3, W.shadowCast);
    // Horizontal rails
    p.rect(1, 5, 16, 2, W.woodMid);
    p.hline(1, 5, 16, W.woodTrim);
    p.rect(1, 10, 16, 2, W.woodMid);
    p.hline(1, 10, 16, W.woodLight);
    // Left & right oak posts
    p.rect(2, 3, 3, 11, W.woodMid);
    p.vline(2, 3, 11, W.woodTrim);
    p.vline(4, 4, 10, W.woodDark);
    p.rect(13, 3, 3, 11, W.woodMid);
    p.vline(13, 3, 11, W.woodTrim);
    p.vline(15, 4, 10, W.woodDark);
  });

  // 2. Low Dry-Stone Valley Wall (18x16)
  register('prop_stone_wall_low', 18, 16, (p, sh) => {
    sh?.rect(2, 12, 15, 3, W.shadowCast);
    // Base & layered limestone blocks
    p.rect(1, 6, 16, 8, W.stoneWallDark);
    p.rect(1, 5, 16, 3, W.stoneWallLight);
    p.rect(2, 8, 6, 4, W.stoneWallMid);
    p.rect(9, 8, 7, 4, W.stoneWallMid);
    p.hline(2, 8, 5, W.stoneWallLight);
    p.hline(9, 8, 6, W.stoneWallLight);
    p.hline(1, 13, 16, W.stoneWallShadow);
    // Subtle valley moss flecks
    p.rect(4, 5, 3, 2, W.grassDark);
    p.px(5, 5, W.grassLight);
    p.px(13, 6, W.grassMid);
  });

  // 3. Striped Canopy Village Market Stall (40x32)
  register('prop_market_stall', 40, 32, (p, sh) => {
    sh?.ellipse(21, 27, 17, 4, W.shadowCast);
    // Timber support posts
    p.rect(4, 12, 3, 16, W.woodDark);
    p.vline(4, 12, 16, W.woodMid);
    p.rect(33, 12, 3, 16, W.woodDark);
    p.vline(33, 12, 16, W.woodMid);

    // Wooden stall counter & lower shelf
    p.rect(4, 19, 32, 9, W.woodMid);
    p.hline(4, 19, 32, W.woodTrim);
    p.hline(4, 27, 32, W.woodDark);
    p.rect(6, 22, 28, 4, W.woodDark);

    // Goods on counter: indigo & saffron fabric bolts, apple basket, spice jars
    p.rect(7, 15, 7, 4, '#3a5d8c');
    p.hline(7, 15, 7, '#648ec4');
    p.rect(15, 16, 6, 3, '#d99a36');
    p.hline(15, 16, 6, '#f5cc6b');
    p.rect(23, 15, 5, 4, '#9c6e46');
    p.px(24, 15, '#d94c3d');
    p.px(26, 15, '#e86f4a');
    p.rect(29, 16, 4, 3, '#d4c3a3');

    // Striped terracotta & warm linen pitched awning
    for (let x = 2; x < 38; x++) {
      const stripe = Math.floor((x - 2) / 4) % 2 === 0;
      const hi = stripe ? '#d66e4f' : '#faf0da';
      const mid = stripe ? '#b84c35' : '#e6d6b8';
      const shd = stripe ? '#8c3426' : '#c2b093';
      p.vline(x, 4, 3, hi);
      p.vline(x, 7, 4, mid);
      p.vline(x, 11, 2, shd);
    }
    // Scalloped awning valance along bottom edge
    for (let x = 3; x < 37; x += 4) {
      p.rect(x, 13, 3, 1, Math.floor((x - 3) / 4) % 2 === 0 ? '#8c3426' : '#c2b093');
    }
    p.hline(2, 3, 36, W.woodDark);
  });

  // 4. Fluttering Cottage Laundry Line (36x28)
  register('prop_laundry_line', 36, 28, (p, sh) => {
    sh?.ellipse(5, 24, 3, 1.5, W.shadowCast);
    sh?.ellipse(31, 24, 3, 1.5, W.shadowCast);
    sh?.hline(7, 24, 22, W.shadowSoft);
    // Two rustic wooden poles
    p.rect(3, 5, 2, 19, W.woodDark);
    p.vline(3, 5, 19, W.woodMid);
    p.rect(31, 5, 2, 19, W.woodDark);
    p.vline(31, 5, 19, W.woodMid);
    // Sagging hemp cord
    p.hline(5, 7, 5, '#b8a280');
    p.hline(10, 8, 16, '#b8a280');
    p.hline(26, 7, 5, '#b8a280');
    // Hanging cream linen sheet
    p.rect(7, 8, 6, 9, '#f2e6ce');
    p.vline(7, 8, 9, '#fff7e6');
    p.vline(12, 9, 8, '#cfc0a5');
    // Hanging warm terracotta tunic
    p.rect(15, 9, 6, 8, '#c95c44');
    p.vline(15, 9, 8, '#e37b62');
    p.rect(14, 9, 1, 3, '#c95c44');
    p.rect(21, 9, 1, 3, '#a34431');
    // Hanging pale slate-blue apron
    p.rect(24, 8, 5, 8, '#6c8eb3');
    p.vline(24, 8, 8, '#95b6d9');
    p.vline(28, 9, 7, '#4c698a');
  });

  // 5. Round Oak Tavern Patio Stool (12x12)
  register('prop_wood_stool', 12, 12, (p, sh) => {
    sh?.ellipse(6, 9, 4, 2, W.shadowCast);
    p.rect(3, 6, 2, 4, W.woodDark);
    p.rect(7, 6, 2, 4, W.woodDark);
    p.ellipse(6, 5, 4, 2, W.woodMid);
    p.ellipse(6, 4, 3, 1.5, W.woodTrim);
  });

  // 6. Curled-Up Resting Village Cat (18x14, 2 gentle breathing frames)
  for (let frame = 0; frame < 2; frame++) {
    register(`wildlife_cat_sleep_${frame}`, 18, 14, (p, sh) => {
      sh?.ellipse(9, 10, 6.5, 2.5, W.shadowContact);
      // Coiled ginger body (subtle 1px breath lift on frame 1)
      const lift = frame === 1 ? -1 : 0;
      p.ellipse(9, 8 + lift, 6, 3.5, '#d97a36');
      p.ellipse(8, 7 + lift, 5, 2.5, '#f09c54');
      // Tucked head & tiny folded ears
      p.rect(4, 6 + lift, 4, 3, '#f09c54');
      p.px(4, 5 + lift, '#d97a36');
      p.px(7, 5 + lift, '#d97a36');
      p.hline(5, 8 + lift, 2, '#693c23'); // closed sleepy eyes
      // Curled tail tucked neatly across front
      p.hline(10, 10, 4, '#c46325');
      p.px(14, 9, '#fff0d6');
    });
  }

  // 7. Tiny Drifting Brook Leaves (4x3 — sunlit autumn gold & valley olive)
  register(
    'fx_leaf_0',
    4,
    3,
    (p) => {
      p.rect(1, 0, 2, 2, '#d99a3b');
      p.px(1, 0, '#ffe07d');
      p.px(3, 1, '#9c6424');
    },
    false,
  );
  register(
    'fx_leaf_1',
    4,
    3,
    (p) => {
      p.rect(1, 0, 2, 2, '#7d9e4d');
      p.px(1, 0, '#b9d479');
      p.px(0, 1, '#557335');
    },
    false,
  );
}
