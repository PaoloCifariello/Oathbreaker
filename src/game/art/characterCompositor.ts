import Phaser from 'phaser';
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
import type { CharacterAppearance, ColorRamp, Direction } from '@/types/game';
import { PixelCanvas } from './pixelCanvas';

/**
 * High-detail 32x40 chibi spritesheet (2.5x facial & clothing pixel density over 24x32).
 * Inspired by warm, expressive 3/4 top-down fantasy pixel art with sculpted hair,
 * detailed eyes & brows, layered tunics, cuffed boots, and clean warm dark outlines.
 */
export const CHAR_FRAME_W = 32;
export const CHAR_FRAME_H = 40;

const DIRECTIONS: Direction[] = ['down', 'left', 'right', 'up'];

export interface SheetOptions {
  sheathed?: boolean;
  isPlayer?: boolean;
}

export function getAppearanceKey(
  appearance: CharacterAppearance,
  opts: SheetOptions = {},
): string {
  return [
    'char32',
    appearance.ancestry,
    appearance.skinIndex,
    appearance.hairStyle,
    appearance.hairColorIndex,
    appearance.eyeColorIndex,
    appearance.outfitColorIndex,
    appearance.cloakColorIndex,
    appearance.accessory,
    appearance.weapon,
    appearance.hasPauldrons ? 'p1' : 'p0',
    appearance.weaponTier ?? 0,
    appearance.weaponRune ?? 'none',
    opts.sheathed ? 'sh1' : 'sh0',
    opts.isPlayer ? 'pl1' : 'pl0',
  ].join('_');
}

function getSafeRamp(list: ColorRamp[], idx: number): ColorRamp {
  return list[Math.abs(idx) % list.length] ?? list[0]!;
}

/**
 * Draws a single 32x40 high-detail chibi frame.
 * Frames: 0 = idle A, 1 = walk step A, 2 = idle B (breath + blink), 3 = walk step B
 */
