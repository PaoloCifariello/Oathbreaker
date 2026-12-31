import Phaser from 'phaser';
import { TILE_SIZE } from '@/game/art/tilesetBuilder';
import { ensureSmearArcTexture } from '@/game/art/weaponRenderer';
import { audioSystem } from '@/game/systems/AudioSystem';
import { useGameStore } from '@/store/gameStore';
import type {
  AbilityVfxTier,
  Direction,
  EnemyDefinition,
  MapDefinition,
  RuneElement,
  WeaponAnimStyle,
} from '@/types/game';

export interface ShadowLanternRef {
  lightId: string;
  x: number;
  y: number;
  isLit: () => boolean;
}

export interface ShadowOccluderRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ShadowStealthWorldRef {
  mapDef: MapDefinition;
  lanterns: ShadowLanternRef[];
  occluders: ShadowOccluderRect[];
  trainingDummy?: { x: number; y: number } | null;
  onSnuffLantern: (lightId: string) => void;
}

export interface ShadowCombatEnemy {
  spawnKey: string;
  def: EnemyDefinition;
  sprite: Phaser.Physics.Arcade.Sprite;
  facing: Direction;
  state: 'patrol' | 'chase' | 'telegraph' | 'lunge' | 'recover' | 'staggered';
  stateTimer: number;
  exposedTimer: number;
  smokeBlindedMs: number;
  stealthState: 'unaware' | 'suspicious' | 'alert';
  awarenessMs: number;
  loseSightMs: number;
  lureTarget: { x: number; y: number; timerMs: number } | null;
  telegraphIcon: Phaser.GameObjects.Text;
  telegraphZone: Phaser.GameObjects.Graphics;
  dead: boolean;
}

export interface ShadowTechniqueHost {
  scene: Phaser.Scene;
  getPlayer: () => Phaser.Physics.Arcade.Sprite;
  getEnemies: () => readonly ShadowCombatEnemy[];
  getStealthCtx: () => ShadowStealthWorldRef | null;
  setFacing: (dir: Direction) => void;
  grantInvuln: (minMs: number) => void;
  applyHitStop: (minMs: number) => void;
  isPositionWalkable: (x: number, y: number) => boolean;
  isAttackFromEnemyFront: (enemy: ShadowCombatEnemy, dx: number, dy: number) => boolean;
  damageEnemy: (
    enemy: ShadowCombatEnemy,
    rawDamage: number,
    element: RuneElement,
    knockDx: number,
    knockDy: number,
    opts?: {
      isHeavy?: boolean;
      postureDamage?: number;
      unblockable?: boolean;
      animStyle?: WeaponAnimStyle;
    },
  ) => { killed: boolean; backstabKill: boolean };
  hitTrainingDummy: (isBackstab: boolean) => void;
  updateEnemyFacing: (enemy: ShadowCombatEnemy, dx: number, dy: number, isMoving: boolean) => void;
  spawnDustBurst: (x: number, y: number, tint: number, count: number) => void;
  spawnAfterimage: (x: number, y: number, tint: number) => void;
  spawnPixelRingBurst: (
    cx: number,
    cy: number,
    radius: number,
    outerTint: number,
    innerTint: number,
    count: number,
  ) => void;
  spawnFloatingText: (x: number, y: number, text: string, color: string) => void;
  callout: (key: string, fallback: string) => string;
}

interface ActiveSmokeCloud {
  x: number;
  y: number;
  radius: number;
  remainingMs: number;
  maxMs: number;
  tier: AbilityVfxTier;
  gfx: Phaser.GameObjects.Graphics;
  sprites: Phaser.GameObjects.Image[];
}

interface ActiveKunai {
  sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  distLeft: number;
  tier: AbilityVfxTier;
  damage: number;
  hitEnemyIds: Set<string>;
}

function vecToDir(dx: number, dy: number): Direction {
  if (Math.abs(dx) >= Math.abs(dy)) return dx < 0 ? 'left' : 'right';
  return dy < 0 ? 'up' : 'down';
}

/**
 * Self-contained Shadow / Shinobi active technique controller (Smoke Bomb, Snuff Kunai,
 * Night-Step Ambush + stepped smoke cloud and kunai projectile loops).
 * Template seam for future discipline technique modules (e.g. arcaneTechniques.ts).
 */
