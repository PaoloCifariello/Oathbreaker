import type { Direction, WeaponAnimStyle } from '@/types/game';

export type AssetSource = 'generated' | 'external';

export type AssetCategory =
  | 'character_layer'
  | 'npc'
  | 'enemy'
  | 'weapon'
  | 'smear'
  | 'fx'
  | 'ui_map';

export type PaletteKeySlot =
  | 'skin'
  | 'hair'
  | 'eye'
  | 'tunic'
  | 'dyePrimary'
  | 'dyeAccent'
  | 'metal'
  | 'rune';

export interface Point2D {
  x: number;
  y: number;
}

export interface AnimationDef {
  frames: number[];
  fps: number;
  loop: boolean;
  hitFrame?: number;
  offsets?: Point2D[];
}

export interface DirectionAnchor {
  handPivot: Point2D;
  headPivot: Point2D;
  backSheathPivot: Point2D;
  smearOffset: Point2D;
  zOrder: number;
  vfxTierAnchor: Point2D;
}

export interface SwingPhaseConfig {
  angleOffset: number;
  offsetX: number;
  offsetY: number;
  offhandAngleOffset?: number;
  offhandOffsetX?: number;
  offhandOffsetY?: number;
  bowDrawn?: boolean;
}

export interface AssetManifest {
  id: string;
  packId: string;
  category: AssetCategory;
  /** Critical overwrite lock: offline baker skips "external" unless --force is passed */
  source: AssetSource;
  /** Path relative to public/assets/packs/<packFolder>/ (e.g. "sheets/npc_sera.png") */
  sheet: string;
  frameWidth: number;
  frameHeight: number;
  columns: number;
  rows: number;
  /** Optional palette slots used by this sheet (maps slot name -> key hexes) */
  paletteKeyMap?: Partial<Record<PaletteKeySlot, Record<string, string>>>;
  /** Required for weapon & smear manifests */
  animStyle?: WeaponAnimStyle;
  /** State/action + direction animation map (e.g. "idle_down", "walk_left", "windup_right") */
  animations: Record<string, AnimationDef>;
  /** Per-direction pivot/offset metadata (characters, weapons, enemies) */
  anchors?: Record<Direction, DirectionAnchor>;
  /** Optional declarative weapon swing pose angles & offsets */
  swingPhases?: {
    idle: Record<Direction, { mainAngle: number; offAngle: number; offsetX: number; offsetY: number; offOffsetX: number; offOffsetY: number }>;
    windup: { pullSteps: number; hitFrame?: number };
    active: { thrustForward: number; sweepForward: number; hitFrame: number };
    follow: { followSteps: number };
  };
}

export interface AssetPackConfig {
  packId: string;
  /** Folder under public/assets/packs/<folder>/ */
  folder: string;
  /** Manifest paths relative to public/assets/packs/<folder>/ (e.g. "manifests/npc_sera.json") */
  manifestPaths: string[];
}

export interface LoadedAsset {
  manifest: AssetManifest;
  image: HTMLImageElement;
  sourceCanvas: HTMLCanvasElement;
  packFolder: string;
}
