/**
 * Low-level crisp pixel-art drawing utilities for offscreen HTML5 canvases.
 * All coordinates are integer-snapped so generated art never blurs.
 */
export class PixelCanvas {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  readonly width: number;
  readonly height: number;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.canvas = document.createElement('canvas');
    this.canvas.width = width;
    this.canvas.height = height;
    const ctx = this.canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
      throw new Error('Failed to create 2D pixel canvas context');
    }
    ctx.imageSmoothingEnabled = false;
    this.ctx = ctx;
  }

  px(x: number, y: number, color: string): void {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    if (ix < 0 || iy < 0 || ix >= this.width || iy >= this.height) return;
    this.ctx.fillStyle = color;
    this.ctx.fillRect(ix, iy, 1, 1);
  }

  rect(x: number, y: number, w: number, h: number, color: string): void {
    if (w <= 0 || h <= 0) return;
    this.ctx.fillStyle = color;
    this.ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
  }

  hline(x: number, y: number, len: number, color: string): void {
    this.rect(x, y, len, 1, color);
  }

  vline(x: number, y: number, len: number, color: string): void {
    this.rect(x, y, 1, len, color);
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, color: string): void {
    this.ctx.fillStyle = color;
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1.0) {
          this.px(x, y, color);
        }
      }
    }
  }

  /**
   * Draws a 1px colored outline around all opaque pixels in the given sub-region.
   * Skipping near-transparent shadow pixels (alpha < 180) keeps soft shadows crisp.
   */
  outlineRegion(rx: number, ry: number, rw: number, rh: number, outlineColor: string): void {
    const img = this.ctx.getImageData(rx, ry, rw, rh);
    const data = img.data;
    const isSolid = (x: number, y: number): boolean => {
      if (x < 0 || y < 0 || x >= rw || y >= rh) return false;
      const a = data[(y * rw + x) * 4 + 3] ?? 0;
      return a >= 200;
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

    this.ctx.fillStyle = outlineColor;
    for (const [ox, oy] of toPaint) {
      this.ctx.fillRect(ox, oy, 1, 1);
    }
  }

  blitFrom(source: PixelCanvas, sx: number, sy: number, sw: number, sh: number, dx: number, dy: number): void {
    this.ctx.drawImage(source.canvas, sx, sy, sw, sh, dx, dy, sw, sh);
  }
}

/** Deterministic fast PRNG for organic tile & foliage variation */
export function hash2D(x: number, y: number, seed = 1337): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
