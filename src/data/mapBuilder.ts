import type { GroundTileType } from '@/types/game';

/**
 * Parses a compact 1-character-per-tile ASCII terrain layout into a typed GroundTileType[][] grid.
 * Throws loudly on empty grids, mismatched row widths, or unknown legend characters
 * so map authoring typos fail immediately at load/validation time.
 */
export function parseTerrainGrid(
  rows: readonly string[],
  legend: Readonly<Record<string, GroundTileType>>,
  mapLabel = 'map',
): GroundTileType[][] {
  if (rows.length === 0) {
    throw new Error(`[mapBuilder] ${mapLabel}: terrain grid cannot be empty.`);
  }
  const expectedWidth = rows[0]!.length;
  if (expectedWidth === 0) {
    throw new Error(`[mapBuilder] ${mapLabel}: row 0 has width 0.`);
  }

  const grid: GroundTileType[][] = [];
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y]!;
    if (row.length !== expectedWidth) {
      throw new Error(
        `[mapBuilder] ${mapLabel}: row ${y} has width ${row.length}, expected ${expectedWidth}.`,
      );
    }
    const outRow: GroundTileType[] = [];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x]!;
      const tile = legend[ch];
      if (!tile) {
        throw new Error(
          `[mapBuilder] ${mapLabel}: unknown terrain char "${ch}" at (${x}, ${y}).`,
        );
      }
      outRow.push(tile);
    }
    grid.push(outRow);
  }
  return grid;
}

/** Paints a clamped rectangle of tiles onto a GroundTileType[][] grid */
export function paintRect(
  grid: GroundTileType[][],
  x0: number,
  y0: number,
  w: number,
  h: number,
  tile: GroundTileType,
): void {
  const height = grid.length;
  const width = grid[0]?.length ?? 0;
  for (let y = Math.max(0, y0); y < Math.min(height, y0 + h); y++) {
    for (let x = Math.max(0, x0); x < Math.min(width, x0 + w); x++) {
      grid[y]![x] = tile;
    }
  }
}

/** Paints a connected polyline strip of tiles (useful for curving roads and cliff paths) */
export function paintStrip(
  grid: GroundTileType[][],
  points: ReadonlyArray<readonly [number, number]>,
  brushRadius: number,
  tile: GroundTileType,
): void {
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, y0] = points[i]!;
    const [x1, y1] = points[i + 1]!;
    const steps = Math.max(1, Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2);
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const cx = Math.round(x0 + (x1 - x0) * t);
      const cy = Math.round(y0 + (y1 - y0) * t);
      paintRect(
        grid,
        cx - brushRadius,
        cy - brushRadius,
        brushRadius * 2 + 1,
        brushRadius * 2 + 1,
        tile,
      );
    }
  }
}
