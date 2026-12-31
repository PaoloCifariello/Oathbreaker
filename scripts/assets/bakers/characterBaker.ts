import { ANCESTRY_BY_ID } from '@/data/ancestries';
import {
  CLOAK_RAMPS,
  EYE_COLORS,
  HAIR_RAMPS,
  INK_DARK,
  LEATHER_RAMP,
  OUTFIT_RAMPS,
  RUNE_GLOW_COLORS,
  STEEL_RAMPS,
} from '@/data/palettes';
import { ALDERBROOK_ENEMIES } from '@/data/packs/alderbrook/enemies';
import { ALDERBROOK_NPCS } from '@/data/packs/alderbrook/npcs';
import { VAULT1_ENEMIES } from '@/data/packs/region1Vault1/enemies';
import { SALTWOOD_COAST_ENEMIES } from '@/data/packs/region2SaltwoodCoast/enemies';
import { SALTWOOD_COAST_NPCS } from '@/data/packs/region2SaltwoodCoast/npcs';
import { REGION2_SALTWOOD_PACK_ID } from '@/data/packs/region2SaltwoodCoast/track';
import { SHADOW_CELLAR_ENEMIES } from '@/data/packs/shadowCellarShinobi/enemies';
import { SHADOW_CELLAR_NPCS } from '@/data/packs/shadowCellarShinobi/npcs';
import { SHADOW_CELLAR_PACK_ID } from '@/data/packs/shadowCellarShinobi/track';
import { PALETTE_KEY_RAMPS } from '@/systems/assets/paletteKeys';
import type {
  AnimationDef,
  AssetManifest,
  DirectionAnchor,
  PaletteKeySlot,
} from '@/systems/assets/types';
import type {
  AccessoryId,
  BodyFrame,
  CharacterAppearance,
  CloakStyle,
  ColorRamp,
  Direction,
  EnemyDefinition,
  HairStyleId,
  OutfitStyle,
  WeaponVisualId,
} from '@/types/game';
import { SoftwareCanvas, writeBakedAsset, type BakeWriteResult } from '../lib/softwareCanvas';

export const CHAR_FRAME_W = 32;
export const CHAR_FRAME_H = 40;

const DIRECTIONS: Direction[] = ['down', 'left', 'right', 'up'];

const DEFAULT_CHAR_ANCHORS: Record<Direction, DirectionAnchor> = {
  down: {
    handPivot: { x: 23, y: 27 },
    headPivot: { x: 16, y: 15 },
    backSheathPivot: { x: 22, y: 18 },
    smearOffset: { x: 0, y: 14 },
    zOrder: 2,
    vfxTierAnchor: { x: 16, y: 26 },
  },
  left: {
    handPivot: { x: 10, y: 27 },
    headPivot: { x: 15, y: 15 },
    backSheathPivot: { x: 20, y: 18 },
    smearOffset: { x: -16, y: -2 },
    zOrder: 2,
    vfxTierAnchor: { x: 12, y: 24 },
  },
  right: {
    handPivot: { x: 22, y: 27 },
    headPivot: { x: 17, y: 15 },
    backSheathPivot: { x: 12, y: 18 },
    smearOffset: { x: 16, y: -2 },
    zOrder: 2,
    vfxTierAnchor: { x: 20, y: 24 },
  },
  up: {
    handPivot: { x: 23, y: 25 },
    headPivot: { x: 16, y: 15 },
    backSheathPivot: { x: 16, y: 23 },
    smearOffset: { x: 0, y: -16 },
    zOrder: -1,
    vfxTierAnchor: { x: 16, y: 16 },
  },
};

function buildStandard4ColAnims(): Record<string, AnimationDef> {
  const anims: Record<string, AnimationDef> = {};
  DIRECTIONS.forEach((dir, row) => {
    const base = row * 4;
    anims[`idle_${dir}`] = {
      frames: [base, base, base + 2],
      fps: 2,
      loop: true,
    };
    anims[`walk_${dir}`] = {
      frames: [base + 1, base, base + 3, base],
      fps: 8,
      loop: true,
    };
  });
  return anims;
}

function buildEnemy6ColAnims(): Record<string, AnimationDef> {
  const anims: Record<string, AnimationDef> = {};
  DIRECTIONS.forEach((dir, row) => {
    const base = row * 6;
    anims[`idle_${dir}`] = {
      frames: [base, base, base + 2],
      fps: 2,
      loop: true,
    };
    anims[`walk_${dir}`] = {
      frames: [base + 1, base, base + 3, base],
      fps: 8,
      loop: true,
    };
    anims[`windup_${dir}`] = {
      frames: [base + 4],
      fps: 6,
      loop: false,
    };
    anims[`attack_${dir}`] = {
      frames: [base + 4, base + 5, base],
      fps: 10,
      loop: false,
      hitFrame: 1,
    };
    anims[`hit_${dir}`] = {
      frames: [base + 5, base],
      fps: 10,
      loop: false,
    };
  });
  return anims;
}

function getSafeRamp(list: ColorRamp[], idx: number): ColorRamp {
  return list[Math.abs(idx) % list.length] ?? list[0]!;
}

// =============================================================================
// LAYER DRAWING PRIMITIVES (Extracted verbatim from characterCompositor.ts!)
// =============================================================================

