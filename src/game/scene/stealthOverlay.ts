import Phaser from 'phaser';
import { audioSystem } from '@/game/systems/AudioSystem';
import type { LightingSystem } from '@/game/systems/LightingSystem';
import { useGameStore } from '@/store/gameStore';

export interface StealthOverlayLantern {
  x: number;
  y: number;
  lightRadius: number;
  isLit: () => boolean;
}

/**
 * Self-contained stepped pixel stealth visual overlay for WorldScene:
 * - Feet-anchored crouch squash & cloak-dip dust puff on stance toggle
 * - Stepped pixel oval foot posture ring (violet in shadow / warm amber in light)
 * - Subtle warm-amber hero crown/shoulder rim inside active lantern pools
 * - Faint stepped amber light-radius rims & target brackets on snuffable lanterns
 */
export class WorldStealthOverlay {
  private scene: Phaser.Scene;
  private crouchRingGfx: Phaser.GameObjects.Graphics;
  private lanternCueGfx: Phaser.GameObjects.Graphics;
  private litRimGfx: Phaser.GameObjects.Graphics;
  private lanternCueLabel: Phaser.GameObjects.Text;
  private wasCrouching: boolean;

  constructor(scene: Phaser.Scene, initialCrouching: boolean) {
    this.scene = scene;
    this.wasCrouching = initialCrouching;
    this.crouchRingGfx = scene.add.graphics().setDepth(6);
    this.lanternCueGfx = scene.add.graphics().setDepth(1612);
    this.litRimGfx = scene.add
      .graphics()
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(1614);
    this.lanternCueLabel = scene.add
      .text(0, 0, '', {
        fontFamily: 'Silkscreen, monospace',
        fontSize: '7px',
        color: '#ffe599',
        stroke: '#261a1e',
        strokeThickness: 2,
      })
      .setOrigin(0.5)
      .setDepth(1685)
      .setVisible(false);
  }

  private getFeetCenter(player: Phaser.Physics.Arcade.Sprite): { x: number; y: number } {
    const body = player.body as Phaser.Physics.Arcade.Body | null;
    if (body) {
      return { x: body.center.x, y: body.center.y };
    }
    return { x: player.x, y: player.y - 1 };
  }

  private spawnCrouchTogglePuff(
    player: Phaser.Physics.Arcade.Sprite,
    enteringCrouch: boolean,
  ): void {
    const feet = this.getFeetCenter(player);
    const tint = enteringCrouch ? 0x9b88c9 : 0xd8c9b0;
    const dirs = [
      { dx: -8, dy: 0 },
      { dx: 8, dy: 0 },
      { dx: -5, dy: 2 },
      { dx: 5, dy: 2 },
    ];
    for (const d of dirs) {
      const puff = this.scene.add
        .image(Math.round(feet.x + d.dx * 0.35), Math.round(feet.y + 1), 'fx_pixel')
        .setScale(2)
        .setTint(tint)
        .setAlpha(0.9)
        .setDepth(feet.y + 2);
      this.scene.tweens.add({
        targets: puff,
        x: Math.round(feet.x + d.dx),
        y: Math.round(feet.y + 1 + d.dy),
        alpha: 0,
        duration: 150,
        ease: 'Stepped',
        easeParams: [3],
        onComplete: () => puff.destroy(),
      });
    }
  }

  private renderCrouchPostureRing(
    player: Phaser.Physics.Arcade.Sprite,
    lighting: LightingSystem,
    crouching: boolean,
  ): void {
    this.crouchRingGfx.clear();
    if (!crouching) return;

    const feet = this.getFeetCenter(player);
    const cx = Math.round(feet.x);
    const cy = Math.round(feet.y + 2);
    const inShadow = lighting.isPointInShadow(feet.x, feet.y);

    const fillHex = inShadow ? 0x5c37a6 : 0xd98026;
    const rimHex = inShadow ? 0xb580ff : 0xffc154;

    this.crouchRingGfx.fillStyle(fillHex, inShadow ? 0.24 : 0.28);
    this.crouchRingGfx.fillRect(cx - 5, cy - 3, 10, 6);
    this.crouchRingGfx.fillRect(cx - 7, cy - 2, 14, 4);

    this.crouchRingGfx.fillStyle(rimHex, 0.92);
    this.crouchRingGfx.fillRect(cx - 4, cy - 4, 8, 1);
    this.crouchRingGfx.fillRect(cx - 4, cy + 3, 8, 1);
    this.crouchRingGfx.fillRect(cx - 6, cy - 3, 2, 1);
    this.crouchRingGfx.fillRect(cx + 4, cy - 3, 2, 1);
    this.crouchRingGfx.fillRect(cx - 6, cy + 2, 2, 1);
    this.crouchRingGfx.fillRect(cx + 4, cy + 2, 2, 1);
    this.crouchRingGfx.fillRect(cx - 8, cy - 2, 2, 1);
    this.crouchRingGfx.fillRect(cx + 6, cy - 2, 2, 1);
    this.crouchRingGfx.fillRect(cx - 8, cy + 1, 2, 1);
    this.crouchRingGfx.fillRect(cx + 6, cy + 1, 2, 1);
    this.crouchRingGfx.fillRect(cx - 9, cy - 1, 1, 2);
    this.crouchRingGfx.fillRect(cx + 8, cy - 1, 1, 2);
  }

