import Phaser from 'phaser';
import { ensureCharacterSheet } from '@/game/art/characterCompositor';
import { TILE_SIZE } from '@/game/art/tilesetBuilder';
import { gameEvents } from '@/game/events';
import { audioSystem } from '@/game/systems/AudioSystem';
import type {
  SceneFxKind,
  SceneMoveActorCmd,
  SceneSpawnActorCmd,
} from '@/systems/sceneDirector';
import type { Direction } from '@/types/game';

interface ActiveSceneActor {
  actorId: string;
  sprite: Phaser.GameObjects.Sprite;
  sheetKey: string;
  facing: Direction;
  x: number;
  y: number;
  waypoints: Array<{ x: number; y: number }>;
  speedPx: number;
  endFacing?: Direction;
}

function dirFromDelta(dx: number, dy: number, fallback: Direction): Direction {
  if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return fallback;
  if (Math.abs(dx) >= Math.abs(dy)) return dx < 0 ? 'left' : 'right';
  return dy < 0 ? 'up' : 'down';
}

/**
 * Thin, pack-agnostic Phaser bridge for SceneDirector actors & stepped pixel FX.
 * - Spawns live 32x40 compositor sprites (zero bespoke PNG sprawl)
 * - Animates walk/idle frames along pixel-snapped waypoint queues
 * - Snaps in-flight movement cleanly on Beat-only Skip
 * - Renders stepped pixel-aligned FX bursts + procedural audio cues
 * - Auto-cleans up on map change or sequence completion
 */
export class SceneActorBridge {
  private scene: Phaser.Scene;
  private mapId: string;
  private actors = new Map<string, ActiveSceneActor>();
  private unsubs: Array<() => void> = [];

  constructor(scene: Phaser.Scene, mapId: string) {
    this.scene = scene;
    this.mapId = mapId;

    this.unsubs.push(
      gameEvents.on('scene:spawnActor', (cmd) => this.handleSpawn(cmd)),
      gameEvents.on('scene:despawnActor', ({ actorId }) => this.handleDespawn(actorId)),
      gameEvents.on('scene:moveActor', (cmd) => this.handleMove(cmd)),
      gameEvents.on('scene:snapActorMoves', () => this.snapAllMoves()),
      gameEvents.on('scene:clearActors', () => this.clearAllActors()),
      gameEvents.on('scene:playFx', ({ fx, tileX, tileY }) => this.handlePlayFx(fx, tileX, tileY)),
    );
  }

  private handleSpawn(cmd: SceneSpawnActorCmd): void {
    if (cmd.mapId && cmd.mapId !== this.mapId) return;
    this.handleDespawn(cmd.actorId);

    const sheetKey = ensureCharacterSheet(this.scene, cmd.appearance, {
      sheathed: true,
      assetId: cmd.assetId,
    });
    const px = Math.round(cmd.tileX * TILE_SIZE + 8);
    const py = Math.round(cmd.tileY * TILE_SIZE + 8);
    const sprite = this.scene.add.sprite(px, py, sheetKey, 0);
    sprite.setOrigin(0.5, 0.85);
    sprite.setDepth(py);
    sprite.play(`${sheetKey}_idle_${cmd.facing}`);

    this.actors.set(cmd.actorId, {
      actorId: cmd.actorId,
      sprite,
      sheetKey,
      facing: cmd.facing,
      x: px,
      y: py,
      waypoints: [],
      speedPx: 110,
    });
  }

  private handleDespawn(actorId: string): void {
    const existing = this.actors.get(actorId);
    if (!existing) return;
    this.scene.tweens.killTweensOf(existing.sprite);
    existing.sprite.destroy();
    this.actors.delete(actorId);
  }

