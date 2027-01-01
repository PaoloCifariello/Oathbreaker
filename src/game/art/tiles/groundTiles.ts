import { WORLD_PALETTE } from '@/data/palettes';
import { hash2D, type PixelCanvas } from '@/game/art/pixelCanvas';
import type { GroundTileType } from '@/types/game';
import { paintSunlitCoastalTile } from './coastalTiles';

function paintMeadowTile(p: PixelCanvas, type: 'grass' | 'flowers' | 'tall_grass', v: number): void {
  const W = WORLD_PALETTE;
  // Calm velvety meadow base with soft organic 3x2 brushstroke patches (no static speckle)
  p.rect(0, 0, 16, 16, W.grassMid);
  const patchX = (v * 5 + 2) % 11;
  const patchY = (v * 7 + 1) % 11;
  p.rect(patchX, patchY, 4, 2, W.grassLight);
  p.rect(patchX + 1, patchY + 1, 3, 2, W.grassLight);
  const shadeX = (v * 9 + 7) % 11;
  const shadeY = (v * 3 + 9) % 12;
  p.rect(shadeX, shadeY, 4, 2, W.grassDark);

  if (v === 0 || v === 2) {
    const tx = 3 + v * 3;
    const ty = 5 + v * 2;
    p.px(tx, ty + 1, W.grassDark);
    p.px(tx + 1, ty, W.grassSun);
    p.px(tx + 2, ty + 1, W.grassLight);
  } else if (v === 3) {
    p.px(10, 10, W.grassDark);
    p.px(10, 9, W.grassLight);
    p.px(11, 10, W.grassSun);
  }

  if (type === 'flowers') {
    const petalColors = ['#f5e076', '#f29580', '#fff7e0', '#b8d4f2'];
    for (let i = 0; i < 2; i++) {
      const fx = 3 + Math.floor(hash2D(i, v, 501) * 9);
      const fy = 3 + Math.floor(hash2D(v, i, 709) * 9);
      const c = petalColors[(v + i) % petalColors.length]!;
      p.px(fx, fy + 1, W.grassDark);
      p.px(fx + 1, fy + 1, W.grassDark);
      p.px(fx, fy, c);
      p.px(fx + 1, fy, '#fffbe6');
    }
  }

  if (type === 'tall_grass') {
    const clumps: Array<[number, number]> = [
      [2, 5],
      [8, 3],
      [12, 8],
      [4, 11],
    ];
    clumps.forEach(([bx, by], i) => {
      const oy = (i + v) % 2;
      p.vline(bx, by + oy, 4, W.grassDark);
      p.vline(bx + 1, by - 1 + oy, 4, W.grassLight);
      p.px(bx + 1, by - 1 + oy, W.grassSun);
      p.vline(bx + 2, by + oy, 3, W.grassDark);
    });
  }
}