function drawBodyAndOutfitFrame(
  p: SoftwareCanvas,
  dir: Direction,
  frameIdx: number,
  bodyFrame: BodyFrame,
  outfitStyle: OutfitStyle,
  hasPauldrons: boolean,
  skin: ColorRamp,
  hairShadow: string,
  outfit: ColorRamp,
  sash: { shadow: string; base: string; highlight: string },
  eye: { color: string; iris: string },
  steel: ColorRamp,
  ancestryId: CharacterAppearance['ancestry'] = 'human',
): void {
  const ancestry = ANCESTRY_BY_ID[ancestryId];
  const isWalkA = frameIdx === 1;
  const isIdleBreath = frameIdx === 2;
  const isWalkB = frameIdx === 3;
  const isWindup = frameIdx === 4;
  const isAttack = frameIdx === 5;
  const isWalking = isWalkA || isWalkB;

  const isFemale = bodyFrame === 'female';
  const bobY = isWalking ? -1 : isWindup ? 1 : isAttack ? -1 : 0;
  const headBreathY = isIdleBreath ? 1 : 0;
  const blink = isIdleBreath;

  const hy = 9 + bobY + headBreathY;
  const ty = 22 + bobY;

  // Tail (dragonkin / tiefling) behind body
  if (ancestry.hasTail) {
    const wag = isWalkA ? 1 : isWalkB ? -1 : isIdleBreath ? 1 : 0;
    if (dir === 'down' || dir === 'up') {
      const tx = dir === 'up' ? 16 + wag : 21 + wag;
      p.rect(tx, ty + 5, 3, 2, skin.shadow);
      p.rect(tx + 2, ty + 6, 3, 2, skin.base);
      p.px(tx + 4, ty + 5, skin.highlight);
    } else {
      const bx = dir === 'left' ? 20 : 8;
      const step = dir === 'left' ? 1 : -1;
      p.rect(bx, ty + 5, 3, 2, skin.shadow);
      p.rect(bx + step * 2, ty + 4 + wag, 3, 2, skin.base);
      p.px(bx + step * 4, ty + 3 + wag, skin.highlight);
    }
  }

  // Legs & fitted boots
  const leftFootY = 31 + (isWalkA ? -1 : isWalkB ? 1 : 0);
  const rightFootY = 31 + (isWalkB ? -1 : isWalkA ? 1 : 0);
  const bootShadow = '#2b1e1c';
  const bootBase = '#4a332e';
  const bootHi = '#6e4f45';

  if (dir === 'down' || dir === 'up') {
    const lLegX = isFemale ? 11 : 10;
    const rLegX = isFemale ? 17 : 18;
    const legW = 4;
    p.rect(lLegX, 29, legW, 3, '#29242b');
    p.rect(rLegX, 29, legW, 3, '#1f1b21');
    p.rect(lLegX, leftFootY, legW, 4, bootShadow);
    p.rect(lLegX, leftFootY, 3, 3, bootBase);
    p.hline(lLegX, leftFootY, legW, bootHi);
    p.hline(lLegX, leftFootY + 3, legW, INK_DARK);
    p.rect(rLegX, rightFootY, legW, 4, bootShadow);
    p.rect(rLegX, rightFootY, 3, 3, bootBase);
    p.hline(rLegX, rightFootY, legW, bootHi);
    p.hline(rLegX, rightFootY + 3, legW, INK_DARK);
  } else {
    const stride = isWalkA ? -2 : isWalkB ? 2 : isAttack ? 2 : isWindup ? -1 : 0;
    p.rect(13 - stride, 31, 4, 4, bootShadow);
    p.hline(13 - stride, 34, 4, INK_DARK);
    p.rect(15 + stride, 31, 4, 4, bootBase);
    p.hline(15 + stride, 31, 4, bootHi);
    p.hline(15 + stride, 34, 4, INK_DARK);
  }

  // Torso (Male broad vs Female tapered waist + flared skirt hem)
  if (dir === 'down' || dir === 'up') {
    const coatExtraH = outfitStyle === 'hunter_coat' ? 2 : 0;
    if (isFemale) {
      p.rect(11, ty, 10, 4, outfit.base);
      p.vline(11, ty, 4, outfit.highlight);
      p.vline(20, ty, 4, outfit.shadow);

      p.rect(12, ty + 4, 8, 2, outfit.base);
      p.vline(12, ty + 4, 2, outfit.highlight);
      p.vline(19, ty + 4, 2, outfit.shadow);

      p.rect(11, ty + 6, 10, 1, outfit.base);
      p.rect(10, ty + 7, 12, 3 + coatExtraH, outfit.base);
      p.vline(10, ty + 7, 3 + coatExtraH, outfit.highlight);
      p.vline(11, ty + 6, 4 + coatExtraH, outfit.highlight);
      p.vline(21, ty + 7, 3 + coatExtraH, outfit.shadow);
      p.vline(20, ty + 6, 4 + coatExtraH, outfit.shadow);
      p.vline(14, ty + 7, 2 + coatExtraH, outfit.shadow);
      p.vline(17, ty + 7, 2 + coatExtraH, outfit.shadow);
      p.hline(10, ty + 9 + coatExtraH, 12, outfit.shadow);
    } else {
      p.rect(10, ty, 12, 9 + coatExtraH, outfit.base);
      p.vline(10, ty, 9 + coatExtraH, outfit.highlight);
      p.vline(11, ty + 1, 7 + coatExtraH, outfit.highlight);
      p.vline(21, ty, 9 + coatExtraH, outfit.shadow);
      p.vline(20, ty + 1, 8 + coatExtraH, outfit.shadow);
      p.hline(10, ty + 8 + coatExtraH, 12, outfit.shadow);
    }

    const waistX = isFemale ? 12 : 10;
    const waistW = isFemale ? 8 : 12;
    const waistY = isFemale ? ty + 4 : ty + 5;

    if (outfitStyle === 'shinobi_wrap') {
      if (dir === 'down') {
        p.px(12, ty + 1, '#261e26');
        p.px(13, ty + 2, '#261e26');
        p.px(14, ty + 3, '#261e26');
        p.px(19, ty + 1, '#261e26');
        p.px(18, ty + 2, '#261e26');
        p.px(17, ty + 3, '#261e26');
        p.rect(15, ty + 2, 2, 2, '#4e556e');
      }
      p.hline(waistX, waistY, waistW, '#a33240');
      p.hline(waistX, waistY + 1, waistW, '#6e1e2b');
      if (dir === 'down') {
        p.rect(14, waistY, 3, 2, '#d95763');
        p.vline(14, waistY + 2, 3, '#a33240');
      }
    } else if (outfitStyle === 'brigandine') {
      p.vline(13, ty + 1, 3, outfit.shadow);
      p.vline(18, ty + 1, 3, outfit.shadow);
      if (dir === 'down') {
        p.px(12, ty + 2, '#d9e3f0');
        p.px(15, ty + 2, '#d9e3f0');
        p.px(19, ty + 2, '#d9e3f0');
      }
      p.hline(waistX, waistY, waistW, LEATHER_RAMP.shadow);
      p.hline(waistX, waistY + 1, waistW, LEATHER_RAMP.base);
      if (dir === 'down') {
        p.rect(14, waistY, 4, 2, steel.highlight);
        p.rect(15, waistY, 2, 2, '#e8be5a');
      }
    } else if (outfitStyle === 'hunter_coat') {
      p.hline(isFemale ? 11 : 10, ty, isFemale ? 10 : 12, '#252633');
      p.hline(isFemale ? 12 : 11, ty, isFemale ? 8 : 10, '#474b61');
      if (dir === 'down') {
        p.px(12, ty + 1, LEATHER_RAMP.base);
        p.px(13, ty + 2, LEATHER_RAMP.base);
        p.px(14, ty + 3, LEATHER_RAMP.base);
        p.rect(15, ty + 2, 2, 2, '#d9e8ff');
        p.px(15, ty + 2, '#ffffff');
        p.vline(15, ty + 7, 4, INK_DARK);
        p.px(12, ty + 8, '#b8c4d9');
        p.px(19, ty + 8, '#b8c4d9');
      }
      p.hline(waistX, waistY, waistW, LEATHER_RAMP.shadow);
      p.hline(waistX, waistY + 1, waistW, LEATHER_RAMP.base);
      if (dir === 'down') p.rect(15, waistY, 2, 2, '#d9e3f0');
    } else {
      if (dir === 'down') {
        p.px(13, ty, outfit.shadow);
        p.px(14, ty + 1, outfit.shadow);
        p.px(18, ty, outfit.shadow);
        p.px(17, ty + 1, outfit.shadow);
        p.rect(15, ty, 2, 2, '#dfd4c0');
        p.px(15, ty + 2, outfit.shadow);
        p.px(16, ty + 2, outfit.highlight);
        p.px(17, ty + 3, outfit.shadow);
      } else {
        p.hline(isFemale ? 11 : 10, ty, isFemale ? 10 : 12, outfit.shadow);
      }

      p.hline(waistX, waistY, waistW, sash.base);
      p.hline(waistX, waistY + 1, waistW, sash.shadow);
      p.hline(waistX + 1, waistY, Math.max(4, waistW - 3), sash.highlight);
      if (dir === 'down') {
        p.rect(13, waistY, 2, 2, sash.highlight);
        p.px(13, waistY + 2, sash.base);
        p.px(12, waistY + 3, sash.shadow);
      }
    }
  } else {
    const coatExtraH = outfitStyle === 'hunter_coat' ? 2 : 0;
    const frontX = dir === 'left' ? 12 : 19;
    const backX = dir === 'left' ? 19 : 12;
    if (isFemale) {
      const bx = dir === 'left' ? 13 : 12;
      p.rect(bx, ty, 7, 4, outfit.base);
      p.rect(bx + (dir === 'left' ? 1 : 0), ty + 4, 6, 2, outfit.base);
      p.rect(12, ty + 6, 8, 4 + coatExtraH, outfit.base);
      p.vline(frontX, ty + 6, 4 + coatExtraH, outfit.highlight);
      p.vline(backX, ty + 6, 4 + coatExtraH, outfit.shadow);
      p.hline(bx + (dir === 'left' ? 1 : 0), ty + 4, 6, sash.base);
      p.hline(bx + (dir === 'left' ? 1 : 0), ty + 5, 6, sash.shadow);
    } else {
      p.rect(12, ty, 8, 9 + coatExtraH, outfit.base);
      p.vline(frontX, ty, 9 + coatExtraH, outfit.highlight);
      p.vline(backX, ty, 9 + coatExtraH, outfit.shadow);
      p.hline(12, ty, 8, outfitStyle === 'hunter_coat' ? '#474b61' : outfit.shadow);
      p.hline(12, ty + 5, 8, outfitStyle === 'tunic' ? sash.base : LEATHER_RAMP.base);
      p.hline(12, ty + 6, 8, outfitStyle === 'tunic' ? sash.shadow : LEATHER_RAMP.shadow);
    }
  }

  // Sleeved Arms, Cuffs & Hands
  const cuffColor =
    outfitStyle === 'brigandine'
      ? steel.base
      : outfitStyle === 'shinobi_wrap' || outfitStyle === 'tunic'
        ? '#2c2730'
        : LEATHER_RAMP.base;
  if (dir === 'down' || dir === 'up') {
    const lArmY = ty + 1 + (isWalkB ? -1 : isWindup ? -2 : 0);
    const rArmY = ty + 1 + (isWalkA ? -1 : isWindup ? -2 : isAttack ? 1 : 0);
    if (isFemale) {
      p.rect(9, lArmY, 2, 5, outfit.base);
      p.vline(9, lArmY, 4, outfit.highlight);
      p.rect(9, lArmY + 3, 2, 2, cuffColor);
      p.rect(9, lArmY + 5, 2, 2, skin.base);

      p.rect(21, rArmY, 2, 5, outfit.shadow);
      p.vline(21, rArmY, 4, outfit.base);
      p.rect(21, rArmY + 3, 2, 2, cuffColor);
      p.rect(21, rArmY + 5, 2, 2, skin.shadow);
    } else {
      p.rect(7, lArmY, 3, 5, outfit.base);
      p.vline(7, lArmY, 4, outfit.highlight);
      p.rect(7, lArmY + 3, 3, 2, cuffColor);
      p.rect(7, lArmY + 5, 3, 2, skin.base);
      p.px(7, lArmY + 5, skin.highlight);

      p.rect(22, rArmY, 3, 5, outfit.shadow);
      p.vline(22, rArmY, 4, outfit.base);
      p.rect(22, rArmY + 3, 3, 2, cuffColor);
      p.rect(22, rArmY + 5, 3, 2, skin.shadow);
      p.px(23, rArmY + 5, skin.base);
    }
  } else {
    const swing = isWalkA ? -1 : isWalkB ? 1 : isWindup ? (dir === 'left' ? 2 : -2) : isAttack ? (dir === 'left' ? -2 : 2) : 0;
    const ax = 14 + swing;
    const aw = isFemale ? 3 : 4;
    p.rect(ax, ty + 1, aw, 5, outfit.base);
    p.vline(ax, ty + 1, 4, outfit.highlight);
    p.rect(ax, ty + 4, aw, 2, cuffColor);
    p.rect(ax, ty + 6, Math.max(2, aw - 1), 2, skin.base);
  }

  // Steel Pauldrons (part of brigandine or armored enemies)
  if (hasPauldrons) {
    if (dir === 'down' || dir === 'up') {
      p.rect(isFemale ? 8 : 7, ty, 4, 3, steel.base);
      p.hline(isFemale ? 8 : 7, ty, 4, steel.highlight);
      p.hline(isFemale ? 8 : 7, ty + 2, 4, steel.shadow);
      p.rect(isFemale ? 20 : 21, ty, 4, 3, steel.shadow);
      p.hline(isFemale ? 20 : 21, ty, 4, steel.base);
      p.hline(isFemale ? 20 : 21, ty + 2, 4, steel.outline);
    } else {
      p.rect(13, ty, 5, 3, steel.base);
      p.hline(13, ty, 5, steel.highlight);
      p.hline(13, ty + 2, 5, steel.shadow);
    }
  }

  // Sculpted Chibi Head
  if (dir === 'down' || dir === 'up') {
    p.rect(8, hy + 2, 16, 8, skin.base);
    p.rect(9, hy + 1, 14, 9, skin.base);
    p.hline(10, hy, 12, skin.highlight);
    if (isFemale) {
      p.hline(10, hy + 10, 12, skin.base);
      p.hline(11, hy + 11, 10, skin.base);
      p.hline(12, hy + 12, 8, skin.shadow);
    } else {
      p.rect(9, hy + 10, 14, 2, skin.base);
      p.hline(10, hy + 12, 12, skin.shadow);
    }
    p.vline(8, hy + 3, 6, skin.highlight);
    p.vline(9, hy + 2, 8, skin.highlight);
    p.vline(23, hy + 3, 6, skin.shadow);
    p.vline(22, hy + 4, 6, skin.shadow);
  } else {
    const shift = dir === 'left' ? -1 : 1;
    p.rect(9 + shift, hy + 2, 14, 8, skin.base);
    p.rect(10 + shift, hy + 1, 12, 10, skin.base);
    p.hline(11 + shift, hy, 10, skin.highlight);
    p.hline(isFemale ? 12 + shift : 11 + shift, hy + 12, isFemale ? 8 : 10, skin.shadow);
    if (dir === 'left') {
      p.vline(9 + shift, hy + 3, 6, skin.highlight);
      p.vline(22 + shift, hy + 3, 6, skin.shadow);
    } else {
      p.vline(22 + shift, hy + 3, 6, skin.highlight);
      p.vline(9 + shift, hy + 3, 6, skin.shadow);
    }
  }

  // Ears & Horns
  if (ancestry.hasPointedEars) {
    if (dir === 'down' || dir === 'up') {
      p.rect(5, hy + 6, 3, 2, skin.highlight);
      p.px(4, hy + 5, skin.highlight);
      p.px(5, hy + 8, skin.shadow);
      p.rect(24, hy + 6, 3, 2, skin.shadow);
      p.px(27, hy + 5, skin.base);
      p.px(26, hy + 8, skin.shadow);
    } else {
      const ex = dir === 'left' ? 19 : 10;
      p.rect(ex, hy + 6, 3, 2, skin.highlight);
      p.px(ex + (dir === 'left' ? 3 : -1), hy + 5, skin.base);
    }
  } else if (ancestry.hasWideEars) {
    if (dir === 'down' || dir === 'up') {
      p.rect(4, hy + 6, 4, 3, skin.base);
      p.px(3, hy + 5, skin.highlight);
      p.rect(24, hy + 6, 4, 3, skin.shadow);
      p.px(28, hy + 5, skin.base);
    } else {
      const ex = dir === 'left' ? 19 : 9;
      p.rect(ex, hy + 6, 4, 2, skin.base);
    }
  } else if (dir === 'down') {
    p.rect(7, hy + 6, 1, 3, skin.highlight);
    p.rect(24, hy + 6, 1, 3, skin.shadow);
  }

  if (ancestry.hasHorns === 'dragon') {
    p.rect(9, hy - 3, 2, 4, '#d9c598');
    p.px(8, hy - 4, '#f7ebd0');
    p.rect(21, hy - 3, 2, 4, '#b59d6e');
    p.px(23, hy - 4, '#d9c598');
  } else if (ancestry.hasHorns === 'tiefling') {
    p.rect(9, hy - 3, 2, 4, '#4a303a');
    p.rect(7, hy - 5, 2, 3, '#6e4957');
    p.px(6, hy - 4, '#301d25');
    p.rect(21, hy - 3, 2, 4, '#38222b');
    p.rect(23, hy - 5, 2, 3, '#5c3c48');
    p.px(25, hy - 4, '#2b1920');
  }

  // Eyes & Face
  if (dir === 'down') {
    p.rect(9, hy + 9, 2, 1, isFemale ? '#d9888a' : skin.shadow);
    p.rect(21, hy + 9, 2, 1, isFemale ? '#d9888a' : skin.shadow);

    if (isFemale) {
      p.hline(10, hy + 4, 2, hairShadow);
      p.px(12, hy + 5, hairShadow);
      p.hline(20, hy + 4, 2, hairShadow);
      p.px(19, hy + 5, hairShadow);

      if (blink) {
        p.hline(10, hy + 8, 3, INK_DARK);
        p.px(9, hy + 7, INK_DARK);
        p.hline(19, hy + 8, 3, INK_DARK);
        p.px(22, hy + 7, INK_DARK);
      } else {
        p.rect(10, hy + 6, 3, 4, '#fff9f2');
        p.hline(10, hy + 6, 3, INK_DARK);
        p.px(9, hy + 6, INK_DARK);
        p.px(8, hy + 5, INK_DARK);
        p.rect(11, hy + 7, 2, 3, eye.color);
        p.hline(11, hy + 9, 2, eye.iris);
        p.px(11, hy + 8, eye.iris);
        p.px(12, hy + 8, INK_DARK);
        p.px(11, hy + 7, '#ffffff');

        p.rect(19, hy + 6, 3, 4, '#fff9f2');
        p.hline(19, hy + 6, 3, INK_DARK);
        p.px(22, hy + 6, INK_DARK);
        p.px(23, hy + 5, INK_DARK);
        p.rect(19, hy + 7, 2, 3, eye.color);
        p.hline(19, hy + 9, 2, eye.iris);
        p.px(20, hy + 8, eye.iris);
        p.px(19, hy + 8, INK_DARK);
        p.px(20, hy + 7, '#ffffff');
      }
    } else {
      p.hline(10, hy + 5, 3, hairShadow);
      p.hline(19, hy + 5, 3, hairShadow);

      if (blink) {
        p.hline(10, hy + 8, 3, INK_DARK);
        p.hline(19, hy + 8, 3, INK_DARK);
      } else {
        p.rect(10, hy + 6, 3, 3, '#fff9f2');
        p.hline(10, hy + 6, 3, INK_DARK);
        p.rect(11, hy + 7, 2, 2, eye.color);
        p.hline(11, hy + 8, 2, eye.iris);
        p.px(12, hy + 7, INK_DARK);
        p.px(11, hy + 7, '#ffffff');

        p.rect(19, hy + 6, 3, 3, '#fff9f2');
        p.hline(19, hy + 6, 3, INK_DARK);
        p.rect(19, hy + 7, 2, 2, eye.color);
        p.hline(19, hy + 8, 2, eye.iris);
        p.px(19, hy + 7, INK_DARK);
        p.px(20, hy + 7, '#ffffff');
      }
    }

    p.px(15, hy + 8, skin.highlight);
    p.hline(15, hy + 10, 2, skin.shadow);

    if (ancestry.hasTusks) {
      p.px(13, hy + 10, '#f7f1e1');
      p.px(18, hy + 10, '#f7f1e1');
    }
  } else if (dir === 'left' || dir === 'right') {
    const ex = dir === 'left' ? 10 : 19;
    p.hline(ex, hy + (isFemale ? 4 : 5), 3, hairShadow);
    if (blink) {
      p.hline(ex, hy + 8, 3, INK_DARK);
    } else {
      const eh = isFemale ? 4 : 3;
      p.rect(ex, hy + 6, 3, eh, '#fff9f2');
      p.hline(ex, hy + 6, 3, INK_DARK);
      const ix = dir === 'left' ? ex : ex + 1;
      p.rect(ix, hy + 7, 2, eh - 1, eye.color);
      p.hline(ix, hy + 6 + eh - 1, 2, eye.iris);
      p.px(dir === 'left' ? ix : ix + 1, hy + 7, INK_DARK);
      p.px(dir === 'left' ? ix + 1 : ix, hy + 7, '#ffffff');
      if (isFemale) {
        const wingX = dir === 'left' ? ex + 3 : ex - 1;
        p.px(wingX, hy + 6, INK_DARK);
        p.px(wingX + (dir === 'left' ? 1 : -1), hy + 5, INK_DARK);
      }
    }
    const cheekX = dir === 'left' ? ex + 2 : ex - 1;
    p.px(cheekX, hy + 9, isFemale ? '#d9888a' : skin.shadow);
    p.px(dir === 'left' ? 10 : 21, hy + 10, skin.shadow);
  }
}