  private handleMove(cmd: SceneMoveActorCmd): void {
    const actor = this.actors.get(cmd.actorId);
    if (!actor || cmd.waypoints.length === 0) {
      gameEvents.emit('scene:actorMoveComplete', { actorId: cmd.actorId });
      return;
    }

    const pts = cmd.waypoints.map((wp) => ({
      x: Math.round(wp.tileX * TILE_SIZE + 8),
      y: Math.round(wp.tileY * TILE_SIZE + 8),
    }));

    if (cmd.snap) {
      const last = pts[pts.length - 1]!;
      const prev = pts.length > 1 ? pts[pts.length - 2]! : { x: actor.x, y: actor.y };
      actor.x = last.x;
      actor.y = last.y;
      actor.waypoints = [];
      actor.facing = cmd.endFacing ?? dirFromDelta(last.x - prev.x, last.y - prev.y, actor.facing);
      actor.sprite.setPosition(actor.x, actor.y);
      actor.sprite.setDepth(actor.y);
      actor.sprite.play(`${actor.sheetKey}_idle_${actor.facing}`, true);
      gameEvents.emit('scene:actorMoveComplete', { actorId: actor.actorId });
      return;
    }

    actor.waypoints = pts;
    actor.speedPx = Math.max(20, cmd.speedPx);
    actor.endFacing = cmd.endFacing;
  }

  private snapAllMoves(): void {
    for (const actor of this.actors.values()) {
      if (actor.waypoints.length === 0) continue;
      const last = actor.waypoints[actor.waypoints.length - 1]!;
      const prev =
        actor.waypoints.length > 1
          ? actor.waypoints[actor.waypoints.length - 2]!
          : { x: actor.x, y: actor.y };
      actor.x = last.x;
      actor.y = last.y;
      actor.waypoints = [];
      actor.facing = actor.endFacing ?? dirFromDelta(last.x - prev.x, last.y - prev.y, actor.facing);
      actor.endFacing = undefined;
      actor.sprite.setPosition(actor.x, actor.y);
      actor.sprite.setDepth(actor.y);
      actor.sprite.play(`${actor.sheetKey}_idle_${actor.facing}`, true);
    }
  }