function paintPathOrWaterTile(
  p: PixelCanvas,
  type: 'dirt' | 'cobble' | 'stone_plaza' | 'water' | 'bridge',
  v: number,
): void {
  const W = WORLD_PALETTE;

  if (type === 'dirt') {
    p.rect(0, 0, 16, 16, W.dirtMid);
    const sx = (v * 5 + 1) % 10;
    const sy = (v * 3 + 2) % 11;
    p.rect(sx, sy, 5, 2, W.dirtLight);
    p.rect((sx + 6) % 11, (sy + 7) % 12, 4, 2, W.dirtDark);
    if (v === 1 || v === 3) {
      const px1 = 4 + ((v * 3) % 8);
      const py1 = 6 + ((v * 5) % 6);
      p.rect(px1, py1, 2, 1, W.dirtSun);
      p.px(px1 + 1, py1 + 1, W.dirtDark);
    }
    return;
  }

  if (type === 'cobble') {
    p.rect(0, 0, 16, 16, W.cobbleMortar);
    const stones: Array<[number, number, number, number]> = [
      [1, 1, 6, 4],
      [8, 1, 7, 4],
      [0, 6, 4, 4],
      [5, 6, 6, 4],
      [12, 6, 4, 4],
      [1, 11, 7, 4],
      [9, 11, 6, 4],
    ];
    stones.forEach(([sx, sy, sw, sh], idx) => {
      const r = hash2D(idx, v, 333);
      const body = r < 0.25 ? W.cobbleDark : r > 0.78 ? W.cobbleLight : W.cobbleMid;
      p.rect(sx, sy, sw, sh, body);
      p.hline(sx, sy, Math.max(1, sw - 1), W.cobbleLight);
      if (r > 0.7) p.px(sx, sy, W.cobbleSun);
      p.hline(sx, sy + sh - 1, sw, W.cobbleDark);
    });
    if (v === 2) {
      p.px(7, 5, W.grassMid);
    }
    return;
  }

  if (type === 'stone_plaza') {
    p.rect(0, 0, 16, 16, W.plazaMortar);
    p.rect(1, 1, 14, 14, W.plazaMid);
    p.hline(1, 1, 13, W.plazaLight);
    p.vline(1, 1, 13, W.plazaLight);
    p.px(1, 1, W.plazaSun);
    p.hline(2, 14, 13, W.plazaDark);
    p.vline(14, 2, 13, W.plazaDark);
    if (v === 1) {
      p.rect(5, 6, 2, 1, W.plazaDark);
    } else if (v === 3) {
      p.px(12, 13, W.grassMid);
      p.px(13, 13, W.grassDark);
    }
    return;
  }

  if (type === 'water') {
    p.rect(0, 0, 16, 16, W.waterMid);
    p.hline(0, 0, 16, W.waterDeep);
    p.hline(0, 1, 16, W.waterDeep);
    p.hline(0, 7, 16, W.waterDeep);
    const shift = v * 5;
    p.hline((2 + shift) % 12, 4, 4, W.waterLight);
    p.px((3 + shift) % 12, 4, W.waterSun);
    p.hline((8 + shift) % 11, 10, 5, W.waterLight);
    p.px((10 + shift) % 11, 10, W.waterFoam);
    p.hline((4 + shift) % 12, 14, 3, W.waterLight);
    return;
  }

  // Bridge base plank tile (railings, posts, abutments & water shadow are layered by autotiler!)
  p.rect(0, 0, 16, 16, W.woodDark);
  for (let x = 1; x < 16; x += 4) {
    p.rect(x, 0, 3, 16, W.woodMid);
    p.vline(x, 0, 16, W.woodLight);
    p.px(x + 1, 2, W.woodDark);
    p.px(x + 1, 13, W.woodDark);
  }
}

function paintInteriorTile(
  p: PixelCanvas,
  type: 'wood_floor' | 'stone_floor' | 'rug' | 'int_wall',
  v: number,
): void {
  if (type === 'wood_floor') {
    // Soft, cohesive staggered honey-oak planks (low-contrast grooves so props & rugs pop)
    p.rect(0, 0, 16, 16, '#825737');
    for (let y = 0; y < 16; y += 4) {
      const plankTone = (y / 4 + v) % 2 === 0 ? '#8c603e' : '#805535';
      p.rect(0, y, 16, 3, plankTone);
      p.hline(0, y, 16, '#966945');
      p.hline(0, y + 3, 16, '#6e472c');
      // Subtle organic woodgrain flecks
      const grainX = (y * 5 + v * 3 + 2) % 12;
      p.hline(grainX, y + 1, 3, '#794f31');
      // Staggered vertical plank butt-joint + tiny pegged nail
      const seamX = ((y / 4) * 7 + v * 5 + 3) % 14 + 1;
      p.vline(seamX, y, 3, '#69432a');
      if ((y / 4 + v) % 2 === 0 && seamX < 14) {
        p.px(seamX + 1, y + 1, '#5e3b24');
      }
    }
    return;
  }

  if (type === 'stone_floor') {
    p.rect(0, 0, 16, 16, '#52494d');
    p.rect(1, 1, 14, 14, v % 2 === 0 ? '#756b6e' : '#6b6266');
    p.hline(1, 1, 13, '#8c8182');
    p.vline(1, 1, 13, '#8c8182');
    p.hline(2, 14, 13, '#574e52');
    if (v === 2) p.rect(6, 7, 3, 1, '#574e52');
    return;
  }

  if (type === 'rug') {
    // Seamless woven burgundy wool center (borders & gold trim auto-tiled in tilesetBuilder!)
    p.rect(0, 0, 16, 16, '#872c39');
    for (let y = 0; y < 16; y += 2) {
      for (let x = (y / 2 + v) % 2; x < 16; x += 4) {
        p.px(x, y, '#943442');
        if (x + 2 < 16) p.px(x + 2, y + 1, '#782430');
      }
    }
    return;
  }

  // Clean warm-walnut cutaway wall top-cap base (3/4 elevations auto-tiled in tilesetBuilder!)
  p.rect(0, 0, 16, 16, '#291d1b');
  if (v === 1) p.hline(3, 5, 5, '#332421');
  if (v === 2) p.hline(7, 10, 4, '#332421');
}