function drawBackHair(
  p: SoftwareCanvas,
  style: HairStyleId,
  hair: ColorRamp,
  dir: Direction,
  hy: number,
  ty: number,
  swayX: number,
): void {
  if (dir === 'up') return;
  if (style === 'ponytail') {
    if (dir === 'down') {
      p.rect(22, hy - 2, 3, 2, '#b83240');
      p.rect(24, hy - 3, 4, 4, hair.base);
      p.hline(24, hy - 3, 3, hair.highlight);
      p.rect(25, hy + 1, 4, 5, hair.base);
      p.vline(26, hy, 5, hair.highlight);
      p.vline(28, hy + 2, 5, hair.shadow);
      p.rect(26 + (swayX > 0 ? 1 : 0), hy + 6, 3, 5, hair.shadow);
      p.vline(26 + (swayX > 0 ? 1 : 0), hy + 6, 4, hair.base);
      p.px(28 + (swayX > 0 ? 1 : 0), hy + 11, hair.shadow);
    } else {
      const isLeft = dir === 'left';
      const tieX = isLeft ? 21 : 8;
      const s = isLeft ? 1 : -1;
      p.rect(tieX, hy - 1, 3, 2, '#b83240');
      p.rect(tieX + s * 2, hy - 3, 4, 4, hair.base);
      p.hline(tieX + s * 2, hy - 3, 4, hair.highlight);
      p.rect(tieX + s * 4, hy, 4, 5, hair.base);
      p.rect(tieX + s * 5, hy + 5, 3, 6, hair.shadow);
      p.vline(tieX + s * 5 + (isLeft ? 0 : 2), hy + 3, 6, hair.highlight);
      p.px(tieX + s * 6, hy + 11, hair.shadow);
      p.px(tieX + s * 4, hy + 9, hair.base);
    }
  } else if (style === 'long') {
    if (dir === 'down') {
      p.rect(5, hy + 6, 22, 11, hair.shadow);
      p.rect(6, hy + 5, 20, 10, hair.base);
      p.vline(6, hy + 6, 9, hair.highlight);
      p.vline(25, hy + 6, 9, hair.shadow);
      p.rect(5, ty + 3, 4, 4, hair.shadow);
      p.rect(23, ty + 3, 4, 4, hair.shadow);
      p.px(5, ty + 7, hair.shadow);
      p.px(26, ty + 7, hair.shadow);
    } else {
      const bx = dir === 'left' ? 18 : 5;
      p.rect(bx, hy + 4, 9, 15, hair.shadow);
      p.rect(bx + (dir === 'left' ? 0 : 1), hy + 4, 7, 13, hair.base);
      p.vline(bx + (dir === 'left' ? 2 : 6), hy + 5, 11, hair.highlight);
      p.rect(bx + (dir === 'left' ? 3 : 1), ty + 4, 4, 4, hair.shadow);
    }
  } else if (style === 'topknot' && (dir === 'left' || dir === 'right')) {
    const isLeft = dir === 'left';
    const kx = isLeft ? 20 : 8;
    const s = isLeft ? 1 : -1;
    p.rect(kx + s * 2, hy - 5, 4, 3, hair.base);
    p.hline(kx + s * 2, hy - 5, 3, hair.highlight);
    p.rect(kx + s * 3, hy - 2, 3, 5, hair.shadow);
    p.px(kx + s * 4, hy + 3, hair.shadow);
  }
}

