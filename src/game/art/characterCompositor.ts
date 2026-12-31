import Phaser from 'phaser';
import { ANCESTRY_BY_ID } from '@/data/ancestries';
import {
  CLOAK_RAMPS,
  EYE_COLORS,
  HAIR_RAMPS,
  INK_DARK,
  OUTFIT_RAMPS,
  RUNE_GLOW_COLORS,
  STEEL_RAMPS,
} from '@/data/palettes';
import {
  buildPaletteLut,
  getLoadedAsset,
  PALETTE_KEY_RAMPS,
  swapPaletteCached,
  type LoadedAsset,
  type PaletteReplacementMap,
} from '@/systems/assets';
import type { CharacterAppearance, ColorRamp, Direction } from '@/types/game';
import { PixelCanvas } from './pixelCanvas';

/**
 * Runtime 32x40 Character PNG + Indexed Palette-Key Compositor.
 * - Zero hardcoded character pixel matrices in runtime src/ (all sheets baked offline via scripts/assets/).
 * - Pre-baked NPC & Enemy sheets load directly from public/assets/packs/<packId>/sheets/*.png.
 * - Customizable Hero sheets composite pre-baked PNG layers with crisp pixel-exact RGBA palette substitution
 *   and cache results cleanly by (sheetId, layerId, paletteHash).
 */
export const CHAR_FRAME_W = 32;
export const CHAR_FRAME_H = 40;

const DIRECTIONS: Direction[] = ['down', 'left', 'right', 'up'];
const BACK_HAIR_STYLES = new Set<CharacterAppearance['hairStyle']>(['ponytail', 'long', 'topknot']);

export interface SheetOptions {
  sheathed?: boolean;
  hideDrawnWeapon?: boolean;
  isPlayer?: boolean;
  /** Optional pack-baked entity sheet ID (e.g. 'npc_sera', 'enemy_ironbound_automaton') */
  assetId?: string;
}

