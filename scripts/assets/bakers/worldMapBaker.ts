import { WORLD_MAP_PACK_ID } from '@/systems/worldMap/types';
import type { AssetManifest } from '@/systems/assets/types';
import { SoftwareCanvas, writeBakedAsset, type BakeWriteResult } from '../lib/softwareCanvas';

const MAP_W = 320;
const MAP_H = 180;

const INK = '#4a3728';
const INK_DEEP = '#332319';
const INK_SOFT = '#6e5640';

function hash(x: number, y: number, seed = 17): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

/** Smooth organic coastline x(y) dividing Aurelia mainland (west) from Aurelian Sea (east) */
function coastXAt(y: number): number {
  const base =
    236 +
    Math.sin(y * 0.045) * 11 +
    Math.cos(y * 0.11 + 1.1) * 6 +
    Math.sin(y * 0.27) * 2.2;
  // Saltwood Headland bluff jutting out around y=56..90
  const headland = Math.exp(-Math.pow((y - 74) / 20, 2)) * 12;
  // Sheltered Saltwood Bay cove curving inward around y=104..132
  const cove = Math.exp(-Math.pow((y - 116) / 18, 2)) * -18;
  // Southern cape curving gently east
  const southCape = Math.exp(-Math.pow((y - 156) / 20, 2)) * 14;
  return Math.round(base + headland + cove + southCape);
}

function isIslandLand(x: number, y: number): boolean {
  // Two small coastal skerries out in Saltwood Bay
  const d1 = Math.pow((x - 270) / 9, 2) + Math.pow((y - 50) / 4.5, 2);
  const d2 = Math.pow((x - 254) / 6, 2) + Math.pow((y - 144) / 3.5, 2);
  return d1 <= 1.0 || d2 <= 1.0;
}

function paintParchmentAndSea(c: SoftwareCanvas): Uint8Array {
  const isSea = new Uint8Array(MAP_W * MAP_H);

  // 1. Classify mainland vs sea + paint aged dithered parchment base
  for (let y = 0; y < MAP_H; y++) {
    const cx = coastXAt(y);
    for (let x = 0; x < MAP_W; x++) {
      const sea = x > cx && !isIslandLand(x, y);
      isSea[y * MAP_W + x] = sea ? 1 : 0;

      // Smooth multi-frequency organic aged parchment clouds (no boxy grid blocks!)
      const bayer = ((x & 1) * 2 + (y & 1)) * 0.25;
      const edgeDist = Math.min(x, y, MAP_W - 1 - x, MAP_H - 1 - y);
      const stain =
        Math.sin(x * 0.027 + y * 0.015 + 0.6) * 0.42 +
        Math.cos(x * 0.019 - y * 0.033 + 1.4) * 0.34 +
        Math.sin((x + y) * 0.055) * 0.14 +
        (hash(x, y, 31) - 0.5) * 0.12;

      if (!sea) {
        let tone = '#e2cca2';
        if (edgeDist < 10 + bayer * 3) {
          tone = edgeDist < 6 ? '#bc9865' : '#cca976';
        } else if (stain + bayer * 0.22 < -0.22) {
          tone = '#d6bc8c';
        } else if (stain + bayer * 0.22 < -0.52) {
          tone = '#caa976';
        } else if (stain + bayer * 0.18 > 0.38) {
          tone = '#ebd8b2';
        }
        c.px(x, y, tone);
      }
    }
  }

  // 2. Compute Manhattan/Euclidean shore distance for crisp stepped coastal ripple contour bands
  const maxCheck = 14;
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      if (!isSea[y * MAP_W + x]) continue;
      let minDist = maxCheck + 1;
      for (let dy = -maxCheck; dy <= maxCheck; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= MAP_H) continue;
        for (let dx = -maxCheck; dx <= maxCheck; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= MAP_W) continue;
          if (!isSea[ny * MAP_W + nx]) {
            const d = Math.hypot(dx, dy);
            if (d < minDist) minDist = d;
          }
        }
      }

      const bayer = (x + y) % 2 === 0;
      let col = '#648d98';
      if (minDist <= 1.2) {
        col = INK; // Crisp inked shoreline
      } else if (minDist <= 2.6) {
        col = '#bfd4d4'; // Pale foam shore fringe
      } else if (minDist <= 5.5) {
        col = minDist > 4.6 ? '#6f96a0' : '#93b7be'; // Contour band 1 + 1px ripple line
      } else if (minDist <= 10.0) {
        col = minDist > 9.1 ? '#5b838f' : '#7ea5ae'; // Contour band 2 + 1px ripple line
      } else if (minDist <= 12.2 && bayer) {
        col = '#729aa4'; // Subtle dithered transition into open bay
      }

      // Vignette sea corners softly toward aged parchment edge
      const edgeDist = Math.min(x, y, MAP_W - 1 - x, MAP_H - 1 - y);
      if (edgeDist < 8 && minDist > 2) {
        col = '#52747f';
      }
      c.px(x, y, col);
    }
  }

  // 3. Delicate horizontal pixel wave ticks out in the open sea
  for (let y = 16; y < MAP_H - 16; y += 7) {
    for (let x = 232; x < MAP_W - 16; x += 15) {
      const ox = Math.floor(hash(x, y, 89) * 7);
      const wx = x + ox;
      if (wx >= MAP_W - 12 || !isSea[y * MAP_W + wx]) continue;
      if (!isSea[y * MAP_W + wx - 4] || !isSea[y * MAP_W + wx + 4]) continue;
      c.hline(wx, y, 4, '#8db2ba');
      c.hline(wx + 1, y + 1, 2, '#547883');
    }
  }

  return isSea;
}

