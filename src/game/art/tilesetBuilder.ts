import Phaser from 'phaser';
import { INK_DARK, WORLD_PALETTE } from '@/data/palettes';
import type { BuildingDef, GroundTileType } from '@/types/game';
import { hash2D, PixelCanvas } from './pixelCanvas';

export const TILE_SIZE = 16;

/**
 * Generates hand-crafted, organic 16x16 pixel tiles with seeded variants
 * so grass, cobbles, water, and plaza stone feel rich and lived-in.
 */
export function buildWorldTileTextures(scene: Phaser.Scene): void {
  const types: GroundTileType[] = [
    'grass',
    'cobble',
    'dirt',
    'water',
    'bridge',
    'flowers',
    'tall_grass',
    'stone_plaza',
  ];

  for (const type of types) {
    const variants = type === 'water' ? 3 : 4;
    for (let v = 0; v < variants; v++) {
      const key = `tile_${type}_${v}`;
      if (scene.textures.exists(key)) continue;
      const p = new PixelCanvas(TILE_SIZE, TILE_SIZE);
      paintGroundTile(p, type, v);
      const tex = scene.textures.addCanvas(key, p.canvas);
      tex?.setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
  }
}

function paintGroundTile(p: PixelCanvas, type: GroundTileType, v: number): void {
  const W = WORLD_PALETTE;

  if (type === 'grass' || type === 'flowers' || type === 'tall_grass') {
    p.rect(0, 0, 16, 16, W.grassMid);
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const r = hash2D(x, y, 100 + v * 31);
        if (r < 0.14) p.px(x, y, W.grassDark);
        else if (r > 0.84) p.px(x, y, W.grassLight);
      }
    }
    // Hand-placed grass blade tufts
    const tuftX = 2 + ((v * 5) % 10);
    const tuftY = 3 + ((v * 7) % 9);
    p.px(tuftX, tuftY, W.grassDark);
    p.px(tuftX + 1, tuftY - 1, W.grassSun);
    p.px(tuftX + 2, tuftY, W.grassLight);

    if (type === 'flowers') {
      const petalColors = ['#f5e169', '#f28c7d', '#fff8e8', '#99c4f5'];
      for (let i = 0; i < 3; i++) {
        const fx = 2 + Math.floor(hash2D(i, v, 501) * 11);
        const fy = 2 + Math.floor(hash2D(v, i, 709) * 11);
        const c = petalColors[(v + i) % petalColors.length]!;
        p.px(fx, fy + 1, W.grassDark);
        p.px(fx, fy, c);
        p.px(fx + 1, fy, '#fff7d6');
      }
    }

    if (type === 'tall_grass') {
      // Richer layered wild grass blades (rustles when the player walks through!)
      for (let i = 0; i < 5; i++) {
        const bx = 2 + i * 3 + (v % 2);
        const by = 4 + ((i * 5 + v * 3) % 8);
        p.vline(bx, by, 4, W.grassDark);
        p.vline(bx + 1, by - 1, 4, W.grassLight);
        p.px(bx + 1, by - 1, W.grassSun);
      }
    }
    return;
  }

  if (type === 'dirt') {
    p.rect(0, 0, 16, 16, W.dirtMid);
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const r = hash2D(x, y, 220 + v * 17);
        if (r < 0.16) p.px(x, y, W.dirtDark);
        else if (r > 0.85) p.px(x, y, W.dirtLight);
      }
    }
    // Tiny sunlit pebbles
    const px1 = 3 + ((v * 4) % 9);
    const py1 = 5 + ((v * 3) % 8);
    p.rect(px1, py1, 2, 1, W.dirtLight);
    p.px(px1, py1 + 1, W.dirtDark);
    return;
  }

  if (type === 'cobble') {
    // Warm sunlit village cobblestones inspired by the tavern floor!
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
      const body = r < 0.3 ? W.cobbleDark : r > 0.72 ? W.cobbleLight : W.cobbleMid;
      p.rect(sx, sy, sw, sh, body);
      p.hline(sx, sy, sw, W.cobbleLight);
      p.hline(sx, sy + sh - 1, sw, W.cobbleDark);
    });
    // Occasional mossy crack
    if (v === 2) {
      p.px(7, 5, W.grassMid);
      p.px(8, 5, W.grassDark);
    }
    return;
  }

  if (type === 'stone_plaza') {
    p.rect(0, 0, 16, 16, W.cobbleMortar);
    p.rect(1, 1, 14, 14, W.plazaMid);
    p.hline(1, 1, 14, W.plazaLight);
    p.vline(1, 1, 14, W.plazaLight);
    p.hline(1, 14, 14, W.plazaDark);
    p.vline(14, 1, 14, W.plazaDark);
    if (v === 1) {
      p.px(5, 6, W.plazaDark);
      p.px(6, 7, W.plazaDark);
    } else if (v === 3) {
      p.px(11, 12, W.grassMid);
    }
    return;
  }

  if (type === 'water') {
    p.rect(0, 0, 16, 16, W.waterMid);
    // Depth banding + animated shimmer crest per frame v (0..2)
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const r = hash2D(x, y, 800);
        if (r < 0.14) p.px(x, y, W.waterDeep);
      }
    }
    const shift = v * 4;
    p.hline((2 + shift) % 13, 3, 4, W.waterLight);
    p.px((3 + shift) % 13, 3, W.waterFoam);
    p.hline((8 + shift) % 12, 9, 5, W.waterLight);
    p.px((10 + shift) % 12, 9, W.waterFoam);
    p.hline((4 + shift) % 13, 13, 3, W.waterDeep);
    return;
  }

  if (type === 'bridge') {
    p.rect(0, 0, 16, 16, W.woodDark);
    for (let y = 1; y < 15; y += 3) {
      p.rect(0, y, 16, 2, W.woodMid);
      p.hline(0, y, 16, W.woodLight);
      p.px(2, y + 1, W.woodDark);
      p.px(13, y + 1, W.woodDark);
    }
    // Side rail posts
    p.hline(0, 0, 16, W.woodTrim);
    p.hline(0, 15, 16, W.woodDark);
  }
}

