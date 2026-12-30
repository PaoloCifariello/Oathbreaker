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

export const CHAR_FRAME_W = 24;
export const CHAR_FRAME_H = 32;

const DIRECTIONS: Direction[] = ['down', 'left', 'right', 'up'];

export function getAppearanceKey(appearance: CharacterAppearance): string {
  return [
    'char',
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
  ].join('_');
}

function getSafeRamp(list: ColorRamp[], idx: number): ColorRamp {
  return list[Math.abs(idx) % list.length] ?? list[0]!;
}

/**
 * Draws a single 24x32 chibi frame with warm multi-tone shading and a crisp 1px colored outline.
 * Frame indices: 0 = idle A, 1 = walk step A, 2 = idle B (breath + blink), 3 = walk step B
 */
function drawCharacterFrame(
  target: PixelCanvas,
  offsetX: number,
  offsetY: number,
  appearance: CharacterAppearance,
  dir: Direction,
  frameIdx: number,
): void {
  const ancestry = ANCESTRY_BY_ID[appearance.ancestry];
  const skin = getSafeRamp(ancestry.skinRamps, appearance.skinIndex);
  const hair = getSafeRamp(HAIR_RAMPS, appearance.hairColorIndex);
  const outfit = getSafeRamp(OUTFIT_RAMPS, appearance.outfitColorIndex);
  const cloak = appearance.cloakColorIndex >= 0 ? getSafeRamp(CLOAK_RAMPS, appearance.cloakColorIndex) : null;
  const eye = EYE_COLORS[Math.abs(appearance.eyeColorIndex) % EYE_COLORS.length] ?? EYE_COLORS[0]!;
  const steel = STEEL_RAMPS[Math.min(5, Math.max(0, appearance.weaponTier ?? 0))] ?? STEEL_RAMPS[0]!;
  const runeGlow = RUNE_GLOW_COLORS[appearance.weaponRune ?? 'none'];

  // Soft grounded shadow drawn BEFORE the outlined sprite
  target.ellipse(offsetX + 11.5, offsetY + 28, 6.2, 2.2, 'rgba(26, 16, 18, 0.34)');
  target.ellipse(offsetX + 11.5, offsetY + 28, 4.4, 1.4, 'rgba(26, 16, 18, 0.25)');

  // Render sprite onto scratch canvas so we can apply a clean 1px warm ink outline
  const p = new PixelCanvas(CHAR_FRAME_W, CHAR_FRAME_H);

  const isWalkA = frameIdx === 1;
  const isIdleBreath = frameIdx === 2;
  const isWalkB = frameIdx === 3;
  const isWalking = isWalkA || isWalkB;

  const bobY = isWalking ? -1 : 0;
  const headBreathY = isIdleBreath ? 1 : 0;
  const swayX = isWalkA ? -1 : isWalkB ? 1 : 0;
  const blink = isIdleBreath;

  const hy = 7 + bobY + headBreathY; // Head top Y
  const ty = 17 + bobY; // Torso top Y

  // 1. Tail (dragonkin / tiefling) behind body
  if (ancestry.hasTail) {
    const tailWag = isWalkA ? 1 : isWalkB ? -1 : isIdleBreath ? 1 : 0;
    if (dir === 'down' || dir === 'up') {
      const tx = dir === 'up' ? 12 + tailWag : 16 + tailWag;
      p.rect(tx, ty + 4, 2, 2, skin.shadow);
      p.rect(tx + 1, ty + 5, 2, 2, skin.base);
      if (ancestry.hasTail === 'tiefling') {
        p.px(tx + 3, ty + 4, skin.highlight);
      } else {
        p.px(tx + 2, ty + 5, skin.highlight);
      }
    } else {
      const behindX = dir === 'left' ? 15 : 6;
      const step = dir === 'left' ? 1 : -1;
      p.rect(behindX, ty + 5, 2, 2, skin.shadow);
      p.px(behindX + step * 2, ty + 4 + tailWag, skin.base);
      p.px(behindX + step * 3, ty + 3 + tailWag, skin.highlight);
    }
  }

  // 2. Back Cloak (when facing down/left/right, cloak sits behind torso)
  if (cloak && dir !== 'up') {
    if (dir === 'down') {
      p.rect(7, ty + 1, 10, 7, cloak.shadow);
      p.rect(8, ty + 1, 8, 6, cloak.base);
      p.hline(7 + (swayX < 0 ? 0 : 1), ty + 8, 9, cloak.shadow);
    } else {
      const bx = dir === 'left' ? 13 : 6;
      p.rect(bx, ty + 1, 5, 7, cloak.shadow);
      p.rect(bx + (dir === 'left' ? 0 : 1), ty + 1, 3, 6, cloak.base);
    }
  }

  // 3. Legs & Boots
  const leftFootY = 24 + (isWalkA ? -1 : isWalkB ? 1 : 0);
  const rightFootY = 24 + (isWalkB ? -1 : isWalkA ? 1 : 0);
  if (dir === 'down' || dir === 'up') {
    // Left leg/boot
    p.rect(8, leftFootY, 3, 3, LEATHER_RAMP.shadow);
    p.rect(8, leftFootY, 2, 2, LEATHER_RAMP.base);
    p.px(8, leftFootY, LEATHER_RAMP.highlight);
    // Right leg/boot
    p.rect(13, rightFootY, 3, 3, LEATHER_RAMP.shadow);
    p.rect(13, rightFootY, 2, 2, LEATHER_RAMP.base);
    p.px(13, rightFootY, LEATHER_RAMP.highlight);
  } else {
    const stride = isWalkA ? -2 : isWalkB ? 2 : 0;
    // Back boot
    p.rect(10 - stride, 24, 3, 3, LEATHER_RAMP.shadow);
    // Front boot
    p.rect(11 + stride, 24, 3, 3, LEATHER_RAMP.base);
    p.px(11 + stride, 24, LEATHER_RAMP.highlight);
  }

  // 4. Torso & Tunic / Armor
  if (dir === 'down' || dir === 'up') {
    p.rect(8, ty, 8, 7, outfit.base);
    p.vline(8, ty, 7, outfit.highlight);
    p.vline(15, ty, 7, outfit.shadow);
    p.hline(8, ty + 6, 8, outfit.shadow);
    // Tunic neckline & chest shading
    if (dir === 'down') {
      p.hline(10, ty, 4, outfit.highlight);
      p.rect(11, ty, 2, 2, skin.shadow);
    }
    // Leather belt + brass buckle
    p.hline(8, ty + 4, 8, LEATHER_RAMP.shadow);
    p.hline(8, ty + 3, 8, LEATHER_RAMP.base);
    if (dir === 'down') {
      p.rect(11, ty + 3, 2, 2, '#e8be5a');
      p.px(11, ty + 3, '#fff0a6');
    }
  } else {
    p.rect(9, ty, 6, 7, outfit.base);
    const frontEdge = dir === 'left' ? 9 : 14;
    const backEdge = dir === 'left' ? 14 : 9;
    p.vline(frontEdge, ty, 7, outfit.highlight);
    p.vline(backEdge, ty, 7, outfit.shadow);
    p.hline(9, ty + 3, 6, LEATHER_RAMP.base);
    p.hline(9, ty + 4, 6, LEATHER_RAMP.shadow);
    p.px(frontEdge + (dir === 'left' ? 1 : -1), ty + 3, '#e8be5a');
  }

  // Front Cloak drape when facing UP
  if (cloak && dir === 'up') {
    p.rect(7, ty + 1, 10, 8, cloak.base);
    p.vline(7, ty + 1, 8, cloak.highlight);
    p.vline(16, ty + 1, 8, cloak.shadow);
    p.hline(8, ty + 7, 8, cloak.shadow);
    p.rect(8, ty + 1, 8, 2, cloak.highlight);
  }

  // 5. Arms & Hands
  if (dir === 'down' || dir === 'up') {
    const lArmY = ty + 1 + (isWalkB ? -1 : 0);
    const rArmY = ty + 1 + (isWalkA ? -1 : 0);
    // Left arm
    p.rect(6, lArmY, 2, 4, outfit.highlight);
    p.rect(6, lArmY + 3, 2, 2, skin.base);
    // Right arm
    p.rect(16, rArmY, 2, 4, outfit.shadow);
    p.rect(16, rArmY + 3, 2, 2, skin.shadow);
  } else {
    const armSwing = isWalkA ? -1 : isWalkB ? 1 : 0;
    const ax = 11 + armSwing;
    p.rect(ax, ty + 1, 2, 4, outfit.highlight);
    p.rect(ax, ty + 4, 2, 2, skin.base);
  }

  // 6. Cloak Shoulder Clasp & Optional Knight Steel Pauldrons
  if (cloak && dir === 'down') {
    p.rect(8, ty, 2, 2, cloak.highlight);
    p.rect(14, ty, 2, 2, cloak.base);
    p.px(10, ty + 1, '#e8be5a');
    p.px(13, ty + 1, '#e8be5a');
  }
  if (appearance.hasPauldrons) {
    if (dir === 'down' || dir === 'up') {
      p.rect(6, ty, 3, 3, steel.base);
      p.hline(6, ty, 3, steel.highlight);
      p.rect(15, ty, 3, 3, steel.shadow);
      p.hline(15, ty, 3, steel.base);
    } else {
      p.rect(10, ty, 4, 3, steel.base);
      p.hline(10, ty, 4, steel.highlight);
    }
  }

  // 7. Head Base + Shading
  if (dir === 'down' || dir === 'up') {
    p.rect(7, hy + 1, 10, 8, skin.base);
    p.hline(8, hy, 8, skin.highlight);
    p.hline(8, hy + 9, 8, skin.shadow);
    p.vline(7, hy + 2, 6, skin.highlight);
    p.vline(16, hy + 2, 6, skin.shadow);
    p.hline(8, hy + 8, 8, skin.shadow);
  } else {
    const shift = dir === 'left' ? -1 : 1;
    p.rect(7 + shift, hy + 1, 9, 8, skin.base);
    p.hline(8 + shift, hy, 7, skin.highlight);
    p.hline(8 + shift, hy + 9, 7, skin.shadow);
    if (dir === 'left') {
      p.vline(7 + shift, hy + 2, 6, skin.highlight);
      p.vline(15 + shift, hy + 2, 6, skin.shadow);
    } else {
      p.vline(15 + shift, hy + 2, 6, skin.highlight);
      p.vline(7 + shift, hy + 2, 6, skin.shadow);
    }
  }

  // 8. Ancestry Ears & Horns
  if (ancestry.hasPointedEars) {
    if (dir === 'down' || dir === 'up') {
      p.rect(5, hy + 4, 2, 2, skin.highlight);
      p.px(4, hy + 4, skin.base);
      p.rect(17, hy + 4, 2, 2, skin.shadow);
      p.px(19, hy + 4, skin.base);
    } else {
      const earX = dir === 'left' ? 14 : 8;
      p.rect(earX, hy + 4, 2, 2, skin.highlight);
      p.px(earX + (dir === 'left' ? 2 : -1), hy + 4, skin.base);
    }
  } else if (ancestry.hasWideEars) {
    // Goblin expressive wide ears
    if (dir === 'down' || dir === 'up') {
      p.rect(4, hy + 4, 3, 2, skin.base);
      p.px(3, hy + 3, skin.highlight);
      p.rect(17, hy + 4, 3, 2, skin.shadow);
      p.px(20, hy + 3, skin.base);
    } else {
      const earX = dir === 'left' ? 14 : 7;
      p.rect(earX, hy + 4, 3, 2, skin.base);
    }
  }

  if (ancestry.hasHorns === 'dragon') {
    // Dragonkin swept bone/gold horns
    p.rect(7, hy - 2, 2, 3, '#d9c598');
    p.px(6, hy - 3, '#f7ebd0');
    p.rect(15, hy - 2, 2, 3, '#b59d6e');
    p.px(17, hy - 3, '#d9c598');
  } else if (ancestry.hasHorns === 'tiefling') {
    // Tiefling curved dark horns
    p.rect(7, hy - 2, 2, 3, '#4a303a');
    p.px(6, hy - 3, '#75505e');
    p.px(5, hy - 2, '#301d25');
    p.rect(15, hy - 2, 2, 3, '#38222b');
    p.px(17, hy - 3, '#5c3c48');
    p.px(18, hy - 2, '#2b1920');
  }

  // 9. Face: Eyes, Cheek Blush, Tusks, Dwarf Beard
  if (dir === 'down') {
    // Subtle warm cheeks
    p.px(7, hy + 6, skin.shadow);
    p.px(16, hy + 6, skin.shadow);

    if (blink) {
      p.hline(8, hy + 5, 2, INK_DARK);
      p.hline(14, hy + 5, 2, INK_DARK);
    } else {
      // Expressive 2x3 chibi eyes with colored iris + white specular catchlight
      p.rect(8, hy + 4, 2, 3, INK_DARK);
      p.px(8, hy + 4, '#ffffff');
      p.px(9, hy + 5, eye.iris);
      p.px(8, hy + 6, eye.color);

      p.rect(14, hy + 4, 2, 3, INK_DARK);
      p.px(14, hy + 4, '#ffffff');
      p.px(15, hy + 5, eye.iris);
      p.px(14, hy + 6, eye.color);
    }

    if (ancestry.hasTusks) {
      p.px(9, hy + 8, '#f5eedc');
      p.px(14, hy + 8, '#f5eedc');
    }
  } else if (dir === 'left' || dir === 'right') {
    const ex = dir === 'left' ? 7 : 15;
    if (blink) {
      p.hline(ex, hy + 5, 2, INK_DARK);
    } else {
      p.rect(ex, hy + 4, 2, 3, INK_DARK);
      p.px(ex, hy + 4, '#ffffff');
      p.px(ex + (dir === 'left' ? 1 : 0), hy + 5, eye.iris);
      p.px(ex, hy + 6, eye.color);
    }
    if (ancestry.hasTusks) {
      p.px(dir === 'left' ? 7 : 16, hy + 8, '#f5eedc');
    }
  }

  // Dwarf sculpted braided beard
  if (ancestry.hasBeardByDefault && dir !== 'up') {
    if (dir === 'down') {
      p.rect(7, hy + 7, 10, 3, hair.base);
      p.rect(8, hy + 9, 8, 3, hair.shadow);
      p.rect(9, hy + 10, 6, 2, hair.base);
      p.hline(9, hy + 7, 6, hair.highlight);
      // Golden beard clasp
      p.rect(11, hy + 10, 2, 1, '#f2ca5c');
    } else {
      const bx = dir === 'left' ? 6 : 13;
      p.rect(bx, hy + 7, 5, 4, hair.base);
      p.rect(bx + 1, hy + 10, 3, 2, hair.shadow);
      p.px(bx + 1, hy + 8, hair.highlight);
    }
  }

  // 10. Hair Styles (Front, Side, Back)
  if (appearance.hairStyle !== 'bald' && !ancestry.hasHorns) {
    drawHair(p, appearance.hairStyle, hair, dir, hy, swayX);
  } else if (appearance.hairStyle !== 'bald' && ancestry.hasHorns === 'tiefling') {
    // Tieflings also rock great hair between their horns!
    drawHair(p, appearance.hairStyle, hair, dir, hy, swayX);
  } else if (ancestry.hasHorns === 'dragon') {
    // Dragonkin subtle dorsal crest
    p.rect(11, hy - 1, 2, 2, skin.highlight);
    if (dir === 'up') {
      p.rect(11, hy, 2, 8, skin.highlight);
    }
  }

  // 11. Accessories & Headgear
  drawAccessory(p, appearance.accessory, dir, hy, ty, cloak);

  // 12. Handheld Weapon (+ upgrade sheen & elemental rune glow)
  if (appearance.weapon !== 'none') {
    drawWeapon(p, appearance.weapon, steel, runeGlow, dir, ty, isWalkA, isWalkB);
  }

  // Apply crisp 1px warm outline around the composed sprite
  p.outlineRegion(0, 0, CHAR_FRAME_W, CHAR_FRAME_H, INK_DARK);

  // Blit completed outlined sprite over the ground shadow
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
    // Back of head covered smoothly by hair
    p.rect(7, hy, 10, 9, hair.base);
    p.hline(8, hy - 1, 8, hair.highlight);
    p.hline(8, hy + 1, 8, hair.highlight);
    p.rect(7, hy + 6, 10, 3, hair.shadow);
    if (style === 'long' || style === 'braided') {
      p.rect(7 + (swayX < 0 ? 0 : 0), hy + 8, 10, 5, hair.base);
      p.rect(8, hy + 11, 8, 2, hair.shadow);
      if (style === 'braided') {
        p.rect(10, hy + 12, 4, 3, hair.highlight);
        p.px(11, hy + 14, '#e8be5a');
      }
    } else if (style === 'ponytail') {
      p.rect(10, hy + 5, 4, 2, '#e8be5a');
      p.rect(10 + swayX, hy + 7, 4, 6, hair.base);
      p.rect(11 + swayX, hy + 8, 2, 4, hair.highlight);
    } else if (style === 'spiky') {
      p.px(8, hy - 2, hair.highlight);
      p.px(11, hy - 3, hair.highlight);
      p.px(15, hy - 2, hair.base);
    }
    return;
  }

  // Crown & top volume (front & side)
  p.rect(7, hy - 1, 10, 4, hair.base);
  p.hline(8, hy - 2, 8, hair.highlight);
  p.hline(8, hy, 7, hair.highlight);

  if (style === 'tousled') {
    // Classic expressive bangs like the tavern bard/hero
    p.rect(6, hy, 2, 5, hair.base);
    p.rect(16, hy, 2, 5, hair.shadow);
    p.px(9, hy + 3, hair.base);
    p.px(12, hy + 3, hair.highlight);
    p.px(14, hy + 3, hair.shadow);
    p.px(10, hy - 3, hair.highlight);
  } else if (style === 'long') {
    p.rect(6, hy, 2, 10, hair.base);
    p.rect(16, hy, 2, 10, hair.shadow);
    p.px(6, hy + 2, hair.highlight);
    p.rect(8, hy + 2, 3, 2, hair.highlight);
    p.rect(13, hy + 2, 3, 2, hair.base);
  } else if (style === 'braided') {
    p.rect(6, hy, 2, 9, hair.base);
    p.rect(16, hy, 2, 9, hair.shadow);
    p.px(6, hy + 8, '#e8be5a');
    p.px(17, hy + 8, '#e8be5a');
    p.hline(8, hy + 2, 8, hair.highlight);
  } else if (style === 'spiky') {
    p.rect(6, hy - 1, 2, 4, hair.base);
    p.rect(16, hy - 1, 2, 4, hair.shadow);
    p.rect(8, hy - 3, 2, 2, hair.highlight);
    p.rect(11, hy - 4, 2, 3, hair.highlight);
    p.rect(14, hy - 3, 2, 2, hair.base);
    p.px(10, hy + 3, hair.shadow);
    p.px(13, hy + 3, hair.shadow);
  } else if (style === 'bob') {
    p.rect(6, hy, 2, 7, hair.base);
    p.rect(16, hy, 2, 7, hair.shadow);
    p.hline(8, hy + 2, 8, hair.base);
    p.hline(9, hy + 1, 6, hair.highlight);
  } else if (style === 'ponytail') {
    p.rect(7, hy, 10, 3, hair.base);
    p.hline(9, hy - 1, 6, hair.highlight);
    if (dir === 'left' || dir === 'right') {
      const px = dir === 'left' ? 16 : 5;
      p.rect(px, hy + 2, 3, 6, hair.base);
      p.px(px + 1, hy + 3, hair.highlight);
    } else {
      p.rect(16, hy + 2, 2, 5, hair.shadow);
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
    // Wide-brimmed adventurer/mage hat inspired by the bottom-right tavern character!
    const hatDark = '#24293b';
    const hatMid = '#3b4461';
    const hatLight = '#5a688f';
    p.hline(3, hy + 1, 18, hatDark);
    p.hline(4, hy, 16, hatMid);
    p.rect(7, hy - 3, 10, 3, hatMid);
    p.rect(8, hy - 5, 7, 2, hatLight);
    p.rect(10, hy - 6, 4, 1, hatLight);
    // Warm leather hatband
    p.hline(7, hy - 1, 10, '#c78c38');
    p.px(11, hy - 1, '#ffe48f');
  } else if (acc === 'hood') {
    const hRamp = cloak ?? CLOAK_RAMPS[1]!;
    p.rect(6, hy - 2, 12, 4, hRamp.base);
    p.hline(7, hy - 2, 10, hRamp.highlight);
    p.rect(6, hy + 1, 2, 7, hRamp.shadow);
    p.rect(16, hy + 1, 2, 7, hRamp.shadow);
    if (dir === 'up') {
      p.rect(6, hy - 1, 12, 10, hRamp.base);
      p.rect(8, hy + 1, 8, 6, hRamp.highlight);
    }
  } else if (acc === 'shinobi_mask') {
    // Sleek ninja/assassin dark cloth hood + lower face wrap + crimson sash knot
    p.rect(6, hy - 2, 12, 4, '#272b3d');
    p.hline(7, hy - 2, 10, '#444b66');
    p.rect(6, hy + 1, 2, 8, '#1e2130');
    p.rect(16, hy + 1, 2, 8, '#1e2130');
    if (dir === 'down') {
      p.rect(7, hy + 7, 10, 3, '#272b3d');
      p.hline(8, hy + 7, 8, '#3f4661');
      // Subtle crimson scarf collar
      p.hline(8, ty, 8, '#a83240');
      p.px(14, ty + 1, '#cf4e5d');
    } else if (dir === 'left' || dir === 'right') {
      const mx = dir === 'left' ? 6 : 12;
      p.rect(mx, hy + 7, 5, 3, '#272b3d');
      p.hline(8, ty, 7, '#a83240');
    } else {
      p.rect(6, hy - 1, 12, 10, '#272b3d');
      p.rect(8, hy + 1, 8, 6, '#3b425c');
      p.rect(12, ty, 2, 4, '#a83240');
    }
  } else if (acc === 'scarf') {
    p.rect(7, ty - 1, 10, 3, '#b83945');
    p.hline(8, ty - 1, 8, '#e3646d');
    if (dir === 'down') {
      p.rect(13, ty + 1, 2, 4, '#942834');
      p.px(13, ty + 2, '#e3646d');
    }
  } else if (acc === 'circlet' && dir !== 'up') {
    p.hline(8, hy + 1, 8, '#e8be5a');
    p.px(11, hy + 1, '#59e3d8');
    p.px(12, hy + 1, '#ffffff');
  } else if (acc === 'eyepatch' && dir === 'down') {
    p.hline(7, hy + 3, 10, '#2e2226');
    p.rect(14, hy + 4, 2, 3, '#2e2226');
    p.px(14, hy + 4, '#59454c');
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
    // Warm wooden bard lute slung across chest!
    if (dir !== 'up') {
      p.rect(9, ty + 1, 5, 4, '#9e6232');
      p.rect(10, ty + 2, 3, 2, '#c98849');
      p.px(11, ty + 2, '#3d2213');
      p.px(14, ty, '#704120');
      p.px(15, ty - 1, '#704120');
      p.px(16, ty - 2, '#d9b571');
    }
    return;
  }

  const wx = dir === 'left' ? 5 : 18;
  const wy = ty + 2 + swing;

  if (weapon === 'sword') {
    // Angled gleaming sword held cleanly at side
    p.rect(wx, wy - 5, 2, 7, steel.base);
    p.vline(wx, wy - 5, 6, steel.highlight);
    p.px(wx + 1, wy - 6, steel.highlight);
    // Crossguard + pommel
    p.hline(wx - 1, wy + 2, 4, '#d9a441');
    p.px(wx, wy + 3, LEATHER_RAMP.base);
    if (runeGlow) {
      p.px(wx, wy - 3, runeGlow.core);
      p.px(wx + 1, wy - 1, runeGlow.glow);
    }
  } else if (weapon === 'dagger') {
    p.rect(wx, wy - 2, 2, 4, steel.base);
    p.px(wx, wy - 3, steel.highlight);
    p.hline(wx - 1, wy + 2, 3, '#c7933b');
    if (runeGlow) {
      p.px(wx, wy - 1, runeGlow.core);
    }
  } else if (weapon === 'staff') {
    // Tall carved staff with glowing gem finial
    p.vline(wx, wy - 7, 13, '#73482c');
    p.vline(wx + 1, wy - 7, 13, '#4f301c');
    p.rect(wx - 1, wy - 9, 3, 3, runeGlow ? runeGlow.glow : '#48b8d6');
    p.px(wx, wy - 8, runeGlow ? runeGlow.core : '#d9fbff');
  } else if (weapon === 'bow') {
    // Curved ranger recurve bow with taut bowstring
    const bx = dir === 'left' ? 4 : 18;
    p.vline(bx, wy - 4, 9, '#966343');
    p.px(bx + 1, wy - 5, '#ba855d');
    p.px(bx + 1, wy + 5, '#6e452d');
    p.px(bx - 1, wy - 2, '#ba855d');
    p.px(bx - 1, wy + 2, '#6e452d');
    // Bowstring
    p.vline(bx + 1, wy - 4, 9, '#e8dfc8');
    if (runeGlow) {
      p.px(bx, wy, runeGlow.core);
    }
  } else if (weapon === 'hammer') {
    p.vline(wx, wy - 3, 8, '#73482c');
    p.rect(wx - 2, wy - 6, 5, 3, steel.base);
    p.hline(wx - 2, wy - 6, 5, steel.highlight);
    if (runeGlow) {
      p.px(wx, wy - 5, runeGlow.core);
    }
  }
}