function drawCharacterFrame(
  target: PixelCanvas,
  offsetX: number,
  offsetY: number,
  appearance: CharacterAppearance,
  dir: Direction,
  frameIdx: number,
  opts: SheetOptions = {},
): void {
  const ancestry = ANCESTRY_BY_ID[appearance.ancestry];
  const skin = getSafeRamp(ancestry.skinRamps, appearance.skinIndex);
  const hair = getSafeRamp(HAIR_RAMPS, appearance.hairColorIndex);
  const outfit = getSafeRamp(OUTFIT_RAMPS, appearance.outfitColorIndex);
  const cloak =
    appearance.cloakColorIndex >= 0 ? getSafeRamp(CLOAK_RAMPS, appearance.cloakColorIndex) : null;
  const eye = EYE_COLORS[Math.abs(appearance.eyeColorIndex) % EYE_COLORS.length] ?? EYE_COLORS[0]!;
  const steel = STEEL_RAMPS[Math.min(5, Math.max(0, appearance.weaponTier ?? 0))] ?? STEEL_RAMPS[0]!;
  const runeGlow = RUNE_GLOW_COLORS[appearance.weaponRune ?? 'none'];

  // Hue-shifted cool slate-violet grounded shadow slightly offset southeast for Golden Hour!
  target.ellipse(offsetX + 16.5, offsetY + 35.8, 8.6, 2.9, 'rgba(30, 26, 52, 0.32)');
  target.ellipse(offsetX + 15.5, offsetY + 35.4, 5.8, 1.8, 'rgba(26, 20, 42, 0.34)');
  // Subtle crisp pixel-aligned hero ground rim so the player pops cleanly over cobble & grass
  if (opts.isPlayer) {
    target.hline(offsetX + 11, offsetY + 37, 10, 'rgba(250, 224, 146, 0.42)');
    target.px(offsetX + 10, offsetY + 36, 'rgba(250, 224, 146, 0.34)');
    target.px(offsetX + 21, offsetY + 36, 'rgba(250, 224, 146, 0.34)');
  }

  const p = new PixelCanvas(CHAR_FRAME_W, CHAR_FRAME_H);

  const isWalkA = frameIdx === 1;
  const isIdleBreath = frameIdx === 2;
  const isWalkB = frameIdx === 3;
  const isWalking = isWalkA || isWalkB;

  const bobY = isWalking ? -1 : 0;
  const headBreathY = isIdleBreath ? 1 : 0;
  const swayX = isWalkA ? -1 : isWalkB ? 1 : 0;
  const blink = isIdleBreath;

  const hy = 9 + bobY + headBreathY; // Head top Y (head spans hy..hy+12 -> 13px tall!)
  const ty = 22 + bobY; // Torso top Y (torso spans ty..ty+9 -> 10px tall!)

  // 1. Tail (dragonkin / tiefling) behind body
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

  // 2. Back Cloak (when facing down / side)
  if (cloak && dir !== 'up') {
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

  // 3. Legs & Cuffed Leather Boots
  const leftFootY = 31 + (isWalkA ? -1 : isWalkB ? 1 : 0);
  const rightFootY = 31 + (isWalkB ? -1 : isWalkA ? 1 : 0);
  if (dir === 'down' || dir === 'up') {
    // Pants peeking beneath tunic
    p.rect(11, 30, 4, 2, '#3d3436');
    p.rect(17, 30, 4, 2, '#2e2628');
    // Left cuffed boot
    p.rect(11, leftFootY, 4, 4, LEATHER_RAMP.shadow);
    p.rect(11, leftFootY, 3, 3, LEATHER_RAMP.base);
    p.hline(11, leftFootY, 4, LEATHER_RAMP.highlight); // cuff
    p.hline(11, leftFootY + 3, 4, LEATHER_RAMP.outline); // sole
    // Right cuffed boot
    p.rect(17, rightFootY, 4, 4, LEATHER_RAMP.shadow);
    p.rect(17, rightFootY, 3, 3, LEATHER_RAMP.base);
    p.hline(17, rightFootY, 4, LEATHER_RAMP.highlight);
    p.hline(17, rightFootY + 3, 4, LEATHER_RAMP.outline);
  } else {
    const stride = isWalkA ? -2 : isWalkB ? 2 : 0;
    // Back boot
    p.rect(13 - stride, 31, 4, 4, LEATHER_RAMP.shadow);
    p.hline(13 - stride, 34, 4, LEATHER_RAMP.outline);
    // Front boot
    p.rect(15 + stride, 31, 4, 4, LEATHER_RAMP.base);
    p.hline(15 + stride, 31, 4, LEATHER_RAMP.highlight);
    p.hline(15 + stride, 34, 4, LEATHER_RAMP.outline);
  }

  // 4. Layered Tunic / Armor Torso with Collar, Folds, Belt & Pouch
  if (dir === 'down' || dir === 'up') {
    p.rect(10, ty, 12, 9, outfit.base);
    p.vline(10, ty + 1, 8, outfit.highlight);
    p.vline(11, ty + 1, 7, outfit.highlight);
    p.vline(21, ty + 1, 8, outfit.shadow);
    p.vline(20, ty + 2, 7, outfit.shadow);
    p.hline(10, ty + 8, 12, outfit.shadow);

    // Subtle fabric fold lines
    p.vline(14, ty + 2, 4, outfit.shadow);
    p.vline(18, ty + 2, 4, outfit.shadow);

    if (dir === 'down') {
      // Tailored crisp linen collar & V-neck trim (clean, never touching chin!)
      p.hline(12, ty, 8, '#ebe0cc');
      p.hline(13, ty + 1, 6, '#cfc0a7');
      p.rect(15, ty + 1, 2, 2, outfit.highlight);
    }

    // Leather belt + gilded buckle + side pouch
    p.hline(10, ty + 5, 12, LEATHER_RAMP.base);
    p.hline(10, ty + 6, 12, LEATHER_RAMP.shadow);
    if (dir === 'down') {
      p.rect(15, ty + 5, 2, 2, '#e8be5a');
      p.px(15, ty + 5, '#fff4b8');
      // Tiny leather belt pouch on hip
      p.rect(19, ty + 6, 2, 2, LEATHER_RAMP.highlight);
    }
  } else {
    p.rect(12, ty, 8, 9, outfit.base);
    const frontX = dir === 'left' ? 12 : 19;
    const backX = dir === 'left' ? 19 : 12;
    p.vline(frontX, ty, 9, outfit.highlight);
    p.vline(backX, ty, 9, outfit.shadow);
    p.hline(12, ty, 8, '#ebe0cc');
    p.hline(12, ty + 5, 8, LEATHER_RAMP.base);
    p.hline(12, ty + 6, 8, LEATHER_RAMP.shadow);
    p.px(frontX + (dir === 'left' ? 1 : -1), ty + 5, '#f2ca5c');
  }

  // Front Cloak drape when facing UP
  if (cloak && dir === 'up') {
    p.rect(9, ty + 1, 14, 11, cloak.base);
    p.vline(9, ty + 1, 11, cloak.highlight);
    p.vline(10, ty + 2, 10, cloak.highlight);
    p.vline(22, ty + 1, 11, cloak.shadow);
    p.vline(21, ty + 2, 10, cloak.shadow);
    p.vline(15, ty + 3, 8, cloak.shadow); // cloak vertical fold
    p.hline(10, ty + 10, 12, cloak.shadow);
    p.rect(10, ty + 1, 12, 2, cloak.highlight);
  }

  // 5. Sleeved Arms & Hands
  if (dir === 'down' || dir === 'up') {
    const lArmY = ty + 1 + (isWalkB ? -1 : 0);
    const rArmY = ty + 1 + (isWalkA ? -1 : 0);
    // Left arm + cuff + hand
    p.rect(7, lArmY, 3, 5, outfit.base);
    p.vline(7, lArmY, 4, outfit.highlight);
    p.hline(7, lArmY + 4, 3, LEATHER_RAMP.base); // cuff
    p.rect(7, lArmY + 5, 3, 2, skin.base);
    p.px(7, lArmY + 5, skin.highlight);
    // Right arm + cuff + hand
    p.rect(22, rArmY, 3, 5, outfit.shadow);
    p.vline(22, rArmY, 4, outfit.base);
    p.hline(22, rArmY + 4, 3, LEATHER_RAMP.shadow);
    p.rect(22, rArmY + 5, 3, 2, skin.shadow);
    p.px(23, rArmY + 5, skin.base);
  } else {
    const swing = isWalkA ? -1 : isWalkB ? 1 : 0;
    const ax = 14 + swing;
    p.rect(ax, ty + 1, 4, 5, outfit.base);
    p.vline(ax, ty + 1, 4, outfit.highlight);
    p.hline(ax, ty + 5, 4, LEATHER_RAMP.base);
    p.rect(ax, ty + 6, 3, 2, skin.base);
  }

  // 6. Cloak Shoulder Clasps & Optional Steel Pauldrons
  if (cloak && dir === 'down') {
    p.rect(9, ty, 3, 2, cloak.highlight);
    p.rect(20, ty, 3, 2, cloak.base);
    p.px(12, ty + 1, '#f2ca5c');
    p.px(19, ty + 1, '#f2ca5c');
  }
  if (appearance.hasPauldrons) {
    if (dir === 'down' || dir === 'up') {
      p.rect(7, ty, 4, 3, steel.base);
      p.hline(7, ty, 4, steel.highlight);
      p.hline(7, ty + 2, 4, steel.shadow);
      p.rect(21, ty, 4, 3, steel.shadow);
      p.hline(21, ty, 4, steel.base);
      p.hline(21, ty + 2, 4, steel.outline);
    } else {
      p.rect(13, ty, 5, 3, steel.base);
      p.hline(13, ty, 5, steel.highlight);
      p.hline(13, ty + 2, 5, steel.shadow);
    }
  }

  // 7. Expressive Sculpted Chibi Head (16px wide x 13px tall — smooth rounded contours!)
  if (dir === 'down' || dir === 'up') {
    p.rect(8, hy + 2, 16, 9, skin.base);
    p.rect(9, hy + 1, 14, 11, skin.base);
    p.hline(10, hy, 12, skin.highlight);
    p.hline(10, hy + 12, 12, skin.shadow); // gentle clean chin contour
    // Warm sunlit left rim & soft right shading
    p.vline(8, hy + 3, 7, skin.highlight);
    p.vline(9, hy + 2, 8, skin.highlight);
    p.vline(23, hy + 3, 7, skin.shadow);
    p.vline(22, hy + 4, 7, skin.shadow);
    p.hline(11, hy + 11, 10, skin.base); // keep chin clean (no mouth-smudge!)
  } else {
    const shift = dir === 'left' ? -1 : 1;
    p.rect(9 + shift, hy + 2, 14, 9, skin.base);
    p.rect(10 + shift, hy + 1, 12, 11, skin.base);
    p.hline(11 + shift, hy, 10, skin.highlight);
    p.hline(11 + shift, hy + 12, 10, skin.shadow);
    if (dir === 'left') {
      p.vline(9 + shift, hy + 3, 7, skin.highlight);
      p.vline(22 + shift, hy + 3, 7, skin.shadow);
    } else {
      p.vline(22 + shift, hy + 3, 7, skin.highlight);
      p.vline(9 + shift, hy + 3, 7, skin.shadow);
    }
  }

  // 8. Ancestry Ears & Horns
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
    // Subtle rounded human ears
    p.rect(7, hy + 6, 1, 3, skin.highlight);
    p.rect(24, hy + 6, 1, 3, skin.shadow);
  }

  if (ancestry.hasHorns === 'dragon') {
    p.rect(9, hy - 3, 2, 4, '#d9c598');
    p.px(8, hy - 4, '#f7ebd0');
    p.rect(21, hy - 3, 2, 4, '#b59d6e');
    p.px(23, hy - 4, '#d9c598');
  } else if (ancestry.hasHorns === 'tiefling') {
    // Sculpted curved tiefling horns
    p.rect(9, hy - 3, 2, 4, '#4a303a');
    p.rect(7, hy - 5, 2, 3, '#6e4957');
    p.px(6, hy - 4, '#301d25');
    p.rect(21, hy - 3, 2, 4, '#38222b');
    p.rect(23, hy - 5, 2, 3, '#5c3c48');
    p.px(25, hy - 4, '#2b1920');
  }

  // 9. Expressive High-Detail Face (Brows, 3x3 Eyes with Sclera + Iris + Glint, Warm Blush, Clean Expression!)
  if (dir === 'down') {
    // Warm rosy cheek pixels
    p.rect(9, hy + 9, 2, 1, skin.shadow);
    p.rect(21, hy + 9, 2, 1, skin.shadow);

    // Expressive eyebrows
    p.hline(10, hy + 5, 3, hair.shadow);
    p.hline(19, hy + 5, 3, hair.shadow);

    if (blink) {
      p.hline(10, hy + 8, 3, INK_DARK);
      p.hline(19, hy + 8, 3, INK_DARK);
    } else {
      // Left 3x3 detailed eye
      p.rect(10, hy + 6, 3, 3, '#fff9f2'); // crisp sclera
      p.rect(11, hy + 6, 2, 3, INK_DARK); // pupil + lash
      p.px(11, hy + 8, eye.color);
      p.px(12, hy + 8, eye.iris);
      p.px(11, hy + 6, '#ffffff'); // bright catchlight

      // Right 3x3 detailed eye
      p.rect(19, hy + 6, 3, 3, '#fff9f2');
      p.rect(19, hy + 6, 2, 3, INK_DARK);
      p.px(19, hy + 8, eye.iris);
      p.px(20, hy + 8, eye.color);
      p.px(19, hy + 6, '#ffffff');
    }

    // Subtle tiny nose highlight + gentle warm 2px smile (never a harsh black blotch!)
    p.px(15, hy + 8, skin.highlight);
    p.hline(15, hy + 10, 2, skin.shadow);

    if (ancestry.hasTusks) {
      p.px(13, hy + 10, '#f7f1e1');
      p.px(18, hy + 10, '#f7f1e1');
    }
  } else if (dir === 'left' || dir === 'right') {
    const ex = dir === 'left' ? 10 : 19;
    p.hline(ex, hy + 5, 3, hair.shadow);
    if (blink) {
      p.hline(ex, hy + 8, 3, INK_DARK);
    } else {
      p.rect(ex, hy + 6, 3, 3, '#fff9f2');
      const px = dir === 'left' ? ex : ex + 1;
      p.rect(px, hy + 6, 2, 3, INK_DARK);
      p.px(px, hy + 8, eye.iris);
      p.px(px, hy + 6, '#ffffff');
    }
    // Clean side cheek blush & tiny warm mouth corner
    const cheekX = dir === 'left' ? ex + 2 : ex - 1;
    p.px(cheekX, hy + 9, skin.shadow);
    p.px(dir === 'left' ? 10 : 21, hy + 10, skin.shadow);
  }

  // Dwarf sculpted braided beard
  if (ancestry.hasBeardByDefault && dir !== 'up') {
    if (dir === 'down') {
      p.rect(9, hy + 9, 14, 4, hair.base);
      p.rect(10, hy + 12, 12, 4, hair.shadow);
      p.rect(12, hy + 14, 8, 3, hair.base);
      p.hline(11, hy + 9, 10, hair.highlight);
      p.vline(13, hy + 11, 5, hair.highlight);
      p.vline(18, hy + 11, 5, hair.highlight);
      // Gilded twin beard clasps
      p.rect(14, hy + 14, 4, 1, '#f2ca5c');
    } else {
      const bx = dir === 'left' ? 8 : 17;
      p.rect(bx, hy + 9, 7, 5, hair.base);
      p.rect(bx + 1, hy + 13, 5, 3, hair.shadow);
      p.hline(bx + 1, hy + 10, 4, hair.highlight);
    }
  }

  // 10. Detailed Sculpted Hair (multi-tone volume, bangs & flowing locks!)
  if (appearance.hairStyle !== 'bald' && ancestry.hasHorns !== 'dragon') {
    drawHair(p, appearance.hairStyle, hair, dir, hy, swayX);
  } else if (ancestry.hasHorns === 'dragon') {
    p.rect(15, hy - 2, 2, 3, skin.highlight);
    if (dir === 'up') p.rect(15, hy, 2, 10, skin.highlight);
  }

  // 11. Headgear & Accessories
  drawAccessory(p, appearance.accessory, dir, hy, ty, cloak);

  // 12. Handheld or Sheathed Weapon (peaceful tucked scabbard/sling in safe towns!)
  if (appearance.weapon !== 'none') {
    const keepDrawnInTown = appearance.weapon === 'lute' || appearance.weapon === 'hammer';
    if (opts.sheathed && !keepDrawnInTown) {
      drawSheathedWeapon(p, appearance.weapon, runeGlow, dir, ty);
    } else {
      drawWeapon(p, appearance.weapon, steel, runeGlow, dir, ty, isWalkA, isWalkB);
    }
  }

  // Crisp 1px warm ink outline around entire sprite
  p.outlineRegion(0, 0, CHAR_FRAME_W, CHAR_FRAME_H, INK_DARK);

  target.blitFrom(p, 0, 0, CHAR_FRAME_W, CHAR_FRAME_H, offsetX, offsetY);
}

