import { INK_DARK } from '@/data/palettes';
import { SHADOW_CELLAR_PACK_ID } from '@/data/packs/shadowCellarShinobi/track';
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
 * Bakes the 3 crisp stepped-pixel stealth FX sprites for pack-shadow-cellar-shinobi:
 * - fx_smoke_cloud (32x32, 4 frames)
 * - fx_kunai (16x16, 4 frames)
 * - fx_stealth_eye (16x12, 3 frames)
 */
export function bakeShadowCellarFx(rootDir: string, force: boolean): BakeWriteResult[] {
  const results: BakeWriteResult[] = [];

  // 1. fx_smoke_cloud (32x32, 4 discrete stepped puff frames — zero alpha blur!)
  {
    const sheet = new SoftwareCanvas(32 * 4, 32);
    const frames: Array<Array<[number, number, number, string]>> = [
      // Frame 0: compact dense puff
      [
        [16, 16, 8, '#3f485c'],
        [13, 14, 6, '#6d7a94'],
        [19, 15, 5, '#59647d'],
        [15, 13, 4, '#c4d1e3'],
      ],
      // Frame 1: expanding stepped cloud
      [
        [16, 16, 11, '#363e52'],
        [11, 14, 7, '#64728c'],
        [21, 14, 7, '#5a6680'],
        [16, 19, 7, '#4c566e'],
        [14, 12, 5, '#cfdbed'],
        [20, 12, 4, '#b3c2d9'],
      ],
      // Frame 2: wide billow with curling ring
      [
        [10, 15, 7, '#465066'],
        [22, 15, 7, '#3f485e'],
        [16, 11, 7, '#7585a3'],
        [16, 21, 7, '#394154'],
        [13, 11, 4, '#d9e5f5'],
        [21, 19, 4, '#8d9cb8'],
      ],
      // Frame 3: dissipating stepped wisps
      [
        [9, 12, 4, '#5a6680'],
        [23, 13, 4, '#4e5970'],
        [12, 22, 4, '#4e5970'],
        [21, 21, 3, '#6d7a94'],
        [16, 9, 3, '#a8b7cf'],
      ],
    ];

    frames.forEach((puffs, fIdx) => {
      const cell = new SoftwareCanvas(32, 32);
      for (const [cx, cy, r, col] of puffs) {
        cell.ellipse(cx, cy, r, Math.max(2, Math.round(r * 0.85)), col);
      }
      cell.outlineRegion(0, 0, 32, 32, INK_DARK);
      sheet.blitFrom(cell, 0, 0, 32, 32, fIdx * 32, 0);
    });

    const manifest: AssetManifest = {
      id: 'fx_smoke_cloud',
      packId: SHADOW_CELLAR_PACK_ID,
      category: 'fx',
      source: 'generated',
      sheet: 'sheets/fx_smoke_cloud.png',
      frameWidth: 32,
      frameHeight: 32,
      columns: 4,
      rows: 1,
      animations: {
        puff: { frames: [0, 1, 2, 3], fps: 6, loop: false },
      },
      anchors: makeFxAnchors(16, 16),
    };
    results.push(writeBakedAsset(rootDir, 'shadowCellarShinobi', manifest, sheet, force));
  }

  // 2. fx_kunai (16x16, 4 frames — pointing right for rotation, with crisp glint frames)
  {
    const sheet = new SoftwareCanvas(16 * 4, 16);
    for (let f = 0; f < 4; f++) {
      const cell = new SoftwareCanvas(16, 16);
      // Crimson wrapped ring pommel on left
      cell.rect(2, 7, 2, 2, '#c93842');
      cell.rect(4, 7, 2, 2, '#474f63');
      // Tapered night-steel leaf blade pointing right
      cell.rect(6, 6, 4, 4, '#6d7a94');
      cell.hline(6, 6, 5, '#dce8f7');
      cell.rect(10, 7, 3, 2, '#b8c9e0');
      cell.px(13, 7, '#ffffff');
      // Glint shimmer on alternating frames
      if (f === 1 || f === 3) {
        cell.px(9 + (f === 3 ? 2 : 0), 5, '#fff5cc');
        cell.px(9 + (f === 3 ? 2 : 0), 10, '#fff5cc');
      }
      cell.outlineRegion(0, 0, 16, 16, INK_DARK);
      sheet.blitFrom(cell, 0, 0, 16, 16, f * 16, 0);
    }

    const manifest: AssetManifest = {
      id: 'fx_kunai',
      packId: SHADOW_CELLAR_PACK_ID,
      category: 'fx',
      source: 'generated',
      sheet: 'sheets/fx_kunai.png',
      frameWidth: 16,
      frameHeight: 16,
      columns: 4,
      rows: 1,
      animations: {
        spin: { frames: [0, 1, 2, 3], fps: 14, loop: true },
      },
      anchors: makeFxAnchors(8, 8),
    };
    results.push(writeBakedAsset(rootDir, 'shadowCellarShinobi', manifest, sheet, force));
  }

  // 3. fx_stealth_eye (16x12, 3 frames: 0=hidden violet closed, 1=dim amber half-open, 2=spotted crimson)
  {
    const sheet = new SoftwareCanvas(16 * 3, 12);

    // Frame 0: Hidden in shadow (closed violet crescent)
    {
      const c = new SoftwareCanvas(16, 12);
      c.rect(2, 6, 12, 2, '#a875ff');
      c.rect(4, 8, 8, 1, '#6f47b8');
      c.rect(5, 4, 6, 1, '#513485');
      c.outlineRegion(0, 0, 16, 12, INK_DARK);
      sheet.blitFrom(c, 0, 0, 16, 12, 0, 0);
    }

    // Frame 1: Crouched in light (half-open warm amber eye)
    {
      const c = new SoftwareCanvas(16, 12);
      c.rect(3, 4, 10, 4, '#f5b853');
      c.rect(5, 5, 6, 2, '#fff0c4');
      c.rect(7, 5, 2, 2, '#261a1e');
      c.outlineRegion(0, 0, 16, 12, INK_DARK);
      sheet.blitFrom(c, 0, 0, 16, 12, 16, 0);
    }

    // Frame 2: Spotted alert (wide crimson eye)
    {
      const c = new SoftwareCanvas(16, 12);
      c.rect(4, 2, 8, 8, '#ff5e66');
      c.rect(2, 4, 12, 4, '#ff5e66');
      c.rect(5, 4, 6, 4, '#fff5e6');
      c.rect(7, 4, 2, 4, '#261218');
      c.outlineRegion(0, 0, 16, 12, INK_DARK);
      sheet.blitFrom(c, 0, 0, 16, 12, 32, 0);
    }

    const manifest: AssetManifest = {
      id: 'fx_stealth_eye',
      packId: SHADOW_CELLAR_PACK_ID,
      category: 'fx',
      source: 'generated',
      sheet: 'sheets/fx_stealth_eye.png',
      frameWidth: 16,
      frameHeight: 12,
      columns: 3,
      rows: 1,
      animations: {
        hidden: { frames: [0], fps: 1, loop: false },
        lit: { frames: [1], fps: 1, loop: false },
        spotted: { frames: [2], fps: 1, loop: false },
      },
      anchors: makeFxAnchors(8, 6),
    };
    results.push(writeBakedAsset(rootDir, 'shadowCellarShinobi', manifest, sheet, force));
  }

  return results;
}
