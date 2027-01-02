import Phaser from 'phaser';
import type { LightingPreset, TimeOfDay } from '@/types/game';

interface PixelLight {
  id: string;
  x: number;
  y: number;
  radius: number;
  enabled: boolean;
  sprite: Phaser.GameObjects.Image;
  innerSprite?: Phaser.GameObjects.Image;
  isFlame: boolean;
  baseAlpha: number;
  phase: number;
}

export interface WarmLightOptions {
  id?: string;
  enabled?: boolean;
  tint?: number;
  /** Enables stepped pixel inner-core flame flicker (hearths & candles) */
  isFlame?: boolean;
}

export interface ActiveLightInfo {
  id: string;
  x: number;
  y: number;
  radius: number;
}

/**
 * Pixel-strict atmospheric lighting system (zero mixels / zero smooth vector blurs!).
 * - Uses stepped, quantized pixel light halos built at virtual pixel resolution (NEAREST)
 * - Supports dynamic toggleable light handles (Snuff Kunai / T3 Smoke Bomb / [E] relight)
 * - Provides deterministic geometric shadow-pocket queries (`isPointInShadow(x, y)`)
 */
export class LightingSystem {
  private scene: Phaser.Scene;
  private tintOverlay: Phaser.GameObjects.Rectangle;
  private sunWashOverlay: Phaser.GameObjects.Rectangle;
  private lights: PixelLight[] = [];
  private lightById = new Map<string, PixelLight>();
  private lightSeq = 1;
  private timeOfDay: TimeOfDay = 'golden_hour';
  private preset: LightingPreset = 'golden_hour';
  private isInterior = false;

  constructor(
    scene: Phaser.Scene,
    worldW: number,
    worldH: number,
    initial: TimeOfDay,
    isInterior = false,
    preset: LightingPreset = isInterior
      ? 'interior_warm'
      : initial === 'night'
        ? 'night'
        : initial === 'dusk'
          ? 'dusk'
          : 'golden_hour',
  ) {
    this.scene = scene;
    this.isInterior = isInterior;
    this.preset = preset;
    // Cool/warm atmospheric grading overlay strictly aligned to map bounds
    this.tintOverlay = scene.add
      .rectangle(0, 0, worldW, worldH, 0x000000, 0)
      .setOrigin(0)
      .setDepth(1600);
    // Directional wash overlay (golden sun or deep indigo night base)
    this.sunWashOverlay = scene.add
      .rectangle(0, 0, worldW, worldH, 0xf5a94c, 0)
      .setOrigin(0)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(1602);

    this.setTimeOfDay(initial);
  }

  addWarmLight(x: number, y: number, radius = 64, opts: WarmLightOptions = {}): string {
    const id = opts.id ?? `light_${this.lightSeq++}`;
    const enabled = opts.enabled ?? true;
    // Pick quantized pixel halo texture closest to requested radius (never scale non-integer!)
    const key =
      radius <= 44 ? 'fx_halo_sm' : radius <= 68 ? 'fx_halo_md' : 'fx_halo_lg';
    const rx = Math.round(x);
    const ry = Math.round(y);
    const sprite = this.scene.add.image(rx, ry, key);
    sprite.setBlendMode(Phaser.BlendModes.ADD);
    sprite.setDepth(1610);
    if (opts.tint !== undefined) {
      sprite.setTint(opts.tint);
    } else if (this.preset === 'coastal_night' || this.preset === 'night') {
      sprite.setTint(0xffad4a);
    } else if (this.preset === 'cellar_undercroft') {
      sprite.setTint(0xffa642);
    }
    sprite.setVisible(enabled);

    const isFlame = Boolean(opts.isFlame);
    let innerSprite: Phaser.GameObjects.Image | undefined;
    if (isFlame) {
      const innerKey = radius > 68 ? 'fx_halo_sm' : 'fx_halo_xs';
      innerSprite = this.scene.add.image(rx, ry, innerKey);
      innerSprite.setBlendMode(Phaser.BlendModes.ADD);
      innerSprite.setDepth(1611);
      if (opts.tint !== undefined) {
        innerSprite.setTint(opts.tint);
      } else {
        innerSprite.setTint(0xffcb6b);
      }
      innerSprite.setVisible(enabled);
    }

    const entry: PixelLight = {
      id,
      x: rx,
      y: ry,
      radius,
      enabled,
      sprite,
      innerSprite,
      isFlame,
      baseAlpha: 1,
      phase: Math.random() * Math.PI * 2,
    };
    this.lights.push(entry);
    this.lightById.set(id, entry);
    this.applyLightIntensity();
    return id;
  }

