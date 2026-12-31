import { INK_DARK } from '@/data/palettes';
import { REGION2_SALTWOOD_PACK_ID } from '@/data/packs/region2SaltwoodCoast/track';
import type { AssetManifest, DirectionAnchor } from '@/systems/assets/types';
import type { Direction } from '@/types/game';
import { SoftwareCanvas, writeBakedAsset, type BakeWriteResult } from '../lib/softwareCanvas';

function makeFxAnchors(cx: number, cy: number): Record<Direction, DirectionAnchor> {
  const base: DirectionAnchor = {
    handPivot: { x: cx, y: cy },
    headPivot: { x: cx, y: cy },
    backSheathPivot: { x: cx, y: cy },
    smearOffset: { x: 0, y: 0 },
    vfxTierAnchor: { x: cx, y: cy },
    zOrder: 3,
  };
  return { down: base, left: base, right: base, up: base };
}

/**
 * Bakes the 2 stepped-pixel Arcane FX sheets for Pass B of `pack-region2-saltwood-coast`:
 * - fx_rune_lance (24x16, 4 frames)
 * - fx_aegis_ward (32x32, 4 frames)
 */
export function bakeSaltwoodCoastFx(rootDir: string, force: boolean): BakeWriteResult[] {
  const results: BakeWriteResult[] = [];

  // 1. fx_rune_lance (24x16, 4 frames — pointing right for rotation, stepped pixel energy spear)
  {
    const sheet = new SoftwareCanvas(24 * 4, 16);
    for (let f = 0; f < 4; f++) {
      const cell = new SoftwareCanvas(24, 16);
      const pulse = f % 2 === 0;
      const tailShift = f === 1 ? 1 : f === 3 ? -1 : 0;

      // Trailing stepped energy wisps on left
      cell.rect(1, 7 + tailShift, 3, 2, '#2d7a94');
      cell.rect(3, 6, 4, 4, '#3ea3bf');
      if (pulse) {
        cell.px(2, 5, '#8ae8ff');
        cell.px(5, 11, '#8ae8ff');
      } else {
        cell.px(4, 4, '#8ae8ff');
        cell.px(2, 10, '#8ae8ff');
      }

      // Copper-ringed shaft core
      cell.rect(6, 6, 2, 4, '#d99848');
      cell.rect(8, 6, 10, 4, '#45b8d4');
      cell.rect(8, 7, 12, 2, '#dffbff');

      // Crisp diamond spearhead on right
      cell.rect(16, 5, 3, 6, '#63d7f2');
      cell.rect(19, 6, 2, 4, '#b8f3ff');
      cell.rect(21, 7, 2, 2, '#ffffff');
      cell.px(17, 7, '#ffffff');
      cell.px(18, 8, '#ffffff');

      cell.outlineRegion(0, 0, 24, 16, INK_DARK);
      sheet.blitFrom(cell, 0, 0, 24, 16, f * 24, 0);
    }

    const manifest: AssetManifest = {
      id: 'fx_rune_lance',
      packId: REGION2_SALTWOOD_PACK_ID,
      category: 'fx',
      source: 'generated',
      sheet: 'sheets/fx_rune_lance.png',
      frameWidth: 24,
      frameHeight: 16,
      columns: 4,
      rows: 1,
      animations: {
        fly: { frames: [0, 1, 2, 3], fps: 12, loop: true },
      },
      anchors: makeFxAnchors(12, 8),
    };
    results.push(writeBakedAsset(rootDir, 'region2SaltwoodCoast', manifest, sheet, force));
  }

  // 2. fx_aegis_ward (32x32, 4 frames — stepped pixel turquoise hex sigil shimmer, zero smooth blur!)
  {
    const sheet = new SoftwareCanvas(32 * 4, 32);
    for (let f = 0; f < 4; f++) {
      const cell = new SoftwareCanvas(32, 32);
      const outer = f % 2 === 0 ? '#45b8d4' : '#63d7f2';
      const bright = '#dffbff';
      const gold = '#f0c567';

      // Crisp stepped hex contour centered at (16, 16)
      // Top & bottom horizontal bars
      cell.rect(10, 4, 12, 2, outer);
      cell.rect(10, 26, 12, 2, outer);
      // Upper-left & upper-right diagonals
      cell.rect(7, 6, 3, 2, outer);
      cell.rect(5, 8, 2, 3, outer);
      cell.rect(22, 6, 3, 2, outer);
      cell.rect(25, 8, 2, 3, outer);
      // Left & right vertical pillars
      cell.rect(4, 11, 2, 10, outer);
      cell.rect(26, 11, 2, 10, outer);
      // Lower-left & lower-right diagonals
      cell.rect(5, 21, 2, 3, outer);
      cell.rect(7, 24, 3, 2, outer);
      cell.rect(25, 21, 2, 3, outer);
      cell.rect(22, 24, 3, 2, outer);

      // Inner bright vertex glints rotating across the 4 frames
      const vertices: Array<[number, number]> = [
        [15, 4],
        [25, 10],
        [25, 21],
        [15, 26],
        [5, 21],
        [5, 10],
      ];
      const v1 = vertices[f % vertices.length]!;
      const v2 = vertices[(f + 3) % vertices.length]!;
      cell.rect(v1[0], v1[1], 2, 2, bright);
      cell.rect(v2[0], v2[1], 2, 2, gold);

      // Subtle inner pixel rune ticks (leaving center open so hero sprite reads cleanly)
      cell.px(11, 8, bright);
      cell.px(20, 8, bright);
      cell.px(11, 23, bright);
      cell.px(20, 23, bright);

      sheet.blitFrom(cell, 0, 0, 32, 32, f * 32, 0);
    }

    const manifest: AssetManifest = {
      id: 'fx_aegis_ward',
      packId: REGION2_SALTWOOD_PACK_ID,
      category: 'fx',
      source: 'generated',
      sheet: 'sheets/fx_aegis_ward.png',
      frameWidth: 32,
      frameHeight: 32,
      columns: 4,
      rows: 1,
      animations: {
        pulse: { frames: [0, 1, 2, 3], fps: 7, loop: true },
      },
      anchors: makeFxAnchors(16, 16),
    };
    results.push(writeBakedAsset(rootDir, 'region2SaltwoodCoast', manifest, sheet, force));
  }

  return results;
}
