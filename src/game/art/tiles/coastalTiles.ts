import { hash2D, type PixelCanvas } from '@/game/art/pixelCanvas';

export type SunlitCoastalTileType =
  | 'sandstone_road'
  | 'coastal_sand'
  | 'cliff_rock'
  | 'turquoise_sea';

/**
 * Sunlit Mediterranean / Adriatic coastal terrain tiles for Region II (Saltwood Coast).
 * Low-noise warm sandstone, pale cove sand, stepped limestone cliffs, and 3-frame turquoise sea.
 */
export function paintSunlitCoastalTile(
  p: PixelCanvas,
  type: SunlitCoastalTileType,
  v: number,
): void {
  if (type === 'sandstone_road') {
    // Sun-bleached warm limestone/sandstone flagstones with low-contrast mortar
    p.rect(0, 0, 16, 16, '#a69172');
    const slabs: Array<[number, number, number, number]> = [
      [1, 1, 7, 5],
      [9, 1, 6, 5],
      [0, 7, 5, 4],
      [6, 7, 6, 4],
      [13, 7, 3, 4],
      [1, 12, 8, 3],
      [10, 12, 5, 3],
    ];
    slabs.forEach(([sx, sy, sw, sh], idx) => {
      const r = hash2D(idx, v, 421);
      const body = r < 0.25 ? '#c7b089' : r > 0.76 ? '#e5d3ae' : '#d6c198';
      p.rect(sx, sy, sw, sh, body);
      p.hline(sx, sy, Math.max(1, sw - 1), '#efe0be');
      p.hline(sx, sy + sh - 1, sw, '#b39c76');
    });
    if (v === 2) {
      p.px(8, 6, '#879e65'); // tiny coastal thyme tuft
    }
    return;
  }

  if (type === 'coastal_sand') {
    // Warm sun-baked cove sand with calm stepped wind ripples
    p.rect(0, 0, 16, 16, '#e0cb9e');
    const rx = (v * 5 + 1) % 9;
    const ry = (v * 3 + 2) % 10;
    p.rect(rx, ry, 6, 2, '#ebd9b2');
    p.rect((rx + 7) % 10, (ry + 6) % 12, 5, 2, '#ccb485');
    if (v === 0 || v === 3) {
      p.px(4 + v * 2, 11, '#b89f72');
      p.px(5 + v * 2, 11, '#f5ebd1'); // tiny pale shell speck
    }
    return;
  }

  if (type === 'cliff_rock') {
    // Layered cream-terracotta coastal limestone bluff face (solid drop-off barrier)
    p.rect(0, 0, 16, 16, '#6e5842');
    p.rect(0, 0, 16, 5, '#c9af87');
    p.hline(0, 0, 16, '#e0ca9f');
    p.hline(0, 4, 16, '#8f7556');
    // Middle striated limestone face
    p.rect(0, 5, 16, 6, '#a68b67');
    p.vline(3 + (v * 4) % 9, 5, 6, '#7a6147');
    p.vline(10 + (v * 3) % 5, 5, 6, '#8c7253');
    p.hline(0, 10, 16, '#6e563f');
    // Deep shaded lower ledge
    p.rect(0, 11, 16, 5, '#7a6249');
    p.hline(2 + v * 2, 12, 6, '#967c5c');
    p.hline(0, 15, 16, '#4f3d2e');
    return;
  }

  // Sunlit 3-frame animated turquoise coastal sea with stepped white sun glints
  p.rect(0, 0, 16, 16, '#237f96');
  const shift = v * 5;
  for (let row = 0; row < 3; row++) {
    const ry = 2 + row * 5;
    const rx = (shift + row * 6) % 12;
    p.rect(rx, ry, 5, 2, '#349db3');
    p.hline(rx + 1, ry, 3, '#5ec4cf');
    if ((row + v) % 2 === 0) {
      p.hline(rx + 1, ry, 2, '#dff7f5');
    }
  }
  if (v === 2) {
    p.px(4, 12, '#eefaf7');
  }
}