function drawFrontHair(
  p: SoftwareCanvas,
  style: HairStyleId,
  hair: ColorRamp,
  dir: Direction,
  hy: number,
  swayX: number,
): void {
  if (dir === 'up') {
    p.rect(8, hy - 1, 16, 11, hair.base);
    p.hline(10, hy - 2, 12, hair.highlight);
    p.hline(9, hy + 1, 14, hair.highlight);
    p.rect(8, hy + 8, 16, 3, hair.shadow);
    p.vline(8, hy + 1, 8, hair.highlight);
    p.vline(23, hy + 1, 8, hair.shadow);

    if (style === 'ponytail') {
      p.rect(12, hy - 2, 8, 3, hair.highlight);
      p.rect(13, hy + 1, 6, 2, '#b83240');
      p.rect(12 + swayX, hy + 3, 8, 10, hair.base);
      p.rect(11 + swayX, hy + 5, 10, 7, hair.base);
      p.vline(13 + swayX, hy + 3, 9, hair.highlight);
      p.vline(15 + swayX, hy + 4, 9, hair.highlight);
      p.vline(19 + swayX, hy + 4, 9, hair.shadow);
      p.rect(13 + swayX, hy + 12, 6, 4, hair.shadow);
      p.px(12 + swayX, hy + 14, hair.shadow);
      p.px(18 + swayX, hy + 15, hair.shadow);
      p.px(15 + swayX, hy + 16, hair.shadow);
    } else if (style === 'spiky') {
      p.rect(7, hy - 4, 4, 4, hair.highlight);
      p.px(6, hy - 5, hair.highlight);
      p.rect(12, hy - 6, 4, 5, hair.highlight);
      p.px(13, hy - 7, hair.highlight);
      p.rect(17, hy - 5, 4, 4, hair.base);
      p.px(21, hy - 6, hair.highlight);
      p.rect(5, hy + 2, 3, 3, hair.base);
      p.px(4, hy + 3, hair.highlight);
      p.rect(24, hy + 2, 3, 3, hair.shadow);
      p.px(27, hy + 3, hair.shadow);
      p.rect(7, hy + 9, 3, 3, hair.shadow);
      p.rect(22, hy + 9, 3, 3, hair.shadow);
      p.rect(14, hy + 10, 4, 3, hair.shadow);
    } else if (style === 'long') {
      p.rect(6, hy + 8, 20, 9, hair.base);
      p.rect(7, hy + 15, 18, 4, hair.shadow);
      p.rect(9, hy + 18, 14, 2, hair.shadow);
      p.vline(9, hy + 6, 11, hair.highlight);
      p.vline(13, hy + 5, 12, hair.highlight);
      p.vline(22, hy + 8, 10, hair.shadow);
      p.px(8, hy + 19, hair.shadow);
      p.px(15, hy + 20, hair.shadow);
      p.px(22, hy + 19, hair.shadow);
    } else if (style === 'topknot') {
      p.rect(13, hy - 6, 6, 4, hair.base);
      p.hline(14, hy - 7, 4, hair.highlight);
      p.hline(13, hy - 3, 6, '#b83240');
      p.rect(13 + swayX, hy - 1, 6, 7, hair.highlight);
      p.rect(14 + swayX, hy + 4, 4, 4, hair.shadow);
      p.px(15 + swayX, hy + 8, hair.shadow);
    } else if (style === 'tousled') {
      p.rect(9, hy - 4, 4, 3, hair.highlight);
      p.rect(15, hy - 5, 4, 4, hair.highlight);
      p.rect(20, hy - 3, 3, 3, hair.base);
      p.rect(6, hy + 3, 2, 4, hair.base);
      p.rect(24, hy + 3, 2, 4, hair.shadow);
      p.rect(9, hy + 10, 3, 2, hair.shadow);
      p.rect(19, hy + 10, 3, 2, hair.shadow);
    } else if (style === 'braided') {
      p.rect(8, hy + 10, 16, 6, hair.base);
      p.rect(13, hy + 15, 6, 4, hair.highlight);
      p.hline(14, hy + 18, 4, '#e8be5a');
    }
    return;
  }

  if (style === 'ponytail') {
    p.rect(8, hy - 2, 16, 4, hair.base);
    p.hline(10, hy - 3, 12, hair.highlight);
    p.hline(11, hy - 1, 10, hair.highlight);
    p.hline(9, hy + 1, 14, hair.shadow);
    p.rect(7, hy, 2, 6, hair.base);
    p.vline(7, hy + 1, 4, hair.highlight);
    p.rect(23, hy, 2, 6, hair.shadow);
    if (dir === 'down') {
      p.rect(11, hy + 1, 4, 2, hair.highlight);
      p.rect(15, hy + 1, 5, 3, hair.base);
      p.rect(18, hy + 3, 4, 2, hair.shadow);
      p.px(21, hy + 5, hair.shadow);
      p.px(9, hy + 2, hair.highlight);
    } else {
      const fx = dir === 'left' ? 8 : 19;
      p.rect(fx, hy + 1, 5, 3, hair.highlight);
      p.px(dir === 'left' ? fx : fx + 4, hy + 4, hair.base);
    }
  } else if (style === 'spiky') {
    p.rect(8, hy - 2, 16, 4, hair.base);
    p.hline(9, hy - 1, 14, hair.shadow);
    p.rect(7, hy - 5, 3, 4, hair.highlight);
    p.px(6, hy - 6, hair.highlight);
    p.rect(11, hy - 6, 4, 5, hair.base);
    p.rect(12, hy - 7, 2, 3, hair.highlight);
    p.rect(16, hy - 6, 4, 5, hair.highlight);
    p.px(19, hy - 7, hair.highlight);
    p.rect(21, hy - 5, 3, 4, hair.base);
    p.px(24, hy - 6, hair.highlight);
    p.rect(5, hy + 1, 3, 4, hair.base);
    p.px(4, hy + 2, hair.highlight);
    p.px(5, hy + 6, hair.shadow);
    p.rect(24, hy + 1, 3, 4, hair.shadow);
    p.px(27, hy + 2, hair.base);
    p.px(26, hy + 6, hair.shadow);
    if (dir === 'down') {
      p.rect(9, hy + 1, 5, 3, hair.base);
      p.rect(10, hy + 3, 3, 3, hair.highlight);
      p.px(11, hy + 6, hair.shadow);
      p.rect(15, hy + 1, 4, 3, hair.highlight);
      p.px(16, hy + 4, hair.base);
      p.rect(20, hy + 1, 3, 3, hair.shadow);
    } else {
      const isLeft = dir === 'left';
      const backX = isLeft ? 23 : 4;
      p.rect(backX, hy - 2, 4, 4, hair.base);
      p.px(isLeft ? 27 : 3, hy - 3, hair.highlight);
      p.rect(backX, hy + 4, 4, 3, hair.shadow);
      p.px(isLeft ? 27 : 3, hy + 5, hair.shadow);
      const frontX = isLeft ? 7 : 21;
      p.rect(frontX, hy + 1, 4, 4, hair.highlight);
      p.px(isLeft ? 7 : 24, hy + 5, hair.base);
    }
  } else if (style === 'long') {
    p.rect(8, hy - 2, 16, 4, hair.base);
    p.hline(10, hy - 3, 12, hair.highlight);
    p.hline(9, hy, 14, hair.highlight);
    p.hline(9, hy + 1, 14, hair.shadow);
    p.rect(6, hy + 1, 3, 13, hair.base);
    p.vline(6, hy + 2, 10, hair.highlight);
    p.px(7, hy + 14, hair.shadow);
    p.rect(23, hy + 1, 3, 13, hair.shadow);
    p.vline(24, hy + 2, 10, hair.base);
    p.px(24, hy + 14, hair.shadow);
    if (dir === 'down') {
      p.rect(9, hy + 1, 6, 3, hair.highlight);
      p.px(13, hy + 4, hair.base);
      p.rect(17, hy + 1, 6, 3, hair.base);
      p.px(18, hy + 4, hair.shadow);
    } else {
      const fx = dir === 'left' ? 8 : 19;
      p.rect(fx, hy + 1, 5, 4, hair.highlight);
      p.px(dir === 'left' ? 8 : 23, hy + 5, hair.base);
    }
  } else if (style === 'topknot') {
    p.rect(8, hy - 2, 16, 4, hair.base);
    p.hline(10, hy - 2, 12, hair.highlight);
    p.hline(9, hy + 1, 14, hair.shadow);
    p.rect(13, hy - 7, 6, 4, hair.base);
    p.hline(14, hy - 8, 4, hair.highlight);
    p.vline(14, hy - 7, 3, hair.highlight);
    p.hline(13, hy - 3, 6, '#b83240');
    p.rect(18, hy - 6, 3, 2, hair.highlight);
    p.px(21, hy - 5, hair.base);
    p.rect(7, hy, 2, 5, hair.base);
    p.rect(23, hy, 2, 5, hair.shadow);
    if (dir === 'down') {
      p.vline(8, hy + 2, 8, hair.highlight);
      p.px(8, hy + 10, hair.shadow);
      p.vline(23, hy + 2, 8, hair.base);
      p.px(23, hy + 10, hair.shadow);
      p.rect(11, hy + 1, 3, 2, hair.shadow);
      p.rect(18, hy + 1, 3, 2, hair.shadow);
    } else {
      const fx = dir === 'left' ? 9 : 22;
      p.vline(fx, hy + 2, 8, hair.highlight);
    }
  } else if (style === 'tousled') {
    p.rect(8, hy - 2, 16, 4, hair.base);
    p.hline(9, hy + 1, 14, hair.shadow);
    p.rect(10, hy - 4, 4, 3, hair.highlight);
    p.px(9, hy - 5, hair.highlight);
    p.rect(15, hy - 5, 5, 4, hair.highlight);
    p.px(20, hy - 4, hair.base);
    p.rect(6, hy + 1, 3, 7, hair.base);
    p.vline(6, hy + 2, 5, hair.highlight);
    p.px(5, hy + 5, hair.highlight);
    p.rect(23, hy + 1, 3, 7, hair.shadow);
    p.px(26, hy + 4, hair.base);
    if (dir === 'down') {
      p.rect(9, hy + 1, 4, 3, hair.base);
      p.rect(13, hy + 1, 4, 4, hair.highlight);
      p.px(14, hy + 5, hair.base);
      p.rect(18, hy + 1, 5, 3, hair.base);
      p.px(21, hy + 4, hair.shadow);
    } else {
      const fx = dir === 'left' ? 7 : 20;
      p.rect(fx, hy + 1, 5, 4, hair.highlight);
      const bx = dir === 'left' ? 23 : 5;
      p.rect(bx, hy + 2, 3, 5, hair.shadow);
      p.px(dir === 'left' ? 26 : 4, hy + 5, hair.shadow);
    }
  } else if (style === 'braided') {
    p.rect(8, hy - 2, 16, 5, hair.base);
    p.hline(10, hy - 3, 12, hair.highlight);
    p.rect(6, hy, 3, 13, hair.base);
    p.rect(23, hy, 3, 13, hair.shadow);
    p.hline(6, hy + 11, 3, '#f2ca5c');
    p.hline(23, hy + 11, 3, '#f2ca5c');
  } else if (style === 'bob') {
    p.rect(8, hy - 2, 16, 5, hair.base);
    p.hline(10, hy - 3, 12, hair.highlight);
    p.rect(6, hy, 3, 10, hair.base);
    p.vline(7, hy + 1, 8, hair.highlight);
    p.rect(23, hy, 3, 10, hair.shadow);
    p.rect(9, hy + 2, 14, 3, hair.base);
    p.hline(10, hy + 1, 12, hair.highlight);
  }
}