/** Shaded pixel mountain peak with lit warm-ochre left slope and cross-hatched sepia right shadow */
function drawMountainPeak(
  c: SoftwareCanvas,
  peakX: number,
  peakY: number,
  halfW: number,
  height: number,
  hasSnowCap = false,
): void {
  const baseY = peakY + height;
  for (let row = 0; row <= height; row++) {
    const t = row / height;
    const y = peakY + row;
    const leftSpan = Math.round(halfW * t);
    const rightSpan = Math.round(halfW * t * 1.08);
    // Subtle jagged center spine drifting slightly right as it descends
    const ridgeX = peakX + Math.round(Math.sin(row * 0.45) * 1.2 + t * 2);

    for (let x = peakX - leftSpan; x <= peakX + rightSpan; x++) {
      const isLeftEdge = x === peakX - leftSpan;
      const isRightEdge = x === peakX + rightSpan;
      if (isLeftEdge || isRightEdge) {
        c.px(x, y, row < 2 ? INK_DEEP : INK);
        continue;
      }
      if (x < ridgeX) {
        if (hasSnowCap && row < Math.max(3, Math.floor(height * 0.28))) {
          c.px(x, y, x === ridgeX - 1 ? '#f5ebd4' : '#e6d6b5');
        } else {
          c.px(x, y, x === ridgeX - 1 ? '#e8d4ab' : (x + y) % 3 === 0 ? '#cfa973' : '#d9ba88');
        }
      } else if (x === ridgeX) {
        c.px(x, y, INK);
      } else {
        // Right shadow slope with crisp diagonal cross-hatch ink shading
        const hatch = (x + y) % 3 === 0 || (row % 4 === 0 && x - ridgeX < rightSpan * 0.7);
        c.px(x, y, hatch ? '#6e523a' : '#967653');
      }
    }
  }
  // Subtle base ground shadow ticks
  for (let x = peakX - halfW + 2; x <= peakX + halfW - 2; x += 3) {
    c.px(x, baseY + 1, '#b89868');
  }
}

/** Tiny shaded cartographer pine/oak cluster */
function drawTinyTree(c: SoftwareCanvas, tx: number, ty: number, pine: boolean): void {
  if (pine) {
    c.px(tx, ty - 4, '#3a4d32');
    c.hline(tx - 1, ty - 3, 3, '#4f6641');
    c.px(tx + 1, ty - 3, '#33442c');
    c.hline(tx - 2, ty - 2, 5, '#597349');
    c.hline(tx, ty - 2, 3, '#384a2f');
    c.hline(tx - 2, ty - 1, 5, '#3b4e32');
    c.px(tx, ty, INK);
  } else {
    c.hline(tx - 1, ty - 4, 3, '#677d4d');
    c.hline(tx - 2, ty - 3, 5, '#586e43');
    c.hline(tx, ty - 3, 3, '#3f5233');
    c.hline(tx - 1, ty - 2, 3, '#3a4a2e');
    c.px(tx, ty - 1, INK);
    c.px(tx, ty, INK);
  }
}