/**
 * Generates a richly detailed timber-and-stone village building sprite
 * (walls, stone foundations, flower boxes, glowing shuttered windows, pitched shingled roof, chimney).
 */
export function ensureBuildingTexture(scene: Phaser.Scene, b: BuildingDef): string {
  const key = `bldg_${b.id}`;
  if (scene.textures.exists(key)) return key;

  const w = b.tileW * TILE_SIZE;
  const h = b.tileH * TILE_SIZE;
  const p = new PixelCanvas(w, h);
  const W = WORLD_PALETTE;
  const roof = W.roofs[b.roofTone];

  const roofH = Math.floor(h * 0.48);
  const wallY = roofH;
  const wallH = h - roofH - 4;

  // Ground drop shadow under building
  p.rect(3, h - 5, w - 4, 5, 'rgba(24, 15, 18, 0.34)');

  // 1. Stone foundation & timber-framed plaster walls
  p.rect(3, wallY, w - 6, wallH, W.plasterMid);
  p.rect(3, wallY, w - 6, 4, W.plasterShade); // shadow under eaves
  // Lower stone foundation
  const foundY = wallY + wallH - 11;
  p.rect(3, foundY, w - 6, 11, W.stoneWallMid);
  for (let x = 4; x < w - 5; x += 6) {
    p.rect(x, foundY + 1, 5, 4, W.stoneWallLight);
    p.rect(x + 2, foundY + 6, 5, 4, W.stoneWallDark);
  }
  p.hline(3, foundY, w - 6, W.stoneWallDark);

  // Heavy oak corner timbers & crossbeams
  p.rect(3, wallY, 3, wallH, W.woodMid);
  p.vline(3, wallY, wallH, W.woodDark);
  p.rect(w - 6, wallY, 3, wallH, W.woodMid);
  p.vline(w - 4, wallY, wallH, W.woodDark);
  p.rect(3, foundY - 2, w - 6, 2, W.woodMid);

  // Center door (arched timber with iron hinges & warm threshold)
  const doorW = 14;
  const doorH = 18;
  const doorX = Math.floor(w / 2 - doorW / 2);
  const doorY = wallY + wallH - doorH;
  p.rect(doorX - 1, doorY - 1, doorW + 2, doorH + 1, W.stoneWallDark);
  p.rect(doorX, doorY, doorW, doorH, W.woodMid);
  p.hline(doorX + 2, doorY - 1, doorW - 4, W.stoneWallLight);
  for (let dx = doorX + 3; dx < doorX + doorW - 1; dx += 3) {
    p.vline(dx, doorY + 1, doorH - 1, W.woodDark);
  }
  // Iron strap hinges & brass handle
  p.hline(doorX + 1, doorY + 4, 4, '#3a404f');
  p.hline(doorX + 1, doorY + 12, 4, '#3a404f');
  p.rect(doorX + doorW - 4, doorY + 9, 2, 2, '#f2ca5c');
  // Cobble doorstep
  p.rect(doorX - 2, doorY + doorH, doorW + 4, 3, W.plazaLight);

  // Warm glowing shuttered windows + flower boxes!
  const drawWindow = (wx: number, wy: number) => {
    // Shutters
    p.rect(wx - 3, wy, 3, 11, roof.dark);
    p.rect(wx + 10, wy, 3, 11, roof.dark);
    // Frame
    p.rect(wx, wy, 10, 11, W.woodDark);
    // Warm sunlit/candlelit glass panes
    p.rect(wx + 1, wy + 1, 8, 9, '#f2b857');
    p.rect(wx + 2, wy + 2, 6, 6, '#ffe58f');
    p.px(wx + 2, wy + 2, '#fffbe0');
    // Mullions
    p.vline(wx + 5, wy + 1, 9, W.woodDark);
    p.hline(wx + 1, wy + 5, 8, W.woodDark);
    // Wooden flower box + blooms
    p.rect(wx - 1, wy + 11, 12, 3, W.woodMid);
    p.hline(wx - 1, wy + 11, 12, W.grassMid);
    p.px(wx + 1, wy + 10, '#f2726f');
    p.px(wx + 4, wy + 10, '#ffe36e');
    p.px(wx + 8, wy + 10, '#f2726f');
  };

  if (w >= 64) {
    drawWindow(10, wallY + 7);
    drawWindow(w - 20, wallY + 7);
  }

  // Special details by building kind
  if (b.kind === 'tavern') {
    // Hanging painted inn sign (copper kettle!)
    p.rect(doorX + doorW + 5, wallY + 3, 12, 2, '#3a404f');
    p.rect(doorX + doorW + 6, wallY + 5, 10, 9, W.woodMid);
    p.rect(doorX + doorW + 7, wallY + 6, 8, 7, '#f0d6a8');
    p.rect(doorX + doorW + 9, wallY + 8, 4, 3, '#c96b38');
    p.px(doorX + doorW + 10, wallY + 7, '#ffe082');
  } else if (b.kind === 'tower') {
    // Weathered stone tower battlement look (Sir Haldor's locked watchtower)
    p.rect(3, wallY, w - 6, wallH, W.stoneWallMid);
    for (let ry = wallY + 2; ry < wallY + wallH - 3; ry += 5) {
      for (let rx = 5 + ((ry % 2) * 3); rx < w - 9; rx += 8) {
        p.rect(rx, ry, 6, 4, W.stoneWallLight);
        p.hline(rx, ry + 3, 6, W.stoneWallDark);
      }
    }
    // Re-draw heavy iron-bound tower door
    p.rect(doorX - 1, doorY - 1, doorW + 2, doorH + 1, '#2d313d');
    p.rect(doorX, doorY, doorW, doorH, '#4f3b31');
    p.hline(doorX + 1, doorY + 5, doorW - 2, '#5a6375');
    p.hline(doorX + 1, doorY + 12, doorW - 2, '#5a6375');
    // Watch seal wax ribbon across door!
    p.hline(doorX + 2, doorY + 8, doorW - 4, '#b8323e');
    p.rect(doorX + 6, doorY + 7, 3, 3, '#e34f5b');
  } else if (b.kind === 'smithy') {
    // Open forge canopy & hanging horseshoe sign
    p.rect(doorX + doorW + 4, wallY + 4, 10, 8, '#383d4a');
    p.rect(doorX + doorW + 6, wallY + 6, 6, 4, '#f29a44');
  } else if (b.kind === 'cottage_forsale') {
    // Charming slightly ivy-draped modest cottage
    for (let i = 0; i < 6; i++) {
      p.rect(4 + i * 2, wallY + 2 + i * 3, 3, 3, W.grassDark);
      p.px(5 + i * 2, wallY + 2 + i * 3, W.grassLight);
    }
  }

  // 2. Pitched Shingled Roof with overhang & ridge cap
  for (let ry = 0; ry < roofH + 2; ry++) {
    const progress = ry / (roofH + 1);
    const inset = Math.floor((1 - progress) * 8);
    const rx = Math.max(0, inset);
    const rw = w - rx * 2;
    p.hline(rx, ry, rw, roof.mid);
    // Shingle courses
    if (ry % 4 === 0) {
      p.hline(rx, ry, rw, roof.dark);
    } else if (ry % 4 === 1) {
      for (let sx = rx + ((ry % 8) === 1 ? 0 : 3); sx < rx + rw - 2; sx += 6) {
        p.hline(sx, ry, 4, roof.light);
      }
    }
  }
  // Roof ridge beam & eaves trim
  p.rect(7, 0, w - 14, 3, roof.light);
  p.hline(7, 0, w - 14, roof.outline);
  p.hline(0, roofH + 1, w, roof.outline);
  p.hline(1, roofH, w - 2, roof.dark);

  // 3. Stone Chimney (smoke emitter hooks onto this position in WorldScene!)
  if (b.chimney) {
    const cx = w - 18;
    p.rect(cx, 1, 9, 14, W.stoneWallMid);
    p.rect(cx + 1, 2, 3, 12, W.stoneWallLight);
    p.rect(cx - 1, 0, 11, 3, W.stoneWallDark);
    p.hline(cx, 0, 9, W.stoneWallLight);
  }

  // Crisp outer ink outline around entire building silhouette
  p.outlineRegion(0, 0, w, h - 4, INK_DARK);

  const tex = scene.textures.addCanvas(key, p.canvas);
  tex?.setFilter(Phaser.Textures.FilterMode.NEAREST);
  return key;
}
