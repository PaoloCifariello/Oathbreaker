import { ITEMS } from '@/data/items';
import { INK_DARK, LEATHER_RAMP } from '@/data/palettes';
import { VAULT1_ITEMS } from '@/data/packs/region1Vault1/items';
import { PALETTE_KEY_RAMPS } from '@/systems/assets/paletteKeys';
import type {
  AnimationDef,
  AssetManifest,
  DirectionAnchor,
} from '@/systems/assets/types';
import type {
  AbilityVfxTier,
  BladeProfile,
  Direction,
  ItemDefinition,
  WeaponAnimStyle,
} from '@/types/game';
import { SoftwareCanvas, writeBakedAsset, type BakeWriteResult } from '../lib/softwareCanvas';

export const WEAPON_FRAME_SIZE = 40;
export const SMEAR_FRAME_SIZE = 60;
const WEAPON_PIVOT = 20;

const ANGLE_VECTORS: Array<{ x: number; y: number }> = [
  { x: 1, y: 0 },
  { x: 0.707, y: 0.707 },
  { x: 0, y: 1 },
  { x: -0.707, y: 0.707 },
  { x: -1, y: 0 },
  { x: -0.707, y: -0.707 },
  { x: 0, y: -1 },
  { x: 0.707, y: -0.707 },
];

const DIRECTIONS: Direction[] = ['down', 'left', 'right', 'up'];

function buildWeaponAnchors(animStyle: WeaponAnimStyle): Record<Direction, DirectionAnchor> {
  const reach = animStyle === 'greatsword' ? 20 : animStyle === 'daggers_dual' ? 14 : 17;
  return {
    down: {
      handPivot: { x: 7, y: -10 },
      headPivot: { x: 0, y: -22 },
      backSheathPivot: { x: 6, y: -18 },
      smearOffset: { x: 0, y: reach },
      zOrder: 2,
      vfxTierAnchor: { x: 0, y: reach + 2 },
    },
    left: {
      handPivot: { x: -5, y: -10 },
      headPivot: { x: 0, y: -22 },
      backSheathPivot: { x: 4, y: -18 },
      smearOffset: { x: -reach, y: -4 },
      zOrder: 2,
      vfxTierAnchor: { x: -(reach + 2), y: -4 },
    },
    right: {
      handPivot: { x: 5, y: -10 },
      headPivot: { x: 0, y: -22 },
      backSheathPivot: { x: -4, y: -18 },
      smearOffset: { x: reach, y: -4 },
      zOrder: 2,
      vfxTierAnchor: { x: reach + 2, y: -4 },
    },
    up: {
      handPivot: { x: 7, y: -12 },
      headPivot: { x: 0, y: -22 },
      backSheathPivot: { x: 0, y: -16 },
      smearOffset: { x: 0, y: -reach },
      zOrder: -1,
      vfxTierAnchor: { x: 0, y: -(reach + 2) },
    },
  };
}

function buildWeaponSwingPhases(animStyle: WeaponAnimStyle): AssetManifest['swingPhases'] {
  const isBow = animStyle === 'bow';
  return {
    idle: {
      down: { mainAngle: isBow ? 2 : 1, offAngle: 3, offsetX: 7, offsetY: -10, offOffsetX: -7, offOffsetY: -10 },
      up: { mainAngle: isBow ? 6 : 7, offAngle: 5, offsetX: 7, offsetY: -12, offOffsetX: -7, offOffsetY: -12 },
      right: { mainAngle: isBow ? 0 : 7, offAngle: 1, offsetX: 5, offsetY: -10, offOffsetX: 2, offOffsetY: -9 },
      left: { mainAngle: isBow ? 4 : 5, offAngle: 3, offsetX: -5, offsetY: -10, offOffsetX: -2, offOffsetY: -9 },
    },
    windup: {
      pullSteps: animStyle === 'greatsword' ? 3 : 2,
      hitFrame: 0,
    },
    active: {
      thrustForward: 11,
      sweepForward: isBow ? 6 : 9,
      hitFrame: 1,
    },
    follow: {
      followSteps: 2,
    },
  };
}

function buildWeaponAnimations(animStyle: WeaponAnimStyle): Record<string, AnimationDef> {
  const isBow = animStyle === 'bow';
  const baseAngles: Record<Direction, number> = { right: 0, down: 2, left: 4, up: 6 };
  const wrap = (a: number) => ((a % 8) + 8) % 8;
  const pull = animStyle === 'greatsword' ? 3 : 2;
  const out: Record<string, AnimationDef> = {};

  for (const dir of DIRECTIONS) {
    const ba = baseAngles[dir];
    out[`idle_${dir}`] = {
      frames: [isBow ? ba : wrap(ba - 1)],
      fps: 4,
      loop: true,
    };
    out[`swing_${dir}`] = {
      frames: isBow ? [8 + ba, ba] : [wrap(ba - pull), wrap(ba + 1), wrap(ba + 2)],
      fps: animStyle === 'greatsword' ? 10 : animStyle === 'daggers_dual' ? 16 : 12,
      loop: false,
      hitFrame: 1,
    };
  }
  return out;
}