  setLightEnabled(id: string, enabled: boolean): boolean {
    const light = this.lightById.get(id);
    if (!light) return false;
    if (light.enabled === enabled) return false;
    light.enabled = enabled;
    light.sprite.setVisible(enabled);
    light.innerSprite?.setVisible(enabled);
    return true;
  }

  isLightEnabled(id: string): boolean {
    return this.lightById.get(id)?.enabled ?? false;
  }

  getActiveLights(): ActiveLightInfo[] {
    const out: ActiveLightInfo[] = [];
    for (const l of this.lights) {
      if (!l.enabled) continue;
      out.push({ id: l.id, x: l.x, y: l.y, radius: l.radius });
    }
    return out;
  }

  supportsStealthShadows(): boolean {
    return (
      this.preset === 'coastal_night' ||
      this.preset === 'cellar_undercroft' ||
      this.preset === 'night' ||
      this.preset === 'dusk' ||
      this.timeOfDay === 'dusk' ||
      this.timeOfDay === 'night'
    );
  }

  /**
   * Deterministic geometric shadow-pocket check (zero per-frame canvas pixel reads).
   * Returns true on night/cellar/dusk maps when (x, y) lies outside `radius * 0.82`
   * of every currently enabled light pool.
   */
  isPointInShadow(x: number, y: number): boolean {
    if (!this.supportsStealthShadows()) return false;

    for (const l of this.lights) {
      if (!l.enabled) continue;
      const eff = l.radius * 0.82;
      const dx = x - l.x;
      const dy = y - l.y;
      if (dx * dx + dy * dy <= eff * eff) {
        return false;
      }
    }
    return true;
  }

  /** Returns true on night/cellar/dusk maps when (x, y) is exposed inside an active light pool */
  isPointInActiveLightPool(x: number, y: number): boolean {
    if (!this.supportsStealthShadows()) return false;
    return !this.isPointInShadow(x, y);
  }

  setTimeOfDay(tod: TimeOfDay): void {
    this.timeOfDay = tod;
    if (this.preset === 'coastal_night') {
      // Deep teal sea-mist night contrasted with warm stepped amber lanterns & indigo shadow pockets
      this.tintOverlay.setFillStyle(0x102430, 0.54);
      this.sunWashOverlay.setBlendMode(Phaser.BlendModes.NORMAL);
      this.sunWashOverlay.setFillStyle(0x15122b, 0.16);
    } else if (this.preset === 'cellar_undercroft') {
      // Soot-indigo candlelit undercroft with crisp shadow pockets behind crates & catwalks
      this.tintOverlay.setFillStyle(0x121122, 0.52);
      this.sunWashOverlay.setBlendMode(Phaser.BlendModes.NORMAL);
      this.sunWashOverlay.setFillStyle(0x15122b, 0.12);
    } else if (this.preset === 'night') {
      // Deep-indigo moonlit midnight tint contrasted with stepped amber lantern halos
      this.tintOverlay.setFillStyle(0x0d1438, 0.58);
      this.sunWashOverlay.setBlendMode(Phaser.BlendModes.NORMAL);
      this.sunWashOverlay.setFillStyle(0x101433, 0.14);
    } else if (this.preset === 'coastal_day') {
      if (tod === 'afternoon') {
        // Bright sunlit Mediterranean / Adriatic sandstone & turquoise sea wash
        this.tintOverlay.setFillStyle(0xf5f9ff, 0.04);
        this.sunWashOverlay.setBlendMode(Phaser.BlendModes.ADD);
        this.sunWashOverlay.setFillStyle(0xffe9b5, 0.05);
      } else if (tod === 'golden_hour') {
        // Warm terracotta coastal golden hour
        this.tintOverlay.setFillStyle(0xd97d3b, 0.12);
        this.sunWashOverlay.setBlendMode(Phaser.BlendModes.ADD);
        this.sunWashOverlay.setFillStyle(0xffbe59, 0.08);
      } else if (tod === 'night') {
        // Deep-indigo moonlit harbor night where stepped amber beacon & dock lanterns pop
        this.tintOverlay.setFillStyle(0x0d1438, 0.58);
        this.sunWashOverlay.setBlendMode(Phaser.BlendModes.NORMAL);
        this.sunWashOverlay.setFillStyle(0x101433, 0.14);
      } else {
        // Vivid indigo-teal harbor twilight where stepped amber beacon & dock lanterns pop!
        this.tintOverlay.setFillStyle(0x162642, 0.44);
        this.sunWashOverlay.setBlendMode(Phaser.BlendModes.ADD);
        this.sunWashOverlay.setFillStyle(0x22385c, 0.05);
      }
    } else if (this.isInterior) {
      if (tod === 'night') {
        // Quiet midnight interior shadow: deep indigo gloom with warm bedside candle & hearth halos
        this.tintOverlay.setFillStyle(0x0c112b, 0.56);
        this.sunWashOverlay.setBlendMode(Phaser.BlendModes.NORMAL);
        this.sunWashOverlay.setFillStyle(0x100e24, 0.14);
      } else {
        this.tintOverlay.setFillStyle(0x241816, 0.16);
        this.sunWashOverlay.setBlendMode(Phaser.BlendModes.ADD);
        this.sunWashOverlay.setFillStyle(0xffa947, 0.05);
      }
    } else if (tod === 'afternoon') {
      this.tintOverlay.setFillStyle(0xfff4d4, 0.03);
      this.sunWashOverlay.setBlendMode(Phaser.BlendModes.ADD);
      this.sunWashOverlay.setFillStyle(0xffe6a6, 0.04);
    } else if (tod === 'golden_hour') {
      // True late-afternoon amber warmth + subtle warm sun wash
      this.tintOverlay.setFillStyle(0xc96b28, 0.14);
      this.sunWashOverlay.setBlendMode(Phaser.BlendModes.ADD);
      this.sunWashOverlay.setFillStyle(0xffad42, 0.09);
    } else if (tod === 'night') {
      // Deep-indigo moonlit village night paired with stepped amber lantern halos
      this.tintOverlay.setFillStyle(0x0d1438, 0.58);
      this.sunWashOverlay.setBlendMode(Phaser.BlendModes.NORMAL);
      this.sunWashOverlay.setFillStyle(0x101433, 0.14);
    } else {
      // Hue-shifted cool twilight indigo so stepped amber lantern halos pop!
      this.tintOverlay.setFillStyle(0x1b204a, 0.42);
      this.sunWashOverlay.setBlendMode(Phaser.BlendModes.ADD);
      this.sunWashOverlay.setFillStyle(0x2d3269, 0.04);
    }
    this.applyLightIntensity();
  }