/** Winding pixel river from northern Amberpine foothills past Old Mill Woods & Alderbrook to Saltwood Bay */
function drawAureliaRiver(c: SoftwareCanvas, isSea: Uint8Array): void {
  const waypoints: Array<[number, number]> = [
    [104, 29],
    [101, 40],
    [94, 52],
    [99, 68],
    [107, 84],
    [106, 102],
    [118, 113],
    [142, 115],
    [168, 109],
    [194, 112],
    [224, 112],
  ];

  for (let i = 0; i < waypoints.length - 1; i++) {
    const [x0, y0] = waypoints[i]!;
    const [x1, y1] = waypoints[i + 1]!;
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const gx = Math.round(x0 + (x1 - x0) * t);
      const gy = Math.round(y0 + (y1 - y0) * t);
      if (gx < 8 || gx >= MAP_W - 8 || gy < 8 || gy >= MAP_H - 8) continue;
      if (isSea[gy * MAP_W + gx]) break;
      const half = i >= 7 ? 2 : 1;
      c.rect(gx - half, gy - 1, half * 2 + 1, 3, '#547480');
      c.rect(gx - Math.max(0, half - 1), gy, half * 2, 1, '#7ea5b0');
      if (s % 4 === 0) c.px(gx, gy, '#a6c7ce');
    }
  }
}

/** Miniature sketched pixel landmarks inked directly onto the parchment */
function drawLandmarks(c: SoftwareCanvas): void {
  // 1. Old Mill Woods: tiny stone ruin arch & watermill wheel near (96, 45)
  c.rect(89, 41, 6, 5, '#b89f7c');
  c.rect(89, 40, 6, 1, INK);
  c.vline(89, 40, 6, INK);
  c.vline(94, 40, 6, INK);
  c.rect(91, 43, 2, 3, '#4a3728'); // arch doorway
  // Little mill wheel beside brook
  c.rect(96, 42, 3, 4, '#6e4e35');
  c.px(97, 43, '#b89362');

  // 2. Alderbrook: tiny village cottages + watchtower spire + brook bridge near (90, 101)
  // Watchtower
  c.rect(84, 91, 4, 8, '#cbb796');
  c.rect(83, 90, 6, 2, '#5a6378');
  c.hline(84, 89, 4, INK);
  c.px(86, 93, INK);
  // Cottage 1 (terracotta roof)
  c.rect(90, 96, 6, 4, '#e6d6b8');
  c.hline(89, 95, 8, '#ab523c');
  c.hline(90, 94, 6, '#c4684c');
  c.hline(90, 100, 6, INK);
  c.px(92, 98, INK);
  // Cottage 2
  c.rect(81, 100, 5, 4, '#e0cca9');
  c.hline(80, 99, 7, '#9e4b37');
  c.hline(81, 98, 5, '#bc6045');
  c.px(83, 102, INK);
  // Stone bridge crossing the river east of Alderbrook
  c.rect(104, 100, 5, 3, '#b89f7c');
  c.hline(104, 100, 5, INK);
  c.hline(104, 102, 5, INK);

  // 3. Saltwood Coast: sandstone cliff bluffs + whitewashed lighthouse beacon + harbor pier right on the headland!
  // Layered sandstone cliff face hugging the headland coast
  for (let cx = 216; cx <= 238; cx += 4) {
    c.rect(cx, 76, 3, 5, '#c29e6c');
    c.vline(cx + 2, 76, 5, '#7a5c3c');
    c.hline(cx, 75, 3, INK_SOFT);
  }
  // Whitewashed Saltwood Beacon lighthouse overlooking the sea
  c.rect(235, 62, 4, 12, '#f2e8d2');
  c.vline(238, 62, 12, '#bfa988');
  c.rect(234, 60, 6, 2, '#ab523c');
  c.hline(235, 59, 4, INK);
  c.px(236, 61, '#ffe082'); // lantern room glint
  c.hline(234, 74, 6, INK);
  // Harbor houses & pier jutting east over the bay water!
  c.rect(225, 69, 6, 4, '#e8dac0');
  c.hline(224, 68, 8, '#b5563d');
  c.rect(218, 70, 5, 4, '#e0cca9');
  c.hline(217, 69, 7, '#a14b36');
  c.rect(240, 72, 12, 2, '#6e4e35'); // timber pier jutting over water
  c.hline(240, 71, 12, '#9c7450');

  // 4. Saltwood Quay Alley: dark under-dock pier & warehouse roofs right on the southern cove shoreline
  c.rect(214, 117, 6, 4, '#7a7068');
  c.hline(213, 116, 8, '#465163');
  c.rect(220, 119, 10, 2, '#5c4230'); // quay dock jutting into Saltwood Cove
  c.hline(220, 118, 10, '#85644b');
}