function drawCloakBack(
  p: SoftwareCanvas,
  cloakStyle: CloakStyle,
  cloak: ColorRamp,
  dir: Direction,
  ty: number,
  frameIdx: number,
): void {
  if (dir === 'up') return;
  const isWalkA = frameIdx === 1;
  const isIdleBreath = frameIdx === 2;
  const isWalkB = frameIdx === 3;
  const swayX = isWalkA ? -1 : isWalkB ? 1 : 0;

  if (cloakStyle === 'long_scarf') {
    const flutter = isWalkA ? 2 : isWalkB ? -1 : isIdleBreath ? 1 : 0;
    if (dir === 'down') {
      p.rect(21, ty + 2, 4, 4, cloak.base);
      p.rect(23 + (flutter > 0 ? 1 : 0), ty + 5, 4, 4, cloak.shadow);
      p.vline(22, ty + 2, 4, cloak.highlight);
      p.px(26, ty + 8 + (flutter > 0 ? -1 : 0), cloak.highlight);
    } else {
      const bx = dir === 'left' ? 19 : 6;
      const step = dir === 'left' ? 1 : -1;
      p.rect(bx, ty + 1, 5, 3, cloak.base);
      p.rect(bx + step * 3, ty + 3 + (flutter > 0 ? -1 : 0), 5, 3, cloak.shadow);
      p.hline(bx + step * 2, ty + 2, 4, cloak.highlight);
    }
  } else if (cloakStyle === 'shoulder_cape') {
    if (dir === 'down') {
      p.rect(7, ty + 1, 7, 10, cloak.shadow);
      p.rect(8, ty + 1, 5, 9, cloak.base);
      p.vline(8, ty + 2, 8, cloak.highlight);
    } else {
      const bx = dir === 'left' ? 17 : 8;
      p.rect(bx, ty + 1, 6, 10, cloak.shadow);
      p.rect(bx + 1, ty + 1, 4, 9, cloak.base);
    }
  } else {
    if (dir === 'down') {
      p.rect(9, ty + 1, 14, 10, cloak.shadow);
      p.rect(10, ty + 1, 12, 9, cloak.base);
      p.vline(10, ty + 2, 8, cloak.highlight);
      p.hline(9 + (swayX < 0 ? 0 : 1), ty + 11, 13, cloak.shadow);
    } else {
      const bx = dir === 'left' ? 17 : 8;
      p.rect(bx, ty + 1, 7, 10, cloak.shadow);
      p.rect(bx + (dir === 'left' ? 0 : 1), ty + 1, 5, 9, cloak.base);
      p.vline(bx + (dir === 'left' ? 1 : 5), ty + 2, 8, cloak.highlight);
    }
  }
}

function drawCloakFront(
  p: SoftwareCanvas,
  cloakStyle: CloakStyle,
  cloak: ColorRamp,
  dir: Direction,
  ty: number,
  frameIdx: number,
): void {
  const swayX = frameIdx === 1 ? -1 : frameIdx === 3 ? 1 : 0;
  if (dir === 'up') {
    if (cloakStyle === 'long_scarf') {
      p.rect(10, ty, 12, 3, cloak.highlight);
      p.rect(17 + swayX, ty + 3, 5, 9, cloak.base);
      p.vline(18 + swayX, ty + 3, 8, cloak.highlight);
      p.vline(21 + swayX, ty + 4, 8, cloak.shadow);
    } else if (cloakStyle === 'shoulder_cape') {
      p.rect(8, ty + 1, 9, 11, cloak.base);
      p.vline(8, ty + 1, 11, cloak.highlight);
      p.vline(16, ty + 2, 10, cloak.shadow);
    } else {
      p.rect(9, ty + 1, 14, 11, cloak.base);
      p.vline(9, ty + 1, 11, cloak.highlight);
      p.vline(10, ty + 2, 10, cloak.highlight);
      p.vline(22, ty + 1, 11, cloak.shadow);
      p.vline(21, ty + 2, 10, cloak.shadow);
      p.vline(15, ty + 3, 8, cloak.shadow);
      p.hline(10, ty + 10, 12, cloak.shadow);
      p.rect(10, ty + 1, 12, 2, cloakStyle === 'fur_mantle' ? '#e8dfd1' : cloak.highlight);
    }
  } else if (dir === 'down') {
    if (cloakStyle === 'long_scarf') {
      p.rect(9, ty - 1, 14, 3, cloak.base);
      p.hline(10, ty - 1, 12, cloak.highlight);
    } else if (cloakStyle === 'fur_mantle') {
      p.rect(7, ty - 1, 18, 3, '#d9cfc1');
      p.hline(8, ty - 1, 16, '#f5efe2');
      p.px(10, ty + 1, '#9c8e80');
      p.px(15, ty + 1, '#9c8e80');
      p.px(21, ty + 1, '#9c8e80');
    } else if (cloakStyle === 'shoulder_cape') {
      p.rect(7, ty, 5, 3, cloak.base);
      p.hline(8, ty, 4, cloak.highlight);
      p.px(12, ty + 1, '#d9e3f0');
    } else {
      p.rect(9, ty, 3, 2, cloak.highlight);
      p.rect(20, ty, 3, 2, cloak.base);
      p.px(12, ty + 1, '#f2ca5c');
      p.px(19, ty + 1, '#f2ca5c');
    }
  }
}

function drawAccessory(
  p: SoftwareCanvas,
  acc: AccessoryId,
  dir: Direction,
  hy: number,
  ty: number,
  hoodRamp: ColorRamp,
): void {
  if (acc === 'none') return;

  if (acc === 'wanderer_hat') {
    const hatDark = '#24293b';
    const hatMid = '#3b4461';
    const hatLight = '#5e6d96';
    p.hline(3, hy + 2, 26, hatDark);
    p.hline(4, hy + 1, 24, hatMid);
    p.hline(6, hy, 20, hatLight);
    p.rect(9, hy - 4, 14, 4, hatMid);
    p.rect(11, hy - 7, 10, 3, hatLight);
    p.rect(14, hy - 9, 6, 2, hatLight);
    p.rect(18, hy - 8, 3, 2, hatMid);
    p.hline(9, hy - 1, 14, '#c78c38');
    p.rect(14, hy - 2, 3, 2, '#ffe48f');
  } else if (acc === 'hood') {
    p.rect(7, hy - 3, 18, 5, hoodRamp.base);
    p.hline(9, hy - 3, 14, hoodRamp.highlight);
    p.rect(6, hy + 1, 3, 10, hoodRamp.shadow);
    p.rect(23, hy + 1, 3, 10, hoodRamp.shadow);
    if (dir === 'up') {
      p.rect(7, hy - 2, 18, 14, hoodRamp.base);
      p.rect(10, hy, 12, 9, hoodRamp.highlight);
      p.hline(8, hy + 11, 16, hoodRamp.shadow);
    }
  } else if (acc === 'shinobi_mask') {
    p.rect(7, hy - 3, 18, 5, '#272b3d');
    p.hline(9, hy - 3, 14, '#47506e');
    p.rect(6, hy + 1, 2, 11, '#1e2130');
    p.rect(24, hy + 1, 2, 11, '#1e2130');
    p.rect(8, hy + 1, 1, 3, '#272b3d');
    p.rect(23, hy + 1, 1, 3, '#272b3d');
    if (dir === 'down') {
      p.rect(8, hy + 9, 16, 4, '#272b3d');
      p.hline(9, hy + 9, 14, '#424966');
      p.hline(9, ty, 14, '#b83545');
      p.rect(19, ty + 1, 3, 4, '#e35d6c');
    } else if (dir === 'left' || dir === 'right') {
      const mx = dir === 'left' ? 8 : 17;
      p.rect(mx, hy + 9, 7, 4, '#272b3d');
      p.hline(11, ty, 10, '#b83545');
    } else {
      p.rect(7, hy - 2, 18, 14, '#272b3d');
      p.rect(10, hy, 12, 9, '#3c435e');
      p.rect(15, ty, 3, 6, '#b83545');
    }
  } else if (acc === 'scarf') {
    p.rect(9, ty - 1, 14, 3, '#b83945');
    p.hline(10, ty - 1, 12, '#e3646d');
    if (dir === 'down') {
      p.rect(18, ty + 1, 3, 6, '#942834');
      p.vline(18, ty + 2, 4, '#e3646d');
    }
  } else if (acc === 'circlet' && dir !== 'up') {
    p.hline(10, hy + 2, 12, '#e8be5a');
    p.rect(15, hy + 1, 2, 2, '#59e3d8');
    p.px(15, hy + 1, '#ffffff');
  } else if (acc === 'half_helm') {
    p.rect(7, hy - 3, 18, 6, '#6e7c94');
    p.hline(9, hy - 4, 14, '#c9d4e6');
    p.hline(8, hy - 2, 16, '#9eb1cc');
    p.hline(7, hy + 2, 18, '#3f495c');
    p.rect(7, hy + 3, 2, 6, '#5b6475');
    p.rect(23, hy + 3, 2, 6, '#3f495c');
    if (dir === 'down') {
      p.rect(15, hy + 2, 2, 4, '#9eb1cc');
    } else if (dir === 'up') {
      p.rect(7, hy - 2, 18, 10, '#5b6475');
      p.hline(9, hy - 2, 14, '#9eb1cc');
    }
  } else if (acc === 'headband') {
    p.rect(7, hy + 1, 18, 3, '#a33240');
    p.hline(8, hy + 1, 16, '#d95763');
    if (dir === 'down') {
      p.rect(13, hy + 1, 6, 3, '#9eb1cc');
      p.hline(14, hy + 1, 4, '#dce8f7');
    } else if (dir === 'up') {
      p.rect(17, hy + 3, 3, 6, '#a33240');
      p.vline(18, hy + 4, 4, '#d95763');
    }
  } else if (acc === 'hunter_cowl') {
    p.rect(7, hy - 3, 18, 5, '#2b2d3b');
    p.hline(9, hy - 3, 14, '#4b5066');
    p.rect(6, hy + 1, 3, 11, '#1d1f29');
    p.rect(23, hy + 1, 3, 11, '#1d1f29');
    if (dir === 'up') {
      p.rect(7, hy - 2, 18, 14, '#2b2d3b');
      p.rect(10, hy, 12, 9, '#3e4257');
      p.hline(8, hy + 11, 16, '#1d1f29');
    }
  } else if (acc === 'eyepatch' && dir === 'down') {
    p.hline(9, hy + 5, 14, '#2e2226');
    p.rect(19, hy + 6, 3, 3, '#2e2226');
    p.px(19, hy + 6, '#59454c');
  }
}