function drawHair(
  p: PixelCanvas,
  style: CharacterAppearance['hairStyle'],
  hair: ColorRamp,
  dir: Direction,
  hy: number,
  swayX: number,
): void {
  if (dir === 'up') {
    // Full sculpted back of head
    p.rect(8, hy - 1, 16, 12, hair.base);
    p.hline(10, hy - 2, 12, hair.highlight);
    p.hline(9, hy, 14, hair.highlight);
    p.hline(10, hy + 2, 12, hair.highlight); // crown sheen band
    p.rect(8, hy + 8, 16, 4, hair.shadow);
    p.vline(8, hy + 1, 9, hair.highlight);
    p.vline(23, hy + 1, 9, hair.shadow);

    if (style === 'long' || style === 'braided') {
      p.rect(8, hy + 10, 16, 7, hair.base);
      p.rect(9, hy + 15, 14, 2, hair.shadow);
      p.vline(11, hy + 11, 5, hair.highlight);
      p.vline(20, hy + 11, 5, hair.shadow);
      if (style === 'braided') {
        p.rect(13, hy + 15, 6, 4, hair.highlight);
        p.hline(14, hy + 18, 4, '#e8be5a');
      }
    } else if (style === 'ponytail') {
      p.rect(13, hy + 8, 6, 2, '#e8be5a');
      p.rect(13 + swayX, hy + 10, 6, 8, hair.base);
      p.rect(14 + swayX, hy + 11, 3, 5, hair.highlight);
      p.rect(14 + swayX, hy + 17, 4, 2, hair.shadow);
    } else if (style === 'spiky') {
      p.rect(10, hy - 4, 3, 3, hair.highlight);
      p.rect(15, hy - 5, 3, 4, hair.highlight);
      p.rect(20, hy - 4, 2, 3, hair.base);
    }
    return;
  }

  // Sculpted top crown + sheen band (Front & Side)
  p.rect(8, hy - 2, 16, 6, hair.base);
  p.hline(10, hy - 3, 12, hair.highlight);
  p.hline(10, hy - 1, 11, hair.highlight);
  p.hline(9, hy + 1, 14, hair.shadow);

  if (style === 'tousled') {
    // Sweeping expressive bangs & side locks (inspired by the tavern heroes!)
    p.rect(7, hy, 3, 8, hair.base);
    p.vline(7, hy + 1, 6, hair.highlight);
    p.rect(22, hy, 3, 8, hair.shadow);
    p.rect(10, hy + 2, 3, 3, hair.base);
    p.rect(14, hy + 2, 3, 4, hair.highlight);
    p.rect(18, hy + 2, 4, 3, hair.base);
    p.px(12, hy - 4, hair.highlight);
    p.px(17, hy - 4, hair.base);
  } else if (style === 'long') {
    // Flowing locks framing both cheeks down over shoulders
    p.rect(6, hy, 3, 14, hair.base);
    p.vline(6, hy + 1, 12, hair.highlight);
    p.rect(23, hy, 3, 14, hair.shadow);
    p.vline(24, hy + 2, 10, hair.base);
    p.rect(9, hy + 2, 4, 3, hair.highlight);
    p.rect(18, hy + 2, 4, 3, hair.base);
  } else if (style === 'braided') {
    p.rect(6, hy, 3, 13, hair.base);
    p.vline(7, hy + 2, 10, hair.highlight);
    p.rect(23, hy, 3, 13, hair.shadow);
    // Golden braid ties
    p.hline(6, hy + 11, 3, '#f2ca5c');
    p.hline(23, hy + 11, 3, '#f2ca5c');
    p.hline(10, hy + 2, 12, hair.highlight);
  } else if (style === 'spiky') {
    p.rect(7, hy - 1, 2, 6, hair.base);
    p.rect(23, hy - 1, 2, 6, hair.shadow);
    p.rect(9, hy - 5, 3, 3, hair.highlight);
    p.rect(14, hy - 6, 4, 4, hair.highlight);
    p.rect(19, hy - 5, 3, 3, hair.base);
    p.rect(11, hy + 3, 2, 2, hair.shadow);
    p.rect(16, hy + 3, 2, 3, hair.base);
    p.rect(20, hy + 3, 2, 2, hair.shadow);
  } else if (style === 'bob') {
    p.rect(6, hy, 3, 10, hair.base);
    p.vline(7, hy + 1, 8, hair.highlight);
    p.rect(23, hy, 3, 10, hair.shadow);
    p.rect(9, hy + 2, 14, 3, hair.base);
    p.hline(10, hy + 1, 12, hair.highlight);
  } else if (style === 'ponytail') {
    p.rect(8, hy, 16, 4, hair.base);
    p.hline(10, hy - 1, 11, hair.highlight);
    p.rect(7, hy + 1, 2, 6, hair.base);
    p.rect(23, hy + 1, 2, 6, hair.shadow);
    if (dir === 'left' || dir === 'right') {
      const px = dir === 'left' ? 23 : 5;
      p.rect(px, hy + 3, 4, 9, hair.base);
      p.vline(px + 1, hy + 4, 7, hair.highlight);
      p.hline(px, hy + 3, 4, '#e8be5a');
    } else {
      p.rect(23, hy + 4, 3, 8, hair.shadow);
      p.vline(24, hy + 5, 6, hair.base);
    }
  }
}

