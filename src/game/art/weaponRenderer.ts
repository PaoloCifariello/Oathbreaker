import Phaser from 'phaser';
import { INK_DARK, LEATHER_RAMP, RUNE_GLOW_COLORS, STEEL_RAMPS } from '@/data/palettes';
import type {
  AbilityVfxTier,
  BladeProfile,
  Direction,
  RuneElement,
  WeaponAnimStyle,
} from '@/types/game';
import { PixelCanvas } from './pixelCanvas';

export type WeaponPoseAngle = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7; // 0=R, 1=DR, 2=D, 3=DL, 4=L, 5=UL, 6=U, 7=UR
export type WeaponSwingPhase = 'idle' | 'windup' | 'active' | 'follow';

const WEAPON_CANVAS = 40;
const PIVOT = 20;

const ANGLE_VECTORS: Record<WeaponPoseAngle, { x: number; y: number }> = {
  0: { x: 1, y: 0 },
  1: { x: 0.707, y: 0.707 },
  2: { x: 0, y: 1 },
  3: { x: -0.707, y: 0.707 },
  4: { x: -1, y: 0 },
  5: { x: -0.707, y: -0.707 },
  6: { x: 0, y: -1 },
  7: { x: 0.707, y: -0.707 },
};

/**
 * Generates & caches a crisp 40x40 pixel-snapped weapon sprite for a discrete angle (0..7)
 * from the weapon's BladeProfile + upgrade tier + socketed Rune. Zero WebGL rotation blur!
 */
