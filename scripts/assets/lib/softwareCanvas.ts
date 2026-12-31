import fs from 'node:fs';
import path from 'node:path';
import type { AssetManifest } from '@/systems/assets/types';
import { encodePngRgba } from './pngCodec';

function parseCssColor(color: string): [number, number, number, number] {
  if (color.startsWith('#')) {
    const hex = color.slice(1);
    if (hex.length === 3) {
      const r = parseInt(hex[0]! + hex[0]!, 16);
      const g = parseInt(hex[1]! + hex[1]!, 16);
      const b = parseInt(hex[2]! + hex[2]!, 16);
      return [r, g, b, 255];
    }
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) : 255;
    return [r, g, b, a];
  }

  const rgbaMatch = color.match(
    /rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i,
  );
  if (rgbaMatch) {
    const r = Math.round(Number(rgbaMatch[1]));
    const g = Math.round(Number(rgbaMatch[2]));
    const b = Math.round(Number(rgbaMatch[3]));
    const a = rgbaMatch[4] !== undefined ? Math.round(Number(rgbaMatch[4]) * 255) : 255;
    return [r, g, b, a];
  }

  throw new Error(`Unsupported color literal in SoftwareCanvas: ${color}`);
}

/**
 * Pure-Node RGBA pixel buffer matching src/game/art/pixelCanvas.ts API.
 * Used exclusively by offline baker scripts (never bundled into runtime src/).
 */
export class SoftwareCanvas {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.data = new Uint8ClampedArray(width * height * 4);
  }

  private blendPixel(ix: number, iy: number, sr: number, sg: number, sb: number, sa: number): void {
    if (ix < 0 || iy < 0 || ix >= this.width || iy >= this.height || sa <= 0) return;
    const idx = (iy * this.width + ix) * 4;
    if (sa === 255 || this.data[idx + 3] === 0) {
      this.data[idx] = sr;
      this.data[idx + 1] = sg;
      this.data[idx + 2] = sb;
      this.data[idx + 3] = sa;
      return;
    }

    const srcA = sa / 255;
    const dstA = this.data[idx + 3]! / 255;
    const outA = srcA + dstA * (1 - srcA);
    if (outA <= 0) return;
    this.data[idx] = Math.round((sr * srcA + this.data[idx]! * dstA * (1 - srcA)) / outA);
    this.data[idx + 1] = Math.round((sg * srcA + this.data[idx + 1]! * dstA * (1 - srcA)) / outA);
    this.data[idx + 2] = Math.round((sb * srcA + this.data[idx + 2]! * dstA * (1 - srcA)) / outA);
    this.data[idx + 3] = Math.round(outA * 255);
  }

  px(x: number, y: number, color: string): void {
    const [r, g, b, a] = parseCssColor(color);
    this.blendPixel(Math.floor(x), Math.floor(y), r, g, b, a);
  }

  rect(x: number, y: number, w: number, h: number, color: string): void {
    if (w <= 0 || h <= 0) return;
    const [r, g, b, a] = parseCssColor(color);
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const iw = Math.floor(w);
    const ih = Math.floor(h);
    for (let dy = 0; dy < ih; dy++) {
      for (let dx = 0; dx < iw; dx++) {
        this.blendPixel(x0 + dx, y0 + dy, r, g, b, a);
      }
    }
  }

  hline(x: number, y: number, len: number, color: string): void {
    this.rect(x, y, len, 1, color);
  }

  vline(x: number, y: number, len: number, color: string): void {
    this.rect(x, y, 1, len, color);
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, color: string): void {
    const [r, g, b, a] = parseCssColor(color);
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1.0) {
          this.blendPixel(x, y, r, g, b, a);
        }
      }
    }
  }

  outlineRegion(rx: number, ry: number, rw: number, rh: number, outlineColor: string): void {
    const isSolid = (x: number, y: number): boolean => {
      if (x < 0 || y < 0 || x >= rw || y >= rh) return false;
      const gx = rx + x;
      const gy = ry + y;
      if (gx < 0 || gy < 0 || gx >= this.width || gy >= this.height) return false;
      return this.data[(gy * this.width + gx) * 4 + 3]! >= 200;
    };

    const toPaint: Array<[number, number]> = [];
    for (let y = 0; y < rh; y++) {
      for (let x = 0; x < rw; x++) {
        if (isSolid(x, y)) continue;
        if (isSolid(x - 1, y) || isSolid(x + 1, y) || isSolid(x, y - 1) || isSolid(x, y + 1)) {
          toPaint.push([rx + x, ry + y]);
        }
      }
    }

    const [r, g, b, a] = parseCssColor(outlineColor);
    for (const [ox, oy] of toPaint) {
      this.blendPixel(ox, oy, r, g, b, a);
    }
  }

  blitFrom(
    source: SoftwareCanvas,
    sx: number,
    sy: number,
    sw: number,
    sh: number,
    dx: number,
    dy: number,
  ): void {
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const sIdx = ((sy + y) * source.width + (sx + x)) * 4;
        const sa = source.data[sIdx + 3]!;
        if (sa === 0) continue;
        this.blendPixel(
          dx + x,
          dy + y,
          source.data[sIdx]!,
          source.data[sIdx + 1]!,
          source.data[sIdx + 2]!,
          sa,
        );
      }
    }
  }

  toPngBuffer(): Buffer {
    return encodePngRgba(this.width, this.height, this.data);
  }
}