  private applyLightIntensity(): void {
    const alpha =
      this.preset === 'coastal_night' || this.preset === 'night'
        ? 0.96
        : this.preset === 'cellar_undercroft'
          ? 0.9
          : this.preset === 'coastal_day'
            ? this.timeOfDay === 'night'
              ? 0.98
              : this.timeOfDay === 'dusk'
                ? 0.94
                : this.timeOfDay === 'golden_hour'
                  ? 0.46
                  : 0.12
            : this.isInterior
              ? this.timeOfDay === 'night'
                ? 0.92
                : 0.78
              : this.timeOfDay === 'afternoon'
                ? 0.18
                : this.timeOfDay === 'golden_hour'
                  ? 0.56
                  : this.timeOfDay === 'night'
                    ? 0.98
                    : 0.92;
    for (const l of this.lights) {
      l.baseAlpha = alpha;
      l.sprite.setAlpha(alpha);
      if (l.innerSprite) {
        l.innerSprite.setAlpha(Math.min(1, alpha * 0.72));
      }
    }
  }

  update(time: number): void {
    // Quantized stepped flicker (discrete intensity & inner-core radius steps) for authentic pixel craft
    const stepTick = Math.floor(time / 220);
    const flameTick = Math.floor(time / 180);
    for (const l of this.lights) {
      if (!l.enabled) continue;
      const wave = Math.sin(stepTick * 0.9 + l.phase);
      const stepDelta = wave > 0.45 ? 0.07 : wave < -0.45 ? -0.05 : 0;
      l.sprite.setAlpha(Math.max(0.1, Math.min(1, l.baseAlpha + stepDelta)));
      if (l.isFlame && l.innerSprite) {
        // 3 discrete stepped inner-halo pulses (zero fractional scaling / zero blur!)
        const fWave = Math.sin(flameTick * 1.15 + l.phase * 1.7);
        const coreStep = fWave > 0.4 ? 0.88 : fWave < -0.35 ? 0.28 : 0.56;
        l.innerSprite.setAlpha(Math.max(0.12, Math.min(1, l.baseAlpha * coreStep)));
        l.innerSprite.setPosition(l.x, l.y + (fWave > 0.4 ? -1 : 0));
      }
    }
  }
}