export function ensureWeaponPoseTexture(
  scene: Phaser.Scene,
  weaponId: string,
  profile: BladeProfile,
  upgradeLevel: number,
  rune: RuneElement,
  angleIdx: WeaponPoseAngle,
  bowDrawn = false,
): string {
  const key = `wpnpose_${weaponId}_u${upgradeLevel}_${rune}_a${angleIdx}_${bowDrawn ? 'd1' : 'd0'}`;
  if (scene.textures.exists(key)) return key;

  const p = new PixelCanvas(WEAPON_CANVAS, WEAPON_CANVAS);
  const v = ANGLE_VECTORS[angleIdx];
  // Perpendicular vector (rotated +90 deg)
  const px = -v.y;
  const py = v.x;
  const steel = STEEL_RAMPS[Math.min(5, Math.max(0, upgradeLevel))] ?? STEEL_RAMPS[0]!;
  const runeGlow = RUNE_GLOW_COLORS[rune];

  const primary = upgradeLevel >= 3 ? steel.base : profile.primaryHex;
  const edge = upgradeLevel >= 2 ? steel.highlight : profile.edgeHex;
  const hi = profile.highlightHex;
  const guardCol = profile.guardHex;

  const plot = (along: number, across: number, color: string) => {
    const x = Math.round(PIVOT + v.x * along + px * across);
    const y = Math.round(PIVOT + v.y * along + py * across);
    p.px(x, y, color);
  };

  if (profile.tip === 'bow') {
    // Crisp recurve bow oriented along aim vector + taut string + optional drawn arrow
    const span = Math.min(11, Math.max(7, Math.round(profile.length * 0.48)));
    for (let s = -span; s <= span; s++) {
      const curve = Math.round((s * s) / (span * 1.9));
      const limbAlong = 4 - curve;
      plot(limbAlong, s, primary);
      if (Math.abs(s) <= span - 2) {
        plot(limbAlong + 1, s, edge);
      }
    }
    // Bowstring (pulled back when bowDrawn!)
    const stringPull = bowDrawn ? -5 : -1;
    for (let s = -span + 1; s <= span - 1; s++) {
      const t = 1 - Math.abs(s) / span;
      const strAlong = Math.round((4 - Math.round((span * span) / (span * 1.9))) + stringPull * t);
      plot(strAlong, s, hi);
    }
    if (bowDrawn) {
      // Knocked pixel arrow ready to fly!
      for (let a = stringPull; a <= 9; a++) {
        plot(a, 0, '#d4aa78');
      }
      plot(9, 0, '#ffffff');
      plot(10, 0, runeGlow ? runeGlow.core : '#dce8f7');
      plot(8, -1, '#dce8f7');
      plot(8, 1, '#dce8f7');
      plot(stringPull, -1, '#d9534f');
      plot(stringPull, 1, '#d9534f');
    }
  } else if (profile.tip === 'focus') {
    // Arcane focus staff: carved timber shaft + copper rings + luminous rune crystal head
    const half = Math.min(14, Math.round(profile.length * 0.65));
    for (let a = -6; a <= half - 3; a++) {
      plot(a, 0, primary);
      plot(a, 1, edge);
    }
    // Copper focus ring & prongs
    for (let c = -2; c <= 2; c++) {
      plot(half - 3, c, guardCol);
    }
    const core = runeGlow ? runeGlow.core : '#e6fcff';
    const glow = runeGlow ? runeGlow.glow : hi;
    for (let da = -1; da <= 2; da++) {
      for (let dc = -1; dc <= 1; dc++) {
        plot(half - 1 + da, dc, Math.abs(da) + Math.abs(dc) <= 1 ? core : glow);
      }
    }
  } else {
    // Bladed weapons: hilt -> crossguard -> tapered/curved/broad blade -> optional glint & rune seam
    // 1. Pommel & leather grip behind pivot
    plot(-5, 0, guardCol);
    plot(-4, 0, LEATHER_RAMP.shadow);
    plot(-3, 0, LEATHER_RAMP.base);
    plot(-2, 0, LEATHER_RAMP.base);
    plot(-1, 0, LEATHER_RAMP.highlight);

    // 2. Crossguard shape ('minimal' | 'winged' | 'wide' | 'ringed')
    const gHalf =
      profile.guard === 'wide' ? 4 : profile.guard === 'winged' ? 3 : profile.guard === 'ringed' ? 2 : 2;
    for (let c = -gHalf; c <= gHalf; c++) {
      const wingShift = profile.guard === 'winged' && Math.abs(c) === gHalf ? 1 : 0;
      plot(0 + wingShift, c, Math.abs(c) <= 1 ? hi : guardCol);
      if (profile.guard === 'wide') {
        plot(1, c, guardCol);
      }
    }
    if (profile.guard === 'ringed') {
      plot(1, -2, guardCol);
      plot(1, 2, guardCol);
    }

    // 3. Blade body from along = 1 .. length
    const len = Math.min(18, Math.max(8, Math.round(profile.length * 0.85)));
    const halfW = Math.max(1, Math.floor(profile.width / 2));

    for (let a = 1; a <= len; a++) {
      const progress = a / len;
      const curveOffset =
        profile.tip === 'curved'
          ? Math.round(progress * progress * 2.4)
          : profile.tip === 'katana'
            ? Math.round(progress * progress * 1.4)
            : 0;
      const localHalfW =
        a === len
          ? 0
          : a >= len - 2
            ? Math.max(0, halfW - 1)
            : profile.tip === 'broad'
              ? halfW
              : halfW;

      for (let c = -localHalfW; c <= localHalfW; c++) {
        let col = primary;
        if (c === -localHalfW) col = edge;
        if (a >= len - 1) col = hi;
        if (profile.tip === 'broad' && c === 0 && a > 2 && a < len - 2) {
          col = '#4c5669'; // fuller groove down heavy greatsword center!
        }
        plot(a, c + curveOffset, col);
      }

      // Optional rune glow vein or bright edge glint
      if (runeGlow && a >= 3 && a <= len - 2 && a % 2 === 1) {
        plot(a, curveOffset, a % 4 === 1 ? runeGlow.core : runeGlow.glow);
      } else if (profile.glint && a === Math.floor(len * 0.65)) {
        plot(a, -localHalfW + curveOffset, '#ffffff');
      }
    }
  }

  p.outlineRegion(0, 0, WEAPON_CANVAS, WEAPON_CANVAS, INK_DARK);
  const tex = scene.textures.addCanvas(key, p.canvas);
  tex?.setFilter(Phaser.Textures.FilterMode.NEAREST);
  return key;
}

/**
 * Generates & caches strictly pixel-snapped smear arc textures shaped distinctly per animStyle,
 * combo variant, socketed Rune element, and upgradeable VFX Tier (1 | 2 | 3). Zero smooth blur!
 */
