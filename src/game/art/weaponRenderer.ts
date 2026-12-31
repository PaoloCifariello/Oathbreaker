import Phaser from 'phaser';
import { RUNE_GLOW_COLORS, STEEL_RAMPS } from '@/data/palettes';
import {
  buildPaletteLut,
  getAssetManifest,
  getLoadedAsset,
  PALETTE_KEY_RAMPS,
  swapPaletteCached,
} from '@/systems/assets';
import type {
  AbilityVfxTier,
  BladeProfile,
  Direction,
  RuneElement,
  WeaponAnimStyle,
} from '@/types/game';

export type WeaponPoseAngle = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7; // 0=R, 1=DR, 2=D, 3=DL, 4=L, 5=UL, 6=U, 7=UR
export type WeaponSwingPhase = 'idle' | 'windup' | 'active' | 'follow';

const WEAPON_FRAME_SIZE = 40;
const SMEAR_FRAME_SIZE = 60;
const DIRECTIONS: Direction[] = ['down', 'left', 'right', 'up'];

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

function getSwappedWeaponSheet(
  weaponId: string,
  profile: BladeProfile,
  upgradeLevel: number,
  rune: RuneElement,
): HTMLCanvasElement | null {
  const asset = getLoadedAsset(weaponId) ?? getLoadedAsset('wpn_traveler_blade');
  if (!asset) return null;

  const steel = STEEL_RAMPS[Math.min(5, Math.max(0, upgradeLevel))] ?? STEEL_RAMPS[0]!;
  const runeGlow = RUNE_GLOW_COLORS[rune];

  const primary = upgradeLevel >= 3 ? steel.base : profile.primaryHex;
  const edge = upgradeLevel >= 2 ? steel.highlight : profile.edgeHex;
  const tipHi = profile.highlightHex;
  const fuller = '#4c5669';

  const coreCol =
    profile.tip === 'focus'
      ? runeGlow
        ? runeGlow.core
        : '#e6fcff'
      : profile.tip === 'bow'
        ? runeGlow
          ? runeGlow.core
          : '#dce8f7'
        : runeGlow
          ? runeGlow.core
          : primary;
  const glowCol =
    profile.tip === 'focus'
      ? runeGlow
        ? runeGlow.glow
        : tipHi
      : runeGlow
        ? runeGlow.glow
        : primary;

  const lut = buildPaletteLut([
    [PALETTE_KEY_RAMPS.metal.base, primary],
    [PALETTE_KEY_RAMPS.metal.highlight, edge],
    [PALETTE_KEY_RAMPS.metal.outline, tipHi],
    [PALETTE_KEY_RAMPS.metal.shadow, fuller],
    [PALETTE_KEY_RAMPS.rune.core, coreCol],
    [PALETTE_KEY_RAMPS.rune.glow, glowCol],
  ]);

  const paletteHash = `u${upgradeLevel}_${rune}_${primary}_${edge}`;
  return swapPaletteCached(asset.manifest.id, 'weapon', paletteHash, asset.sourceCanvas, lut);
}

/**
 * Crops & caches a crisp 40x40 pixel-snapped weapon pose from the weapon's baked PNG sheet
 * with live steel-tier & Fire/Frost/Shadow rune palette substitution. Zero procedural drawing!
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

  const swapped = getSwappedWeaponSheet(weaponId, profile, upgradeLevel, rune);
  if (!swapped) return 'fx_pixel';

  const row = bowDrawn && swapped.height >= WEAPON_FRAME_SIZE * 2 ? 1 : 0;
  const frameCanvas = document.createElement('canvas');
  frameCanvas.width = WEAPON_FRAME_SIZE;
  frameCanvas.height = WEAPON_FRAME_SIZE;
  const ctx = frameCanvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      swapped,
      angleIdx * WEAPON_FRAME_SIZE,
      row * WEAPON_FRAME_SIZE,
      WEAPON_FRAME_SIZE,
      WEAPON_FRAME_SIZE,
      0,
      0,
      WEAPON_FRAME_SIZE,
      WEAPON_FRAME_SIZE,
    );
  }

  const tex = scene.textures.addCanvas(key, frameCanvas);
  tex?.setFilter(Phaser.Textures.FilterMode.NEAREST);
  return key;
}

const weaponIconCache = new Map<string, string>();

/**
 * Renders a crisp, tightly-cropped weapon icon data URL directly from the weapon's baked 40x40 PNG
 * sheet (diagonal 45-deg showcase frame 7). Trims empty transparent margin so every blade fills
 * both InventoryModal and VisualShopModal icon boxes at full crisp pixel scale!
 */