export function getAppearanceKey(
  appearance: CharacterAppearance,
  opts: SheetOptions = {},
): string {
  if (opts.assetId) {
    return `entity_${opts.assetId}`;
  }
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

function buildHeroPaletteLut(appearance: CharacterAppearance): {
  lut: PaletteReplacementMap;
  paletteHash: string;
} {
  const ancestry = ANCESTRY_BY_ID[appearance.ancestry] ?? ANCESTRY_BY_ID.human;
  const skin = getSafeRamp(ancestry.skinRamps, appearance.skinIndex);
  const hair = getSafeRamp(HAIR_RAMPS, appearance.hairColorIndex);
  const outfit = getSafeRamp(OUTFIT_RAMPS, appearance.outfitColorIndex);
  const cloak =
    appearance.cloakColorIndex >= 0
      ? getSafeRamp(CLOAK_RAMPS, appearance.cloakColorIndex)
      : CLOAK_RAMPS[1]!;
  const eye = EYE_COLORS[Math.abs(appearance.eyeColorIndex) % EYE_COLORS.length] ?? EYE_COLORS[0]!;
  const steel = STEEL_RAMPS[Math.min(5, Math.max(0, appearance.weaponTier ?? 0))] ?? STEEL_RAMPS[0]!;
  const runeGlow = RUNE_GLOW_COLORS[appearance.weaponRune ?? 'none'];

  const sash =
    appearance.outfitColorIndex === 2 || appearance.outfitColorIndex === 0
      ? { shadow: '#232530', base: '#3a3e4f', highlight: '#5c6278' }
      : { shadow: '#631b26', base: '#9c2d3c', highlight: '#cf4c5c' };

  const entries: Array<[string, string]> = [
    // Skin ramp
    [PALETTE_KEY_RAMPS.skin.outline, skin.outline],
    [PALETTE_KEY_RAMPS.skin.shadow, skin.shadow],
    [PALETTE_KEY_RAMPS.skin.base, skin.base],
    [PALETTE_KEY_RAMPS.skin.highlight, skin.highlight],
    // Hair ramp
    [PALETTE_KEY_RAMPS.hair.outline, hair.outline],
    [PALETTE_KEY_RAMPS.hair.shadow, hair.shadow],
    [PALETTE_KEY_RAMPS.hair.base, hair.base],
    [PALETTE_KEY_RAMPS.hair.highlight, hair.highlight],
    // Eye colors
    [PALETTE_KEY_RAMPS.eye.color, eye.color],
    [PALETTE_KEY_RAMPS.eye.iris, eye.iris],
    // Tunic / Outfit ramp
    [PALETTE_KEY_RAMPS.tunic.outline, outfit.outline],
    [PALETTE_KEY_RAMPS.tunic.shadow, outfit.shadow],
    [PALETTE_KEY_RAMPS.tunic.base, outfit.base],
    [PALETTE_KEY_RAMPS.tunic.highlight, outfit.highlight],
    // Cloak / Dye primary ramp
    [PALETTE_KEY_RAMPS.dyePrimary.outline, cloak.outline],
    [PALETTE_KEY_RAMPS.dyePrimary.shadow, cloak.shadow],
    [PALETTE_KEY_RAMPS.dyePrimary.base, cloak.base],
    [PALETTE_KEY_RAMPS.dyePrimary.highlight, cloak.highlight],
    // Sash / Dye accent ramp
    [PALETTE_KEY_RAMPS.dyeAccent.shadow, sash.shadow],
    [PALETTE_KEY_RAMPS.dyeAccent.base, sash.base],
    [PALETTE_KEY_RAMPS.dyeAccent.highlight, sash.highlight],
    // Weapon / pauldron metal tier
    [PALETTE_KEY_RAMPS.metal.outline, steel.outline],
    [PALETTE_KEY_RAMPS.metal.shadow, steel.shadow],
    [PALETTE_KEY_RAMPS.metal.base, steel.base],
    [PALETTE_KEY_RAMPS.metal.highlight, steel.highlight],
    // Rune glow (falls back cleanly to blade/staff steel base when un-socketed)
    [PALETTE_KEY_RAMPS.rune.core, runeGlow ? runeGlow.core : steel.base],
    [PALETTE_KEY_RAMPS.rune.glow, runeGlow ? runeGlow.glow : steel.shadow],
  ];

  const paletteHash = [
    appearance.ancestry,
    appearance.skinIndex,
    appearance.hairColorIndex,
    appearance.eyeColorIndex,
    appearance.outfitColorIndex,
    appearance.cloakColorIndex,
    appearance.weaponTier ?? 0,
    appearance.weaponRune ?? 'none',
  ].join('-');

  return { lut: buildPaletteLut(entries), paletteHash };
}

function getHeroLayerIds(appearance: CharacterAppearance, opts: SheetOptions): string[] {
  const frame = appearance.bodyFrame === 'female' ? 'female' : 'male';
  const outfitStyle = appearance.outfitStyle ?? 'tunic';
  const cloakStyle = appearance.cloakStyle ?? 'cape';
  const hasCloak = appearance.cloakColorIndex >= 0;
  const hairStyle =
    appearance.hairStyle === 'ponytail' ||
    appearance.hairStyle === 'spiky' ||
    appearance.hairStyle === 'long' ||
    appearance.hairStyle === 'topknot' ||
    appearance.hairStyle === 'tousled'
      ? appearance.hairStyle
      : 'tousled';

  const layers: string[] = [];
  const wpn = appearance.weapon;
  const keepDrawn = wpn === 'hammer';

  if (opts.sheathed && !keepDrawn && (wpn === 'silver_sword' || wpn === 'greatsword')) {
    layers.push(`sheath_back_${wpn}`);
  }
  if (hasCloak) {
    layers.push(`cloak_${cloakStyle}_back`);
  }
  if (appearance.hairStyle !== 'bald' && BACK_HAIR_STYLES.has(hairStyle)) {
    layers.push(`hair_${hairStyle}_back`);
  }

  layers.push(`body_${frame}_${outfitStyle}`);

  if (hasCloak) {
    layers.push(`cloak_${cloakStyle}_front`);
  }
  if (appearance.hairStyle !== 'bald') {
    layers.push(`hair_${hairStyle}`);
  }
  if (appearance.accessory !== 'none') {
    layers.push(`acc_${appearance.accessory}`);
  }
  if (wpn !== 'none' && wpn !== 'lute') {
    if (opts.sheathed && !keepDrawn) {
      layers.push(`sheath_${wpn}`);
    } else if (!opts.hideDrawnWeapon) {
      layers.push(`held_${wpn}`);
    }
  }

  return layers;
}

const compositedSheetCache = new Map<string, HTMLCanvasElement>();

/**
 * Composites a full 128x160 (4x4 grid of 32x40 frames) character sheet from pre-loaded PNG layers
 * with cached pixel-exact RGBA palette substitution + crisp 1px warm ink outline + ground shadow.
 */
function buildHeroCompositeSheet(
  appearance: CharacterAppearance,
  opts: SheetOptions,
): HTMLCanvasElement {
  const cacheKey = getAppearanceKey(appearance, opts);
  const cached = compositedSheetCache.get(cacheKey);
  if (cached) return cached;

  const sheetW = CHAR_FRAME_W * 4;
  const sheetH = CHAR_FRAME_H * 4;
  const target = new PixelCanvas(sheetW, sheetH);
  const fg = new PixelCanvas(sheetW, sheetH);

  const { lut, paletteHash } = buildHeroPaletteLut(appearance);
  const layerIds = getHeroLayerIds(appearance, opts);
  let loadedAny = false;

  for (const layerId of layerIds) {
    const asset = getLoadedAsset(layerId);
    if (!asset) continue;
    loadedAny = true;
    const swapped = swapPaletteCached(
      asset.manifest.id,
      layerId,
      paletteHash,
      asset.sourceCanvas,
      lut,
    );
    fg.ctx.drawImage(swapped, 0, 0);
  }

  // Paint crisp Golden Hour ground shadow + optional hero rim per frame, then outline & composite foreground
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const ox = col * CHAR_FRAME_W;
      const oy = row * CHAR_FRAME_H;
      target.ellipse(ox + 16.5, oy + 35.8, 8.6, 2.9, 'rgba(30, 26, 52, 0.32)');
      target.ellipse(ox + 15.5, oy + 35.4, 5.8, 1.8, 'rgba(26, 20, 42, 0.34)');
      if (opts.isPlayer) {
        target.hline(ox + 11, oy + 37, 10, 'rgba(250, 224, 146, 0.42)');
        target.px(ox + 10, oy + 36, 'rgba(250, 224, 146, 0.34)');
        target.px(ox + 21, oy + 36, 'rgba(250, 224, 146, 0.34)');
      }
      if (loadedAny) {
        fg.outlineRegion(ox, oy, CHAR_FRAME_W, CHAR_FRAME_H, INK_DARK);
      }
    }
  }

  target.ctx.drawImage(fg.canvas, 0, 0);

  if (loadedAny) {
    if (compositedSheetCache.size > 96) {
      const first = compositedSheetCache.keys().next().value;
      if (first) compositedSheetCache.delete(first);
    }
    compositedSheetCache.set(cacheKey, target.canvas);
  }
  return target.canvas;
}