  private renderHeroLitPoolRim(
    player: Phaser.Physics.Arcade.Sprite,
    lighting: LightingSystem,
    crouching: boolean,
  ): void {
    this.litRimGfx.clear();
    const feet = this.getFeetCenter(player);
    if (!lighting.isPointInActiveLightPool(feet.x, feet.y)) return;

    const px = Math.round(player.x);
    const py = Math.round(player.y);
    const topY = crouching ? py - 24 : py - 29;
    const shoulderY = crouching ? py - 15 : py - 18;

    this.litRimGfx.fillStyle(0xffd27a, 0.34);
    this.litRimGfx.fillRect(px - 3, topY, 6, 1);
    this.litRimGfx.fillRect(px - 4, topY + 1, 1, 2);
    this.litRimGfx.fillRect(px + 3, topY + 1, 1, 2);
    this.litRimGfx.fillRect(px - 6, shoulderY, 2, 1);
    this.litRimGfx.fillRect(px + 4, shoulderY, 2, 1);
  }

  private renderSnuffableLanternCues(
    player: Phaser.Physics.Arcade.Sprite,
    lanterns: readonly StealthOverlayLantern[],
    crouching: boolean,
    time: number,
    tr: (key: string, fallback?: string) => string,
  ): void {
    this.lanternCueGfx.clear();
    this.lanternCueLabel.setVisible(false);
    if (lanterns.length === 0) return;

    const store = useGameStore.getState();
    const kunaiSlot = store.unlockedTechniques.includes('tech_snuff_kunai')
      ? store.equippedTechniques.indexOf('tech_snuff_kunai')
      : -1;
    const hasKunaiEquipped = kunaiSlot >= 0;
    const feet = this.getFeetCenter(player);

    let bestLantern: StealthOverlayLantern | null = null;
    let bestDist = Infinity;

    for (const lantern of lanterns) {
      if (!lantern.isLit()) continue;
      const lx = Math.round(lantern.x);
      const ly = Math.round(lantern.y - 2);
      const effR = Math.round(lantern.lightRadius * 0.82);
      const dist = Phaser.Math.Distance.Between(feet.x, feet.y, lx, ly);

      const rimReach = hasKunaiEquipped ? Math.max(148, effR + 72) : crouching ? effR + 60 : 40;
      if ((crouching || hasKunaiEquipped || dist <= 38) && dist <= rimReach) {
        this.lanternCueGfx.fillStyle(0xffbe55, crouching || hasKunaiEquipped ? 0.36 : 0.24);
        const steps = 28;
        for (let i = 0; i < steps; i++) {
          if (i % 2 === 1) continue;
          const a = (Math.PI * 2 * i) / steps;
          const rx = Math.round(lx + Math.cos(a) * effR);
          const ry = Math.round(ly + Math.sin(a) * effR);
          this.lanternCueGfx.fillRect(rx, ry, 2, 1);
        }
      }

      const targetMaxDist = hasKunaiEquipped ? 136 : crouching ? 72 : 34;
      if (dist <= targetMaxDist && dist < bestDist) {
        bestDist = dist;
        bestLantern = lantern;
      }
    }

    if (!bestLantern) return;

    const bx = Math.round(bestLantern.x);
    const by = Math.round(bestLantern.y - 1);
    const pulse = Math.floor(time / 280) % 2 === 0 ? 0 : 1;
    const half = 7 + pulse;

    const drawCorner = (cx: number, cy: number, dx: number, dy: number) => {
      this.lanternCueGfx.fillStyle(0x261a1e, 0.85);
      this.lanternCueGfx.fillRect(dx > 0 ? cx + 1 : cx - 1, cy + 1, 3, 1);
      this.lanternCueGfx.fillStyle(0xffe599, 0.96);
      this.lanternCueGfx.fillRect(dx > 0 ? cx : cx - 2, cy, 3, 1);
      this.lanternCueGfx.fillRect(cx, dy > 0 ? cy : cy - 2, 1, 3);
    };
    drawCorner(bx - half, by - half, 1, 1);
    drawCorner(bx + half, by - half, -1, 1);
    drawCorner(bx - half, by + half, 1, -1);
    drawCorner(bx + half, by + half, -1, -1);

    const snuffWord = tr('hud.prompt.Snuff', 'Snuff');
    if (bestDist <= 32) {
      this.lanternCueLabel.setText(`[E] ${snuffWord}`).setPosition(bx, by - 16).setVisible(true);
    } else if (hasKunaiEquipped && bestDist <= 136) {
      this.lanternCueLabel
        .setText(`[${kunaiSlot + 1}] ${snuffWord}`)
        .setPosition(bx, by - 16)
        .setVisible(true);
    } else if (crouching) {
      this.lanternCueLabel.setText(`[E] ${snuffWord}`).setPosition(bx, by - 16).setVisible(true);
    }
  }

  sync(
    player: Phaser.Physics.Arcade.Sprite,
    lighting: LightingSystem,
    lanterns: readonly StealthOverlayLantern[],
    time: number,
    tr: (key: string, fallback?: string) => string,
  ): boolean {
    const crouchingNow = useGameStore.getState().isCrouching;
    const targetScaleX = crouchingNow ? 1.08 : 1;
    const targetScaleY = crouchingNow ? 0.82 : 1;
    if (player.scaleX !== targetScaleX || player.scaleY !== targetScaleY) {
      player.setScale(targetScaleX, targetScaleY);
    }
    if (crouchingNow !== this.wasCrouching) {
      this.wasCrouching = crouchingNow;
      this.spawnCrouchTogglePuff(player, crouchingNow);
      if (crouchingNow) {
        audioSystem.playEvent('cloak_rustle');
      }
    }

    this.renderCrouchPostureRing(player, lighting, crouchingNow);
    this.renderHeroLitPoolRim(player, lighting, crouchingNow);
    this.renderSnuffableLanternCues(player, lanterns, crouchingNow, time, tr);
    return crouchingNow;
  }
}
