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
  hideDrawnWeapon?: boolean;
  isPlayer?: boolean;
}

export function getAppearanceKey(
  appearance: CharacterAppearance,
  opts: SheetOptions = {},
): string {
  return [
    'char32',
    appearance.ancestry,
    appearance.bodyFrame ?? 'male',
    appearance.skinIndex,
    appearance.hairStyle,
    appearance.hairColorIndex,
    appearance.eyeColorIndex,
    appearance.outfitColorIndex,
    appearance.outfitStyle ?? 'tunic',
    appearance.cloakColorIndex,
    appearance.cloakStyle ?? 'cape',
    appearance.accessory,
    appearance.weapon,
    appearance.hasPauldrons ? 'p1' : 'p0',
    appearance.weaponTier ?? 0,
    appearance.weaponRune ?? 'none',
    opts.sheathed ? 'sh1' : 'sh0',
    opts.hideDrawnWeapon ? 'hw1' : 'hw0',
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

  const isFemale = appearance.bodyFrame === 'female';
  const outfitStyle = appearance.outfitStyle ?? 'tunic';
  const cloakStyle = appearance.cloakStyle ?? 'cape';

  const bobY = isWalking ? -1 : 0;
  const headBreathY = isIdleBreath ? 1 : 0;
  const swayX = isWalkA ? -1 : isWalkB ? 1 : 0;
  const blink = isIdleBreath;

  const hy = 9 + bobY + headBreathY; // Head top Y (head spans hy..hy+12 -> 13px tall!)
  const ty = 22 + bobY; // Torso top Y (torso spans ty..ty+9 -> 10px tall!)

  // 0. Back-slung sword pommel peeking above shoulder when sheathed (Monster-Hunter / Greatsword iconic silhouette!)
  if (
    opts.sheathed &&
    (appearance.weapon === 'silver_sword' || appearance.weapon === 'greatsword') &&
    dir !== 'up'
  ) {
    const pommelColor = appearance.weapon === 'silver_sword' ? '#eef5ff' : '#e3ad42';
    const guardColor = appearance.weapon === 'silver_sword' ? '#b3c4de' : '#d9a441';
    if (dir === 'down') {
      // Diagonal pommel & angled crossguard peeking over right shoulder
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

  // 2. Back Cloak (when facing down / side — supports Cape, Fluttering Scarf, Fur Mantle & Asymmetric Shoulder Cape!)
  if (cloak && dir !== 'up') {
    if (cloakStyle === 'long_scarf') {
      // Fluttering asymmetrical shinobi scarf trailing dramatically off one side!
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
      // Asymmetric Monster-Hunter shoulder half-cape (drapes off left side, leaving right clear for sword!)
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
      // Full Cape or Heavy Fur-Lined Mantle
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

  // 2b. Rear Flowing Hair Layer (drawn behind torso/shoulders so Long & High Ponytail jut cleanly past the silhouette!)
  if (appearance.hairStyle !== 'bald' && ancestry.hasHorns !== 'dragon' && dir !== 'up') {
    drawBackHair(p, appearance.hairStyle, hair, dir, hy, ty, swayX);
  }

  // 3. Legs & Sleek Fitted Dark Leather Boots (Male = wider sturdy stance; Female = sleeker closer stance)
  const leftFootY = 31 + (isWalkA ? -1 : isWalkB ? 1 : 0);
  const rightFootY = 31 + (isWalkB ? -1 : isWalkA ? 1 : 0);
  const bootShadow = '#2b1e1c';
  const bootBase = '#4a332e';
  const bootHi = '#6e4f45';
  if (dir === 'down' || dir === 'up') {
    const lLegX = isFemale ? 11 : 10;
    const rLegX = isFemale ? 17 : 18;
    const legW = 4;
    // Fitted dark trousers
    p.rect(lLegX, 29, legW, 3, '#29242b');
    p.rect(rLegX, 29, legW, 3, '#1f1b21');
    // Left boot
    p.rect(lLegX, leftFootY, legW, 4, bootShadow);
    p.rect(lLegX, leftFootY, 3, 3, bootBase);
    p.hline(lLegX, leftFootY, legW, bootHi);
    p.hline(lLegX, leftFootY + 3, legW, INK_DARK);
    // Right boot
    p.rect(rLegX, rightFootY, legW, 4, bootShadow);
    p.rect(rLegX, rightFootY, 3, 3, bootBase);
    p.hline(rLegX, rightFootY, legW, bootHi);
    p.hline(rLegX, rightFootY + 3, legW, INK_DARK);
  } else {
    const stride = isWalkA ? -2 : isWalkB ? 2 : 0;
    p.rect(13 - stride, 31, 4, 4, bootShadow);
    p.hline(13 - stride, 34, 4, INK_DARK);
    p.rect(15 + stride, 31, 4, 4, bootBase);
    p.hline(15 + stride, 31, 4, bootHi);
    p.hline(15 + stride, 34, 4, INK_DARK);
  }

  // 4. Layered Torso (Unmistakably Distinct Male Broad vs. Female Tapered Waist + Flared Skirt Hem!)
  const sashMain =
    appearance.outfitColorIndex === 2 || appearance.outfitColorIndex === 0 ? '#3a3e4f' : '#9c2d3c';
  const sashHi =
    appearance.outfitColorIndex === 2 || appearance.outfitColorIndex === 0 ? '#5c6278' : '#cf4c5c';
  const sashDark =
    appearance.outfitColorIndex === 2 || appearance.outfitColorIndex === 0 ? '#232530' : '#631b26';

  if (dir === 'down' || dir === 'up') {
    const coatExtraH = outfitStyle === 'hunter_coat' ? 2 : 0;

    if (isFemale) {
      // FEMALE GEOMETRY: Slim 10px shoulders -> cinched 8px hourglass waist -> flared 12px tunic skirt/hem!
      p.rect(11, ty, 10, 4, outfit.base); // slim upper bodice
      p.vline(11, ty, 4, outfit.highlight);
      p.vline(20, ty, 4, outfit.shadow);

      p.rect(12, ty + 4, 8, 2, outfit.base); // clearly tapered waist (8px!)
      p.vline(12, ty + 4, 2, outfit.highlight);
      p.vline(19, ty + 4, 2, outfit.shadow);

      // Flared skirt / tunic hem widening to 12px (immediately readable from front & back!)
      p.rect(11, ty + 6, 10, 1, outfit.base);
      p.rect(10, ty + 7, 12, 3 + coatExtraH, outfit.base);
      p.vline(10, ty + 7, 3 + coatExtraH, outfit.highlight);
      p.vline(11, ty + 6, 4 + coatExtraH, outfit.highlight);
      p.vline(21, ty + 7, 3 + coatExtraH, outfit.shadow);
      p.vline(20, ty + 6, 4 + coatExtraH, outfit.shadow);
      p.vline(14, ty + 7, 2 + coatExtraH, outfit.shadow); // skirt pleat
      p.vline(17, ty + 7, 2 + coatExtraH, outfit.shadow);
      p.hline(10, ty + 9 + coatExtraH, 12, outfit.shadow);
    } else {
      // MALE GEOMETRY: Broad 12px squared shoulders & athletic straight torso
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
      // SLEEK FITTED METIN 2-STYLE STARTER TUNIC (fitted V-neck cross-wrap collar + trim angled sash!)
      if (dir === 'down') {
        // Fitted cross-wrapped V-neck lapel & crisp dark trim (zero puffy peasant ruffle!)
        p.px(13, ty, outfit.shadow);
        p.px(14, ty + 1, outfit.shadow);
        p.px(18, ty, outfit.shadow);
        p.px(17, ty + 1, outfit.shadow);
        p.rect(15, ty, 2, 2, '#dfd4c0'); // clean under-tunic V peek
        p.px(15, ty + 2, outfit.shadow);
        p.px(16, ty + 2, outfit.highlight); // diagonal wrap fold
        p.px(17, ty + 3, outfit.shadow);
      } else {
        // Clean fitted shoulder seam from back
        p.hline(isFemale ? 11 : 10, ty, isFemale ? 10 : 12, outfit.shadow);
      }

      // Trim angled cloth sash / waist belt + dangling knot accent
      p.hline(waistX, waistY, waistW, sashMain);
      p.hline(waistX, waistY + 1, waistW, sashDark);
      p.hline(waistX + 1, waistY, Math.max(4, waistW - 3), sashHi);
      if (dir === 'down') {
        // Subtle angled sash knot & short fluttering sash end on left hip
        p.rect(13, waistY, 2, 2, sashHi);
        p.px(13, waistY + 2, sashMain);
        p.px(12, waistY + 3, sashDark);
      }
    }
  } else {
    const coatExtraH = outfitStyle === 'hunter_coat' ? 2 : 0;
    const frontX = dir === 'left' ? 12 : 19;
    const backX = dir === 'left' ? 19 : 12;
    if (isFemale) {
      // Side silhouette: slimmer bodice -> cinched waist -> flared tunic skirt hem!
      const bx = dir === 'left' ? 13 : 12;
      p.rect(bx, ty, 7, 4, outfit.base);
      p.rect(bx + (dir === 'left' ? 1 : 0), ty + 4, 6, 2, outfit.base);
      p.rect(12, ty + 6, 8, 4 + coatExtraH, outfit.base);
      p.vline(frontX, ty + 6, 4 + coatExtraH, outfit.highlight);
      p.vline(backX, ty + 6, 4 + coatExtraH, outfit.shadow);
      p.hline(bx + (dir === 'left' ? 1 : 0), ty + 4, 6, sashMain);
      p.hline(bx + (dir === 'left' ? 1 : 0), ty + 5, 6, sashDark);
    } else {
      p.rect(12, ty, 8, 9 + coatExtraH, outfit.base);
      p.vline(frontX, ty, 9 + coatExtraH, outfit.highlight);
      p.vline(backX, ty, 9 + coatExtraH, outfit.shadow);
      p.hline(12, ty, 8, outfitStyle === 'hunter_coat' ? '#474b61' : outfit.shadow);
      p.hline(12, ty + 5, 8, outfitStyle === 'tunic' ? sashMain : LEATHER_RAMP.base);
      p.hline(12, ty + 6, 8, outfitStyle === 'tunic' ? sashDark : LEATHER_RAMP.shadow);
    }
  }

  // Front Cloak drape when facing UP
  if (cloak && dir === 'up') {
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
  }

  // 5. Sleeved Arms, Darker Fitted Wrist Wraps & Hands (Male = 3px broader arms; Female = 2px slender sleeves!)
  const cuffColor =
    outfitStyle === 'brigandine'
      ? steel.base
      : outfitStyle === 'shinobi_wrap' || outfitStyle === 'tunic'
        ? '#2c2730'
        : LEATHER_RAMP.base;
  if (dir === 'down' || dir === 'up') {
    const lArmY = ty + 1 + (isWalkB ? -1 : 0);
    const rArmY = ty + 1 + (isWalkA ? -1 : 0);
    if (isFemale) {
      // Narrower 2px feminine sleeves tucked closely against slimmer shoulders
      p.rect(9, lArmY, 2, 5, outfit.base);
      p.vline(9, lArmY, 4, outfit.highlight);
      p.rect(9, lArmY + 3, 2, 2, cuffColor);
      p.rect(9, lArmY + 5, 2, 2, skin.base);

      p.rect(21, rArmY, 2, 5, outfit.shadow);
      p.vline(21, rArmY, 4, outfit.base);
      p.rect(21, rArmY + 3, 2, 2, cuffColor);
      p.rect(21, rArmY + 5, 2, 2, skin.shadow);
    } else {
      // Broader 3px masculine shoulders & arms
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
    const swing = isWalkA ? -1 : isWalkB ? 1 : 0;
    const ax = 14 + swing;
    const aw = isFemale ? 3 : 4;
    p.rect(ax, ty + 1, aw, 5, outfit.base);
    p.vline(ax, ty + 1, 4, outfit.highlight);
    p.rect(ax, ty + 4, aw, 2, cuffColor);
    p.rect(ax, ty + 6, Math.max(2, aw - 1), 2, skin.base);
  }

  // 6. Cloak Shoulder Clasps, Fur Mantle Collar, Scarf Neck-Wrap & Steel Pauldrons
  if (cloak && dir === 'down') {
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
  if (appearance.hasPauldrons) {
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

  // 7. Expressive Sculpted Chibi Head (Male = stronger angular jaw; Female = softer tapered chin!)
  if (dir === 'down' || dir === 'up') {
    p.rect(8, hy + 2, 16, 8, skin.base);
    p.rect(9, hy + 1, 14, 9, skin.base);
    p.hline(10, hy, 12, skin.highlight);
    if (isFemale) {
      // Softly tapered feminine chin contour
      p.hline(10, hy + 10, 12, skin.base);
      p.hline(11, hy + 11, 10, skin.base);
      p.hline(12, hy + 12, 8, skin.shadow);
    } else {
      // Straight angular masculine jawline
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

  // 9. Distinct Male Focused vs. Female Winged-Lash Expressive Eyes & Cheek Tone!
  if (dir === 'down') {
    // Cheek blush (warmer rosy accent on female)
    p.rect(9, hy + 9, 2, 1, isFemale ? '#d9888a' : skin.shadow);
    p.rect(21, hy + 9, 2, 1, isFemale ? '#d9888a' : skin.shadow);

    if (isFemale) {
      // Soft arched brows
      p.hline(10, hy + 4, 2, hair.shadow);
      p.px(12, hy + 5, hair.shadow);
      p.hline(20, hy + 4, 2, hair.shadow);
      p.px(19, hy + 5, hair.shadow);

      if (blink) {
        p.hline(10, hy + 8, 3, INK_DARK);
        p.px(9, hy + 7, INK_DARK);
        p.hline(19, hy + 8, 3, INK_DARK);
        p.px(22, hy + 7, INK_DARK);
      } else {
        // Larger 4px tall expressive eyes + winged outer eyelashes!
        p.rect(10, hy + 6, 3, 4, '#fff9f2');
        p.hline(10, hy + 6, 3, INK_DARK); // upper lash line
        p.px(9, hy + 6, INK_DARK);
        p.px(8, hy + 5, INK_DARK); // winged outer lash flick!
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
      // Straight angular masculine brow + crisp focused 3x3 eyes with straight dark top lash line
      p.hline(10, hy + 5, 3, hair.shadow);
      p.hline(19, hy + 5, 3, hair.shadow);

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
    p.hline(ex, hy + (isFemale ? 4 : 5), 3, hair.shadow);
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

  // 12. Handheld or Sheathed Weapon (decoupled WeaponRenderer handles live combat swings when hideDrawnWeapon=true!)
  if (appearance.weapon !== 'none') {
    const keepDrawnInTown = appearance.weapon === 'lute' || appearance.weapon === 'hammer';
    if (opts.sheathed && !keepDrawnInTown) {
      drawSheathedWeapon(p, appearance.weapon, runeGlow, dir, ty);
    } else if (!opts.hideDrawnWeapon) {
      drawWeapon(p, appearance.weapon, steel, runeGlow, dir, ty, isWalkA, isWalkB);
    }
  }

  // Crisp 1px warm ink outline around entire sprite
  p.outlineRegion(0, 0, CHAR_FRAME_W, CHAR_FRAME_H, INK_DARK);

  target.blitFrom(p, 0, 0, CHAR_FRAME_W, CHAR_FRAME_H, offsetX, offsetY);
}

/**
 * Rear hair layer rendered behind the body/head so High Ponytail, Long Side-Swept,
 * and Warrior Topknot tails visibly spill past the head & shoulder boundaries.
 */
function drawBackHair(
  p: PixelCanvas,
  style: CharacterAppearance['hairStyle'],
  hair: ColorRamp,
  dir: Direction,
  hy: number,
  ty: number,
  swayX: number,
): void {
  if (style === 'ponytail') {
    if (dir === 'down') {
      // Dramatic high ninja ponytail jutting cleanly out past the upper-right outline!
      p.rect(22, hy - 2, 3, 2, '#b83240'); // visible crimson tie
      p.rect(24, hy - 3, 4, 4, hair.base);
      p.hline(24, hy - 3, 3, hair.highlight);
      p.rect(25, hy + 1, 4, 5, hair.base);
      p.vline(26, hy, 5, hair.highlight);
      p.vline(28, hy + 2, 5, hair.shadow);
      p.rect(26 + (swayX > 0 ? 1 : 0), hy + 6, 3, 5, hair.shadow);
      p.vline(26 + (swayX > 0 ? 1 : 0), hy + 6, 4, hair.base);
      p.px(28 + (swayX > 0 ? 1 : 0), hy + 11, hair.shadow); // tapered sharp tip
    } else {
      // Side view: long swept ninja tail arcing dramatically behind the skull!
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
      p.px(tieX + s * 4, hy + 9, hair.base); // secondary forked tip
    }
  } else if (style === 'long') {
    if (dir === 'down') {
      // Lush layered rear hair spilling past BOTH shoulders down to mid-back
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
    // Crisp hanging warrior tail jutting cleanly out behind the raised knot in side view!
    const isLeft = dir === 'left';
    const kx = isLeft ? 20 : 8;
    const s = isLeft ? 1 : -1;
    p.rect(kx + s * 2, hy - 5, 4, 3, hair.base);
    p.hline(kx + s * 2, hy - 5, 3, hair.highlight);
    p.rect(kx + s * 3, hy - 2, 3, 5, hair.shadow);
    p.px(kx + s * 4, hy + 3, hair.shadow);
  }
}

/**
 * 5 bold, boundary-breaking Metin 2 / anime-RPG hair silhouettes with 3-tone glossy lock shading
 * (plus preserved NPC styles 'braided' & 'bob' for town characters).
 */
function drawHair(
  p: PixelCanvas,
  style: CharacterAppearance['hairStyle'],
  hair: ColorRamp,
  dir: Direction,
  hy: number,
  swayX: number,
): void {
  // ---------------- BACK VIEW (dir === 'up') ----------------
  if (dir === 'up') {
    p.rect(8, hy - 1, 16, 11, hair.base);
    p.hline(10, hy - 2, 12, hair.highlight);
    p.hline(9, hy + 1, 14, hair.highlight);
    p.rect(8, hy + 8, 16, 3, hair.shadow);
    p.vline(8, hy + 1, 8, hair.highlight);
    p.vline(23, hy + 1, 8, hair.shadow);

    if (style === 'ponytail') {
      // High crimson tie + dramatic swaying layered ninja ponytail cascading past shoulders!
      p.rect(12, hy - 2, 8, 3, hair.highlight);
      p.rect(13, hy + 1, 6, 2, '#b83240'); // high crimson wrap
      p.rect(12 + swayX, hy + 3, 8, 10, hair.base);
      p.rect(11 + swayX, hy + 5, 10, 7, hair.base);
      p.vline(13 + swayX, hy + 3, 9, hair.highlight);
      p.vline(15 + swayX, hy + 4, 9, hair.highlight);
      p.vline(19 + swayX, hy + 4, 9, hair.shadow);
      p.rect(13 + swayX, hy + 12, 6, 4, hair.shadow);
      p.px(12 + swayX, hy + 14, hair.shadow);
      p.px(18 + swayX, hy + 15, hair.shadow);
      p.px(15 + swayX, hy + 16, hair.shadow); // pointed center tip
    } else if (style === 'spiky') {
      // Jagged multi-point rogue spikes jutting high & wide!
      p.rect(7, hy - 4, 4, 4, hair.highlight);
      p.px(6, hy - 5, hair.highlight);
      p.rect(12, hy - 6, 4, 5, hair.highlight);
      p.px(13, hy - 7, hair.highlight);
      p.rect(17, hy - 5, 4, 4, hair.base);
      p.px(21, hy - 6, hair.highlight);
      // Kicked-out side & nape spikes
      p.rect(5, hy + 2, 3, 3, hair.base);
      p.px(4, hy + 3, hair.highlight);
      p.rect(24, hy + 2, 3, 3, hair.shadow);
      p.px(27, hy + 3, hair.shadow);
      p.rect(7, hy + 9, 3, 3, hair.shadow);
      p.rect(22, hy + 9, 3, 3, hair.shadow);
      p.rect(14, hy + 10, 4, 3, hair.shadow);
    } else if (style === 'long') {
      // Sleek layered long hair tapering gracefully past the shoulders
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
      // Raised Eastern bladesman topknot + crimson tie + short flicked rear warrior tail!
      p.rect(13, hy - 6, 6, 4, hair.base);
      p.hline(14, hy - 7, 4, hair.highlight);
      p.hline(13, hy - 3, 6, '#b83240');
      p.rect(13 + swayX, hy - 1, 6, 7, hair.highlight);
      p.rect(14 + swayX, hy + 4, 4, 4, hair.shadow);
      p.px(15 + swayX, hy + 8, hair.shadow);
    } else if (style === 'tousled') {
      // Windswept feathered rogue back tufts (breaks outline cleanly!)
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

  // ---------------- FRONT & SIDE VIEWS (NO FLAT HELMET SLAB!) ----------------
  if (style === 'ponytail') {
    // 1. SHARP HIGH PONYTAIL — Slept off forehead + sharp angled bang + dramatic side/back tail (from drawBackHair)
    p.rect(8, hy - 2, 16, 4, hair.base);
    p.hline(10, hy - 3, 12, hair.highlight);
    p.hline(11, hy - 1, 10, hair.highlight);
    p.hline(9, hy + 1, 14, hair.shadow);
    // Slicked temple sides
    p.rect(7, hy, 2, 6, hair.base);
    p.vline(7, hy + 1, 4, hair.highlight);
    p.rect(23, hy, 2, 6, hair.shadow);
    // Sharp asymmetrical swept bang angling across one brow!
    if (dir === 'down') {
      p.rect(11, hy + 1, 4, 2, hair.highlight);
      p.rect(15, hy + 1, 5, 3, hair.base);
      p.rect(18, hy + 3, 4, 2, hair.shadow);
      p.px(21, hy + 5, hair.shadow); // pointed tip over right brow
      p.px(9, hy + 2, hair.highlight);
    } else {
      const fx = dir === 'left' ? 8 : 19;
      p.rect(fx, hy + 1, 5, 3, hair.highlight);
      p.px(dir === 'left' ? fx : fx + 4, hy + 4, hair.base);
    }
  } else if (style === 'spiky') {
    // 2. SPIKY SWEPT ROGUE — Jagged multi-point top/side spikes breaking well outside the skull!
    p.rect(8, hy - 2, 16, 4, hair.base);
    p.hline(9, hy - 1, 14, hair.shadow);
    // Dramatic jagged top spikes (reaching hy-7!)
    p.rect(7, hy - 5, 3, 4, hair.highlight);
    p.px(6, hy - 6, hair.highlight);
    p.rect(11, hy - 6, 4, 5, hair.base);
    p.rect(12, hy - 7, 2, 3, hair.highlight);
    p.rect(16, hy - 6, 4, 5, hair.highlight);
    p.px(19, hy - 7, hair.highlight);
    p.rect(21, hy - 5, 3, 4, hair.base);
    p.px(24, hy - 6, hair.highlight);
    // Kicked-out jagged side tufts breaking outside x=8..23!
    p.rect(5, hy + 1, 3, 4, hair.base);
    p.px(4, hy + 2, hair.highlight);
    p.px(5, hy + 6, hair.shadow);
    p.rect(24, hy + 1, 3, 4, hair.shadow);
    p.px(27, hy + 2, hair.base);
    p.px(26, hy + 6, hair.shadow);

    if (dir === 'down') {
      // Asymmetrical diagonal fringe sweeping sharply down past left brow!
      p.rect(9, hy + 1, 5, 3, hair.base);
      p.rect(10, hy + 3, 3, 3, hair.highlight);
      p.px(11, hy + 6, hair.shadow); // grazes eye edge!
      p.rect(15, hy + 1, 4, 3, hair.highlight);
      p.px(16, hy + 4, hair.base);
      p.rect(20, hy + 1, 3, 3, hair.shadow);
    } else {
      // Swept backward rogue spikes & nape kick in side view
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
    // 3. SLEEK LONG SIDE-SWEPT — Clean parted bangs + pointed cheek locks dropping past jaw!
    p.rect(8, hy - 2, 16, 4, hair.base);
    p.hline(10, hy - 3, 12, hair.highlight);
    p.hline(9, hy, 14, hair.highlight);
    p.hline(9, hy + 1, 14, hair.shadow);
    // Slender pointed face-framing cheek locks dropping over chest!
    p.rect(6, hy + 1, 3, 13, hair.base);
    p.vline(6, hy + 2, 10, hair.highlight);
    p.px(7, hy + 14, hair.shadow);
    p.rect(23, hy + 1, 3, 13, hair.shadow);
    p.vline(24, hy + 2, 10, hair.base);
    p.px(24, hy + 14, hair.shadow);
    // Clean asymmetric parted bangs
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
    // 4. HALF-UP TOPKNOT / WARRIOR TAIL — Tall crisp raised knot + crimson wrap + 2 sharp face-framing strands!
    p.rect(8, hy - 2, 16, 4, hair.base);
    p.hline(10, hy - 2, 12, hair.highlight);
    p.hline(9, hy + 1, 14, hair.shadow);
    // Raised crisp topknot breaking well above crown (hy-8..hy-3)
    p.rect(13, hy - 7, 6, 4, hair.base);
    p.hline(14, hy - 8, 4, hair.highlight);
    p.vline(14, hy - 7, 3, hair.highlight);
    p.hline(13, hy - 3, 6, '#b83240'); // bold crimson tie
    // Short flicked crest tip sticking off topknot
    p.rect(18, hy - 6, 3, 2, hair.highlight);
    p.px(21, hy - 5, hair.base);
    // Sharp temple sweeps + two iconic face-framing warrior strands!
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
    // 5. WINDSWEPT SHORT — Feathered asymmetric diagonal fringe + kicked-out side locks (zero bowl edge!)
    p.rect(8, hy - 2, 16, 4, hair.base);
    p.hline(9, hy + 1, 14, hair.shadow);
    // Asymmetric wind-swept crown tufts breaking outline
    p.rect(10, hy - 4, 4, 3, hair.highlight);
    p.px(9, hy - 5, hair.highlight);
    p.rect(15, hy - 5, 5, 4, hair.highlight);
    p.px(20, hy - 4, hair.base);
    // Feathered kicked-out side locks
    p.rect(6, hy + 1, 3, 7, hair.base);
    p.vline(6, hy + 2, 5, hair.highlight);
    p.px(5, hy + 5, hair.highlight);
    p.rect(23, hy + 1, 3, 7, hair.shadow);
    p.px(26, hy + 4, hair.base);
    // Swept right-to-left diagonal layered fringe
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
    // Preserved for town NPCs (e.g., Bram)
    p.rect(8, hy - 2, 16, 5, hair.base);
    p.hline(10, hy - 3, 12, hair.highlight);
    p.rect(6, hy, 3, 13, hair.base);
    p.rect(23, hy, 3, 13, hair.shadow);
    p.hline(6, hy + 11, 3, '#f2ca5c');
    p.hline(23, hy + 11, 3, '#f2ca5c');
  } else if (style === 'bob') {
    // Preserved for town NPCs (e.g., Mirella, Corin)
    p.rect(8, hy - 2, 16, 5, hair.base);
    p.hline(10, hy - 3, 12, hair.highlight);
    p.rect(6, hy, 3, 10, hair.base);
    p.vline(7, hy + 1, 8, hair.highlight);
    p.rect(23, hy, 3, 10, hair.shadow);
    p.rect(9, hy + 2, 14, 3, hair.base);
    p.hline(10, hy + 1, 12, hair.highlight);
  } else {
    // Fallback for any legacy style id
    p.rect(8, hy - 2, 16, 5, hair.base);
    p.hline(10, hy - 3, 12, hair.highlight);
    p.rect(7, hy, 2, 6, hair.base);
    p.rect(23, hy, 2, 6, hair.shadow);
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
    // Sleek assassin cowl + lower cloth face-wrap + crimson neck sash (with clean eye breathing room!)
    p.rect(7, hy - 3, 18, 5, '#272b3d');
    p.hline(9, hy - 3, 14, '#47506e');
    // Narrower side cowl frames (2px wide at eye height) so sclera never clips against hood border!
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
    // Beveled gleaming steel open-face warrior half-helm with nose-guard & cheek-plates
    p.rect(7, hy - 3, 18, 6, '#6e7c94');
    p.hline(9, hy - 4, 14, '#c9d4e6');
    p.hline(8, hy - 2, 16, '#9eb1cc');
    p.hline(7, hy + 2, 18, '#3f495c');
    p.rect(7, hy + 3, 2, 6, '#5b6475');
    p.rect(23, hy + 3, 2, 6, '#3f495c');
    if (dir === 'down') {
      p.rect(15, hy + 2, 2, 4, '#9eb1cc'); // subtle nasal guard
    } else if (dir === 'up') {
      p.rect(7, hy - 2, 18, 10, '#5b6475');
      p.hline(9, hy - 2, 14, '#9eb1cc');
    }
  } else if (acc === 'headband') {
    // Sellsword crimson brow-band with hammered iron plate & trailing side knot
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
    // Deep weathered dark travel cowl framing hunter eyes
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
  if (weapon === 'silver_sword' || weapon === 'greatsword') {
    if (dir === 'up') {
      // Iconic full diagonal back-slung scabbard & silver/brass hilt!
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
      // Tucked leather scabbard at left hip (plus twin right hip hilt for dual daggers!)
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
  } else if (weapon === 'greatsword') {
    // Broad heavy sellsword greatsword with wide crossguard & fuller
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
    // Gleaming Witcher silvered longsword with bright silver fuller & V-crossguard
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
    // Paired curved shinobi tanto held in both hands!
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
  opts: SheetOptions = {},
): string {
  const frame = new PixelCanvas(CHAR_FRAME_W, CHAR_FRAME_H);
  drawCharacterFrame(frame, 0, 0, appearance, dir, frameIdx, opts);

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

/**
 * Renders a crisp zoomed-in head-and-shoulders pixel thumbnail (32x26 crop)
 * for visual hair style preview tiles inside the Character Creator.
 */
export function renderHairThumbnailDataUrl(
  appearance: CharacterAppearance,
  scale = 2,
): string {
  const frame = new PixelCanvas(CHAR_FRAME_W, CHAR_FRAME_H);
  drawCharacterFrame(
    frame,
    0,
    0,
    {
      ...appearance,
      accessory: 'none',
      cloakColorIndex: -1,
      weapon: 'none',
      hasPauldrons: false,
    },
    'down',
    0,
    { sheathed: true, isPlayer: false },
  );

  const cropH = 26;
  const out = document.createElement('canvas');
  out.width = CHAR_FRAME_W * scale;
  out.height = cropH * scale;
  const ctx = out.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(frame.canvas, 0, 0, CHAR_FRAME_W, cropH, 0, 0, out.width, out.height);
  }
  return out.toDataURL('image/png');
}