function paintCoastalTile(
  p: PixelCanvas,
  type: 'wet_cobble' | 'dock_plank' | 'catwalk_wood' | 'deep_sea_water',
  v: number,
): void {
  if (type === 'wet_cobble') {
    p.rect(0, 0, 16, 16, '#1c242e');
    const stones: Array<[number, number, number, number]> = [
      [1, 1, 6, 4],
      [8, 1, 7, 4],
      [0, 6, 4, 4],
      [5, 6, 6, 4],
      [12, 6, 4, 4],
      [1, 11, 7, 4],
      [9, 11, 6, 4],
    ];
    stones.forEach(([sx, sy, sw, sh], idx) => {
      const r = hash2D(idx, v, 613);
      const body = r < 0.28 ? '#273140' : r > 0.74 ? '#3a4a5c' : '#303d4d';
      p.rect(sx, sy, sw, sh, body);
      p.hline(sx, sy, Math.max(1, sw - 1), '#45576b');
      p.hline(sx, sy + sh - 1, sw, '#202936');
    });
    if (v === 0 || v === 2) {
      p.rect(6 + v, 7, 3, 1, '#5d8e9e');
      p.px(7 + v, 7, '#9ad0db');
    }
    return;
  }

  if (type === 'dock_plank') {
    p.rect(0, 0, 16, 16, '#261f1e');
    for (let y = 0; y < 16; y += 4) {
      const shade = (y / 4 + v) % 2 === 0 ? '#57473e' : '#4a3b34';
      p.rect(0, y, 16, 3, shade);
      p.hline(0, y, 16, '#6e5c50');
      p.hline(0, y + 3, 16, '#241c1a');
      const seamX = (v * 5 + y * 2) % 13 + 1;
      p.vline(seamX, y, 3, '#332824');
      p.px(seamX + 1, y + 1, '#7e8a9c');
    }
    return;
  }

  if (type === 'catwalk_wood') {
    p.rect(0, 0, 16, 16, '#2b1c17');
    for (let x = 0; x < 16; x += 4) {
      const body = (x / 4 + v) % 2 === 0 ? '#6e4a33' : '#5e3d29';
      p.rect(x, 1, 3, 14, body);
      p.vline(x, 1, 14, '#875c40');
    }
    p.hline(0, 0, 16, '#3d281c');
    p.hline(0, 15, 16, '#261812');
    if (v === 1 || v === 3) {
      p.px(2, 3, '#8b97ab');
      p.px(13, 12, '#8b97ab');
    }
    return;
  }

  // Dark harbor tide water with stepped moonlit teal ripples (3 animated frames)
  p.rect(0, 0, 16, 16, '#132b38');
  const shift = v * 5;
  for (let row = 0; row < 3; row++) {
    const ry = 2 + row * 5;
    const rx = (shift + row * 6) % 12;
    p.rect(rx, ry, 5, 2, '#1d4052');
    p.hline(rx + 1, ry, 3, '#2d5c70');
    if ((row + v) % 2 === 0) {
      p.hline(rx + 1, ry, 2, '#6ca6b8');
    }
  }
  if (v === 1) {
    p.px(11, 11, '#9ad0db');
  }
}

/**
 * Paints a single deterministic 16x16 pixel terrain tile variant.
 * Future biome tiles (e.g., Region II sunlit coastal sandstone/cliff/turquoise sea)
 * plug cleanly into dedicated painters under `src/game/art/tiles/`.
 */
export function paintGroundTile(p: PixelCanvas, type: GroundTileType, v: number): void {
  if (type === 'grass' || type === 'flowers' || type === 'tall_grass') {
    paintMeadowTile(p, type, v);
    return;
  }
  if (
    type === 'dirt' ||
    type === 'cobble' ||
    type === 'stone_plaza' ||
    type === 'water' ||
    type === 'bridge'
  ) {
    paintPathOrWaterTile(p, type, v);
    return;
  }
  if (type === 'wood_floor' || type === 'stone_floor' || type === 'rug' || type === 'int_wall') {
    paintInteriorTile(p, type, v);
    return;
  }
  if (
    type === 'sandstone_road' ||
    type === 'coastal_sand' ||
    type === 'cliff_rock' ||
    type === 'turquoise_sea'
  ) {
    paintSunlitCoastalTile(p, type, v);
    return;
  }
  paintCoastalTile(p, type, v);
}