/**
 * Draws a single 40x40 discrete-angle weapon pose using metal + rune palette keys
 * so +1..+5 steel upgrades & Fire/Frost/Shadow runes swap live at runtime!
 */
function drawWeaponPoseKeyed(
  p: SoftwareCanvas,
  profile: BladeProfile,
  angleIdx: number,
  bowDrawn: boolean,
): void {
  const v = ANGLE_VECTORS[angleIdx]!;
  const px = -v.y;
  const py = v.x;

  // Dynamic metal key slots:
  // base -> primary blade body, highlight -> sharp edge, outline -> tip/specular highlight, shadow -> fuller groove
  const primary = PALETTE_KEY_RAMPS.metal.base;
  const edge = PALETTE_KEY_RAMPS.metal.highlight;
  const tipHi = PALETTE_KEY_RAMPS.metal.outline;
  const fuller = PALETTE_KEY_RAMPS.metal.shadow;
  const runeCore = PALETTE_KEY_RAMPS.rune.core;
  const runeGlow = PALETTE_KEY_RAMPS.rune.glow;
  const guardCol = profile.guardHex;

  const plot = (along: number, across: number, color: string) => {
    const x = Math.round(WEAPON_PIVOT + v.x * along + px * across);
    const y = Math.round(WEAPON_PIVOT + v.y * along + py * across);
    p.px(x, y, color);
  };

  if (profile.tip === 'bow') {
    const span = Math.min(11, Math.max(7, Math.round(profile.length * 0.48)));
    for (let s = -span; s <= span; s++) {
      const curve = Math.round((s * s) / (span * 1.9));
      const limbAlong = 4 - curve;
      plot(limbAlong, s, profile.primaryHex);
      if (Math.abs(s) <= span - 2) {
        plot(limbAlong + 1, s, profile.edgeHex);
      }
    }
    const stringPull = bowDrawn ? -5 : -1;
    for (let s = -span + 1; s <= span - 1; s++) {
      const t = 1 - Math.abs(s) / span;
      const strAlong = Math.round(4 - Math.round((span * span) / (span * 1.9)) + stringPull * t);
      plot(strAlong, s, profile.highlightHex);
    }
    if (bowDrawn) {
      for (let a = stringPull; a <= 9; a++) plot(a, 0, '#d4aa78');
      plot(9, 0, '#ffffff');
      plot(10, 0, runeCore);
      plot(8, -1, edge);
      plot(8, 1, edge);
      plot(stringPull, -1, '#d9534f');
      plot(stringPull, 1, '#d9534f');
    }
  } else if (profile.tip === 'focus') {
    const half = Math.min(14, Math.round(profile.length * 0.65));
    for (let a = -6; a <= half - 3; a++) {
      plot(a, 0, profile.primaryHex);
      plot(a, 1, profile.edgeHex);
    }
    for (let c = -2; c <= 2; c++) {
      plot(half - 3, c, guardCol);
    }
    for (let da = -1; da <= 2; da++) {
      for (let dc = -1; dc <= 1; dc++) {
        plot(half - 1 + da, dc, Math.abs(da) + Math.abs(dc) <= 1 ? runeCore : runeGlow);
      }
    }
  } else {
    plot(-5, 0, guardCol);
    plot(-4, 0, LEATHER_RAMP.shadow);
    plot(-3, 0, LEATHER_RAMP.base);
    plot(-2, 0, LEATHER_RAMP.base);
    plot(-1, 0, LEATHER_RAMP.highlight);

    const gHalf =
      profile.guard === 'wide' ? 4 : profile.guard === 'winged' ? 3 : 2;
    for (let c = -gHalf; c <= gHalf; c++) {
      const wingShift = profile.guard === 'winged' && Math.abs(c) === gHalf ? 1 : 0;
      plot(0 + wingShift, c, Math.abs(c) <= 1 ? tipHi : guardCol);
      if (profile.guard === 'wide') plot(1, c, guardCol);
    }
    if (profile.guard === 'ringed') {
      plot(1, -2, guardCol);
      plot(1, 2, guardCol);
    }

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
        a === len ? 0 : a >= len - 2 ? Math.max(0, halfW - 1) : halfW;

      for (let c = -localHalfW; c <= localHalfW; c++) {
        let col = primary;
        if (c === -localHalfW) col = edge;
        if (a >= len - 1) col = tipHi;
        if (profile.tip === 'broad' && c === 0 && a > 2 && a < len - 2) {
          col = fuller;
        }
        plot(a, c + curveOffset, col);
      }

      if (a >= 3 && a <= len - 2 && a % 2 === 1) {
        plot(a, curveOffset, a % 4 === 1 ? runeCore : runeGlow);
      } else if (profile.glint && a === Math.floor(len * 0.65)) {
        plot(a, -localHalfW + curveOffset, '#ffffff');
      }
    }
  }

  p.outlineRegion(0, 0, WEAPON_FRAME_SIZE, WEAPON_FRAME_SIZE, INK_DARK);
}