/** Recursively sorts object keys for 100% deterministic JSON manifests */
function sortObjectKeys(val: unknown): unknown {
  if (Array.isArray(val)) return val.map(sortObjectKeys);
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(val as Record<string, unknown>).sort()) {
      const v = (val as Record<string, unknown>)[k];
      if (v !== undefined) {
        out[k] = sortObjectKeys(v);
      }
    }
    return out;
  }
  return val;
}

export function stableJsonStringify(obj: unknown): string {
  return `${JSON.stringify(sortObjectKeys(obj), null, 2)}\n`;
}

export interface BakeWriteResult {
  id: string;
  packFolder: string;
  status: 'written' | 'unchanged' | 'skipped_external';
}

/**
 * Writes a baked PNG sheet + deterministic JSON manifest under `public/assets/packs/<packFolder>/`.
 * Respects `"source": "external"` overwrite lock unless `force === true`.
 */
export function writeBakedAsset(
  rootDir: string,
  packFolder: string,
  manifest: AssetManifest,
  canvas: SoftwareCanvas,
  force = false,
): BakeWriteResult {
  const packDir = path.join(rootDir, 'public', 'assets', 'packs', packFolder);
  const manifestPath = path.join(packDir, 'manifests', `${manifest.id}.json`);
  const sheetPath = path.join(packDir, manifest.sheet);

  if (!force && fs.existsSync(manifestPath)) {
    try {
      const existing = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as Partial<AssetManifest>;
      if (existing.source === 'external') {
        return { id: manifest.id, packFolder, status: 'skipped_external' };
      }
    } catch {
      // Malformed existing manifest — overwrite safely
    }
  }

  fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
  fs.mkdirSync(path.dirname(sheetPath), { recursive: true });

  const nextJson = stableJsonStringify(manifest);
  const nextPng = canvas.toPngBuffer();

  const jsonSame = fs.existsSync(manifestPath) && fs.readFileSync(manifestPath, 'utf8') === nextJson;
  const pngSame = fs.existsSync(sheetPath) && fs.readFileSync(sheetPath).equals(nextPng);

  if (jsonSame && pngSame) {
    return { id: manifest.id, packFolder, status: 'unchanged' };
  }

  fs.writeFileSync(manifestPath, nextJson, 'utf8');
  fs.writeFileSync(sheetPath, nextPng);
  return { id: manifest.id, packFolder, status: 'written' };
}