export class ShadowTechniqueController {
  private host: ShadowTechniqueHost;
  private smokeClouds: ActiveSmokeCloud[] = [];
  private kunaiProjectiles: ActiveKunai[] = [];

  constructor(host: ShadowTechniqueHost) {
    this.host = host;
  }

  isPointInSmoke(x: number, y: number): boolean {
    for (const cloud of this.smokeClouds) {
      const dx = x - cloud.x;
      const dy = y - cloud.y;
      if (dx * dx + dy * dy <= cloud.radius * cloud.radius) return true;
    }
    return false;
  }

  executeSmokeBomb(tier: AbilityVfxTier): void {
    const player = this.host.getPlayer();
    const cx = Math.round(player.x);
    const cy = Math.round(player.y - 6);
    const radius = tier === 3 ? 58 : tier === 2 ? 52 : 42;
    const durationMs = tier === 3 ? 6000 : tier === 2 ? 5500 : 4500;

    audioSystem.playEvent('smoke_poof');
    const gfx = this.host.scene.add.graphics().setDepth(1560);
    const sprites: Phaser.GameObjects.Image[] = [];

    if (this.host.scene.textures.exists('fx_smoke_cloud')) {
      const offsets: Array<[number, number]> =
        tier >= 2
          ? [
              [0, 0],
              [-14, -6],
              [14, -4],
              [-10, 9],
              [11, 8],
            ]
          : [
              [0, 0],
              [-12, -4],
              [12, 4],
            ];
      for (const [ox, oy] of offsets) {
        const img = this.host.scene.add
          .image(cx + ox, cy + oy, 'fx_smoke_cloud', 0)
          .setDepth(1562)
          .setAlpha(0.88);
        if (tier === 3) img.setTint(0xd7c2ff);
        sprites.push(img);
      }
    }

    this.smokeClouds.push({
      x: cx,
      y: cy,
      radius,
      remainingMs: durationMs,
      maxMs: durationMs,
      tier,
      gfx,
      sprites,
    });
    this.host.spawnDustBurst(cx, cy, tier === 3 ? 0xc799ff : 0xc8d4e3, 10 + tier * 2);

    for (const e of this.host.getEnemies()) {
      if (e.dead) continue;
      if (Phaser.Math.Distance.Between(cx, cy, e.sprite.x, e.sprite.y) <= radius + 16) {
        e.smokeBlindedMs = 2500;
        e.telegraphIcon.setVisible(false);
        e.telegraphZone.setVisible(false);
        if (e.def.stealthProfile) {
          e.stealthState = 'suspicious';
          e.awarenessMs = 280;
          e.loseSightMs = 0;
        }
        if (tier >= 2) {
          e.state = 'staggered';
          e.stateTimer = 1200;
        } else {
          e.state = 'patrol';
          e.sprite.setVelocity(0, 0);
        }
      }
    }

    const stealthCtx = this.host.getStealthCtx();
    if (tier >= 3 && stealthCtx) {
      for (const l of stealthCtx.lanterns) {
        if (!l.isLit()) continue;
        if (Phaser.Math.Distance.Between(cx, cy, l.x, l.y) <= radius + 10) {
          stealthCtx.onSnuffLantern(l.lightId);
        }
      }
    }
  }