/** Tiny classic cartographer sailing ship silhouette in the Aurelian Sea */
function drawSailingShip(c: SoftwareCanvas, sx: number, sy: number): void {
  // Hull
  c.hline(sx - 4, sy + 2, 9, INK_DEEP);
  c.hline(sx - 3, sy + 3, 7, '#6b4d35');
  c.hline(sx - 5, sy + 4, 11, '#9abdc4'); // gentle wake highlight
  // Mast
  c.vline(sx, sy - 6, 8, INK_DEEP);
  // Billowing square sail
  c.rect(sx - 3, sy - 4, 6, 5, '#f2e6cc');
  c.vline(sx + 2, sy - 4, 5, '#cbb48c');
  c.hline(sx - 3, sy - 5, 6, INK);
  c.hline(sx - 3, sy + 1, 6, INK_SOFT);
  // Tiny pennant at masthead
  c.hline(sx + 1, sy - 6, 3, '#ab4b3a');
}

const FONT_3X5: Record<string, string[]> = {
  A: ['010', '101', '111', '101', '101'],
  B: ['110', '101', '110', '101', '110'],
  E: ['111', '100', '110', '100', '111'],
  I: ['111', '010', '010', '010', '111'],
  L: ['100', '100', '100', '100', '111'],
  M: ['1001', '1111', '1001', '1001', '1001'],
  N: ['1001', '1101', '1011', '1001', '1001'],
  P: ['110', '101', '110', '100', '100'],
  R: ['110', '101', '110', '101', '101'],
  S: ['011', '100', '010', '001', '110'],
  U: ['101', '101', '101', '101', '111'],
  W: ['101', '101', '101', '111', '101'],
  ' ': ['000', '000', '000', '000', '000'],
};

function drawPixelLabel(c: SoftwareCanvas, text: string, x: number, y: number, color: string): void {
  let cursor = x;
  for (const ch of text.toUpperCase()) {
    const glyph = FONT_3X5[ch];
    if (glyph) {
      for (let gy = 0; gy < glyph.length; gy++) {
        const row = glyph[gy]!;
        for (let gx = 0; gx < row.length; gx++) {
          if (row[gx] === '1') c.px(cursor + gx, y + gy, color);
        }
      }
      cursor += (glyph[0]?.length ?? 3) + 1;
    } else {
      cursor += 3;
    }
  }
}