function drawSheathedBack(
  p: SoftwareCanvas,
  weapon: WeaponVisualId,
  runeGlow: { core: string; glow: string } | null,
  dir: Direction,
  hy: number,
): void {
  if ((weapon !== 'silver_sword' && weapon !== 'greatsword') || dir === 'up') return;
  const pommelColor = weapon === 'silver_sword' ? '#eef5ff' : '#e3ad42';
  const guardColor = weapon === 'silver_sword' ? '#b3c4de' : '#d9a441';
  if (dir === 'down') {
    p.rect(22, hy + 7, 2, 2, pommelColor);
    p.rect(21, hy + 9, 2, 2, LEATHER_RAMP.base);
    p.hline(19, hy + 11, 5, guardColor);
    if (runeGlow) p.px(21, hy + 11, runeGlow.core);
  } else {
    const bx = dir === 'left' ? 19 : 11;
    p.rect(bx, hy + 8, 2, 2, pommelColor);
    p.rect(bx, hy + 10, 2, 2, LEATHER_RAMP.base);
    p.hline(bx - 1, hy + 12, 4, guardColor);
  }
}

function drawSheathedFront(
  p: SoftwareCanvas,
  weapon: WeaponVisualId,
  runeGlow: { core: string; glow: string } | null,
  dir: Direction,
  ty: number,
): void {
  if (weapon === 'silver_sword' || weapon === 'greatsword') {
    if (dir === 'up') {
      const hilt = weapon === 'silver_sword' ? '#eef5ff' : '#e3ad42';
      p.rect(21, ty - 4, 2, 2, hilt);
      p.rect(19, ty - 2, 2, 2, LEATHER_RAMP.base);
      p.hline(17, ty, 5, weapon === 'silver_sword' ? '#b3c4de' : '#d9a441');
      p.rect(16, ty + 2, 2, 2, '#3a343b');
      p.rect(14, ty + 4, 2, 2, '#2d282e');
      p.rect(12, ty + 6, 2, 2, '#2d282e');
      p.rect(10, ty + 8, 2, 2, '#4a434d');
      if (runeGlow) p.px(15, ty + 3, runeGlow.core);
    }
    return;
  }
  if (weapon === 'sword' || weapon === 'dagger' || weapon === 'dual_daggers') {
    if (dir === 'down') {
      p.rect(9, ty + 5, 2, 4, LEATHER_RAMP.shadow);
      p.px(8, ty + 4, '#e3ad42');
      if (weapon === 'dual_daggers') {
        p.rect(21, ty + 5, 2, 4, LEATHER_RAMP.shadow);
        p.px(22, ty + 4, '#e3ad42');
      }
      if (runeGlow) p.px(9, ty + 5, runeGlow.core);
    } else if (dir === 'up') {
      p.rect(10, ty + 2, 2, 2, '#e3ad42');
      p.rect(12, ty + 4, 2, 2, LEATHER_RAMP.base);
      p.rect(14, ty + 6, 2, 2, LEATHER_RAMP.shadow);
      p.rect(16, ty + 8, 2, 2, LEATHER_RAMP.shadow);
    } else {
      const sx = dir === 'left' ? 18 : 11;
      p.rect(sx, ty + 5, 2, 4, LEATHER_RAMP.shadow);
      p.px(sx, ty + 4, '#e3ad42');
    }
  } else if (weapon === 'staff' || weapon === 'bow') {
    if (dir === 'up') {
      p.vline(19, ty - 2, 11, '#754b32');
      if (weapon === 'staff') {
        p.rect(18, ty - 4, 3, 2, runeGlow ? runeGlow.glow : '#48b8d6');
      }
    }
  }
}

function drawHeldWeapon(
  p: SoftwareCanvas,
  weapon: WeaponVisualId,
  steel: ColorRamp,
  runeGlow: { core: string; glow: string } | null,
  dir: Direction,
  ty: number,
  frameIdx: number,
): void {
  const isWalkA = frameIdx === 1;
  const isWalkB = frameIdx === 3;
  const isWindup = frameIdx === 4;
  const isAttack = frameIdx === 5;
  const swing = isWalkA ? -1 : isWalkB ? 1 : isWindup ? -3 : isAttack ? 2 : 0;

  if (weapon === 'lute') {
    if (dir !== 'up') {
      p.rect(11, ty + 2, 7, 5, '#9e6232');
      p.rect(12, ty + 3, 5, 3, '#c98849');
      p.rect(14, ty + 4, 2, 2, '#3d2213');
      p.px(18, ty + 1, '#704120');
      p.px(19, ty, '#704120');
      p.px(20, ty - 1, '#704120');
      p.rect(21, ty - 3, 2, 2, '#d9b571');
    }
    return;
  }

  const wx = (dir === 'left' ? 5 : 24) + (isAttack ? (dir === 'left' ? -2 : 2) : 0);
  const wy = ty + 3 + swing;

  if (weapon === 'sword') {
    p.rect(wx, wy - 9, 3, 11, steel.base);
    p.vline(wx, wy - 9, 10, steel.highlight);
    p.vline(wx + 2, wy - 8, 9, steel.shadow);
    p.px(wx + 1, wy - 10, steel.highlight);
    p.hline(wx - 2, wy + 2, 7, '#e3ad42');
    p.px(wx - 2, wy + 2, '#fff0a6');
    p.rect(wx + 1, wy + 3, 1, 3, LEATHER_RAMP.base);
    p.px(wx + 1, wy + 6, '#e3ad42');
    if (runeGlow) {
      p.px(wx + 1, wy - 6, runeGlow.core);
      p.px(wx + 1, wy - 4, runeGlow.glow);
      p.px(wx + 1, wy - 2, runeGlow.core);
    }
  } else if (weapon === 'greatsword') {
    p.rect(wx - 1, wy - 12, 4, 14, steel.base);
    p.vline(wx - 1, wy - 12, 13, steel.highlight);
    p.vline(wx + 2, wy - 11, 12, steel.shadow);
    p.rect(wx, wy - 14, 2, 2, steel.highlight);
    p.hline(wx - 3, wy + 2, 8, '#e3ad42');
    p.rect(wx, wy + 3, 2, 4, LEATHER_RAMP.base);
    p.rect(wx, wy + 7, 2, 2, '#e3ad42');
    if (runeGlow) {
      p.rect(wx, wy - 8, 2, 2, runeGlow.core);
      p.rect(wx, wy - 4, 2, 2, runeGlow.glow);
    }
  } else if (weapon === 'silver_sword') {
    p.rect(wx, wy - 11, 3, 13, '#c9d9ed');
    p.vline(wx, wy - 11, 12, '#ffffff');
    p.vline(wx + 2, wy - 10, 11, '#8598b3');
    p.px(wx + 1, wy - 12, '#ffffff');
    p.hline(wx - 2, wy + 2, 7, '#a8b8cf');
    p.px(wx - 2, wy + 1, '#eef5ff');
    p.px(wx + 4, wy + 1, '#eef5ff');
    p.rect(wx + 1, wy + 3, 1, 3, '#3b3036');
    p.px(wx + 1, wy + 6, '#eef5ff');
    if (runeGlow) {
      p.px(wx + 1, wy - 7, runeGlow.core);
      p.px(wx + 1, wy - 5, runeGlow.glow);
      p.px(wx + 1, wy - 3, runeGlow.core);
    }
  } else if (weapon === 'dual_daggers') {
    const drawTanto = (tx: number, tyOff: number) => {
      p.rect(tx, tyOff - 5, 2, 7, steel.base);
      p.vline(tx, tyOff - 6, 7, steel.highlight);
      p.hline(tx - 1, tyOff + 2, 4, '#c93842');
      p.px(tx, tyOff + 3, '#262129');
      if (runeGlow) p.px(tx, tyOff - 3, runeGlow.core);
    };
    drawTanto(wx, wy);
    if (dir === 'down' || dir === 'up') {
      drawTanto(5, ty + 3 - swing);
    }
  } else if (weapon === 'dagger') {
    p.rect(wx, wy - 4, 2, 6, steel.base);
    p.vline(wx, wy - 5, 6, steel.highlight);
    p.hline(wx - 1, wy + 2, 4, '#d9a441');
    p.px(wx, wy + 3, LEATHER_RAMP.base);
    if (runeGlow) {
      p.px(wx, wy - 2, runeGlow.core);
      p.px(wx + 1, wy - 1, runeGlow.glow);
    }
  } else if (weapon === 'staff') {
    p.vline(wx, wy - 10, 18, '#855434');
    p.vline(wx + 1, wy - 10, 18, '#54331d');
    p.hline(wx - 1, wy - 10, 4, '#e3ad42');
    p.rect(wx - 1, wy - 14, 4, 4, runeGlow ? runeGlow.glow : '#48b8d6');
    p.rect(wx, wy - 13, 2, 2, runeGlow ? runeGlow.core : '#e6fcff');
  } else if (weapon === 'bow') {
    const bx = dir === 'left' ? 4 : 25;
    p.vline(bx, wy - 6, 13, '#966343');
    p.px(bx + 1, wy - 7, '#ba855d');
    p.px(bx + 1, wy + 7, '#6e452d');
    p.px(bx - 1, wy - 3, '#ba855d');
    p.px(bx - 1, wy + 3, '#6e452d');
    p.vline(bx + 1, wy - 6, 13, '#f0e7d1');
    if (runeGlow) {
      p.px(bx, wy, runeGlow.core);
      p.px(bx, wy - 2, runeGlow.glow);
    }
  } else if (weapon === 'hammer') {
    p.vline(wx, wy - 5, 11, '#73482c');
    p.rect(wx - 2, wy - 9, 6, 4, steel.base);
    p.hline(wx - 2, wy - 9, 6, steel.highlight);
    p.hline(wx - 2, wy - 6, 6, steel.shadow);
    if (runeGlow) {
      p.rect(wx, wy - 8, 2, 2, runeGlow.core);
    }
  }
}