function drawAccessory(
  p: PixelCanvas,
  acc: CharacterAppearance['accessory'],
  dir: Direction,
  hy: number,
  ty: number,
  cloak: ColorRamp | null,
): void {
  if (acc === 'none') return;

  if (acc === 'wanderer_hat') {
    // Classic wide-brimmed fantasy wizard/wanderer hat with tilted point & gold buckle!
    const hatDark = '#24293b';
    const hatMid = '#3b4461';
    const hatLight = '#5e6d96';
    p.hline(3, hy + 2, 26, hatDark);
    p.hline(4, hy + 1, 24, hatMid);
    p.hline(6, hy, 20, hatLight);
    p.rect(9, hy - 4, 14, 4, hatMid);
    p.rect(11, hy - 7, 10, 3, hatLight);
    p.rect(14, hy - 9, 6, 2, hatLight);
    p.rect(18, hy - 8, 3, 2, hatMid); // playful tip droop
    // Leather hatband & brass clasp
    p.hline(9, hy - 1, 14, '#c78c38');
    p.rect(14, hy - 2, 3, 2, '#ffe48f');
  } else if (acc === 'hood') {
    const hRamp = cloak ?? CLOAK_RAMPS[1]!;
    p.rect(7, hy - 3, 18, 5, hRamp.base);
    p.hline(9, hy - 3, 14, hRamp.highlight);
    p.rect(6, hy + 1, 3, 10, hRamp.shadow);
    p.rect(23, hy + 1, 3, 10, hRamp.shadow);
    if (dir === 'up') {
      p.rect(7, hy - 2, 18, 14, hRamp.base);
      p.rect(10, hy, 12, 9, hRamp.highlight);
      p.hline(8, hy + 11, 16, hRamp.shadow);
    }
  } else if (acc === 'shinobi_mask') {
    // Sleek assassin cowl + lower cloth face-wrap + crimson neck sash
    p.rect(7, hy - 3, 18, 5, '#272b3d');
    p.hline(9, hy - 3, 14, '#47506e');
    p.rect(6, hy + 1, 3, 11, '#1e2130');
    p.rect(23, hy + 1, 3, 11, '#1e2130');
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
  } else if (acc === 'eyepatch' && dir === 'down') {
    p.hline(9, hy + 5, 14, '#2e2226');
    p.rect(19, hy + 6, 3, 3, '#2e2226');
    p.px(19, hy + 6, '#59454c');
  }
}