/** Crisp 8-point pixel compass rose with N / E / S / W in the SE sea corner */
function drawCompassRose(c: SoftwareCanvas, cx: number, cy: number): void {
  // Subtle outer cartographer compass ring
  for (let a = 0; a < 36; a++) {
    const rad = (Math.PI * 2 * a) / 36;
    c.px(Math.round(cx + Math.cos(rad) * 11), Math.round(cy + Math.sin(rad) * 11), '#4a646e');
  }
  // Diagonal secondary points (NE/NW/SE/SW)
  for (let d = 2; d <= 7; d++) {
    c.px(cx + d, cy - d, d % 2 === 0 ? '#d8c091' : INK);
    c.px(cx - d, cy - d, d % 2 === 0 ? INK : '#d8c091');
    c.px(cx + d, cy + d, d % 2 === 0 ? INK : '#d8c091');
    c.px(cx - d, cy + d, d % 2 === 0 ? '#d8c091' : INK);
  }
  // Cardinal main star needles (N/S/E/W)
  for (let d = 1; d <= 10; d++) {
    const half = d <= 3 ? 2 : d <= 6 ? 1 : 0;
    // North needle (left lit gold, right dark sepia)
    c.hline(cx - half, cy - d, half + 1, '#f0dca8');
    c.hline(cx + 1, cy - d, half, INK_DEEP);
    // South needle
    c.hline(cx - half, cy + d, half + 1, INK_DEEP);
    c.hline(cx + 1, cy + d, half, '#d8c091');
    // East needle
    c.vline(cx + d, cy - half, half + 1, '#f0dca8');
    c.vline(cx + d, cy + 1, half, INK_DEEP);
    // West needle
    c.vline(cx - d, cy - half, half + 1, INK_DEEP);
    c.vline(cx - d, cy + 1, half, '#d8c091');
  }
  // Center jewel pin
  c.rect(cx - 1, cy - 1, 3, 3, INK_DEEP);
  c.px(cx, cy, '#f5de9a');

  // N / E / S / W crisp 3x5 pixel letters
  drawPixelLabel(c, 'N', cx - 1, cy - 17, INK_DEEP);
  drawPixelLabel(c, 'S', cx - 1, cy + 13, INK_DEEP);
  drawPixelLabel(c, 'W', cx - 17, cy - 2, INK_DEEP);
  drawPixelLabel(c, 'E', cx + 14, cy - 2, INK_DEEP);
}

function drawCartographerBorder(c: SoftwareCanvas): void {
  // Outer thick sepia frame
  c.hline(3, 3, MAP_W - 6, INK_DEEP);
  c.hline(3, MAP_H - 4, MAP_W - 6, INK_DEEP);
  c.vline(3, 3, MAP_H - 6, INK_DEEP);
  c.vline(MAP_W - 4, 3, MAP_H - 6, INK_DEEP);

  // Inner fine double-ink border
  c.hline(6, 6, MAP_W - 12, INK_SOFT);
  c.hline(6, MAP_H - 7, MAP_W - 12, INK_SOFT);
  c.vline(6, 6, MAP_H - 12, INK_SOFT);
  c.vline(MAP_W - 7, 6, MAP_H - 12, INK_SOFT);

  // Corner cartographer squares
  const corners: Array<[number, number]> = [
    [4, 4],
    [MAP_W - 8, 4],
    [4, MAP_H - 8],
    [MAP_W - 8, MAP_H - 8],
  ];
  for (const [x, y] of corners) {
    c.rect(x, y, 4, 4, INK_DEEP);
    c.rect(x + 1, y + 1, 2, 2, '#d9bd88');
  }
}

/**
 * Bakes the 320x180 pixel-art parchment World Map of Aurelia into
 * `public/assets/packs/worldMapSignposts/maps/aurelia_parchment.png`.
 * Manifest supports `"source": "external"` so custom map art can be dropped in cleanly.
 */