function drawFullCharacterToSheet(
  sheet: SoftwareCanvas,
  col: number,
  row: number,
  appearance: CharacterAppearance,
  dir: Direction,
  frameIdx: number,
  sheathed: boolean,
): void {
  const offsetX = col * CHAR_FRAME_W;
  const offsetY = row * CHAR_FRAME_H;
  const ancestry = ANCESTRY_BY_ID[appearance.ancestry];
  const skin = getSafeRamp(ancestry.skinRamps, appearance.skinIndex);
  const hair = getSafeRamp(HAIR_RAMPS, appearance.hairColorIndex);
  const outfit = getSafeRamp(OUTFIT_RAMPS, appearance.outfitColorIndex);
  const cloak =
    appearance.cloakColorIndex >= 0 ? getSafeRamp(CLOAK_RAMPS, appearance.cloakColorIndex) : null;
  const eye = EYE_COLORS[Math.abs(appearance.eyeColorIndex) % EYE_COLORS.length] ?? EYE_COLORS[0]!;
  const steel = STEEL_RAMPS[Math.min(5, Math.max(0, appearance.weaponTier ?? 0))] ?? STEEL_RAMPS[0]!;
  const runeGlow = RUNE_GLOW_COLORS[appearance.weaponRune ?? 'none'];

  // Hue-shifted Golden Hour ground shadow
  sheet.ellipse(offsetX + 16.5, offsetY + 35.8, 8.6, 2.9, 'rgba(30, 26, 52, 0.32)');
  sheet.ellipse(offsetX + 15.5, offsetY + 35.4, 5.8, 1.8, 'rgba(26, 20, 42, 0.34)');

  const p = new SoftwareCanvas(CHAR_FRAME_W, CHAR_FRAME_H);
  const isWalking = frameIdx === 1 || frameIdx === 3;
  const isIdleBreath = frameIdx === 2;
  const isWindup = frameIdx === 4;
  const isAttack = frameIdx === 5;
  const bobY = isWalking ? -1 : isWindup ? 1 : isAttack ? -1 : 0;
  const headBreathY = isIdleBreath ? 1 : 0;
  const swayX = frameIdx === 1 ? -1 : frameIdx === 3 ? 1 : 0;
  const hy = 9 + bobY + headBreathY;
  const ty = 22 + bobY;

  const outfitStyle = appearance.outfitStyle ?? 'tunic';
  const cloakStyle = appearance.cloakStyle ?? 'cape';
  const sash =
    appearance.outfitColorIndex === 2 || appearance.outfitColorIndex === 0
      ? { shadow: '#232530', base: '#3a3e4f', highlight: '#5c6278' }
      : { shadow: '#631b26', base: '#9c2d3c', highlight: '#cf4c5c' };

  if (sheathed) {
    drawSheathedBack(p, appearance.weapon, runeGlow, dir, hy);
  }
  if (cloak) {
    drawCloakBack(p, cloakStyle, cloak, dir, ty, frameIdx);
  }
  if (appearance.hairStyle !== 'bald' && ancestry.hasHorns !== 'dragon') {
    drawBackHair(p, appearance.hairStyle, hair, dir, hy, ty, swayX);
  }

  drawBodyAndOutfitFrame(
    p,
    dir,
    frameIdx,
    appearance.bodyFrame ?? 'male',
    outfitStyle,
    Boolean(appearance.hasPauldrons),
    skin,
    hair.shadow,
    outfit,
    sash,
    eye,
    steel,
    appearance.ancestry,
  );

  // Dwarf beard
  if (ancestry.hasBeardByDefault && dir !== 'up') {
    if (dir === 'down') {
      p.rect(9, hy + 9, 14, 4, hair.base);
      p.rect(10, hy + 12, 12, 4, hair.shadow);
      p.rect(12, hy + 14, 8, 3, hair.base);
      p.hline(11, hy + 9, 10, hair.highlight);
      p.vline(13, hy + 11, 5, hair.highlight);
      p.vline(18, hy + 11, 5, hair.highlight);
      p.rect(14, hy + 14, 4, 1, '#f2ca5c');
    } else {
      const bx = dir === 'left' ? 8 : 17;
      p.rect(bx, hy + 9, 7, 5, hair.base);
      p.rect(bx + 1, hy + 13, 5, 3, hair.shadow);
      p.hline(bx + 1, hy + 10, 4, hair.highlight);
    }
  }

  if (cloak) {
    drawCloakFront(p, cloakStyle, cloak, dir, ty, frameIdx);
  }
  if (appearance.hairStyle !== 'bald' && ancestry.hasHorns !== 'dragon') {
    drawFrontHair(p, appearance.hairStyle, hair, dir, hy, swayX);
  } else if (ancestry.hasHorns === 'dragon') {
    p.rect(15, hy - 2, 2, 3, skin.highlight);
    if (dir === 'up') p.rect(15, hy, 2, 10, skin.highlight);
  }

  drawAccessory(p, appearance.accessory, dir, hy, ty, cloak ?? CLOAK_RAMPS[1]!);

  if (appearance.weapon !== 'none') {
    const keepDrawnInTown = appearance.weapon === 'lute' || appearance.weapon === 'hammer';
    if (sheathed && !keepDrawnInTown) {
      drawSheathedFront(p, appearance.weapon, runeGlow, dir, ty);
    } else {
      drawHeldWeapon(p, appearance.weapon, steel, runeGlow, dir, ty, frameIdx);
    }
  }

  // Subtle amber danger glint on enemy windup frame (col 4)
  if (isWindup) {
    p.rect(15, hy - 6, 2, 2, '#ffe27a');
    p.px(15, hy - 7, '#ffffff');
  }

  p.outlineRegion(0, 0, CHAR_FRAME_W, CHAR_FRAME_H, INK_DARK);
  sheet.blitFrom(p, 0, 0, CHAR_FRAME_W, CHAR_FRAME_H, offsetX, offsetY);
}

// =============================================================================
// EXPORT ALL CORE HERO LAYERS + ALDERBROOK NPCs + ENEMIES & VAULT I BOSS
// =============================================================================

function makeKeyMap(slots: PaletteKeySlot[]): Partial<Record<PaletteKeySlot, Record<string, string>>> {
  const map: Partial<Record<PaletteKeySlot, Record<string, string>>> = {};
  for (const s of slots) {
    map[s] = { ...PALETTE_KEY_RAMPS[s] };
  }
  return map;
}