export function ensureSmearArcTexture(
  scene: Phaser.Scene,
  animStyle: WeaponAnimStyle,
  variant: 0 | 1 | 2,
  rune: RuneElement,
  tier: AbilityVfxTier,
  dir: Direction,
  isRiposte = false,
): string {
  const key = `smear_${animStyle}_v${variant}_${rune}_t${tier}_${dir}_${isRiposte ? 'r1' : 'r0'}`;
  if (scene.textures.exists(key)) return key;

  const size = animStyle === 'greatsword' || tier === 3 ? 60 : 48;
  const cx = Math.floor(size / 2);
  const cy = Math.floor(size / 2);
  const p = new PixelCanvas(size, size);

  // Palette driven cleanly by Riposte > Rune > Steel
  const palette = isRiposte
    ? { core: '#fff9cc', mid: '#ffd257', trail: 'rgba(255, 190, 64, 0.55)', spark: '#ffffff' }
    : rune === 'fire'
      ? { core: '#fff4b8', mid: '#ff9436', trail: 'rgba(217, 72, 36, 0.58)', spark: '#ffe066' }
      : rune === 'frost'
        ? { core: '#ffffff', mid: '#7ae2ff', trail: 'rgba(64, 178, 224, 0.55)', spark: '#dff9ff' }
        : rune === 'shadow'
          ? { core: '#f2dbff', mid: '#a864f5', trail: 'rgba(98, 42, 168, 0.58)', spark: '#d6a6ff' }
          : { core: '#ffffff', mid: '#c9e0ff', trail: 'rgba(138, 172, 219, 0.52)', spark: '#ffe89e' };

  const baseAngle =
    dir === 'right' ? 0 : dir === 'down' ? Math.PI / 2 : dir === 'left' ? Math.PI : -Math.PI / 2;

  const drawCrescent = (
    radius: number,
    thickness: number,
    arcSpan: number,
    angleBias: number,
    flipCurve = false,
  ) => {
    const steps = 42;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps; // 0..1 along sweep
      const localA = (t - 0.5) * arcSpan * (flipCurve ? -1 : 1) + angleBias;
      const a = baseAngle + localA;
      // Taper thickness sharply at both tips for hand-drawn pixel smear look
      const taper = Math.sin(t * Math.PI);
      const localThick = Math.max(1, Math.round(thickness * taper));
      for (let rOff = 0; rOff < localThick; rOff++) {
        const r = radius - rOff;
        const x = Math.round(cx + Math.cos(a) * r);
        const y = Math.round(cy + Math.sin(a) * r);
        const col =
          rOff === 0
            ? palette.core
            : rOff <= Math.floor(localThick * 0.55)
              ? palette.mid
              : (x + y) % 2 === 0
                ? palette.trail
                : palette.mid;
        p.px(x, y, col);
      }
      // Weave stepped elemental rune sparks / flakes along outer edge
      if ((rune !== 'none' || tier >= 2 || isRiposte) && i % 6 === 2) {
        const sx = Math.round(cx + Math.cos(a) * (radius + 2));
        const sy = Math.round(cy + Math.sin(a) * (radius + 2));
        p.rect(sx, sy, 2, 2, palette.spark);
      }
    }
  };

  if (animStyle === 'longsword' && variant === 2) {
    // Combo 3 / Riposte: Forward piercing lunging thrust streak + wave cone!
    const len = 18 + tier * 4;
    const vx = Math.cos(baseAngle);
    const vy = Math.sin(baseAngle);
    const px = -vy;
    const py = vx;
    for (let l = -4; l <= len; l++) {
      const spread = l > len - 7 ? Math.max(1, Math.round((len - l) * 0.55)) : 2 + (tier >= 2 ? 1 : 0);
      for (let w = -spread; w <= spread; w++) {
        const x = Math.round(cx + vx * l + px * w);
        const y = Math.round(cy + vy * l + py * w);
        const col =
          Math.abs(w) === 0
            ? palette.core
            : Math.abs(w) <= 1
              ? palette.mid
              : palette.trail;
        p.px(x, y, col);
      }
    }
    if (tier >= 2) {
      drawCrescent(15 + tier * 2, 2 + tier, 1.35, 0);
    }
  } else if (animStyle === 'daggers_dual') {
    // Rapid twin X cross-slash flurry (Metin 2 / Tenchu feel!)
    const r = 13 + tier * 2;
    drawCrescent(r, 2 + (tier >= 2 ? 1 : 0), 1.45, -0.22, false);
    drawCrescent(r - 2, 2 + (tier >= 2 ? 1 : 0), 1.45, 0.22, true);
    if (tier === 3) {
      drawCrescent(r + 4, 2, 1.8, 0, false);
    }
  } else if (animStyle === 'greatsword') {
    // Heavy broad cleave with thick stepped wave + Tier 2/3 shock crescent
    const r = 19 + tier * 2;
    drawCrescent(r, 5 + tier, 2.35, 0, variant === 1);
    if (tier >= 2) {
      drawCrescent(r + 4, 2, 2.1, 0, variant === 1);
    }
  } else if (animStyle === 'staff') {
    // Stepped arcane focus diamond burst
    const r = 10 + tier * 3;
    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) {
        const manhattan = Math.abs(x) + Math.abs(y);
        if (manhattan === r || manhattan === r - 1) {
          p.px(cx + x, cy + y, palette.core);
        } else if (manhattan === r - 2) {
          p.px(cx + x, cy + y, palette.mid);
        }
      }
    }
  } else if (animStyle === 'bow') {
    // Crisp stepped wind-release crescent behind arrow
    drawCrescent(11 + tier * 2, 2, 1.25, 0);
  } else {
    // Longsword hit 1 (horizontal sweep) & hit 2 (reverse diagonal slash)
    const r = 15 + tier * 2;
    const thick = 3 + tier;
    drawCrescent(r, thick, variant === 1 ? 1.85 : 2.1, variant === 1 ? 0.25 : 0, variant === 1);
    if (tier >= 2) {
      drawCrescent(r - 4, 2, 1.65, 0, variant === 1);
    }
    if (tier === 3) {
      drawCrescent(r + 4, 2, 2.25, 0, variant === 1);
    }
  }

  const tex = scene.textures.addCanvas(key, p.canvas);
  tex?.setFilter(Phaser.Textures.FilterMode.NEAREST);
  return key;
}

