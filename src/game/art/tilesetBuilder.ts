import Phaser from 'phaser';
import { INK_DARK, WORLD_PALETTE } from '@/data/palettes';
import type { BuildingDef, GroundTileType, MapDefinition } from '@/types/game';
import { hash2D, PixelCanvas } from './pixelCanvas';
import { paintGroundTile } from './tiles/groundTiles';

export const TILE_SIZE = 16;

/**
 * Generates calm, low-noise, clustered 16x16 pixel terrain tiles
 * (zero harsh salt-and-pepper noise so characters read crisply over the ground).
 */
export function buildWorldTileTextures(scene: Phaser.Scene): void {
  const types: GroundTileType[] = [
    'grass',
    'cobble',
    'dirt',
    'water',
    'bridge',
    'flowers',
    'tall_grass',
    'stone_plaza',
    'wood_floor',
    'stone_floor',
    'rug',
    'int_wall',
    'wet_cobble',
    'dock_plank',
    'deep_sea_water',
    'catwalk_wood',
    'sandstone_road',
    'coastal_sand',
    'cliff_rock',
    'turquoise_sea',
  ];

  for (const type of types) {
    const variants =
      type === 'water' || type === 'deep_sea_water' || type === 'turquoise_sea' ? 3 : 4;
    for (let v = 0; v < variants; v++) {
      const key = `tile_${type}_${v}`;
      if (scene.textures.exists(key)) continue;
      const p = new PixelCanvas(TILE_SIZE, TILE_SIZE);
      paintGroundTile(p, type, v);
      const tex = scene.textures.addCanvas(key, p.canvas);
      tex?.setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
  }
}

function isGrassFamily(t: GroundTileType | undefined): boolean {
  return t === 'grass' || t === 'flowers' || t === 'tall_grass';
}

function isPathFamily(t: GroundTileType | undefined): boolean {
  return t === 'cobble' || t === 'dirt' || t === 'stone_plaza' || t === 'sandstone_road';
}

/**
 * Bakes the entire static ground layer onto a single crisp NEAREST canvas with
 * true 8-neighbor organic autotiling:
 * - Soft rounded, worn grass-to-cobble and grass-to-dirt transitions (zero harsh 90° strips!)
 * - Layered riverbanks (grass lip, damp dark mud, bank stones & shoreline highlight)
 * - Crafted wooden bridge planks, side rail posts, bank abutments & cast water shadow
 */
export function bakeAutotiledGround(scene: Phaser.Scene, map: MapDefinition): string {
  const groundKey = `baked_ground_v4_${map.id}_${map.width}x${map.height}`;
  if (scene.textures.exists(groundKey)) return groundKey;

  const canvasW = map.width * TILE_SIZE;
  const canvasH = map.height * TILE_SIZE;
  const p = new PixelCanvas(canvasW, canvasH);
  const W = WORLD_PALETTE;

  const tileAt = (x: number, y: number): GroundTileType => {
    if (y < 0 || y >= map.height || x < 0 || x >= map.width) return 'grass';
    return map.ground[y]?.[x] ?? 'grass';
  };

  // Pass 1: Blit base tiles (water, deep_sea_water & turquoise_sea are animated live underneath)
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const t = tileAt(x, y);
      if (t === 'water' || t === 'deep_sea_water' || t === 'turquoise_sea') continue;
      const v = Math.floor(hash2D(x, y, 77) * 4);
      const tileImg = scene.textures.get(`tile_${t}_${v}`).getSourceImage() as HTMLCanvasElement;
      p.ctx.drawImage(tileImg, x * TILE_SIZE, y * TILE_SIZE);
    }
  }

  // Pass 2: Organic autotile edge blending & rounded worn corners between paths & grass
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const t = tileAt(x, y);
      const px = x * TILE_SIZE;
      const py = y * TILE_SIZE;

      if (isPathFamily(t)) {
        const nGrass = isGrassFamily(tileAt(x, y - 1));
        const sGrass = isGrassFamily(tileAt(x, y + 1));
        const wGrass = isGrassFamily(tileAt(x - 1, y));
        const eGrass = isGrassFamily(tileAt(x + 1, y));
        const seed = hash2D(x, y, 911);

        // Organic worn grass tufts & mossy edge bricks softening straight N/S/E/W walkway borders
        if (nGrass) {
          p.hline(px, py, 16, W.grassDark);
          for (let i = 0; i < 16; i += 2) {
            const reach = ((i * 3 + Math.floor(seed * 13)) % 4) === 0 ? 4 : 2;
            p.vline(px + i, py, reach, i % 4 === 0 ? W.grassMid : W.grassLight);
          }
          if (seed > 0.56) {
            p.rect(px + 5, py - 2, 3, 2, W.cobbleMid);
            p.px(px + 5, py - 2, W.grassMid);
          }
        }
        if (sGrass) {
          p.hline(px, py + 15, 16, W.grassDark);
          for (let i = 1; i < 16; i += 2) {
            const reach = ((i * 5 + Math.floor(seed * 11)) % 4) === 0 ? 4 : 2;
            p.vline(px + i, py + 16 - reach, reach, W.grassMid);
          }
          if (seed < 0.44) {
            p.rect(px + 8, py + 16, 3, 2, W.cobbleDark);
            p.px(px + 10, py + 17, W.grassDark);
          }
        }
        if (wGrass) {
          p.vline(px, py, 16, W.grassDark);
          for (let i = 0; i < 16; i += 2) {
            const reach = ((i * 3 + Math.floor(seed * 17)) % 4) === 0 ? 4 : 2;
            p.hline(px, py + i, reach, i % 4 === 0 ? W.grassLight : W.grassMid);
          }
          if (seed > 0.52) {
            p.rect(px - 2, py + 6, 2, 3, W.cobbleMid);
            p.px(px - 2, py + 8, W.grassDark);
          }
        }
        if (eGrass) {
          p.vline(px + 15, py, 16, W.grassDark);
          for (let i = 1; i < 16; i += 2) {
            const reach = ((i * 5 + Math.floor(seed * 19)) % 4) === 0 ? 4 : 2;
            p.hline(px + 16 - reach, py + i, reach, W.grassMid);
          }
          if (seed < 0.48) {
            p.rect(px + 16, py + 9, 2, 3, W.cobbleDark);
            p.px(px + 17, py + 9, W.grassMid);
          }
        }

        // Rounded outer corners (kills boxy 90° brick corners!)
        const roundCorner = (cx: number, cy: number, dx: number, dy: number) => {
          for (let r = 0; r < 5; r++) {
            for (let c = 0; c < 5 - r; c++) {
              p.px(cx + dx * c, cy + dy * r, r + c === 4 ? W.grassDark : W.grassMid);
            }
          }
        };
        if (nGrass && wGrass) roundCorner(px, py, 1, 1);
        if (nGrass && eGrass) roundCorner(px + 15, py, -1, 1);
        if (sGrass && wGrass) roundCorner(px, py + 15, 1, -1);
        if (sGrass && eGrass) roundCorner(px + 15, py + 15, -1, -1);
      }

      // Crafted wooden bridge with solid horizontal top/bottom beam rails & anchored corner posts!
      if (t === 'bridge') {
        const nWater = tileAt(x, y - 1) === 'water';
        const sWater = tileAt(x, y + 1) === 'water';
        const wLand = tileAt(x - 1, y) !== 'bridge' && tileAt(x - 1, y) !== 'water';
        const eLand = tileAt(x + 1, y) !== 'bridge' && tileAt(x + 1, y) !== 'water';

        // Continuous horizontal top wooden beam rail tying vertical slats together
        if (nWater) {
          p.rect(px, py - 2, 16, 4, W.woodMid);
          p.hline(px, py - 2, 16, W.woodTrim);
          p.hline(px, py + 1, 16, W.woodDark);
          p.hline(px, py + 2, 16, INK_DARK);
          // Intermediate handrail balusters
          p.rect(px + 6, py - 3, 3, 5, W.woodMid);
          p.vline(px + 6, py - 3, 5, W.woodTrim);
        }
        // Continuous horizontal bottom wooden beam rail + crisp dark base trim
        if (sWater) {
          p.rect(px, py + 11, 16, 5, W.woodMid);
          p.hline(px, py + 11, 16, W.woodTrim);
          p.hline(px, py + 13, 16, W.woodDark);
          p.hline(px, py + 15, 16, INK_DARK);
          p.rect(px + 6, py + 10, 3, 6, W.woodMid);
          p.vline(px + 6, py + 10, 6, W.woodTrim);
        }
        // Extended wooden bridge end-caps, stone abutments & square corner rail posts on both banks!
        if (wLand) {
          p.rect(px - 5, py + 1, 5, 14, W.woodMid);
          p.vline(px - 5, py + 1, 14, W.woodDark);
          p.vline(px - 4, py + 1, 14, W.woodTrim);
          p.rect(px - 2, py, 5, 16, W.stoneWallMid);
          p.vline(px - 2, py, 16, W.stoneWallLight);
          p.vline(px + 3, py, 16, W.woodDark);
          if (nWater) {
            p.rect(px - 6, py - 3, 6, 6, W.woodDark);
            p.rect(px - 5, py - 2, 4, 4, W.woodTrim);
          }
          if (sWater) {
            p.rect(px - 6, py + 10, 6, 6, W.woodDark);
            p.rect(px - 5, py + 11, 4, 4, W.woodTrim);
          }
        }
        if (eLand) {
          p.rect(px + 16, py + 1, 5, 14, W.woodMid);
          p.vline(px + 20, py + 1, 14, W.woodDark);
          p.vline(px + 19, py + 1, 14, W.woodTrim);
          p.rect(px + 13, py, 5, 16, W.stoneWallMid);
          p.vline(px + 17, py, 16, W.stoneWallDark);
          p.vline(px + 12, py, 16, W.woodDark);
          if (nWater) {
            p.rect(px + 15, py - 3, 6, 6, W.woodDark);
            p.rect(px + 16, py - 2, 4, 4, W.woodTrim);
          }
          if (sWater) {
            p.rect(px + 15, py + 10, 6, 6, W.woodDark);
            p.rect(px + 16, py + 11, 4, 4, W.woodTrim);
          }
        }
      }
    }
  }

  // Pass 3: Layered riverbanks & bridge cast shadow drawn right into water edges
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      if (tileAt(x, y) !== 'water') continue;
      const px = x * TILE_SIZE;
      const py = y * TILE_SIZE;

      const nLand = tileAt(x, y - 1) !== 'water' && tileAt(x, y - 1) !== 'bridge';
      const sLand = tileAt(x, y + 1) !== 'water' && tileAt(x, y + 1) !== 'bridge';
      const wLand = tileAt(x - 1, y) !== 'water' && tileAt(x - 1, y) !== 'bridge';
      const eLand = tileAt(x + 1, y) !== 'water' && tileAt(x + 1, y) !== 'bridge';
      const nBridge = tileAt(x, y - 1) === 'bridge';

      // Crisp southeast shadow cast onto the water beneath the wooden bridge!
      if (nBridge) {
        p.rect(px, py, 16, 6, W.shadowCast);
        p.rect(px + 2, py + 6, 14, 2, W.shadowSoft);
      }

      // Layered damp mud + stone bank lip strictly separating grass from muted water foam!
      const mutedFoam = '#7cb3bf';
      if (nLand) {
        p.rect(px, py, 16, 2, W.grassDark);
        p.rect(px, py + 2, 16, 4, W.bankMud);
        p.hline(px, py + 5, 16, W.bankStone);
        p.hline(px, py + 6, 16, W.shadowCast);
        p.hline(px + 3, py + 8, 9, mutedFoam);
      }
      if (sLand) {
        p.rect(px, py + 14, 16, 2, W.grassDark);
        p.rect(px, py + 11, 16, 3, W.bankMud);
        p.hline(px, py + 10, 16, W.bankStone);
        p.hline(px + 4, py + 9, 8, mutedFoam);
      }
      if (wLand) {
        p.rect(px, py, 2, 16, W.grassDark);
        p.rect(px + 2, py, 3, 16, W.bankMud);
        p.vline(px + 5, py, 16, W.shadowCast);
        p.vline(px + 6, py + 3, 10, mutedFoam);
        if ((x + y) % 2 === 0) {
          p.rect(px + 2, py + 5, 3, 3, W.bankStone);
          p.px(px + 2, py + 5, W.plazaLight);
        }
      }
      if (eLand) {
        p.rect(px + 14, py, 2, 16, W.grassDark);
        p.rect(px + 11, py, 3, 16, W.bankMud);
        p.vline(px + 10, py + 3, 10, mutedFoam);
        if ((x + y) % 2 === 1) {
          p.rect(px + 11, py + 9, 3, 3, W.bankStone);
          p.px(px + 11, py + 9, W.plazaLight);
        }
      }

      // Smooth rounded beveled riverbanks for both outer & inner curve bends
      const bevelBank = (cx: number, cy: number, dx: number, dy: number) => {
        for (let r = 0; r < 7; r++) {
          for (let c = 0; c < 7 - r; c++) {
            const dist = r + c;
            const tone = dist >= 5 ? W.bankStone : dist >= 3 ? W.bankMud : W.grassDark;
            p.px(cx + dx * c, cy + dy * r, tone);
          }
        }
      };
      if (nLand && wLand) bevelBank(px, py, 1, 1);
      if (nLand && eLand) bevelBank(px + 15, py, -1, 1);
      if (sLand && wLand) bevelBank(px, py + 15, 1, -1);
      if (sLand && eLand) bevelBank(px + 15, py + 15, -1, -1);

      // Soften inner diagonal river steps (where an adjacent diagonal tile is land)
      const nwLand = tileAt(x - 1, y - 1) !== 'water' && tileAt(x - 1, y - 1) !== 'bridge';
      const neLand = tileAt(x + 1, y - 1) !== 'water' && tileAt(x + 1, y - 1) !== 'bridge';
      const swLand = tileAt(x - 1, y + 1) !== 'water' && tileAt(x - 1, y + 1) !== 'bridge';
      const seLand = tileAt(x + 1, y + 1) !== 'water' && tileAt(x + 1, y + 1) !== 'bridge';
      const innerBevel = (cx: number, cy: number, dx: number, dy: number) => {
        for (let r = 0; r < 5; r++) {
          for (let c = 0; c < 5 - r; c++) {
            const tone = r + c >= 3 ? W.bankMud : W.grassDark;
            p.px(cx + dx * c, cy + dy * r, tone);
          }
        }
      };
      if (!nLand && !wLand && nwLand) innerBevel(px, py, 1, 1);
      if (!nLand && !eLand && neLand) innerBevel(px + 15, py, -1, 1);
      if (!sLand && !wLand && swLand) innerBevel(px, py + 15, 1, -1);
      if (!sLand && !eLand && seLand) innerBevel(px + 15, py + 15, -1, -1);
    }
  }

  // Pass 4: Stepped turquoise sea surf-foam & cliff-edge shadows
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      if (tileAt(x, y) !== 'turquoise_sea') continue;
      const px = x * TILE_SIZE;
      const py = y * TILE_SIZE;
      const isSea = (t: GroundTileType) => t === 'turquoise_sea' || t === 'deep_sea_water';
      if (!isSea(tileAt(x, y - 1))) {
        p.rect(px, py, 16, 2, 'rgba(20, 48, 62, 0.36)');
        p.hline(px + 2, py + 2, 12, '#d9f5f2');
        p.hline(px + 4, py + 4, 8, '#7ad1d9');
      }
      if (!isSea(tileAt(x, y + 1))) {
        p.hline(px + 2, py + 14, 12, '#d9f5f2');
      }
      if (!isSea(tileAt(x - 1, y))) {
        p.vline(px + 1, py + 2, 12, '#d9f5f2');
      }
      if (!isSea(tileAt(x + 1, y))) {
        p.vline(px + 14, py + 2, 12, '#d9f5f2');
      }
    }
  }

  // Pass 5: Systemic 3/4 Interior Autotiling (auto-tiled int_wall elevations, floor shadows & seamless rugs)
  const hasInteriorTiles = map.ground.some((row) =>
    row.some((t) => t === 'int_wall' || t === 'rug'),
  );
  if (hasInteriorTiles) {
    const isStoneInterior = map.ground.some((row) => row.includes('stone_floor'));
    const isWall = (x: number, y: number): boolean => {
      if (y < 0 || y >= map.height || x < 0 || x >= map.width) return true;
      return map.ground[y]?.[x] === 'int_wall';
    };
    const isRug = (x: number, y: number): boolean => {
      if (y < 0 || y >= map.height || x < 0 || x >= map.width) return false;
      return map.ground[y]?.[x] === 'rug';
    };

    // 5a. Auto-tiled seamless rugs (ornamental border & gold corners ONLY on exposed outer edges!)
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        if (!isRug(x, y)) continue;
        const px = x * TILE_SIZE;
        const py = y * TILE_SIZE;
        const n = isRug(x, y - 1);
        const s = isRug(x, y + 1);
        const w = isRug(x - 1, y);
        const e = isRug(x + 1, y);

        // Subtle stepped shadow rim under outer rug edge
        if (!n) {
          p.hline(px, py, 16, '#591a24');
          p.hline(px, py + 1, 16, '#cf9c42');
          for (let i = 1; i < 16; i += 3) p.px(px + i, py + 1, '#b37d2b');
          p.hline(px, py + 2, 16, '#691f2a');
        }
        if (!s) {
          p.hline(px, py + 15, 16, '#4d151e');
          p.hline(px, py + 14, 16, '#cf9c42');
          for (let i = 2; i < 16; i += 3) p.px(px + i, py + 14, '#b37d2b');
          p.hline(px, py + 13, 16, '#691f2a');
        }
        if (!w) {
          p.vline(px, py, 16, '#591a24');
          p.vline(px + 1, py, 16, '#cf9c42');
          for (let i = 1; i < 16; i += 3) p.px(px + 1, py + i, '#b37d2b');
          p.vline(px + 2, py, 16, '#691f2a');
        }
        if (!e) {
          p.vline(px + 15, py, 16, '#4d151e');
          p.vline(px + 14, py, 16, '#cf9c42');
          for (let i = 2; i < 16; i += 3) p.px(px + 14, py + i, '#b37d2b');
          p.vline(px + 13, py, 16, '#691f2a');
        }

        // Gold corner medallions where two exposed outer borders meet
        const drawCornerRosette = (cx: number, cy: number) => {
          p.rect(cx, cy, 2, 2, '#e6ba5c');
          p.px(cx, cy, '#fff0b3');
        };
        if (!n && !w) drawCornerRosette(px + 1, py + 1);
        if (!n && !e) drawCornerRosette(px + 13, py + 1);
        if (!s && !w) drawCornerRosette(px + 1, py + 13);
        if (!s && !e) drawCornerRosette(px + 13, py + 13);

        // Soft runner fringe ticks on 1-tile-tall hallway runners (exposed N+S + exposed W or E)
        if (!n && !s && !w) {
          for (let fy = 4; fy <= 11; fy += 2) p.px(px, py + fy, '#d9b56c');
        }
        if (!n && !s && !e) {
          for (let fy = 4; fy <= 11; fy += 2) p.px(px + 15, py + fy, '#d9b56c');
        }

        // Subtle diamond motif in full interior tiles (never checkerboard boxes!)
        if (n && s && w && e && (x + y) % 2 === 0) {
          p.px(px + 7, py + 6, '#a6434f');
          p.px(px + 8, py + 6, '#a6434f');
          p.px(px + 6, py + 7, '#a6434f');
          p.px(px + 9, py + 7, '#a6434f');
          p.px(px + 7, py + 8, '#a6434f');
          p.px(px + 8, py + 8, '#a6434f');
          p.rect(px + 7, py + 7, 2, 1, '#c9933c');
        }
      }
    }

    // 5b. Auto-tiled 3/4 int_wall elevations, cutaway walnut caps & stepped floor drop shadows
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        if (map.ground[y]?.[x] !== 'int_wall') continue;
        const px = x * TILE_SIZE;
        const py = y * TILE_SIZE;
        const nWall = isWall(x, y - 1);
        const sWall = isWall(x, y + 1);
        const wWall = isWall(x - 1, y);
        const eWall = isWall(x + 1, y);

        if (!sWall) {
          // South-facing 3/4 vertical wall elevation above a walkable floor tile
          const capH = nWall ? 2 : 3;
          // Dark walnut top-cap / crown beam
          p.rect(px, py, 16, capH, '#2b1d1b');
          p.hline(px, py + capH - 1, 16, '#4d3529');
          if (!nWall) {
            p.hline(px, py, 16, '#3d2a25');
          }

          if (isStoneInterior) {
            // Dressed stone & oak timber courses (Watchtower / Smithy interiors)
            p.rect(px, py + capH, 16, 10 - capH, '#6e6463');
            p.hline(px, py + capH, 16, '#827775');
            p.hline(px, py + capH + 3, 16, '#574e4e');
            p.vline(px + ((x % 2) * 8 + 4) % 16, py + capH, 3, '#574e4e');
            p.vline(px + ((x % 2) * 8 + 11) % 16, py + capH + 4, 3, '#574e4e');
            // Heavy oak wainscot & stone plinth
            p.rect(px, py + 10, 16, 4, '#4f3a2e');
            p.hline(px, py + 10, 16, '#664d3d');
            p.rect(px, py + 14, 16, 2, '#3d3436');
            p.hline(px, py + 15, 16, '#261a1e');
          } else {
            // Warm tavern lime-plaster upper wall + half-timber posts + dark oak wainscot
            p.rect(px, py + capH, 16, 9 - capH, '#c4ae8e');
            p.hline(px, py + capH, 16, '#a89070');
            if ((x + y) % 2 === 0) {
              p.rect(px + 3, py + capH + 2, 4, 2, '#ccb899');
            } else {
              p.rect(px + 9, py + capH + 3, 4, 2, '#b59d7d');
            }
            // Half-timber vertical oak beam posts every 2 tiles & at doorway ends
            if (x % 2 === 0 || !wWall) {
              p.rect(px, py + capH, 2, 9 - capH, '#4f3528');
              p.vline(px + 1, py + capH, 9 - capH, '#664634');
            }
            if (!eWall) {
              p.rect(px + 14, py + capH, 2, 9 - capH, '#4f3528');
              p.vline(px + 14, py + capH, 9 - capH, '#664634');
            }
            // Oak chair-rail molding
            p.hline(px, py + 9, 16, '#6e4c36');
            p.hline(px, py + 10, 16, '#38241c');
            // Shaded oak wainscot paneling
            p.rect(px, py + 11, 16, 3, '#523829');
            for (let gx = 3; gx < 16; gx += 4) {
              p.vline(px + gx, py + 11, 3, '#3d281e');
            }
            // Dark baseboard seam
            p.hline(px, py + 14, 16, '#382620');
            p.hline(px, py + 15, 16, '#261a1e');
          }

          // Crisp 3px stepped pixel drop shadow on the walkable floor directly south (x, y+1)
          if (y + 1 < map.height && map.ground[y + 1]?.[x] !== 'int_wall') {
            p.rect(px, py + 16, 16, 1, 'rgba(26, 17, 16, 0.42)');
            p.rect(px, py + 17, 16, 1, 'rgba(26, 17, 16, 0.24)');
            p.rect(px, py + 18, 16, 1, 'rgba(26, 17, 16, 0.11)');
          }
          // Continuous 2px stepped east wall shadow at doorway endcaps
          if (!eWall && x + 1 < map.width && map.ground[y]?.[x + 1] !== 'int_wall') {
            p.rect(px + 16, py, 1, 16, 'rgba(26, 17, 16, 0.24)');
            p.rect(px + 17, py, 1, 16, 'rgba(26, 17, 16, 0.10)');
          }
        } else {
          // Cutaway wall top-cap / roof thickness (warm walnut, crisp edge bevels against floor)
          p.rect(px, py, 16, 16, '#291d1b');
          if (!nWall) {
            p.hline(px, py, 16, '#261a1e');
            p.hline(px, py + 1, 16, '#4a342a');
          }
          if (!wWall) {
            p.vline(px, py, 16, '#261a1e');
            p.vline(px + 1, py, 16, '#4a342a');
          }
          if (!eWall) {
            p.vline(px + 15, py, 16, '#261a1e');
            p.vline(px + 14, py, 16, '#4a342a');
          }
          // Subtle 2px stepped vertical wall shadow onto walkable floor directly east (x+1, y)
          if (!eWall && x + 1 < map.width && map.ground[y]?.[x + 1] !== 'int_wall') {
            p.rect(px + 16, py, 1, 16, 'rgba(26, 17, 16, 0.24)');
            p.rect(px + 17, py, 1, 16, 'rgba(26, 17, 16, 0.10)');
          }
        }
      }
    }
  }

  const tex = scene.textures.addCanvas(groundKey, p.canvas);
  tex?.setFilter(Phaser.Textures.FilterMode.NEAREST);
  return groundKey;
}

