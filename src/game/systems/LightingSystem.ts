import Phaser from 'phaser';
import type { TimeOfDay } from '@/types/game';

interface PixelLight {
  sprite: Phaser.GameObjects.Image;
  baseAlpha: number;
  phase: number;
}

/**
 * Pixel-strict atmospheric lighting system (zero mixels / zero smooth vector blurs!).
 * - Uses stepped, quantized pixel light halos built at virtual pixel resolution (NEAREST)
 * - Delivers true directional Golden Hour warmth, crisp Afternoon sun, and cozy Lantern Dusk
 */
export class LightingSystem {
  private scene: Phaser.Scene;
  private tintOverlay: Phaser.GameObjects.Rectangle;
  private sunWashOverlay: Phaser.GameObjects.Rectangle;
  private lights: PixelLight[] = [];
  private timeOfDay: TimeOfDay = 'golden_hour';
  private isInterior = false;

  constructor(
    scene: Phaser.Scene,
    worldW: number,
    worldH: number,
    initial: TimeOfDay,
    isInterior = false,
  ) {
    this.scene = scene;
    this.isInterior = isInterior;
    // Cool/warm atmospheric grading overlay strictly aligned to map bounds
    this.tintOverlay = scene.add
      .rectangle(0, 0, worldW, worldH, 0x000000, 0)
      .setOrigin(0)
      .setDepth(1600);
    // Warm sunlit directional golden wash (ADD blend on Golden Hour!)
    this.sunWashOverlay = scene.add
      .rectangle(0, 0, worldW, worldH, 0xf5a94c, 0)
      .setOrigin(0)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(1602);

    this.setTimeOfDay(initial);
  }

  addWarmLight(x: number, y: number, radius = 64): void {
    // Pick quantized pixel halo texture closest to requested radius (never scale non-integer!)
    const key =
      radius <= 44 ? 'fx_halo_sm' : radius <= 68 ? 'fx_halo_md' : 'fx_halo_lg';
    const sprite = this.scene.add.image(Math.round(x), Math.round(y), key);
    sprite.setBlendMode(Phaser.BlendModes.ADD);
    sprite.setDepth(1610);
    this.lights.push({ sprite, baseAlpha: 1, phase: Math.random() * Math.PI * 2 });
    this.applyLightIntensity();
  }

  setTimeOfDay(tod: TimeOfDay): void {
    this.timeOfDay = tod;
    if (this.isInterior) {
      this.tintOverlay.setFillStyle(0x241816, 0.16);
      this.sunWashOverlay.setFillStyle(0xffa947, 0.05);
    } else if (tod === 'afternoon') {
      this.tintOverlay.setFillStyle(0xfff4d4, 0.03);
      this.sunWashOverlay.setFillStyle(0xffe6a6, 0.04);
    } else if (tod === 'golden_hour') {
      // True late-afternoon amber warmth + subtle warm sun wash
      this.tintOverlay.setFillStyle(0xc96b28, 0.14);
      this.sunWashOverlay.setFillStyle(0xffad42, 0.09);
    } else {
      // Hue-shifted cool twilight indigo so stepped amber lantern halos pop!
      this.tintOverlay.setFillStyle(0x1b204a, 0.42);
      this.sunWashOverlay.setFillStyle(0x2d3269, 0.04);
    }
    this.applyLightIntensity();
  }

  private applyLightIntensity(): void {
    const alpha = this.isInterior
      ? 0.78
      : this.timeOfDay === 'afternoon'
        ? 0.18
        : this.timeOfDay === 'golden_hour'
          ? 0.56
          : 0.92;
    for (const l of this.lights) {
      l.baseAlpha = alpha;
      l.sprite.setAlpha(alpha);
    }
  }

  update(time: number): void {
    // Quantized stepped flicker (2 discrete intensity steps) for authentic pixel craft
    const stepTick = Math.floor(time / 220);
    for (const l of this.lights) {
      const wave = Math.sin(stepTick * 0.9 + l.phase);
      const stepDelta = wave > 0.45 ? 0.07 : wave < -0.45 ? -0.05 : 0;
      l.sprite.setAlpha(Math.max(0.1, Math.min(1, l.baseAlpha + stepDelta)));
    }
  }
}
