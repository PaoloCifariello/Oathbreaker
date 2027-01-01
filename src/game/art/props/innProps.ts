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
 * Hand-crafted warm pixel-art tavern & interior hero props:
 * - Modular U-shaped oak bar counter (horizontal, vertical, BL/BR corners + brass footrail)
 * - Tall banded oak tavern cask & stocked bottle shelf
 * - Dressed tavern tables (cloth & plates, cards & coin pouch, maps & mugs)
 * - Full-size carved oak guest bed (26x34)
 * - Warm wooden interior staircases (up & down, ready for multi-floor inns)
 */
export function registerInnProps(register: RegisterPropFn): void {
  const W = WORLD_PALETTE;

  // -------------------------------------------------------------------------
  // 1. MODULAR U-SHAPED OAK BAR COUNTER (seamless 16px tile spans + brass rail)
  // -------------------------------------------------------------------------

  // Horizontal Oak Bar Front (18x22 — thick honey-oak top, paneled front, brass footrail)
  register('prop_bar_counter_h', 18, 22, (p, sh) => {
    sh?.rect(1, 18, 16, 3, W.shadowCast);
    // Thick polished honey-oak counter top
    p.rect(1, 4, 16, 6, '#b07b48');
    p.hline(1, 4, 16, '#d49d63');
    p.hline(1, 5, 16, '#c28b54');
    p.hline(1, 9, 16, '#7a4e2c');
    // Shaded oak paneled front fascia
    p.rect(1, 10, 16, 8, '#5c3a24');
    p.rect(3, 11, 12, 5, '#4d2f1d');
    p.hline(3, 11, 12, '#3d2416');
    p.hline(3, 15, 12, '#70492f');
    p.vline(9, 11, 5, '#3d2416');
    // Gleaming brass bar footrail
    p.hline(1, 18, 16, '#b5822a');
    p.hline(1, 17, 16, '#e8be5a');
    p.px(4, 17, '#fff2b3');
    p.px(13, 17, '#fff2b3');
  });

  // Vertical Oak Bar Side Wing (18x22 — continuous honey-oak return top & shaded flank)
  register('prop_bar_counter_v', 18, 22, (p, sh) => {
    sh?.rect(3, 17, 12, 3, W.shadowCast);
    // Full-height honey-oak bar counter slab
    p.rect(3, 2, 12, 17, '#b07b48');
    p.vline(3, 2, 17, '#d49d63');
    p.vline(4, 2, 17, '#c28b54');
    p.vline(14, 2, 17, '#7a4e2c');
    p.hline(3, 2, 12, '#d49d63');
    // Subtle wood plank seam & recessed dark base flank
    p.hline(4, 9, 10, '#8f5f36');
    p.rect(3, 16, 12, 3, '#5c3a24');
    p.hline(3, 18, 12, '#3d2416');
  });

  // Bottom-Left Oak Bar Corner (18x22 — joins north wing to east front + brass corner bracket)
  register('prop_bar_counter_corner_bl', 18, 22, (p, sh) => {
    sh?.rect(3, 18, 14, 3, W.shadowCast);
    // L-shaped honey-oak top slab
    p.rect(3, 2, 12, 8, '#b07b48');
    p.rect(3, 4, 14, 6, '#b07b48');
    p.vline(3, 2, 8, '#d49d63');
    p.hline(3, 2, 12, '#d49d63');
    p.hline(14, 4, 3, '#d49d63');
    p.hline(3, 9, 14, '#7a4e2c');
    // Paneled corner front
    p.rect(3, 10, 14, 8, '#5c3a24');
    p.rect(5, 11, 10, 5, '#4d2f1d');
    p.vline(4, 10, 8, '#70492f');
    p.hline(5, 15, 10, '#70492f');
    // Brass corner footrail & cap
    p.rect(3, 17, 14, 2, '#b5822a');
    p.hline(4, 17, 13, '#e8be5a');
    p.px(5, 17, '#fff2b3');
  });

  // Bottom-Right Oak Bar Corner (18x22 — joins north wing to west front + brass corner bracket)
  register('prop_bar_counter_corner_br', 18, 22, (p, sh) => {
    sh?.rect(1, 18, 14, 3, W.shadowCast);
    // L-shaped honey-oak top slab
    p.rect(3, 2, 12, 8, '#b07b48');
    p.rect(1, 4, 14, 6, '#b07b48');
    p.hline(3, 2, 12, '#d49d63');
    p.hline(1, 4, 4, '#d49d63');
    p.vline(14, 2, 8, '#7a4e2c');
    p.hline(1, 9, 14, '#7a4e2c');
    // Paneled corner front
    p.rect(1, 10, 14, 8, '#5c3a24');
    p.rect(3, 11, 10, 5, '#4d2f1d');
    p.vline(13, 10, 8, '#3d2416');
    p.hline(3, 15, 10, '#70492f');
    // Brass corner footrail & cap
    p.rect(1, 17, 14, 2, '#b5822a');
    p.hline(1, 17, 13, '#e8be5a');
    p.px(12, 17, '#fff2b3');
  });

  // -------------------------------------------------------------------------
  // 2. BACK-BAR TALL OAK CASK & STOCKED BOTTLE SHELF
  // -------------------------------------------------------------------------

  // Tall Upright Banded Oak Tavern Cask (20x28)
  register('prop_tall_oak_cask', 20, 28, (p, sh) => {
    sh?.ellipse(10, 24, 8, 3, W.shadowCast);
    // Curved barrel staves
    p.rect(4, 4, 12, 20, '#784c2e');
    p.rect(3, 7, 14, 14, '#875735');
    p.vline(6, 5, 18, '#9e6a43');
    p.vline(9, 4, 20, '#633c23');
    p.vline(13, 5, 18, '#593620');
    // Recessed barrel top lid
    p.ellipse(10, 5, 6, 2, '#9e6a43');
    p.hline(6, 5, 8, '#b57e50');
    // Forged iron & warm copper barrel hoops
    p.rect(3, 8, 14, 2, '#3d3740');
    p.hline(4, 8, 10, '#665e6b');
    p.rect(3, 18, 14, 2, '#b55b2c');
    p.hline(4, 18, 10, '#e38d4b');
    // Brass front spigot & drip highlight
    p.rect(9, 14, 2, 3, '#d9a441');
    p.px(9, 14, '#fff0b3');
  });

  // Stocked Back-Bar Bottle & Tankard Shelf (32x26)
  register('prop_bottle_shelf', 32, 26, (p) => {
    // Rich dark walnut cabinet frame
    p.rect(2, 2, 28, 22, '#3d261d');
    p.rect(3, 3, 26, 20, '#291914');
    p.hline(2, 2, 28, '#6e4a35');
    p.hline(2, 10, 28, '#5c3c28');
    p.hline(2, 17, 28, '#5c3c28');
    p.hline(2, 23, 28, '#5c3c28');
    // Top tier: emerald wine bottles, ruby cordial & amber cider jugs
    p.rect(5, 5, 3, 5, '#3b7a48');
    p.px(6, 4, '#5da368');
    p.px(5, 6, '#87c991');
    p.rect(9, 6, 3, 4, '#a8323e');
    p.px(10, 5, '#d45562');
    p.rect(14, 5, 4, 5, '#c98a32');
    p.rect(15, 4, 2, 1, '#e8b95a');
    p.px(15, 6, '#f5d98c');
    p.rect(20, 5, 3, 5, '#3b7a48');
    p.px(21, 4, '#5da368');
    p.rect(24, 6, 3, 4, '#4b6c94');
    p.px(25, 5, '#7aa0cc');
    // Middle tier: pewter tankards & dark stout bottles
    p.rect(5, 12, 4, 5, '#7d889c');
    p.hline(5, 12, 4, '#c4cedf');
    p.rect(11, 12, 4, 5, '#7d889c');
    p.hline(11, 12, 4, '#c4cedf');
    p.rect(17, 13, 3, 4, '#a8323e');
    p.rect(21, 12, 3, 5, '#c98a32');
    p.rect(25, 13, 3, 4, '#3b7a48');
    // Bottom tier: stacked wooden spice kegs & folded bar towels
    p.rect(5, 19, 7, 4, '#7d5032');
    p.vline(8, 19, 4, '#b55b2c');
    p.rect(14, 19, 6, 4, '#e6d8be');
    p.hline(14, 20, 6, '#f5ebd3');
    p.rect(22, 19, 6, 4, '#7d5032');
    p.vline(25, 19, 4, '#b55b2c');
  });

  // -------------------------------------------------------------------------
  // 3. DRESSED TAVERN TABLES (Cloth/Plates, Cards/Coins, Maps/Mugs)
  // -------------------------------------------------------------------------

  // Hearthside Table Draped with Cream Linen Cloth, Plates & Stew Bowls (34x26)
  register('prop_inn_table_cloth', 34, 26, (p, sh) => {
    sh?.ellipse(17, 21, 14, 4, W.shadowCast);
    // Sturdy oak table legs
    p.rect(5, 15, 3, 7, W.woodDark);
    p.rect(26, 15, 3, 7, W.woodDark);
    // Warm honey-oak tabletop
    p.rect(3, 5, 28, 12, W.woodMid);
    p.hline(3, 5, 28, W.woodTrim);
    p.hline(3, 16, 28, W.woodDark);
    // Draped cream linen runner cloth hanging over front edge
    p.rect(11, 5, 12, 14, '#e8dcc2');
    p.hline(11, 5, 12, '#faf2e1');
    p.hline(11, 18, 12, '#c4b393');
    p.vline(12, 5, 13, '#cf9c42');
    p.vline(21, 5, 13, '#cf9c42');
    // Glazed stew bowls, warm bread loaf & pewter tankard
    p.ellipse(8, 10, 3, 2, '#d9d0be');
    p.ellipse(8, 10, 2, 1, '#a64d2b'); // rosemary stew
    p.ellipse(17, 10, 4, 2, '#d49442');
    p.hline(15, 9, 4, '#f0be6e');
    p.rect(25, 8, 3, 4, '#8894a8');
    p.hline(25, 8, 3, '#fff6e0');
  });

  // Round Gaming Table with Fanned Cards, Coin Pouch & Tankards (34x26)
  register('prop_inn_table_cards', 34, 26, (p, sh) => {
    sh?.ellipse(17, 21, 14, 4, W.shadowCast);
    p.rect(14, 15, 6, 7, W.woodDark);
    p.ellipse(17, 11, 14, 7, W.woodMid);
    p.ellipse(17, 10, 13, 6, '#a67144');
    p.ellipse(17, 10, 11, 5, '#b57e4c');
    // Fanned parchment playing cards
    p.rect(12, 9, 3, 4, '#faf2e1');
    p.px(13, 10, '#a8323e');
    p.rect(15, 8, 3, 4, '#f2e6cf');
    p.px(16, 10, '#261a1e');
    // Tied leather coin pouch & scattered gold glint
    p.rect(20, 10, 4, 4, '#6e4327');
    p.px(21, 9, '#c78c38');
    p.px(18, 12, '#f7d983');
    p.px(19, 13, '#e3ad42');
    // Two foaming pewter mugs
    p.rect(7, 8, 3, 4, '#8894a8');
    p.hline(7, 8, 3, '#fff6e0');
    p.rect(24, 7, 3, 4, '#8894a8');
    p.hline(24, 7, 3, '#fff6e0');
  });

  // Long Corner Table with Unrolled Road Map, Candle & Pewter Mugs (36x26)
  register('prop_inn_table_maps', 36, 26, (p, sh) => {
    sh?.ellipse(18, 21, 15, 4, W.shadowCast);
    p.rect(5, 15, 3, 7, W.woodDark);
    p.rect(28, 15, 3, 7, W.woodDark);
    p.rect(3, 5, 30, 12, W.woodMid);
    p.hline(3, 5, 30, W.woodTrim);
    p.hline(3, 16, 30, W.woodDark);
    // Unrolled parchment map with red route ink & compass rose
    p.rect(8, 7, 14, 8, '#f0e2c2');
    p.vline(8, 7, 8, '#d4c19c');
    p.vline(21, 7, 8, '#d4c19c');
    p.hline(10, 9, 7, '#8f6948');
    p.hline(12, 11, 6, '#b03a3a');
    p.px(18, 9, '#b03a3a');
    p.px(11, 13, '#4e6f8c');
    // Pewter mug weighting map corner & small flickering candle
    p.rect(24, 8, 3, 4, '#8894a8');
    p.hline(24, 8, 3, '#fff6e0');
    p.rect(28, 10, 2, 3, '#f5ebd3');
    p.px(28, 9, '#ffae42');
    p.px(29, 8, '#fff5b8');
  });

  // -------------------------------------------------------------------------
  // 4. FULL-SIZE CARVED OAK BED (26x34 — upgraded cozy suite silhouette)
  // -------------------------------------------------------------------------

  register('prop_inn_bed', 26, 34, (p, sh) => {
    sh?.ellipse(13, 30, 11, 3, W.shadowCast);
    // Carved oak headboard & corner finials
    p.rect(2, 2, 3, 10, W.woodDark);
    p.rect(21, 2, 3, 10, W.woodDark);
    p.px(3, 2, '#d49d63');
    p.px(22, 2, '#d49d63');
    p.rect(4, 3, 18, 7, W.woodMid);
    p.hline(4, 3, 18, W.woodTrim);
    p.rect(6, 5, 14, 3, '#6e472d');
    p.hline(6, 5, 14, '#523421');
    // Sturdy oak side rails & footboard
    p.rect(3, 9, 20, 21, W.woodMid);
    p.vline(3, 9, 21, W.woodDark);
    p.vline(22, 9, 21, W.woodDark);
    p.rect(2, 28, 22, 4, W.woodDark);
    p.hline(3, 28, 20, W.woodTrim);
    // Fluffy cream linen pillow
    p.rect(5, 9, 16, 6, '#dfd0b2');
    p.rect(6, 9, 14, 5, '#f5ebd3');
    p.hline(7, 9, 12, '#fff9eb');
    p.hline(6, 13, 14, '#cfc0a3');
    // Crisp folded cream sheet turn-down
    p.rect(4, 15, 18, 3, '#f0e3c7');
    p.hline(4, 15, 18, '#faf2e1');
    p.hline(4, 17, 18, '#c9b898');
    // Rich draped burgundy & amber quilted wool blanket
    p.rect(4, 18, 18, 10, '#7d2332');
    p.rect(5, 19, 16, 8, '#9c3242');
    p.hline(5, 19, 16, '#b84656');
    p.hline(4, 26, 18, '#591823');
    // Warm amber woven diamond stripe across quilt
    p.hline(5, 22, 16, '#c78c38');
    p.px(8, 21, '#e6ba5c');
    p.px(13, 21, '#e6ba5c');
    p.px(17, 21, '#e6ba5c');
    p.px(10, 24, '#e6ba5c');
    p.px(15, 24, '#e6ba5c');
  });

  // -------------------------------------------------------------------------
  // 5. INTERIOR WOODEN STAIRCASES (Up & Down — Pass A2 multi-floor ready!)
  // -------------------------------------------------------------------------

  // Ascending Warm Oak Staircase with Turned Handrails (28x30)
  register('prop_inn_stairs_up', 28, 30, (p, sh) => {
    sh?.rect(3, 26, 22, 3, W.shadowCast);
    // Outer oak stringers & handrails
    p.rect(2, 2, 3, 26, '#5c3a24');
    p.vline(3, 2, 26, '#9e6a43');
    p.rect(23, 2, 3, 26, '#5c3a24');
    p.vline(24, 2, 26, '#9e6a43');
    // Rounded newel posts at top & bottom
    p.rect(2, 24, 3, 4, '#472c1c');
    p.px(3, 24, '#d49d63');
    p.rect(23, 24, 3, 4, '#472c1c');
    p.px(24, 24, '#d49d63');
    // Stepped warm honey-oak treads with crisp riser shadows (ascending north)
    for (let step = 0; step < 6; step++) {
      const sy = 4 + step * 4;
      const treadColor = step % 2 === 0 ? '#a87447' : '#9c693e';
      p.rect(5, sy, 18, 3, treadColor);
      p.hline(5, sy, 18, '#c7925e');
      p.hline(5, sy + 3, 18, '#4a2e1d');
      // Subtle burgundy stair runner strip down center
      p.rect(10, sy, 8, 3, '#8a2b38');
      p.vline(10, sy, 3, '#cfa048');
      p.vline(17, sy, 3, '#cfa048');
    }
  });

  // Descending Warm Oak Stairwell with Upper Balustrade (28x30)
  register('prop_inn_stairs_down', 28, 30, (p) => {
    // Dark stairwell pit frame
    p.rect(2, 2, 24, 26, '#291a16');
    // Top wooden balustrade rail
    p.rect(2, 2, 24, 4, '#6e472d');
    p.hline(2, 2, 24, '#b57e4c');
    p.rect(2, 2, 3, 26, '#5c3a24');
    p.vline(3, 2, 26, '#9e6a43');
    p.rect(23, 2, 3, 26, '#5c3a24');
    p.vline(24, 2, 26, '#9e6a43');
    // Descending treads getting progressively deeper in shadow
    const treadShades = ['#9c693e', '#875833', '#704728', '#59371f', '#422717'];
    for (let step = 0; step < 5; step++) {
      const sy = 7 + step * 4;
      p.rect(5, sy, 18, 3, treadShades[step]!);
      p.hline(5, sy + 3, 18, '#261a1e');
    }
  });
}