export function bakeWorldMapParchment(rootDir: string, force: boolean): BakeWriteResult[] {
  const c = new SoftwareCanvas(MAP_W, MAP_H);
  const isSea = paintParchmentAndSea(c);

  // Northern highland range (Amberpine Ridge in the distance)
  const northPeaks: Array<[number, number, number, number, boolean]> = [
    [30, 18, 18, 16, false],
    [52, 14, 21, 20, true],
    [74, 17, 17, 16, false],
    [118, 15, 22, 19, true],
    [142, 12, 24, 22, true],
    [168, 15, 20, 18, true],
    [192, 18, 17, 15, false],
    [214, 22, 14, 12, false],
    // Secondary foreground foothills
    [42, 24, 14, 12, false],
    [66, 25, 13, 11, false],
    [132, 24, 16, 13, false],
    [158, 25, 15, 12, false],
    [182, 27, 13, 10, false],
  ];
  for (const [px, py, hw, h, snow] of northPeaks) {
    drawMountainPeak(c, px, py, hw, h, snow);
  }

  // Rolling western hills framing Alderbrook Valley
  const westHills: Array<[number, number, number, number]> = [
    [22, 66, 14, 11],
    [34, 74, 15, 11],
    [20, 118, 15, 12],
    [36, 130, 16, 11],
    [24, 148, 18, 13],
    [52, 150, 15, 10],
  ];
  for (const [px, py, hw, h] of westHills) {
    drawMountainPeak(c, px, py, hw, h, false);
  }

  // Winding river from northern foothills past Alderbrook to Saltwood Bay
  drawAureliaRiver(c, isSea);

  // Soft sage-parchment woodland wash underneath forest groves before painting overlapping tree crowns
  const groveWashedAreas: Array<[number, number, number, number]> = [
    [76, 48, 16, 8],
    [114, 47, 16, 8],
    [57, 102, 12, 14],
    [134, 88, 14, 7],
    [180, 68, 16, 8],
    [164, 141, 20, 7],
  ];
  for (const [gx, gy, rx, ry] of groveWashedAreas) {
    c.ellipse(gx, gy, rx, ry, 'rgba(116, 134, 88, 0.24)');
  }

  // Dense overlapping clusters of tiny pixel trees (Old Mill Woods, western groves, coastal cypresses)
  const treeClusters: Array<[number, number, boolean]> = [
    // Old Mill Woods tight forest surrounding (96, 45)
    [65, 48, true], [70, 44, true], [74, 47, true], [78, 42, true], [82, 46, true],
    [69, 51, true], [75, 53, true], [81, 52, false], [86, 56, false],
    [104, 43, true], [108, 46, true], [112, 42, true], [116, 46, true], [121, 44, true],
    [106, 51, false], [111, 52, true], [117, 51, true], [124, 49, true], [101, 58, true],
    // Alderbrook valley groves
    [51, 94, false], [56, 92, false], [60, 96, false], [53, 100, true], [58, 103, false],
    [51, 108, true], [57, 111, false], [62, 107, false], [55, 116, false],
    [72, 121, false], [77, 124, false], [83, 122, false], [90, 126, false],
    [122, 87, false], [128, 90, false], [133, 86, false], [139, 89, true], [145, 86, false],
    // Coastal cypress & olive ridge approaching Saltwood
    [166, 67, true], [171, 64, true], [176, 68, true], [181, 64, true], [186, 67, true], [191, 64, true],
    [173, 73, false], [179, 75, false], [187, 73, true],
    // Southern woodland edge
    [146, 140, false], [152, 143, true], [158, 139, false], [164, 142, false],
    [170, 139, true], [176, 143, false], [182, 140, true],
  ];
  for (const [tx, ty, pine] of treeClusters) {
    drawTinyTree(c, tx, ty, pine);
  }

  // Sketched miniature landmarks
  drawLandmarks(c);

  // Tiny sailing vessel in Saltwood Bay + compass rose in SE sea corner
  drawSailingShip(c, 282, 82);
  drawCompassRose(c, 286, 146);

  // Subtle cartographer ink sea & northern ridge labels
  drawPixelLabel(c, 'AURELIAN', 250, 105, '#3f5d68');
  drawPixelLabel(c, 'SEA', 262, 112, '#3f5d68');
  drawPixelLabel(c, 'AMBERPINE', 142, 41, '#75583d');

  // Crisp double-ink outer border
  drawCartographerBorder(c);

  const manifest: AssetManifest = {
    id: 'aurelia_parchment',
    packId: WORLD_MAP_PACK_ID,
    category: 'ui_map',
    source: 'generated',
    sheet: 'maps/aurelia_parchment.png',
    frameWidth: MAP_W,
    frameHeight: MAP_H,
    columns: 1,
    rows: 1,
    animations: {
      static: { frames: [0], fps: 1, loop: false },
    },
  };

  return [writeBakedAsset(rootDir, 'worldMapSignposts', manifest, c, force)];
}