function bakeWeaponItems(
  rootDir: string,
  packId: string,
  packFolder: string,
  items: ItemDefinition[],
  force: boolean,
): BakeWriteResult[] {
  const results: BakeWriteResult[] = [];
  for (const item of items) {
    if (item.slot !== 'weapon' || !item.bladeProfile || !item.animStyle) continue;
    const isBow = item.bladeProfile.tip === 'bow';
    const rows = isBow ? 2 : 1;
    const sheet = new SoftwareCanvas(WEAPON_FRAME_SIZE * 8, WEAPON_FRAME_SIZE * rows);

    for (let row = 0; row < rows; row++) {
      for (let angle = 0; angle < 8; angle++) {
        const frame = new SoftwareCanvas(WEAPON_FRAME_SIZE, WEAPON_FRAME_SIZE);
        drawWeaponPoseKeyed(frame, item.bladeProfile, angle, row === 1);
        sheet.blitFrom(
          frame,
          0,
          0,
          WEAPON_FRAME_SIZE,
          WEAPON_FRAME_SIZE,
          angle * WEAPON_FRAME_SIZE,
          row * WEAPON_FRAME_SIZE,
        );
      }
    }

    const manifest: AssetManifest = {
      id: item.id,
      packId,
      category: 'weapon',
      source: 'generated',
      sheet: `sheets/${item.id}.png`,
      frameWidth: WEAPON_FRAME_SIZE,
      frameHeight: WEAPON_FRAME_SIZE,
      columns: 8,
      rows,
      animStyle: item.animStyle,
      paletteKeyMap: {
        metal: { ...PALETTE_KEY_RAMPS.metal },
        rune: { ...PALETTE_KEY_RAMPS.rune },
      },
      animations: buildWeaponAnimations(item.animStyle),
      anchors: buildWeaponAnchors(item.animStyle),
      swingPhases: buildWeaponSwingPhases(item.animStyle),
    };

    results.push(writeBakedAsset(rootDir, packFolder, manifest, sheet, force));
  }
  return results;
}

// =============================================================================
// BASE PIXEL SLASH-SMEAR SHEETS (4 cols = dirs × 9 rows = 3 tiers × 3 variants)
// Painted with `rune` palette keys so Fire/Frost/Shadow/Riposte/Steel swap live!
// =============================================================================