  executeSnuffKunai(
    tier: AbilityVfxTier,
    dx: number,
    dy: number,
    aimWorldX?: number,
    aimWorldY?: number,
  ): void {
    const player = this.host.getPlayer();
    let dirX = dx;
    let dirY = dy;

    if (aimWorldX === undefined && aimWorldY === undefined) {
      const snapCos = Math.cos((26 * Math.PI) / 180);
      let bestTarget: { x: number; y: number; score: number } | null = null;

      for (const l of this.host.getStealthCtx()?.lanterns ?? []) {
        if (!l.isLit()) continue;
        const rx = l.x - player.x;
        const ry = l.y - (player.y - 10);
        const dist = Math.hypot(rx, ry);
        if (dist < 10 || dist > 142) continue;
        if ((rx * dx + ry * dy) / dist >= snapCos) {
          const score = dist - 35;
          if (!bestTarget || score < bestTarget.score) bestTarget = { x: l.x, y: l.y, score };
        }
      }

      for (const e of this.host.getEnemies()) {
        if (e.dead) continue;
        const rx = e.sprite.x - player.x;
        const ry = e.sprite.y - 10 - (player.y - 10);
        const dist = Math.hypot(rx, ry);
        if (dist < 10 || dist > 140) continue;
        if ((rx * dx + ry * dy) / dist >= snapCos && (!bestTarget || dist < bestTarget.score)) {
          bestTarget = { x: e.sprite.x, y: e.sprite.y - 10, score: dist };
        }
      }

      if (bestTarget) {
        const rx = bestTarget.x - player.x;
        const ry = bestTarget.y - (player.y - 10);
        const len = Math.hypot(rx, ry) || 1;
        dirX = rx / len;
        dirY = ry / len;
      }
    }

    audioSystem.playEvent('kunai_throw');
    const stats = useGameStore.getState().getCombatStats();
    const baseAngle = Math.atan2(dirY, dirX);
    const spread = tier >= 3 ? [-0.13, 0.13] : [0];
    const speed = tier >= 2 ? 275 : 235;
    const texKey = this.host.scene.textures.exists('fx_kunai') ? 'fx_kunai' : 'fx_projectile_arrow';

    for (const off of spread) {
      const a = baseAngle + off;
      const sprite = this.host.scene.add
        .image(
          Math.round(player.x + Math.cos(a) * 10),
          Math.round(player.y - 10 + Math.sin(a) * 10),
          texKey,
        )
        .setDepth(1575)
        .setRotation(a);
      this.kunaiProjectiles.push({
        sprite,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        distLeft: 136,
        tier,
        damage: Math.max(3, Math.round(stats.attack * 0.5)),
        hitEnemyIds: new Set(),
      });
    }
  }

  private resolveNightStepDest(
    startX: number,
    startY: number,
    dx: number,
    dy: number,
  ): { target: ShadowCombatEnemy | null; destX: number; destY: number; strikeDx: number; strikeDy: number } {
    let target: ShadowCombatEnemy | null = null;
    let bestScore = Infinity;
    for (const e of this.host.getEnemies()) {
      if (e.dead) continue;
      const rx = e.sprite.x - startX;
      const ry = e.sprite.y - startY;
      const dist = Math.hypot(rx, ry);
      if (dist > 82) continue;
      const dot = dist > 1 ? (rx * dx + ry * dy) / dist : 1;
      const score = dist - dot * 22;
      if (score < bestScore) {
        bestScore = score;
        target = e;
      }
    }

    if (!target) {
      for (let step = 58; step >= 16; step -= 8) {
        const cx = startX + dx * step;
        const cy = startY + dy * step;
        if (this.host.isPositionWalkable(cx, cy)) {
          return { target: null, destX: cx, destY: cy, strikeDx: dx, strikeDy: dy };
        }
      }
      return { target: null, destX: startX, destY: startY, strikeDx: dx, strikeDy: dy };
    }

    const ef = target.facing;
    const fx = ef === 'left' ? -1 : ef === 'right' ? 1 : 0;
    const fy = ef === 'up' ? -1 : ef === 'down' ? 1 : 0;
    const tx = target.sprite.x;
    const ty = target.sprite.y;
    const offset = 20;
    const candidates: Array<[number, number]> = [
      [tx - fx * offset, ty - fy * offset],
      [tx - fy * offset, ty + fx * offset],
      [tx + fy * offset, ty - fx * offset],
      [tx + fx * offset, ty + fy * offset],
    ];

    let destX = startX;
    let destY = startY;
    for (const [cx, cy] of candidates) {
      if (this.host.isPositionWalkable(cx, cy)) {
        destX = cx;
        destY = cy;
        break;
      }
    }
    const toX = tx - destX;
    const toY = ty - destY;
    const len = Math.hypot(toX, toY) || 1;
    return { target, destX, destY, strikeDx: toX / len, strikeDy: toY / len };
  }