/**
 * Generates a handcrafted timber-and-stone village building with:
 * - True southeast Golden Hour cast shadow + grounded wall-to-dirt contact shadow
 * - Deep eave overhang shadows, half-timber bracing, multi-tone stone foundation plinth
 * - Sunlit west rim vs cooler shaded east side
 * - Unmistakable Blacksmith lean-to awning for smithy buildings!
 */
export function ensureBuildingTexture(scene: Phaser.Scene, b: BuildingDef): string {
  const key = `bldg_v2_${b.id}`;
  if (scene.textures.exists(key)) return key;

  const baseW = b.tileW * TILE_SIZE;
  const baseH = b.tileH * TILE_SIZE;
  // Extra canvas padding on east/south for crisp southeast cast shadow (and smithy lean-to!)
  const extraE = b.kind === 'smithy' ? 30 : 10;
  const extraS = 8;
  const p = new PixelCanvas(baseW + extraE, baseH + extraS);
  const W = WORLD_PALETTE;
  const roof = W.roofs[b.roofTone];

  const roofH = Math.floor(baseH * 0.47);
  const wallY = roofH;
  const wallH = baseH - roofH - 4;

  // 1. Hue-shifted cool slate-violet Southeast Cast Shadow + Wall Contact Shadow
  p.rect(10, wallY + 6, baseW - 2, wallH + 4, W.shadowCast);
  p.rect(6, baseH - 4, baseW + 3, 6, W.shadowSoft);
  p.rect(3, baseH - 5, baseW - 5, 3, W.shadowContact);

  // Build crisp building body onto scratch canvas so outer ink outline wraps only structure
  const s = new PixelCanvas(baseW + extraE, baseH + extraS);

  // 2. Plaster & Stone Foundation Walls with directional Golden Hour shading
  s.rect(3, wallY, baseW - 6, wallH, W.plasterMid);
  // Warm sunlit west wall accent & cool shaded east side
  s.rect(3, wallY, 8, wallH, W.plasterSun);
  s.rect(baseW - 14, wallY, 11, wallH, W.plasterShade);
  // Deep cool eave overhang shadow cast by roof
  s.rect(3, wallY, baseW - 6, 5, W.plasterDeep);
  s.hline(3, wallY + 5, baseW - 6, W.plasterShade);

  // Multi-tone stone foundation plinth
  const foundY = wallY + wallH - 12;
  s.rect(3, foundY, baseW - 6, 12, W.stoneWallMid);
  for (let x = 4; x < baseW - 6; x += 7) {
    s.rect(x, foundY + 1, 6, 4, x < baseW / 2 ? W.stoneWallLight : W.stoneWallMid);
    s.rect(x + 2, foundY + 6, 6, 5, x > baseW * 0.65 ? W.stoneWallShadow : W.stoneWallDark);
  }
  s.hline(3, foundY, baseW - 6, W.stoneWallDark);
  s.hline(3, foundY + 11, baseW - 6, W.stoneWallShadow);

  // Heavy oak corner timbers, horizontal beam & subtle diagonal half-timber bracing
  s.rect(3, wallY, 4, wallH, W.woodMid);
  s.vline(3, wallY, wallH, W.woodTrim);
  s.vline(6, wallY, wallH, W.woodDark);
  s.rect(baseW - 7, wallY, 4, wallH, W.woodDark);
  s.vline(baseW - 7, wallY, wallH, W.woodMid);
  s.rect(3, foundY - 2, baseW - 6, 3, W.woodMid);
  s.hline(3, foundY - 2, baseW - 6, W.woodTrim);

  // Center arched oak door with stepped flagstone threshold
  const doorW = 16;
  const doorH = 20;
  const doorX = Math.floor(baseW / 2 - doorW / 2);
  const doorY = wallY + wallH - doorH;
  s.rect(doorX - 2, doorY - 2, doorW + 4, doorH + 2, W.stoneWallDark);
  s.hline(doorX + 1, doorY - 2, doorW - 2, W.stoneWallLight);
  s.rect(doorX, doorY, doorW, doorH, W.woodMid);
  for (let dx = doorX + 3; dx < doorX + doorW - 1; dx += 3) {
    s.vline(dx, doorY + 1, doorH - 1, W.woodDark);
  }
  s.hline(doorX + 1, doorY + 5, 5, '#3b4252');
  s.hline(doorX + 1, doorY + 13, 5, '#3b4252');
  s.rect(doorX + doorW - 4, doorY + 10, 2, 2, '#f5ce62');
  // Stepped stone threshold slab
  s.rect(doorX - 3, doorY + doorH, doorW + 6, 3, W.plazaLight);
  s.hline(doorX - 3, doorY + doorH, doorW + 6, W.plazaSun);
  s.hline(doorX - 3, doorY + doorH + 3, doorW + 6, W.stoneWallShadow);

  // Warm shuttered windows + lush flower boxes
  const drawWindow = (wx: number, wy: number) => {
    s.rect(wx - 3, wy, 3, 12, roof.dark);
    s.vline(wx - 3, wy, 12, roof.mid);
    s.rect(wx + 10, wy, 3, 12, roof.dark);
    s.rect(wx, wy, 10, 12, W.woodDark);
    s.rect(wx + 1, wy + 1, 8, 10, '#e8a646');
    s.rect(wx + 2, wy + 2, 6, 7, '#ffdf85');
    s.px(wx + 2, wy + 2, '#fff9db');
    s.vline(wx + 5, wy + 1, 10, W.woodDark);
    s.hline(wx + 1, wy + 6, 8, W.woodDark);
    // Flower box with foliage & blooms
    s.rect(wx - 2, wy + 12, 14, 3, W.woodMid);
    s.hline(wx - 2, wy + 12, 14, W.grassDark);
    s.px(wx, wy + 11, '#f07167');
    s.px(wx + 3, wy + 11, '#ffe066');
    s.px(wx + 6, wy + 11, W.grassLight);
    s.px(wx + 9, wy + 11, '#f07167');
  };

  if (baseW >= 68) {
    drawWindow(10, wallY + 7);
    if (b.kind !== 'smithy') {
      drawWindow(baseW - 20, wallY + 7);
    }
  }

  // Building-specific environmental storytelling!
  if (b.kind === 'tavern') {
    // Hanging wrought-iron bracket & painted Copper Kettle inn sign
    s.rect(doorX + doorW + 4, wallY + 4, 14, 2, '#343a47');
    s.rect(doorX + doorW + 5, wallY + 6, 12, 10, W.woodMid);
    s.rect(doorX + doorW + 6, wallY + 7, 10, 8, '#f5e4c3');
    s.rect(doorX + doorW + 8, wallY + 9, 5, 4, '#c76434');
    s.px(doorX + doorW + 9, wallY + 8, '#ffe082');
  } else if (b.kind === 'tower') {
    // Weathered ashlar stone Watchtower (Sir Haldor's sealed tower)
    s.rect(3, wallY, baseW - 6, wallH, W.stoneWallMid);
    s.rect(3, wallY, 9, wallH, W.stoneWallLight);
    s.rect(baseW - 12, wallY, 9, wallH, W.stoneWallShadow);
    s.rect(3, wallY, baseW - 6, 5, W.stoneWallShadow);
    for (let ry = wallY + 6; ry < wallY + wallH - 3; ry += 5) {
      for (let rx = 5 + ((ry % 2) * 3); rx < baseW - 9; rx += 8) {
        s.rect(rx, ry, 6, 4, rx < baseW * 0.6 ? W.stoneWallLight : W.stoneWallMid);
        s.hline(rx, ry + 3, 6, W.stoneWallDark);
      }
    }
    // Re-draw heavy iron-bound tower door with crimson watch-wax seal
    s.rect(doorX - 2, doorY - 2, doorW + 4, doorH + 2, '#2d313d');
    s.rect(doorX, doorY, doorW, doorH, '#4f3a31');
    s.hline(doorX + 1, doorY + 5, doorW - 2, '#626b7d');
    s.hline(doorX + 1, doorY + 13, doorW - 2, '#626b7d');
    s.hline(doorX + 2, doorY + 9, doorW - 4, '#b8323e');
    s.rect(doorX + 6, doorY + 8, 4, 3, '#eb5460');
  } else if (b.kind === 'smithy') {
    // Unmistakable Blacksmith Exterior: wooden lean-to awning projecting east + forged hanging sign!
    const lx = baseW - 4;
    const ly = wallY + 4;
    const lw = 28;
    // Cast shadow beneath awning
    p.rect(lx + 3, ly + 18, lw + 2, 16, W.shadowCast);
    // Support timber posts
    s.rect(lx + lw - 4, ly + 10, 4, wallH - 12, W.woodDark);
    s.vline(lx + lw - 4, ly + 10, wallH - 12, W.woodMid);
    s.rect(lx + 10, ly + 10, 3, wallH - 14, W.woodDark);
    // Slanted shingled lean-to canopy roof
    for (let ry = 0; ry < 14; ry++) {
      const span = lw - Math.floor((14 - ry) * 0.4);
      s.hline(lx, ly + ry, span, ry % 4 === 0 ? roof.dark : roof.mid);
      if (ry % 4 === 1) s.hline(lx, ly + ry, Math.max(2, span - 4), roof.light);
    }
    s.hline(lx, ly + 14, lw, roof.outline);
    // Hanging forged iron anvil/horseshoe sign under the awning!
    s.rect(lx + 13, ly + 15, 9, 8, '#2d3240');
    s.rect(lx + 15, ly + 17, 5, 4, '#f09c42');
    s.px(lx + 16, ly + 18, '#ffe699');
  } else if (b.kind === 'cottage_forsale') {
    // Charming trailing ivy creeping up the sunlit west stonework
    const ivySpots: Array<[number, number]> = [
      [5, wallY + 4],
      [7, wallY + 8],
      [5, wallY + 12],
      [9, wallY + 15],
      [6, wallY + 19],
      [11, wallY + 22],
    ];
    for (const [ix, iy] of ivySpots) {
      s.rect(ix, iy, 4, 3, W.grassDark);
      s.px(ix + 1, iy, W.grassLight);
      s.px(ix + 2, iy + 1, W.grassSun);
    }
  }

  // 3. Pitched Multi-Tone Shingled Roof (sunlit west slope -> cooler shaded east slope!)
  for (let ry = 0; ry < roofH + 2; ry++) {
    const progress = ry / (roofH + 1);
    const inset = Math.floor((1 - progress) * 8);
    const rx = Math.max(0, inset);
    const rw = baseW - rx * 2;
    const midSplit = rx + Math.floor(rw * 0.56);

    s.hline(rx, ry, midSplit - rx, roof.mid);
    s.hline(midSplit, ry, rx + rw - midSplit, roof.dark);

    // Clustered shingle rows (less rigid grid, warmer west highlights)
    if (ry % 4 === 0) {
      s.hline(rx, ry, rw, roof.dark);
    } else if (ry % 4 === 1) {
      for (let sx = rx + ((ry % 8) === 1 ? 1 : 4); sx < rx + rw - 3; sx += 7) {
        const tone = sx < midSplit ? roof.light : roof.mid;
        s.hline(sx, ry, 5, tone);
        if (sx < rx + rw * 0.35 && ry < roofH * 0.65) {
          s.hline(sx, ry, 2, roof.sun);
        }
      }
    }
  }
  // Roof ridge cap & crisp eaves trim
  s.rect(7, 0, baseW - 14, 3, roof.light);
  s.hline(7, 1, Math.floor((baseW - 14) * 0.6), roof.sun);
  s.hline(7, 0, baseW - 14, roof.outline);
  s.hline(0, roofH + 1, baseW, roof.outline);
  s.hline(1, roofH, baseW - 2, roof.dark);

  // 4. Stone Chimney with soot cap & Golden Hour sunlit side
  if (b.chimney) {
    const cx = baseW - 19;
    s.rect(cx, 1, 10, 15, W.stoneWallMid);
    s.rect(cx + 1, 2, 4, 13, W.stoneWallLight);
    s.rect(cx + 7, 2, 2, 13, W.stoneWallShadow);
    s.rect(cx - 1, 0, 12, 3, W.stoneWallDark);
    s.hline(cx, 0, 7, W.stoneWallLight);
  }

  // Crisp 1px warm ink outline around building silhouette, then blit over SE shadow
  s.outlineRegion(0, 0, baseW + extraE, baseH + extraS, INK_DARK);
  p.blitFrom(s, 0, 0, baseW + extraE, baseH + extraS, 0, 0);

  const tex = scene.textures.addCanvas(key, p.canvas);
  tex?.setFilter(Phaser.Textures.FilterMode.NEAREST);
  return key;
}
