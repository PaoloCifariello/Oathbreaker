import Phaser from 'phaser';
import type { TimeOfDay } from '@/types/game';

interface WarmLight {
  sprite: Phaser.GameObjects.Image;
  baseScale: number;
  phase: number;
}

/**
 * Handles warm golden-hour / afternoon / dusk atmospheric color grading
 * and flickering radial glow pools for lanterns, forges, and windows.
 */
export class LightingSystem {
  private scene: Phaser.Scene;
  private tintOverlay: Phaser.GameObjects.Rectangle;
  private lights: WarmLight[] = [];
  private timeOfDay: TimeOfDay = 'golden_hour';

  constructor(scene: Phaser.Scene, worldW: number, worldH: number, initial: TimeOfDay) {
    this.scene = scene;
    this.tintOverlay = scene.add
      .rectangle(worldW / 2, worldH / 2, worldW + 200, worldH + 200, 0x000000, 0)
      .setDepth(1600);
    this.setTimeOfDay(initial);
  }

  addWarmLight(x: number, y: number, radius = 72): void {
    const sprite = this.scene.add.image(x, y, 'fx_light_glow');
    const baseScale = radius / 48;
    sprite.setScale(baseScale);
    sprite.setBlendMode(Phaser.BlendModes.ADD);
    sprite.setDepth(1610);
    this.lights.push({ sprite, baseScale, phase: Math.random() * Math.PI * 2 });
    this.applyLightIntensity();
  }

  setTimeOfDay(tod: TimeOfDay): void {
    this.timeOfDay = tod;
    if (tod === 'afternoon') {
      this.tintOverlay.setFillStyle(0xfff1cc, 0.04);
    } else if (tod === 'golden_hour') {
      this.tintOverlay.setFillStyle(0xd98038, 0.13);
    } else {
      // Cozy twilight dusk where lanterns and windows glow warmly
      this.tintOverlay.setFillStyle(0x1f2247, 0.34);
    }
    this.applyLightIntensity();
  }

  private applyLightIntensity(): void {
    const alpha =
      this.timeOfDay === 'afternoon' ? 0.25 : this.timeOfDay === 'golden_hour' ? 0.62 : 0.96;
    for (const l of this.lights) {
      l.sprite.setAlpha(alpha);
    }
  }

  update(time: number): void {
    const baseAlpha =
      this.timeOfDay === 'afternoon' ? 0.24 : this.timeOfDay === 'golden_hour' ? 0.6 : 0.94;
    for (const l of this.lights) {
      const flicker = Math.sin(time * 0.006 + l.phase) * 0.045 + Math.sin(time * 0.015 + l.phase) * 0.02;
      l.sprite.setScale(l.baseScale * (1 + flicker));
      l.sprite.setAlpha(Math.min(1, baseAlpha + flicker));
    }
  }
}