  executeNightStepAmbush(tier: AbilityVfxTier, dx: number, dy: number): void {
    const st = useGameStore.getState();
    const startedCrouched = st.isCrouching;
    const player = this.host.getPlayer();
    const startX = player.x;
    const startY = player.y;
    const stats = st.getCombatStats();
    const daggerSynergy = stats.animStyle === 'daggers_dual' ? 1.2 : 1.0;

    const { target, destX, destY, strikeDx, strikeDy } = this.resolveNightStepDest(startX, startY, dx, dy);

    for (let i = 0; i < tier; i++) {
      const frac = tier === 1 ? 0 : i / tier;
      this.host.spawnAfterimage(
        startX + (destX - startX) * frac,
        startY + (destY - startY) * frac,
        i % 2 === 0 ? 0x9b5de5 : 0xc78cff,
      );
    }

    player.setPosition(Math.round(destX), Math.round(destY));
    player.setVelocity(0, 0);
    this.host.grantInvuln(260);
    const strikeDir = vecToDir(strikeDx, strikeDy);
    this.host.setFacing(strikeDir);

    const smearA = ensureSmearArcTexture(this.host.scene, 'daggers_dual', 0, 'shadow', tier, strikeDir, true);
    const sx = Math.round(destX + strikeDx * 14);
    const sy = Math.round(destY - 10 + strikeDy * 12);
    const slashImg = this.host.scene.add.image(sx, sy, smearA).setDepth(1612).setAlpha(0.96);
    this.host.scene.tweens.add({
      targets: slashImg,
      alpha: 0,
      duration: 210,
      ease: 'Stepped',
      easeParams: [3],
      onComplete: () => slashImg.destroy(),
    });

    audioSystem.playEvent('backstab_crit');
    if (tier >= 3) {
      this.host.spawnPixelRingBurst(sx, sy, 36, 0xa864f5, 0xf2dbff, 14);
      this.host.scene.cameras.main.shake(95, 0.0045);
    }

    let nightStepSilentKill = false;
    const dummy = this.host.getStealthCtx()?.trainingDummy;
    if (target) {
      const dmg = Math.round(stats.attack * 1.65 * daggerSynergy * (1 + stats.ambushBonus));
      const res = this.host.damageEnemy(target, dmg, 'shadow', strikeDx, strikeDy, {
        isHeavy: true,
        postureDamage: tier >= 2 ? 3 : 2,
        unblockable: !this.host.isAttackFromEnemyFront(target, strikeDx, strikeDy),
        animStyle: stats.animStyle,
      });
      nightStepSilentKill = res.killed && (res.backstabKill || !target.def.isBoss);
      this.host.applyHitStop(55);
    } else if (dummy && Phaser.Math.Distance.Between(destX, destY, dummy.x, dummy.y) <= 44) {
      this.host.hitTrainingDummy(true);
      nightStepSilentKill = true;
    }

    if (startedCrouched && !nightStepSilentKill && st.isCrouching) {
      st.setCrouching(false);
    }
  }

  update(delta: number): void {
    this.updateSmokeClouds(delta);
    this.updateKunai(delta);
  }

  private updateSmokeClouds(delta: number): void {
    for (let i = this.smokeClouds.length - 1; i >= 0; i--) {
      const c = this.smokeClouds[i]!;
      c.remainingMs -= delta;
      if (c.remainingMs <= 0) {
        c.gfx.destroy();
        c.sprites.forEach((s) => s.destroy());
        this.smokeClouds.splice(i, 1);
        continue;
      }

      const ratio = c.remainingMs / c.maxMs;
      const alpha = ratio < 0.25 ? Math.max(0.2, Math.floor((ratio / 0.25) * 3) * 0.26) : 0.72;
      c.gfx.clear();
      c.gfx.fillStyle(c.tier >= 3 ? 0x3b2c52 : 0x2e3545, alpha * 0.55);
      const r = Math.round(c.radius);
      const hr = Math.round(r * 0.65);
      c.gfx.fillRect(c.x - r, c.y - hr, r * 2, hr * 2);
      c.gfx.fillRect(c.x - hr, c.y - r, hr * 2, r * 2);
      c.gfx.lineStyle(1, c.tier >= 3 ? 0xb88cff : 0x8d9cb5, alpha * 0.75);
      c.gfx.strokeRect(c.x - r, c.y - hr, r * 2, hr * 2);

      const frame = Math.min(3, Math.floor((1 - ratio) * 4));
      for (const sp of c.sprites) {
        sp.setFrame(frame);
        sp.setAlpha(alpha);
      }
    }
  }