function drawSmearFrameKeyed(
  p: SoftwareCanvas,
  animStyle: WeaponAnimStyle,
  variant: 0 | 1 | 2,
  tier: AbilityVfxTier,
  dir: Direction,
): void {
  const cx = Math.floor(SMEAR_FRAME_SIZE / 2);
  const cy = Math.floor(SMEAR_FRAME_SIZE / 2);
  const core = PALETTE_KEY_RAMPS.rune.core;
  const mid = PALETTE_KEY_RAMPS.rune.glow;
  const trail = PALETTE_KEY_RAMPS.rune.trail;
  const spark = PALETTE_KEY_RAMPS.rune.spark;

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
      const t = i / steps;
      const localA = (t - 0.5) * arcSpan * (flipCurve ? -1 : 1) + angleBias;
      const a = baseAngle + localA;
      const taper = Math.sin(t * Math.PI);
      const localThick = Math.max(1, Math.round(thickness * taper));
      for (let rOff = 0; rOff < localThick; rOff++) {
        const r = radius - rOff;
        const x = Math.round(cx + Math.cos(a) * r);
        const y = Math.round(cy + Math.sin(a) * r);
        const col =
          rOff === 0
            ? core
            : rOff <= Math.floor(localThick * 0.55)
              ? mid
              : (x + y) % 2 === 0
                ? trail
                : mid;
        p.px(x, y, col);
      }
      if (i % 6 === 2) {
        const sx = Math.round(cx + Math.cos(a) * (radius + 2));
        const sy = Math.round(cy + Math.sin(a) * (radius + 2));
        p.rect(sx, sy, 2, 2, spark);
      }
    }
  };

  if (animStyle === 'longsword' && variant === 2) {
    const len = 18 + tier * 4;
    const vx = Math.cos(baseAngle);
    const vy = Math.sin(baseAngle);
    const px = -vy;
    const py = vx;
    for (let l = -4; l <= len; l++) {
      const spread =
        l > len - 7 ? Math.max(1, Math.round((len - l) * 0.55)) : 2 + (tier >= 2 ? 1 : 0);
      for (let w = -spread; w <= spread; w++) {
        const x = Math.round(cx + vx * l + px * w);
        const y = Math.round(cy + vy * l + py * w);
        const col = Math.abs(w) === 0 ? core : Math.abs(w) <= 1 ? mid : trail;
        p.px(x, y, col);
      }
    }
    if (tier >= 2) {
      drawCrescent(15 + tier * 2, 2 + tier, 1.35, 0);
    }
  } else if (animStyle === 'daggers_dual') {
    const r = 13 + tier * 2;
    drawCrescent(r, 2 + (tier >= 2 ? 1 : 0), 1.45, -0.22, false);
    drawCrescent(r - 2, 2 + (tier >= 2 ? 1 : 0), 1.45, 0.22, true);
    if (tier === 3) drawCrescent(r + 4, 2, 1.8, 0, false);
  } else if (animStyle === 'greatsword') {
    const r = 19 + tier * 2;
    drawCrescent(r, 5 + tier, 2.35, 0, variant === 1);
    if (tier >= 2) drawCrescent(r + 4, 2, 2.1, 0, variant === 1);
  } else if (animStyle === 'staff') {
    const r = 10 + tier * 3;
    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) {
        const manhattan = Math.abs(x) + Math.abs(y);
        if (manhattan === r || manhattan === r - 1) p.px(cx + x, cy + y, core);
        else if (manhattan === r - 2) p.px(cx + x, cy + y, mid);
      }
    }
  } else if (animStyle === 'bow') {
    drawCrescent(11 + tier * 2, 2, 1.25, 0);
  } else {
    const r = 15 + tier * 2;
    const thick = 3 + tier;
    drawCrescent(r, thick, variant === 1 ? 1.85 : 2.1, variant === 1 ? 0.25 : 0, variant === 1);
    if (tier >= 2) drawCrescent(r - 4, 2, 1.65, 0, variant === 1);
    if (tier === 3) drawCrescent(r + 4, 2, 2.25, 0, variant === 1);
  }
}

export function bakeAllWeaponsAndSmears(rootDir: string, force: boolean): BakeWriteResult[] {
  const results: BakeWriteResult[] = [
    ...bakeWeaponItems(rootDir, 'core', 'core', ITEMS, force),
    ...bakeWeaponItems(rootDir, 'pack-region1-vault1', 'region1Vault1', VAULT1_ITEMS, force),
  ];

  const styles: WeaponAnimStyle[] = ['longsword', 'daggers_dual', 'greatsword', 'staff', 'bow'];
  const tiers: AbilityVfxTier[] = [1, 2, 3];
  const variants: Array<0 | 1 | 2> = [0, 1, 2];

  for (const style of styles) {
    const id = `smear_${style}`;
    const sheet = new SoftwareCanvas(SMEAR_FRAME_SIZE * 4, SMEAR_FRAME_SIZE * 9);
    const animations: Record<string, AnimationDef> = {};

    tiers.forEach((tier, tIdx) => {
      variants.forEach((variant, vIdx) => {
        const row = tIdx * 3 + vIdx;
        DIRECTIONS.forEach((dir, col) => {
          const frame = new SoftwareCanvas(SMEAR_FRAME_SIZE, SMEAR_FRAME_SIZE);
          drawSmearFrameKeyed(frame, style, variant, tier, dir);
          sheet.blitFrom(
            frame,
            0,
            0,
            SMEAR_FRAME_SIZE,
            SMEAR_FRAME_SIZE,
            col * SMEAR_FRAME_SIZE,
            row * SMEAR_FRAME_SIZE,
          );
          animations[`t${tier}_v${variant}_${dir}`] = {
            frames: [row * 4 + col],
            fps: 18,
            loop: false,
            hitFrame: 0,
          };
        });
      });
    });

    const manifest: AssetManifest = {
      id,
      packId: 'core',
      category: 'smear',
      source: 'generated',
      sheet: `sheets/${id}.png`,
      frameWidth: SMEAR_FRAME_SIZE,
      frameHeight: SMEAR_FRAME_SIZE,
      columns: 4,
      rows: 9,
      animStyle: style,
      paletteKeyMap: {
        rune: { ...PALETTE_KEY_RAMPS.rune },
      },
      animations,
      anchors: buildWeaponAnchors(style),
    };

    results.push(writeBakedAsset(rootDir, 'core', manifest, sheet, force));
  }

  return results;
}
