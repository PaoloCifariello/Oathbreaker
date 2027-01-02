import Phaser from 'phaser';
import { TILE_SIZE } from '@/game/art/tilesetBuilder';
import { gameEvents } from '@/game/events';
import type { SceneCameraTarget } from '@/systems/sceneDirector';

/**
 * Thin Phaser camera bridge for SceneDirector.
 * Handles pixel-snapped camera pans without bloating WorldScene,
 * guards RESIZE during active pans, and restores player follow cleanly on skip or shutdown.
 */
export class SceneCameraBridge {
  private scene: Phaser.Scene;
  private player: Phaser.Physics.Arcade.Sprite;
  private isInterior: boolean;
  private worldW: number;
  private worldH: number;
  private activeTween: Phaser.Tweens.Tween | null = null;
  private owningCamera = false;
  private unsubs: Array<() => void> = [];

  constructor(
    scene: Phaser.Scene,
    player: Phaser.Physics.Arcade.Sprite,
    isInterior: boolean,
    worldW: number,
    worldH: number,
  ) {
    this.scene = scene;
    this.player = player;
    this.isInterior = isInterior;
    this.worldW = worldW;
    this.worldH = worldH;

    this.unsubs.push(
      gameEvents.on('scene:panCamera', ({ target, durationMs, snap }) => {
        this.handlePan(target, durationMs, Boolean(snap));
      }),
      gameEvents.on('scene:cancelCamera', () => {
        this.cancelAndRestore();
      }),
    );
  }

  isCameraOwned(): boolean {
    return this.owningCamera;
  }

  private resolveTarget(target: SceneCameraTarget): { x: number; y: number } {
    if (target === 'player') {
      return { x: Math.round(this.player.x), y: Math.round(this.player.y) };
    }
    return {
      x: Math.round(target.tileX * TILE_SIZE + 8),
      y: Math.round(target.tileY * TILE_SIZE + 8),
    };
  }

  private handlePan(target: SceneCameraTarget, durationMs: number, snap: boolean): void {
    const cam = this.scene.cameras.main;
    if (!cam) return;

    this.killTween();
    const pt = this.resolveTarget(target);

    if (snap || durationMs <= 0) {
      this.owningCamera = target !== 'player';
      cam.stopFollow();
      cam.centerOn(pt.x, pt.y);
      if (target === 'player') {
        this.restoreDefaultFollow();
      }
      return;
    }

    this.owningCamera = true;
    cam.stopFollow();
    const proxy = { x: cam.midPoint.x, y: cam.midPoint.y };
    this.activeTween = this.scene.tweens.add({
      targets: proxy,
      x: pt.x,
      y: pt.y,
      duration: durationMs,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        cam.centerOn(Math.round(proxy.x), Math.round(proxy.y));
      },
      onComplete: () => {
        this.activeTween = null;
        cam.centerOn(pt.x, pt.y);
        if (target === 'player') {
          this.owningCamera = false;
          this.restoreDefaultFollow();
        }
        gameEvents.emit('scene:panComplete', {});
      },
    });
  }

  private restoreDefaultFollow(): void {
    const cam = this.scene.cameras.main;
    if (!cam) return;
    if (this.isInterior) {
      const zoom = cam.zoom || 3;
      const viewW = cam.width / zoom;
      const viewH = cam.height / zoom;
      if (this.worldW > viewW || this.worldH > viewH) {
        const bx = this.worldW > viewW ? 0 : -(viewW - this.worldW) / 2;
        const bw = this.worldW > viewW ? this.worldW : viewW;
        const by = this.worldH > viewH ? 0 : -(viewH - this.worldH) / 2;
        const bh = this.worldH > viewH ? this.worldH : viewH;
        cam.setBounds(bx, by, bw, bh);
        cam.startFollow(this.player, true, 0.14, 0.14);
      } else {
        cam.removeBounds();
        cam.stopFollow();
        cam.centerOn(this.worldW / 2, this.worldH / 2);
      }
    } else {
      cam.setBounds(0, 0, this.worldW, this.worldH);
      cam.startFollow(this.player, true, 0.12, 0.12);
    }
  }

  cancelAndRestore(): void {
    this.killTween();
    this.owningCamera = false;
    const cam = this.scene.cameras.main;
    if (cam && !this.isInterior) {
      cam.centerOn(Math.round(this.player.x), Math.round(this.player.y));
    }
    this.restoreDefaultFollow();
  }

  private killTween(): void {
    if (this.activeTween) {
      this.activeTween.stop();
      this.activeTween = null;
    }
  }

  destroy(): void {
    this.killTween();
    this.owningCamera = false;
    this.unsubs.forEach((fn) => fn());
    this.unsubs = [];
  }
}