function registerManifestAnimations(
  scene: Phaser.Scene,
  sheetKey: string,
  asset: LoadedAsset,
): void {
  for (const [animName, def] of Object.entries(asset.manifest.animations)) {
    const phaserKey = `${sheetKey}_${animName}`;
    if (scene.anims.exists(phaserKey)) continue;
    scene.anims.create({
      key: phaserKey,
      frames: def.frames.map((frame) => ({ key: sheetKey, frame })),
      frameRate: def.fps,
      repeat: def.loop ? -1 : 0,
    });
  }
}

/**
 * Ensures a crisp NEAREST Phaser spritesheet & animations for either:
 * - A pre-baked pack NPC/Enemy sheet (`opts.assetId`, e.g. 'npc_sera', 'enemy_ironbound_automaton'), OR
 * - A live palette-swapped customizable Hero composite from core PNG layers.
 */
export function ensureCharacterSheet(
  scene: Phaser.Scene,
  appearance: CharacterAppearance,
  opts: SheetOptions = {},
): string {
  const key = getAppearanceKey(appearance, opts);
  if (scene.textures.exists(key)) return key;

  // Fast path: dedicated pack-baked NPC or Enemy PNG + JSON manifest
  if (opts.assetId) {
    const entityAsset = getLoadedAsset(opts.assetId);
    if (entityAsset) {
      const tex = scene.textures.addSpriteSheet(
        key,
        entityAsset.sourceCanvas as unknown as HTMLImageElement,
        {
          frameWidth: entityAsset.manifest.frameWidth,
          frameHeight: entityAsset.manifest.frameHeight,
        },
      );
      tex?.setFilter(Phaser.Textures.FilterMode.NEAREST);
      registerManifestAnimations(scene, key, entityAsset);
      return key;
    }
  }

  // Customizable Hero layered PNG + palette-key composite path
  const canvas = buildHeroCompositeSheet(appearance, opts);
  const tex = scene.textures.addSpriteSheet(key, canvas as unknown as HTMLImageElement, {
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
 * for React UI (Character Creator, Dialogue Portraits, Gear Screen, People Directory, Shop)
 * using the exact same PNG + palette-swap pipeline as Phaser.
 */
export function renderCharacterPreviewDataUrl(
  appearance: CharacterAppearance,
  dir: Direction = 'down',
  frameIdx = 0,
  scale = 4,
  opts: SheetOptions = {},
): string {
  const row = Math.max(0, DIRECTIONS.indexOf(dir));
  const col = Math.max(0, frameIdx % 4);
  const sx = col * CHAR_FRAME_W;
  const sy = row * CHAR_FRAME_H;

  let source: HTMLCanvasElement;
  if (opts.assetId) {
    const entityAsset = getLoadedAsset(opts.assetId);
    source = entityAsset ? entityAsset.sourceCanvas : buildHeroCompositeSheet(appearance, opts);
  } else {
    source = buildHeroCompositeSheet(appearance, opts);
  }

  const out = document.createElement('canvas');
  out.width = CHAR_FRAME_W * scale;
  out.height = CHAR_FRAME_H * scale;
  const ctx = out.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(source, sx, sy, CHAR_FRAME_W, CHAR_FRAME_H, 0, 0, out.width, out.height);
  }
  return out.toDataURL('image/png');
}

/**
 * Renders a crisp zoomed-in head-and-shoulders pixel thumbnail (32x26 crop)
 * for visual hair style preview tiles inside the Character Creator from core PNG layers.
 */
export function renderHairThumbnailDataUrl(
  appearance: CharacterAppearance,
  scale = 2,
): string {
  const source = buildHeroCompositeSheet(
    {
      ...appearance,
      accessory: 'none',
      cloakColorIndex: -1,
      weapon: 'none',
      hasPauldrons: false,
    },
    { sheathed: true, isPlayer: false },
  );

  const cropH = 26;
  const out = document.createElement('canvas');
  out.width = CHAR_FRAME_W * scale;
  out.height = cropH * scale;
  const ctx = out.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(source, 0, 0, CHAR_FRAME_W, cropH, 0, 0, out.width, out.height);
  }
  return out.toDataURL('image/png');
}