function dirToBaseAngle(dir: Direction): WeaponPoseAngle {
  if (dir === 'right') return 0;
  if (dir === 'down') return 2;
  if (dir === 'left') return 4;
  return 6;
}

function wrapAngle(a: number): WeaponPoseAngle {
  return (((a % 8) + 8) % 8) as WeaponPoseAngle;
}

/**
 * Decoupled Phaser weapon sprite rig anchored to the player's hand pivot.
 * Renders crisp discrete pixel-snapped weapon poses on top of / behind the 32x40 body.
 */
export class PlayerWeaponRig {
  private scene: Phaser.Scene;
  private mainSprite: Phaser.GameObjects.Image;
  private offhandSprite: Phaser.GameObjects.Image;
  private visibleInScene: boolean;

  private phase: WeaponSwingPhase = 'idle';
  private phaseTimerMs = 0;
  private swingDir: Direction = 'down';
  private comboVariant: 0 | 1 | 2 = 0;

  constructor(scene: Phaser.Scene, isSafeZone: boolean) {
    this.scene = scene;
    this.visibleInScene = !isSafeZone;
    this.mainSprite = scene.add
      .image(0, 0, 'fx_pixel')
      .setOrigin(0.5, 0.5)
      .setVisible(false);
    this.offhandSprite = scene.add
      .image(0, 0, 'fx_pixel')
      .setOrigin(0.5, 0.5)
      .setVisible(false);
  }

  setSwingPhase(
    phase: WeaponSwingPhase,
    durationMs: number,
    _animStyle: WeaponAnimStyle,
    dir: Direction,
    comboVariant: 0 | 1 | 2,
  ): void {
    this.phase = phase;
    this.phaseTimerMs = durationMs;
    this.swingDir = dir;
    this.comboVariant = comboVariant;
  }