/**
 * Renders a relaxed, tucked scabbard or slung back-hilt for safe town idling
 * so characters never look stiff waving upright weapons in the village square.
 */
function drawSheathedWeapon(
  p: PixelCanvas,
  weapon: CharacterAppearance['weapon'],
  runeGlow: { core: string; glow: string } | null,
  dir: Direction,
  ty: number,
): void {
  if (weapon === 'sword' || weapon === 'dagger') {
    if (dir === 'down') {
      // Small tucked leather scabbard & brass pommel resting quietly at left hip
      p.rect(9, ty + 5, 2, 4, LEATHER_RAMP.shadow);
      p.px(8, ty + 4, '#e3ad42');
      if (runeGlow) p.px(9, ty + 5, runeGlow.core);
    } else if (dir === 'up') {
      // Diagonal scabbard slung across back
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
      // Slung peacefully across back
      p.vline(19, ty - 2, 11, '#754b32');
      if (weapon === 'staff') {
        p.rect(18, ty - 4, 3, 2, runeGlow ? runeGlow.glow : '#48b8d6');
      }
    }
  }
}

function drawWeapon(
  p: PixelCanvas,
  weapon: CharacterAppearance['weapon'],
  steel: ColorRamp,
  runeGlow: { core: string; glow: string } | null,
  dir: Direction,
  ty: number,
  isWalkA: boolean,
  isWalkB: boolean,
): void {
  const swing = isWalkA ? -1 : isWalkB ? 1 : 0;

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

  const wx = dir === 'left' ? 5 : 24;
  const wy = ty + 3 + swing;

  if (weapon === 'sword') {
    // Gleaming detailed longsword with fuller, crossguard & pommel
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
    // Carved golden cradle + glowing crystal finial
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

/**
 * Builds and caches a Phaser spritesheet texture + idle/walk animations for any CharacterAppearance.
 */
export function ensureCharacterSheet(
  scene: Phaser.Scene,
  appearance: CharacterAppearance,
  opts: SheetOptions = {},
): string {
  const key = getAppearanceKey(appearance, opts);
  if (scene.textures.exists(key)) return key;

  const sheet = new PixelCanvas(CHAR_FRAME_W * 4, CHAR_FRAME_H * 4);
  for (let row = 0; row < DIRECTIONS.length; row++) {
    const dir = DIRECTIONS[row]!;
    for (let col = 0; col < 4; col++) {
      drawCharacterFrame(sheet, col * CHAR_FRAME_W, row * CHAR_FRAME_H, appearance, dir, col, opts);
    }
  }

  const tex = scene.textures.addSpriteSheet(key, sheet.canvas as unknown as HTMLImageElement, {
    frameWidth: CHAR_FRAME_W,
    frameHeight: CHAR_FRAME_H,
  });
  tex?.setFilter(Phaser.Textures.FilterMode.NEAREST);

  DIRECTIONS.forEach((dir, row) => {
    const base = row * 4;
    const idleKey = `${key}_idle_${dir}`;
    if (!scene.anims.exists(idleKey)) {
      scene.anims.create({
        key: idleKey,
        frames: [
          { key, frame: base + 0, duration: 950 },
          { key, frame: base + 0, duration: 950 },
          { key, frame: base + 2, duration: 220 },
        ],
        repeat: -1,
      });
    }

    const walkKey = `${key}_walk_${dir}`;
    if (!scene.anims.exists(walkKey)) {
      scene.anims.create({
        key: walkKey,
        frames: [
          { key, frame: base + 1 },
          { key, frame: base + 0 },
          { key, frame: base + 3 },
          { key, frame: base + 0 },
        ],
        frameRate: 8,
        repeat: -1,
      });
    }
  });

  return key;
}

/**
 * Renders a crisp zoomed-in character full-body or portrait preview as a data URL
 * for React UI (Character Creator, Dialogue Portraits, Gear Screen, Chronicle).
 */
export function renderCharacterPreviewDataUrl(
  appearance: CharacterAppearance,
  dir: Direction = 'down',
  frameIdx = 0,
  scale = 4,
): string {
  const frame = new PixelCanvas(CHAR_FRAME_W, CHAR_FRAME_H);
  drawCharacterFrame(frame, 0, 0, appearance, dir, frameIdx);

  const out = document.createElement('canvas');
  out.width = CHAR_FRAME_W * scale;
  out.height = CHAR_FRAME_H * scale;
  const ctx = out.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(frame.canvas, 0, 0, out.width, out.height);
  }
  return out.toDataURL('image/png');
}