export function bakeCoreHeroLayers(rootDir: string, force: boolean): BakeWriteResult[] {
  const results: BakeWriteResult[] = [];
  const keySkin: ColorRamp = { name: 'key_skin', ...PALETTE_KEY_RAMPS.skin };
  const keyHair: ColorRamp = { name: 'key_hair', ...PALETTE_KEY_RAMPS.hair };
  const keyTunic: ColorRamp = { name: 'key_tunic', ...PALETTE_KEY_RAMPS.tunic };
  const keyCloak: ColorRamp = { name: 'key_cloak', ...PALETTE_KEY_RAMPS.dyePrimary };
  const keySash = PALETTE_KEY_RAMPS.dyeAccent;
  const keyEye = PALETTE_KEY_RAMPS.eye;
  const keyMetal: ColorRamp = { name: 'key_metal', ...PALETTE_KEY_RAMPS.metal };
  const keyRune = { core: PALETTE_KEY_RAMPS.rune.core, glow: PALETTE_KEY_RAMPS.rune.glow };

  const emitLayer = (
    id: string,
    slots: PaletteKeySlot[],
    drawFrame: (p: SoftwareCanvas, dir: Direction, col: number) => void,
  ) => {
    const sheet = new SoftwareCanvas(CHAR_FRAME_W * 4, CHAR_FRAME_H * 4);
    DIRECTIONS.forEach((dir, row) => {
      for (let col = 0; col < 4; col++) {
        const frame = new SoftwareCanvas(CHAR_FRAME_W, CHAR_FRAME_H);
        drawFrame(frame, dir, col);
        sheet.blitFrom(frame, 0, 0, CHAR_FRAME_W, CHAR_FRAME_H, col * CHAR_FRAME_W, row * CHAR_FRAME_H);
      }
    });

    const manifest: AssetManifest = {
      id,
      packId: 'core',
      category: 'character_layer',
      source: 'generated',
      sheet: `sheets/${id}.png`,
      frameWidth: CHAR_FRAME_W,
      frameHeight: CHAR_FRAME_H,
      columns: 4,
      rows: 4,
      paletteKeyMap: slots.length > 0 ? makeKeyMap(slots) : undefined,
      animations: buildStandard4ColAnims(),
      anchors: DEFAULT_CHAR_ANCHORS,
    };
    results.push(writeBakedAsset(rootDir, 'core', manifest, sheet, force));
  };

  // 1. Base Body + Outfit layers (Male & Female x 4 outfit styles)
  const frames: BodyFrame[] = ['male', 'female'];
  const outfits: OutfitStyle[] = ['tunic', 'shinobi_wrap', 'brigandine', 'hunter_coat'];
  for (const frame of frames) {
    for (const outfitStyle of outfits) {
      const hasPauldrons = outfitStyle === 'brigandine';
      const slots: PaletteKeySlot[] = ['skin', 'hair', 'eye', 'tunic', 'dyeAccent', 'metal'];
      emitLayer(`body_${frame}_${outfitStyle}`, slots, (p, dir, col) => {
        drawBodyAndOutfitFrame(
          p,
          dir,
          col,
          frame,
          outfitStyle,
          hasPauldrons,
          keySkin,
          keyHair.shadow,
          keyTunic,
          keySash,
          keyEye,
          keyMetal,
          'human',
        );
      });
    }
  }

  // 2. Hair silhouettes (all 5 Creator silhouettes + back-hair layers)
  const heroHairs: HairStyleId[] = ['ponytail', 'spiky', 'long', 'topknot', 'tousled'];
  const backHairStyles = new Set<HairStyleId>(['ponytail', 'long', 'topknot']);
  for (const style of heroHairs) {
    emitLayer(`hair_${style}`, ['hair'], (p, dir, col) => {
      const bobY = col === 1 || col === 3 ? -1 : 0;
      const hy = 9 + bobY + (col === 2 ? 1 : 0);
      const swayX = col === 1 ? -1 : col === 3 ? 1 : 0;
      drawFrontHair(p, style, keyHair, dir, hy, swayX);
    });
    if (backHairStyles.has(style)) {
      emitLayer(`hair_${style}_back`, ['hair'], (p, dir, col) => {
        const bobY = col === 1 || col === 3 ? -1 : 0;
        const hy = 9 + bobY + (col === 2 ? 1 : 0);
        const ty = 22 + bobY;
        const swayX = col === 1 ? -1 : col === 3 ? 1 : 0;
        drawBackHair(p, style, keyHair, dir, hy, ty, swayX);
      });
    }
  }

  // 3. Cloak layers (back & front for all 4 styles)
  const cloakStyles: CloakStyle[] = ['cape', 'long_scarf', 'fur_mantle', 'shoulder_cape'];
  for (const cs of cloakStyles) {
    emitLayer(`cloak_${cs}_back`, ['dyePrimary'], (p, dir, col) => {
      const ty = 22 + (col === 1 || col === 3 ? -1 : 0);
      drawCloakBack(p, cs, keyCloak, dir, ty, col);
    });
    emitLayer(`cloak_${cs}_front`, ['dyePrimary'], (p, dir, col) => {
      const ty = 22 + (col === 1 || col === 3 ? -1 : 0);
      drawCloakFront(p, cs, keyCloak, dir, ty, col);
    });
  }

  // 4. Headgear / Accessory layers (all 9)
  const accessories: AccessoryId[] = [
    'wanderer_hat',
    'scarf',
    'circlet',
    'hood',
    'shinobi_mask',
    'half_helm',
    'headband',
    'hunter_cowl',
    'eyepatch',
  ];
  for (const acc of accessories) {
    emitLayer(`acc_${acc}`, acc === 'hood' ? ['dyePrimary'] : [], (p, dir, col) => {
      const bobY = col === 1 || col === 3 ? -1 : 0;
      const hy = 9 + bobY + (col === 2 ? 1 : 0);
      const ty = 22 + bobY;
      drawAccessory(p, acc, dir, hy, ty, keyCloak);
    });
  }

  // 5. Sheathed & Held 32x40 body-stance weapons (for town peace stance + Creator/Shop previews)
  const weapons: WeaponVisualId[] = [
    'sword',
    'dagger',
    'dual_daggers',
    'greatsword',
    'silver_sword',
    'staff',
    'bow',
    'hammer',
  ];
  for (const wpn of weapons) {
    if (wpn === 'silver_sword' || wpn === 'greatsword') {
      emitLayer(`sheath_back_${wpn}`, ['rune'], (p, dir, col) => {
        const bobY = col === 1 || col === 3 ? -1 : 0;
        const hy = 9 + bobY + (col === 2 ? 1 : 0);
        drawSheathedBack(p, wpn, keyRune, dir, hy);
      });
    }
    emitLayer(`sheath_${wpn}`, ['rune'], (p, dir, col) => {
      const ty = 22 + (col === 1 || col === 3 ? -1 : 0);
      drawSheathedFront(p, wpn, keyRune, dir, ty);
    });
    emitLayer(`held_${wpn}`, ['metal', 'rune'], (p, dir, col) => {
      const ty = 22 + (col === 1 || col === 3 ? -1 : 0);
      drawHeldWeapon(p, wpn, keyMetal, keyRune, dir, ty, col);
    });
  }

  return results;
}

export function bakeAlderbrookNpcs(rootDir: string, force: boolean): BakeWriteResult[] {
  const results: BakeWriteResult[] = [];
  for (const npc of ALDERBROOK_NPCS) {
    const sheet = new SoftwareCanvas(CHAR_FRAME_W * 4, CHAR_FRAME_H * 4);
    DIRECTIONS.forEach((dir, row) => {
      for (let col = 0; col < 4; col++) {
        drawFullCharacterToSheet(sheet, col, row, npc.appearance, dir, col, true);
      }
    });

    const manifest: AssetManifest = {
      id: npc.id,
      packId: 'alderbrook',
      category: 'npc',
      source: 'generated',
      sheet: `sheets/${npc.id}.png`,
      frameWidth: CHAR_FRAME_W,
      frameHeight: CHAR_FRAME_H,
      columns: 4,
      rows: 4,
      animations: buildStandard4ColAnims(),
      anchors: DEFAULT_CHAR_ANCHORS,
    };
    results.push(writeBakedAsset(rootDir, 'alderbrook', manifest, sheet, force));
  }
  return results;
}

function bakeEnemyList(
  rootDir: string,
  packId: string,
  packFolder: string,
  enemies: EnemyDefinition[],
  force: boolean,
): BakeWriteResult[] {
  const results: BakeWriteResult[] = [];
  for (const enemy of enemies) {
    const sheet = new SoftwareCanvas(CHAR_FRAME_W * 6, CHAR_FRAME_H * 4);
    DIRECTIONS.forEach((dir, row) => {
      for (let col = 0; col < 6; col++) {
        drawFullCharacterToSheet(sheet, col, row, enemy.appearance, dir, col, false);
      }
    });

    const manifest: AssetManifest = {
      id: enemy.id,
      packId,
      category: 'enemy',
      source: 'generated',
      sheet: `sheets/${enemy.id}.png`,
      frameWidth: CHAR_FRAME_W,
      frameHeight: CHAR_FRAME_H,
      columns: 6,
      rows: 4,
      animations: buildEnemy6ColAnims(),
      anchors: DEFAULT_CHAR_ANCHORS,
    };
    results.push(writeBakedAsset(rootDir, packFolder, manifest, sheet, force));
  }
  return results;
}

export function bakeShadowCellarNpcs(rootDir: string, force: boolean): BakeWriteResult[] {
  const results: BakeWriteResult[] = [];
  for (const npc of SHADOW_CELLAR_NPCS) {
    const sheet = new SoftwareCanvas(CHAR_FRAME_W * 4, CHAR_FRAME_H * 4);
    DIRECTIONS.forEach((dir, row) => {
      for (let col = 0; col < 4; col++) {
        drawFullCharacterToSheet(sheet, col, row, npc.appearance, dir, col, true);
      }
    });

    const manifest: AssetManifest = {
      id: npc.id,
      packId: SHADOW_CELLAR_PACK_ID,
      category: 'npc',
      source: 'generated',
      sheet: `sheets/${npc.id}.png`,
      frameWidth: CHAR_FRAME_W,
      frameHeight: CHAR_FRAME_H,
      columns: 4,
      rows: 4,
      animations: buildStandard4ColAnims(),
      anchors: DEFAULT_CHAR_ANCHORS,
    };
    results.push(writeBakedAsset(rootDir, 'shadowCellarShinobi', manifest, sheet, force));
  }
  return results;
}

export function bakeSaltwoodCoastNpcs(rootDir: string, force: boolean): BakeWriteResult[] {
  const results: BakeWriteResult[] = [];
  for (const npc of SALTWOOD_COAST_NPCS) {
    const sheet = new SoftwareCanvas(CHAR_FRAME_W * 4, CHAR_FRAME_H * 4);
    DIRECTIONS.forEach((dir, row) => {
      for (let col = 0; col < 4; col++) {
        drawFullCharacterToSheet(sheet, col, row, npc.appearance, dir, col, true);
      }
    });

    const manifest: AssetManifest = {
      id: npc.id,
      packId: REGION2_SALTWOOD_PACK_ID,
      category: 'npc',
      source: 'generated',
      sheet: `sheets/${npc.id}.png`,
      frameWidth: CHAR_FRAME_W,
      frameHeight: CHAR_FRAME_H,
      columns: 4,
      rows: 4,
      animations: buildStandard4ColAnims(),
      anchors: DEFAULT_CHAR_ANCHORS,
    };
    results.push(writeBakedAsset(rootDir, 'region2SaltwoodCoast', manifest, sheet, force));
  }
  return results;
}

export function bakeAllEnemies(rootDir: string, force: boolean): BakeWriteResult[] {
  return [
    ...bakeEnemyList(rootDir, 'alderbrook', 'alderbrook', ALDERBROOK_ENEMIES, force),
    ...bakeEnemyList(rootDir, 'pack-region1-vault1', 'region1Vault1', VAULT1_ENEMIES, force),
    ...bakeEnemyList(
      rootDir,
      SHADOW_CELLAR_PACK_ID,
      'shadowCellarShinobi',
      SHADOW_CELLAR_ENEMIES,
      force,
    ),
    ...bakeEnemyList(
      rootDir,
      REGION2_SALTWOOD_PACK_ID,
      'region2SaltwoodCoast',
      SALTWOOD_COAST_ENEMIES,
      force,
    ),
  ];
}
