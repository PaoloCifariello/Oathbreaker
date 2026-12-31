import type { PaletteKeySlot } from './types';

/**
 * Documented fixed key-color ramp table used across all dynamic baked PNG sheets.
 * Every hex code below is deliberately unique and non-colliding with static sprite colors
 * (warm ink outline #261a1e, sclera #ffffff, boot browns, leather, blush, etc.) so
 * runtime pixel-exact RGBA substitution stays 100% crisp with zero anti-aliasing haloing.
 */
export const PALETTE_KEY_RAMPS = {
  skin: {
    outline: '#520024',
    shadow: '#a8004a',
    base: '#e00063',
    highlight: '#ff4da6',
  },
  hair: {
    outline: '#003838',
    shadow: '#007a7a',
    base: '#00b8b8',
    highlight: '#5ef2f2',
  },
  eye: {
    color: '#0044aa',
    iris: '#44bbff',
  },
  tunic: {
    outline: '#0a3a0a',
    shadow: '#187518',
    base: '#2cc42c',
    highlight: '#7ef57e',
  },
  dyePrimary: {
    outline: '#380054',
    shadow: '#7300ad',
    base: '#b01aff',
    highlight: '#dc85ff',
  },
  dyeAccent: {
    shadow: '#4d2b00',
    base: '#9e5900',
    highlight: '#f59e00',
  },
  metal: {
    outline: '#101854',
    shadow: '#283ba3',
    base: '#4c6ef5',
    highlight: '#a5b8ff',
  },
  rune: {
    core: '#fff500',
    glow: '#ff8800',
    trail: '#ff00cc',
    spark: '#00ffaa',
  },
} as const satisfies Record<PaletteKeySlot, Record<string, string>>;

/** All valid key hexes grouped by slot for build-time validation */
export function getDocumentedPaletteKeyHexes(slot: PaletteKeySlot): Record<string, string> {
  return PALETTE_KEY_RAMPS[slot];
}

export interface RgbaColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

export function hexToRgba(hex: string, alpha = 255): RgbaColor {
  const clean = hex.startsWith('#') ? hex.slice(1) : hex;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const a = clean.length === 8 ? parseInt(clean.slice(6, 8), 16) : alpha;
  return { r, g, b, a };
}

export function packRgbKey(r: number, g: number, b: number): number {
  return (r << 16) | (g << 8) | b;
}

export type PaletteReplacementMap = Map<number, RgbaColor>;

/**
 * Builds a fast numeric RGB -> RGBA lookup map from hex-to-hex (or rgba) pairs.
 */
export function buildPaletteLut(entries: Array<[string, string, number?]>): PaletteReplacementMap {
  const map: PaletteReplacementMap = new Map();
  for (const [fromHex, toHex, alpha] of entries) {
    const src = hexToRgba(fromHex);
    const dst = hexToRgba(toHex, alpha ?? 255);
    map.set(packRgbKey(src.r, src.g, src.b), dst);
  }
  return map;
}

const MAX_CACHE_SIZE = 320;
const swappedCanvasCache = new Map<string, HTMLCanvasElement>();

export function clearPaletteSwapCache(): void {
  swappedCanvasCache.clear();
}

/**
 * Performs crisp, pixel-exact RGBA key-color substitution on an offscreen canvas
 * (`imageSmoothingEnabled = false`) and caches the result by `(sheetId, layerId, paletteHash)`.
 */
export function swapPaletteCached(
  sheetId: string,
  layerId: string,
  paletteHash: string,
  sourceCanvas: HTMLCanvasElement,
  lut: PaletteReplacementMap,
): HTMLCanvasElement {
  const cacheKey = `${sheetId}::${layerId}::${paletteHash}`;
  const cached = swappedCanvasCache.get(cacheKey);
  if (cached) return cached;

  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  if (!ctx) return sourceCanvas;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sourceCanvas, 0, 0);

  if (lut.size > 0) {
    const img = ctx.getImageData(0, 0, w, h);
    const data = img.data;
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3]!;
      if (a === 0) continue;
      const key = packRgbKey(data[i]!, data[i + 1]!, data[i + 2]!);
      const rep = lut.get(key);
      if (rep) {
        data[i] = rep.r;
        data[i + 1] = rep.g;
        data[i + 2] = rep.b;
        data[i + 3] = rep.a === 255 ? a : Math.round((a * rep.a) / 255);
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  // Keep memory bounded with simple FIFO eviction
  if (swappedCanvasCache.size >= MAX_CACHE_SIZE) {
    const firstKey = swappedCanvasCache.keys().next().value;
    if (firstKey) swappedCanvasCache.delete(firstKey);
  }
  swappedCanvasCache.set(cacheKey, out);
  return out;
}