export function renderWeaponIconDataUrl(
  weaponId: string,
  profile: BladeProfile,
  upgradeLevel = 0,
  rune: RuneElement = 'none',
): string | null {
  const cacheKey = `crop_${weaponId}_u${upgradeLevel}_${rune}`;
  const cached = weaponIconCache.get(cacheKey);
  if (cached) return cached;

  const swapped = getSwappedWeaponSheet(weaponId, profile, upgradeLevel, rune);
  if (!swapped) return null;

  const angleIdx = profile.tip === 'bow' ? 0 : 7;
  const raw = document.createElement('canvas');
  raw.width = WEAPON_FRAME_SIZE;
  raw.height = WEAPON_FRAME_SIZE;
  const rctx = raw.getContext('2d');
  if (!rctx) return null;
  rctx.imageSmoothingEnabled = false;
  rctx.drawImage(
    swapped,
    angleIdx * WEAPON_FRAME_SIZE,
    0,
    WEAPON_FRAME_SIZE,
    WEAPON_FRAME_SIZE,
    0,
    0,
    WEAPON_FRAME_SIZE,
    WEAPON_FRAME_SIZE,
  );

  // Measure tight non-transparent pixel bounds so short blades aren't shrunk by empty 40x40 margins
  const imgData = rctx.getImageData(0, 0, WEAPON_FRAME_SIZE, WEAPON_FRAME_SIZE).data;
  let minX = WEAPON_FRAME_SIZE;
  let minY = WEAPON_FRAME_SIZE;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < WEAPON_FRAME_SIZE; y++) {
    for (let x = 0; x < WEAPON_FRAME_SIZE; x++) {
      if (imgData[(y * WEAPON_FRAME_SIZE + x) * 4 + 3]! > 0) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  let url: string;
  if (maxX >= minX && maxY >= minY) {
    const bw = maxX - minX + 1;
    const bh = maxY - minY + 1;
    const side = Math.max(14, Math.max(bw, bh) + 2);
    const out = document.createElement('canvas');
    out.width = side;
    out.height = side;
    const octx = out.getContext('2d');
    if (octx) {
      octx.imageSmoothingEnabled = false;
      const dx = Math.floor((side - bw) / 2);
      const dy = Math.floor((side - bh) / 2);
      octx.drawImage(raw, minX, minY, bw, bh, dx, dy, bw, bh);
      url = out.toDataURL('image/png');
    } else {
      url = raw.toDataURL('image/png');
    }
  } else {
    url = raw.toDataURL('image/png');
  }

  weaponIconCache.set(cacheKey, url);
  return url;
}

/**
 * Crops & caches a strictly pixel-snapped slash-smear texture from `core/sheets/smear_<animStyle>.png`
 * with live palette substitution for Fire / Frost / Shadow / Riposte / Steel across Tier 1 | 2 | 3!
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

  const asset = getLoadedAsset(`smear_${animStyle}`) ?? getLoadedAsset('smear_longsword');
  if (!asset) return 'fx_pixel';

  const showSparks = rune !== 'none' || tier >= 2 || isRiposte;
  const palette = isRiposte
    ? { core: '#fff9cc', mid: '#ffd257', trail: '#ffbe40', trailA: 140, spark: '#ffffff' }
    : rune === 'fire'
      ? { core: '#fff4b8', mid: '#ff9436', trail: '#d94824', trailA: 148, spark: '#ffe066' }
      : rune === 'frost'
        ? { core: '#ffffff', mid: '#7ae2ff', trail: '#40b2e0', trailA: 140, spark: '#dff9ff' }
        : rune === 'shadow'
          ? { core: '#f2dbff', mid: '#a864f5', trail: '#622aa8', trailA: 148, spark: '#d6a6ff' }
          : { core: '#ffffff', mid: '#c9e0ff', trail: '#8aacdb', trailA: 132, spark: '#ffe89e' };

  const lut = buildPaletteLut([
    [PALETTE_KEY_RAMPS.rune.core, palette.core, 255],
    [PALETTE_KEY_RAMPS.rune.glow, palette.mid, 255],
    [PALETTE_KEY_RAMPS.rune.trail, palette.trail, palette.trailA],
    [PALETTE_KEY_RAMPS.rune.spark, palette.spark, showSparks ? 255 : 0],
  ]);

  const swapped = swapPaletteCached(
    asset.manifest.id,
    'smear',
    `${rune}_${isRiposte ? 'r1' : 'r0'}_s${showSparks ? 1 : 0}`,
    asset.sourceCanvas,
    lut,
  );

  const row = (tier - 1) * 3 + variant;
  const col = Math.max(0, DIRECTIONS.indexOf(dir));
  const frameCanvas = document.createElement('canvas');
  frameCanvas.width = SMEAR_FRAME_SIZE;
  frameCanvas.height = SMEAR_FRAME_SIZE;
  const ctx = frameCanvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      swapped,
      col * SMEAR_FRAME_SIZE,
      row * SMEAR_FRAME_SIZE,
      SMEAR_FRAME_SIZE,
      SMEAR_FRAME_SIZE,
      0,
      0,
      SMEAR_FRAME_SIZE,
      SMEAR_FRAME_SIZE,
    );
  }

  const tex = scene.textures.addCanvas(key, frameCanvas);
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
 * Decoupled Phaser weapon sprite rig anchored via the weapon's declarative JSON manifest
 * (`handPivot`, `zOrder`, `swingPhases`). Renders crisp discrete 40x40 pixel-snapped poses.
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
    isCrouching = false,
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

    // Pull declarative pivots, zOrder & swing phase timings directly from the weapon's JSON manifest!
    const manifest = getAssetManifest(weaponId) ?? getAssetManifest('wpn_traveler_blade');
    const dirAnchor = manifest?.anchors?.[activeDir];
    const swingCfg = manifest?.swingPhases;
    const idlePose = swingCfg?.idle?.[activeDir];

    let mainAngle: WeaponPoseAngle = (idlePose?.mainAngle as WeaponPoseAngle) ?? baseA;
    let offAngle: WeaponPoseAngle = (idlePose?.offAngle as WeaponPoseAngle) ?? wrapAngle(baseA + 1);
    let offsetX = idlePose?.offsetX ?? dirAnchor?.handPivot.x ?? 5;
    let offsetY = idlePose?.offsetY ?? dirAnchor?.handPivot.y ?? -10;
    let offOffsetX = idlePose?.offOffsetX ?? -offsetX;
    let offOffsetY = idlePose?.offOffsetY ?? offsetY;
    let bowDrawn = false;

    const bob =
      isWalking && this.phase === 'idle'
        ? Math.floor(performance.now() / 180) % 2 === 0
          ? -1
          : 0
        : 0;

    if (this.phase === 'idle') {
      offsetY += bob;
      offOffsetY += bob;
      if (isCrouching) {
        // Tuck drawn weapon lower and angled back while crouched so stealth stance reads cleanly
        offsetY += 3;
        offOffsetY += 3;
        if (activeDir === 'right') {
          offsetX -= 2;
          mainAngle = wrapAngle(baseA + 1);
          if (isDual) {
            offOffsetX -= 1;
            offAngle = wrapAngle(baseA + 2);
          }
        } else if (activeDir === 'left') {
          offsetX += 2;
          mainAngle = wrapAngle(baseA - 1);
          if (isDual) {
            offOffsetX += 1;
            offAngle = wrapAngle(baseA - 2);
          }
        } else if (activeDir === 'down') {
          offsetX -= 1;
          mainAngle = wrapAngle(baseA + 1);
          if (isDual) {
            offAngle = wrapAngle(baseA - 1);
          }
        } else {
          mainAngle = wrapAngle(baseA - 1);
          if (isDual) {
            offAngle = wrapAngle(baseA + 1);
          }
        }
      }
    } else if (this.phase === 'windup') {
      const pull = swingCfg?.windup.pullSteps ?? (animStyle === 'greatsword' ? 3 : 2);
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
      const bv = ANGLE_VECTORS[baseA];
      const sweepFwd = swingCfg?.active.sweepForward ?? (isBow ? 6 : 9);
      const thrustFwd = swingCfg?.active.thrustForward ?? 11;
      if (animStyle === 'longsword' && this.comboVariant === 2) {
        mainAngle = baseA;
        offsetX = Math.round(bv.x * thrustFwd);
        offsetY = Math.round(-11 + bv.y * (thrustFwd - 2));
      } else if (isDual) {
        mainAngle = wrapAngle(baseA + 1);
        offAngle = wrapAngle(baseA - 1);
        offsetX = Math.round(bv.x * sweepFwd + 3);
        offsetY = Math.round(-11 + bv.y * (sweepFwd - 2));
        offOffsetX = Math.round(bv.x * sweepFwd - 3);
        offOffsetY = Math.round(-11 + bv.y * (sweepFwd - 2));
      } else if (isBow) {
        mainAngle = baseA;
        offsetX = Math.round(bv.x * sweepFwd);
        offsetY = Math.round(-11 + bv.y * (sweepFwd - 1));
      } else {
        mainAngle = wrapAngle(baseA + 1 * flip);
        offsetX = Math.round(bv.x * sweepFwd);
        offsetY = Math.round(-11 + bv.y * (sweepFwd - 1));
      }
    } else {
      const flip = this.comboVariant === 1 ? -1 : 1;
      const followSteps = swingCfg?.follow.followSteps ?? 2;
      mainAngle = isBow ? baseA : wrapAngle(baseA + followSteps * flip);
      offAngle = wrapAngle(baseA - followSteps);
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
    // Always render weapons behind the character when facing up across all swing phases
    const zOffset =
      activeDir === 'up'
        ? Math.min(-1, dirAnchor?.zOrder ?? -1)
        : (dirAnchor?.zOrder ?? 2);

    this.mainSprite
      .setTexture(mainTex)
      .setPosition(Math.round(playerX + offsetX), Math.round(playerY + offsetY))
      .setDepth(playerDepth + zOffset)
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