  update(delta: number): void {
    if (this.actors.size === 0) return;
    const dtSec = Math.min(0.05, delta / 1000);

    for (const actor of this.actors.values()) {
      if (actor.waypoints.length === 0) continue;
      let remaining = actor.speedPx * dtSec;

      while (remaining > 0 && actor.waypoints.length > 0) {
        const target = actor.waypoints[0]!;
        const dx = target.x - actor.x;
        const dy = target.y - actor.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= remaining || dist < 0.5) {
          actor.x = target.x;
          actor.y = target.y;
          actor.facing = dirFromDelta(dx, dy, actor.facing);
          remaining -= dist;
          actor.waypoints.shift();
        } else {
          actor.x += (dx / dist) * remaining;
          actor.y += (dy / dist) * remaining;
          actor.facing = dirFromDelta(dx, dy, actor.facing);
          remaining = 0;
        }
      }

      const rx = Math.round(actor.x);
      const ry = Math.round(actor.y);
      actor.sprite.setPosition(rx, ry);
      actor.sprite.setDepth(ry);

      if (actor.waypoints.length === 0) {
        if (actor.endFacing) {
          actor.facing = actor.endFacing;
          actor.endFacing = undefined;
        }
        actor.sprite.play(`${actor.sheetKey}_idle_${actor.facing}`, true);
        gameEvents.emit('scene:actorMoveComplete', { actorId: actor.actorId });
      } else {
        actor.sprite.play(`${actor.sheetKey}_walk_${actor.facing}`, true);
      }
    }
  }

  private handlePlayFx(fx: SceneFxKind, tileX?: number, tileY?: number): void {
    audioSystem.playEvent(fx);
    if (tileX === undefined || tileY === undefined) return;

    const cx = Math.round(tileX * TILE_SIZE + 8);
    const cy = Math.round(tileY * TILE_SIZE + 8);

    if (fx === 'window_shatter') {
      // Stepped pixel glass shards bursting cleanly in front of tower facade (depth 1550)
      const colors = [0xffffff, 0xd9f5ff, 0x9cd8f5, 0xc3e6ff];
      for (let i = 0; i < 16; i++) {
        const shard = this.scene.add.image(
          Math.round(cx + (Math.random() * 10 - 5)),
          Math.round(cy + (Math.random() * 6 - 3)),
          'fx_pixel',
        );
        shard.setTint(colors[i % colors.length]!);
        shard.setScale(i % 3 === 0 ? 2 : 1);
        shard.setDepth(1550);
        const angle = -Math.PI * 0.85 + Math.random() * Math.PI * 1.7;
        const spreadX = Math.cos(angle) * (10 + Math.random() * 20);
        const dropY = 14 + Math.random() * 26 + Math.sin(angle) * 6;
        this.scene.tweens.add({
          targets: shard,
          x: Math.round(shard.x + spreadX),
          y: Math.round(shard.y + dropY),
          alpha: 0,
          duration: 420 + Math.random() * 260,
          ease: 'Stepped',
          easeParams: [5],
          onComplete: () => shard.destroy(),
        });
      }
      this.scene.cameras.main?.shake(170, 0.0035);
    } else if (fx === 'smoke_bomb') {
      // Stepped pixel shadow-smoke cloud + swirling ash puffs (zero smooth blurred glows)
      if (this.scene.textures.exists('fx_smoke_cloud')) {
        const core = this.scene.add.image(cx, cy - 8, 'fx_smoke_cloud', 0);
        core.setDepth(1550);
        core.setTint(0x6d698c);
        this.scene.tweens.add({
          targets: core,
          y: cy - 16,
          alpha: 0,
          duration: 620,
          ease: 'Stepped',
          easeParams: [4],
          onComplete: () => core.destroy(),
        });
      }
      const smokeTints = [0x2a273d, 0x454161, 0x6c688a, 0x9b97b8];
      for (let i = 0; i < 14; i++) {
        const usePuff = i < 8;
        const tex = usePuff ? (i % 2 === 0 ? 'fx_smoke_0' : 'fx_smoke_1') : 'fx_pixel';
        const angle = (i / 14) * Math.PI * 2 + Math.random() * 0.3;
        const dist = 10 + Math.random() * 22;
        const p = this.scene.add.image(
          Math.round(cx + Math.cos(angle) * 4),
          Math.round(cy - 6 + Math.sin(angle) * 3),
          tex,
        );
        p.setTint(smokeTints[i % smokeTints.length]!);
        p.setAlpha(0.92);
        p.setDepth(1550 + (i % 3));
        if (!usePuff) p.setScale(2);
        this.scene.tweens.add({
          targets: p,
          x: Math.round(cx + Math.cos(angle) * dist),
          y: Math.round(cy - 10 + Math.sin(angle) * (dist * 0.65) - 6),
          alpha: 0,
          duration: 520 + Math.random() * 260,
          ease: 'Stepped',
          easeParams: [5],
          onComplete: () => p.destroy(),
        });
      }
    } else if (fx === 'bell_toll') {
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        const tick = this.scene.add.image(cx, cy, 'fx_pixel');
        tick.setTint(i % 2 === 0 ? 0xffe494 : 0xd4e2ff);
        tick.setScale(2);
        tick.setDepth(1550);
        this.scene.tweens.add({
          targets: tick,
          x: Math.round(cx + Math.cos(angle) * 24),
          y: Math.round(cy + Math.sin(angle) * 18),
          alpha: 0,
          duration: 560,
          ease: 'Stepped',
          easeParams: [4],
          onComplete: () => tick.destroy(),
        });
      }
    }
  }

  clearAllActors(): void {
    for (const actor of this.actors.values()) {
      this.scene.tweens.killTweensOf(actor.sprite);
      actor.sprite.destroy();
    }
    this.actors.clear();
  }

  destroy(): void {
    this.clearAllActors();
    this.unsubs.forEach((fn) => fn());
    this.unsubs = [];
  }
}