  sync(
    delta: number,
    playerX: number,
    playerY: number,
    playerDepth: number,
    facing: Direction,
    weaponId: string,
    animStyle: WeaponAnimStyle,
    bladeProfile: BladeProfile,
    upgradeLevel: number,
    rune: RuneElement,
    isWalking: boolean,
  ): void {
    if (!this.visibleInScene) {
      this.mainSprite.setVisible(false);
      this.offhandSprite.setVisible(false);
      return;
    }

    if (this.phase !== 'idle') {
      this.phaseTimerMs = Math.max(0, this.phaseTimerMs - delta);
      if (this.phaseTimerMs <= 0) {
        this.phase = 'idle';
      }
    }

    const activeDir = this.phase === 'idle' ? facing : this.swingDir;
    const baseA = dirToBaseAngle(activeDir);
    const isDual = animStyle === 'daggers_dual';
    const isBow = animStyle === 'bow';

    let mainAngle: WeaponPoseAngle = baseA;
    let offAngle: WeaponPoseAngle = wrapAngle(baseA + 1);
    let offsetX = 0;
    let offsetY = -11;
    let offOffsetX = 0;
    let offOffsetY = -11;
    let bowDrawn = false;

    const bob = isWalking && this.phase === 'idle' ? (Math.floor(performance.now() / 180) % 2 === 0 ? -1 : 0) : 0;

    if (this.phase === 'idle') {
      // Grounded pixel-snapped ready stance per facing direction
      if (activeDir === 'down') {
        mainAngle = isBow ? 2 : 1;
        offsetX = 7;
        offsetY = -10 + bob;
        offAngle = 3;
        offOffsetX = -7;
        offOffsetY = -10 + bob;
      } else if (activeDir === 'up') {
        mainAngle = isBow ? 6 : 7;
        offsetX = 7;
        offsetY = -12 + bob;
        offAngle = 5;
        offOffsetX = -7;
        offOffsetY = -12 + bob;
      } else if (activeDir === 'right') {
        mainAngle = isBow ? 0 : 7;
        offsetX = 5;
        offsetY = -10 + bob;
        offAngle = 1;
        offOffsetX = 2;
        offOffsetY = -9 + bob;
      } else {
        mainAngle = isBow ? 4 : 5;
        offsetX = -5;
        offsetY = -10 + bob;
        offAngle = 3;
        offOffsetX = -2;
        offOffsetY = -9 + bob;
      }
    } else if (this.phase === 'windup') {
      const pull = animStyle === 'greatsword' ? 3 : 2;
      const flip = this.comboVariant === 1 ? -1 : 1;
      mainAngle = isBow ? baseA : wrapAngle(baseA - pull * flip);
      offAngle = wrapAngle(baseA + 2);
      bowDrawn = isBow;
      const bv = ANGLE_VECTORS[baseA];
      offsetX = Math.round(-bv.x * 4 + (activeDir === 'down' ? 6 : activeDir === 'up' ? -6 : 0));
      offsetY = Math.round(-12 - bv.y * 3);
      offOffsetX = -offsetX;
      offOffsetY = offsetY;
    } else if (this.phase === 'active') {
      const flip = this.comboVariant === 1 ? -1 : 1;
      if (animStyle === 'longsword' && this.comboVariant === 2) {
        // Piercing forward thrust!
        mainAngle = baseA;
        const bv = ANGLE_VECTORS[baseA];
        offsetX = Math.round(bv.x * 11);
        offsetY = Math.round(-11 + bv.y * 9);
      } else if (isDual) {
        // Twin crossed blades sweeping cleanly forward!
        mainAngle = wrapAngle(baseA + 1);
        offAngle = wrapAngle(baseA - 1);
        const bv = ANGLE_VECTORS[baseA];
        offsetX = Math.round(bv.x * 9 + 3);
        offsetY = Math.round(-11 + bv.y * 7);
        offOffsetX = Math.round(bv.x * 9 - 3);
        offOffsetY = Math.round(-11 + bv.y * 7);
      } else if (isBow) {
        mainAngle = baseA;
        const bv = ANGLE_VECTORS[baseA];
        offsetX = Math.round(bv.x * 6);
        offsetY = Math.round(-11 + bv.y * 5);
      } else {
        mainAngle = wrapAngle(baseA + 1 * flip);
        const bv = ANGLE_VECTORS[baseA];
        offsetX = Math.round(bv.x * 9);
        offsetY = Math.round(-11 + bv.y * 8);
      }
    } else {
      // Follow-through settle pose
      const flip = this.comboVariant === 1 ? -1 : 1;
      mainAngle = isBow ? baseA : wrapAngle(baseA + 2 * flip);
      offAngle = wrapAngle(baseA - 2);
      const bv = ANGLE_VECTORS[baseA];
      offsetX = Math.round(bv.x * 5);
      offsetY = Math.round(-10 + bv.y * 4);
      offOffsetX = Math.round(bv.x * 3 - 4);
      offOffsetY = offsetY;
    }

    const mainTex = ensureWeaponPoseTexture(
      this.scene,
      weaponId,
      bladeProfile,
      upgradeLevel,
      rune,
      mainAngle,
      bowDrawn,
    );
    const inFront = activeDir !== 'up' || this.phase === 'active';
    const depth = inFront ? playerDepth + 2 : playerDepth - 1;

    this.mainSprite
      .setTexture(mainTex)
      .setPosition(Math.round(playerX + offsetX), Math.round(playerY + offsetY))
      .setDepth(depth)
      .setVisible(true);

    if (isDual) {
      const offTex = ensureWeaponPoseTexture(
        this.scene,
        weaponId,
        bladeProfile,
        upgradeLevel,
        rune,
        offAngle,
        false,
      );
      this.offhandSprite
        .setTexture(offTex)
        .setPosition(Math.round(playerX + offOffsetX), Math.round(playerY + offOffsetY))
        .setDepth(activeDir === 'up' ? playerDepth - 2 : playerDepth + 1)
        .setVisible(true);
    } else {
      this.offhandSprite.setVisible(false);
    }
  }

  destroy(): void {
    this.mainSprite.destroy();
    this.offhandSprite.destroy();
  }
}