  private updateKunai(delta: number): void {
    const dt = delta / 1000;
    const stealthCtx = this.host.getStealthCtx();
    for (let i = this.kunaiProjectiles.length - 1; i >= 0; i--) {
      const k = this.kunaiProjectiles[i]!;
      const stepX = k.vx * dt;
      const stepY = k.vy * dt;
      k.sprite.x += stepX;
      k.sprite.y += stepY;
      k.distLeft -= Math.hypot(stepX, stepY);

      let done = false;
      for (const l of stealthCtx?.lanterns ?? []) {
        if (!l.isLit()) continue;
        if (Phaser.Math.Distance.Between(k.sprite.x, k.sprite.y, l.x, l.y) <= 15) {
          stealthCtx?.onSnuffLantern(l.lightId);
          this.lureNearestGuard(l.x, l.y, 118, 3500);
          done = true;
          break;
        }
      }

      if (!done) {
        for (const e of this.host.getEnemies()) {
          if (e.dead || k.hitEnemyIds.has(e.spawnKey)) continue;
          if (Phaser.Math.Distance.Between(k.sprite.x, k.sprite.y, e.sprite.x, e.sprite.y - 10) <= 15) {
            k.hitEnemyIds.add(e.spawnKey);
            const len = Math.hypot(k.vx, k.vy) || 1;
            if (e.state === 'telegraph') {
              e.telegraphIcon.setVisible(false);
              e.telegraphZone.setVisible(false);
              e.state = k.tier >= 2 ? 'staggered' : 'recover';
              e.stateTimer = k.tier >= 2 ? 1050 : 480;
              this.host.spawnFloatingText(e.sprite.x, e.sprite.y - 38, this.host.callout('combat.break', 'BREAK!'), '#ffe875');
            }
            if (k.tier >= 3) e.exposedTimer = 2200;
            this.host.damageEnemy(e, k.damage, 'none', k.vx / len, k.vy / len, { postureDamage: 1 });
            done = true;
            break;
          }
        }
      }

      if (!done && stealthCtx?.trainingDummy) {
        const d = stealthCtx.trainingDummy;
        if (Phaser.Math.Distance.Between(k.sprite.x, k.sprite.y, d.x, d.y - 8) <= 14) {
          this.host.hitTrainingDummy(false);
          done = true;
        }
      }

      if (!done) {
        const map = stealthCtx?.mapDef;
        const tx = Math.floor(k.sprite.x / TILE_SIZE);
        const ty = Math.floor(k.sprite.y / TILE_SIZE);
        const hitWall = map ? map.ground[ty]?.[tx] === 'int_wall' : false;
        const hitCrate = (stealthCtx?.occluders ?? []).some(
          (r) => k.sprite.x >= r.x && k.sprite.x <= r.x + r.w && k.sprite.y >= r.y && k.sprite.y <= r.y + r.h,
        );
        if (hitWall || hitCrate || k.distLeft <= 0) {
          audioSystem.playEvent('kunai_clink');
          this.host.spawnPixelRingBurst(k.sprite.x, k.sprite.y, 18, 0xd9e8ff, 0xffe27a, 6);
          this.lureNearestGuard(k.sprite.x, k.sprite.y, 88, 4000);
          done = true;
        }
      }

      if (done) {
        k.sprite.destroy();
        this.kunaiProjectiles.splice(i, 1);
      }
    }
  }

  private lureNearestGuard(lx: number, ly: number, maxRange: number, durationMs: number): void {
    let best: ShadowCombatEnemy | null = null;
    let bestDist = maxRange;
    for (const e of this.host.getEnemies()) {
      if (e.dead || !e.def.stealthProfile || e.stealthState === 'alert') continue;
      const d = Phaser.Math.Distance.Between(lx, ly, e.sprite.x, e.sprite.y);
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    if (best) {
      best.lureTarget = { x: lx, y: ly, timerMs: durationMs };
      best.stealthState = 'suspicious';
      best.awarenessMs = Math.max(best.awarenessMs, 220);
      this.host.updateEnemyFacing(best, lx - best.sprite.x, ly - best.sprite.y, false);
      audioSystem.playEvent('guard_suspicious');
    }
  }

  destroy(): void {
    for (const k of this.kunaiProjectiles) k.sprite.destroy();
    this.kunaiProjectiles = [];
    for (const c of this.smokeClouds) {
      c.gfx.destroy();
      c.sprites.forEach((s) => s.destroy());
    }
    this.smokeClouds = [];
  }
}
