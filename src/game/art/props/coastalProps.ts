import { INK_DARK, WORLD_PALETTE } from '@/data/palettes';
import type { PixelCanvas } from '@/game/art/pixelCanvas';

type RegisterPropFn = (
  key: string,
  w: number,
  h: number,
  draw: (p: PixelCanvas, sh?: PixelCanvas) => void,
) => void;

/**
 * Hand-crafted Region II coastal props & gull wildlife sprites.
 * Keeps propBuilder.ts clean by isolating sunlit coastal architecture & landmarks.
 */
export function registerCoastalProps(register: RegisterPropFn): void {
  const W = WORLD_PALETTE;

  // 1. Saltwood Beacon Lighthouse (44x64 — salt-white stone tower, terracotta cupola, amber lantern)
  register('prop_lighthouse_beacon', 44, 64, (p, sh) => {
    sh?.ellipse(22, 58, 17, 5, W.shadowCast);
    // Limestone plinth base
    p.rect(9, 48, 26, 12, '#b8a890');
    p.hline(9, 48, 26, '#d9cbb2');
    p.vline(9, 48, 12, '#d9cbb2');
    p.vline(34, 48, 12, '#7d6f5e');
    // Doorway inset
    p.rect(18, 51, 8, 9, '#4a3122');
    p.hline(18, 51, 8, '#261a1e');
    p.px(24, 55, '#d9a441');
    // Tapered salt-white lighthouse shaft
    p.rect(12, 22, 20, 26, '#efe5d1');
    p.vline(12, 22, 26, '#faf4e6');
    p.rect(27, 22, 5, 26, '#cbbba1');
    // Terracotta coastal stripe band
    p.rect(12, 33, 20, 4, '#ab513a');
    p.rect(27, 33, 5, 4, '#78362e');
    // Slit windows
    p.rect(20, 26, 4, 4, '#394561');
    p.rect(20, 40, 4, 4, '#394561');
    // Gallery deck balcony
    p.rect(8, 18, 28, 4, '#8c7e6e');
    p.hline(8, 18, 28, '#c7b8a6');
    p.hline(8, 21, 28, INK_DARK);
    // Glowing brass-and-glass lantern room
    p.rect(14, 9, 16, 9, '#261a1e');
    p.rect(16, 10, 12, 7, '#ffcf66');
    p.rect(18, 11, 8, 5, '#fff3b8');
    p.vline(21, 10, 7, '#4a3728');
    p.vline(23, 10, 7, '#4a3728');
    // Terracotta dome cupola + brass finial
    p.rect(12, 6, 20, 3, '#ab513a');
    p.rect(15, 3, 14, 3, '#d67851');
    p.rect(19, 1, 6, 2, '#d9a441');
  });

  // 2. Brass Spyglass Overlook Plinth (20x26)
  register('prop_spyglass_plinth', 20, 26, (p, sh) => {
    sh?.ellipse(10, 23, 7, 3, W.shadowCast);
    // Sandstone pedestal column
    p.rect(5, 13, 10, 11, '#cbb58f');
    p.vline(5, 13, 11, '#e6d5b3');
    p.vline(14, 13, 11, '#8f7b5d');
    p.rect(4, 11, 12, 3, '#dfd0b0');
    p.hline(4, 23, 12, '#7d6a4f');
    // Brass yoke & angled spyglass tube pointing east/northeast
    p.rect(9, 8, 2, 4, '#a6762c');
    p.rect(5, 5, 11, 3, '#d9a441');
    p.hline(5, 5, 11, '#ffe48f');
    p.hline(5, 7, 11, '#7a521d');
    p.rect(15, 4, 3, 5, '#4fc3de'); // glass lens glint
    p.px(16, 5, '#e8fcff');
  });

  // 3. Moored Harbor Fishing Skiff (34x20)
  register('prop_boat_skiff', 34, 20, (p, sh) => {
    sh?.ellipse(17, 16, 15, 3, 'rgba(18, 48, 62, 0.42)');
    // Timber hull curving at bow & stern
    p.rect(5, 7, 24, 9, '#754b32');
    p.rect(3, 9, 28, 5, '#754b32');
    p.hline(4, 8, 26, '#a6724b');
    p.hline(5, 15, 24, '#4d3023');
    // Inner plank deck & cross-thwart benches
    p.rect(7, 9, 20, 4, '#4f3322');
    p.rect(11, 9, 3, 5, '#9c6947');
    p.rect(20, 9, 3, 5, '#9c6947');
    // Rolled teal fishing net & coiled hemp rope
    p.rect(23, 9, 4, 3, '#3b7d8c');
    p.px(24, 9, '#6bc0cf');
    p.rect(7, 10, 3, 2, '#d4b47c');
    // Painted coastal trim stripe
    p.hline(5, 13, 24, '#c75a40');
  });

  // 4. Vault II Sea-Cave Archway (52x38 — limestone cliff mouth, tide-dark recess, six-ring crest)
  register('prop_sea_cave_arch', 52, 38, (p, sh) => {
    sh?.ellipse(26, 34, 22, 4, W.shadowCast);
    // Layered coastal limestone arch frame
    p.rect(4, 4, 44, 10, '#bfa782');
    p.hline(4, 4, 44, '#e0cca5');
    p.rect(4, 14, 11, 21, '#a68e6b');
    p.vline(5, 14, 20, '#d6c19b');
    p.rect(37, 14, 11, 21, '#a68e6b');
    p.vline(46, 14, 20, '#786248');
    // Dark echoing sea-cave interior opening
    p.rect(15, 12, 22, 23, '#10212b');
    p.rect(17, 14, 18, 19, '#193545');
    // Subtle cyan tidal water shimmer along cave sill
    p.hline(17, 32, 18, '#389eb5');
    p.hline(20, 31, 10, '#85dce3');
    // Barnacle / sea-moss clusters & weathered bronze Vault II crest
    p.rect(22, 6, 8, 6, '#9c7838');
    p.rect(24, 7, 4, 4, '#54c2d9');
    p.px(25, 8, '#dffaff');
    p.rect(6, 29, 6, 4, '#366b6b');
    p.rect(40, 28, 6, 5, '#366b6b');
  });

  // 5. Drifting Coastal Gull sprites (14x10, 2 wing-flap frames)
  register('wildlife_gull_0', 14, 10, (p) => {
    // Wings swept up
    p.hline(1, 2, 3, '#cbd8e0');
    p.hline(10, 2, 3, '#cbd8e0');
    p.rect(3, 3, 3, 2, '#f5f8fa');
    p.rect(8, 3, 3, 2, '#f5f8fa');
    p.rect(5, 4, 4, 2, '#ffffff');
    p.px(9, 5, '#e8a838'); // beak
    p.px(1, 2, '#4a5a68');
    p.px(12, 2, '#4a5a68');
  });
  register('wildlife_gull_1', 14, 10, (p) => {
    // Wings gliding wide
    p.hline(1, 5, 4, '#dce6ed');
    p.hline(9, 5, 4, '#dce6ed');
    p.rect(4, 4, 6, 2, '#ffffff');
    p.px(10, 5, '#e8a838');
    p.px(1, 5, '#4a5a68');
    p.px(12, 5, '#4a5a68');
  });
}