/**
 * Builds and caches a Phaser spritesheet texture + idle/walk animations for any CharacterAppearance.
 */
export function ensureCharacterSheet(
  scene: Phaser.Scene,
  appearance: CharacterAppearance,
): string {
  const key = getAppearanceKey(appearance);
  if (scene.textures.exists(key)) return key;

  const sheet = new PixelCanvas(CHAR_FRAME_W * 4, CHAR_FRAME_H * 4);
  for (let row = 0; row < DIRECTIONS.length; row++) {
    const dir = DIRECTIONS[row]!;
    for (let col = 0; col < 4; col++) {
      drawCharacterFrame(sheet, col * CHAR_FRAME_W, row * CHAR_FRAME_H, appearance, dir, col);
    }
  }

  // Register as a spritesheet texture with crisp nearest-neighbor filtering
  const tex = scene.textures.addSpriteSheet(key, sheet.canvas as unknown as HTMLImageElement, {
    frameWidth: CHAR_FRAME_W,
    frameHeight: CHAR_FRAME_H,
  });
  tex?.setFilter(Phaser.Textures.FilterMode.NEAREST);

  // Register 4-direction idle (with natural blink) and 4-direction walk animations
  DIRECTIONS.forEach((dir, row) => {
    const base = row * 4;
    const idleKey = `${key}_idle_${dir}`;
    if (!scene.anims.exists(idleKey)) {
      scene.anims.create({
        key: idleKey,
        frames: [
          { key, frame: base + 0, duration: 950 },
          { key, frame: base + 0, duration: 950 },
          { key, frame: base + 2, duration: 240 },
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
 * Renders a crisp zoomed-in character portrait or full-body preview as a data URL
 * for React UI (Character Creator, Dialogue Portraits, Journal).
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
