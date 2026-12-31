import Phaser from 'phaser';
import { audioSystem } from '@/game/systems/AudioSystem';
import { useGameStore } from '@/store/gameStore';
import type {
  AbilityVfxTier,
  Direction,
  EnemyDefinition,
  RuneElement,
  WeaponAnimStyle,
} from '@/types/game';

export interface ArcaneCombatEnemy {
  spawnKey: string;
  def: EnemyDefinition;
  sprite: Phaser.Physics.Arcade.Sprite;
  state: 'patrol' | 'chase' | 'telegraph' | 'lunge' | 'recover' | 'staggered';
  stateTimer: number;
  exposedTimer: number;
  chillTimer: number;
  dead: boolean;
}

export interface ArcaneTechniqueHost {
  scene: Phaser.Scene;
  getPlayer: () => Phaser.Physics.Arcade.Sprite;
  getEnemies: () => readonly ArcaneCombatEnemy[];
  isPositionWalkable: (x: number, y: number) => boolean;
  grantInvuln: (minMs: number) => void;
  applyHitStop: (minMs: number) => void;
  trimCooldowns: (trimMs: number) => void;
  onRuneProjectileStep?: (x: number, y: number, element: RuneElement) => void;
  damageEnemy: (
    enemy: ArcaneCombatEnemy,
    rawDamage: number,
    element: RuneElement,
    knockDx: number,
    knockDy: number,
    opts?: {
      isHeavy?: boolean;
      postureDamage?: number;
      unblockable?: boolean;
      fromRune?: boolean;
      animStyle?: WeaponAnimStyle;
    },
  ) => { killed: boolean; backstabKill: boolean };
  spawnDustBurst: (x: number, y: number, tint: number, count: number) => void;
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

interface ActiveRuneLance {
  sprite: Phaser.GameObjects.Image | Phaser.GameObjects.Graphics;
  isSheet: boolean;
  frameTimerMs: number;
  frameIdx: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  distLeft: number;
  tier: AbilityVfxTier;
  element: RuneElement;
  damage: number;
  hitEnemyIds: Set<string>;
}

interface ActiveAegisWard {
  charges: number;
  remainingMs: number;
  tier: AbilityVfxTier;
  gfx: Phaser.GameObjects.Graphics;
  sprite: Phaser.GameObjects.Image | null;
  animTimerMs: number;
  frameIdx: number;
}

function elementTint(element: RuneElement): { outer: number; inner: number; text: string } {
  if (element === 'fire') return { outer: 0xff8c36, inner: 0xffe485, text: '#ffb866' };
  if (element === 'frost') return { outer: 0x56ccf2, inner: 0xe6faff, text: '#8be8ff' };
  if (element === 'shadow') return { outer: 0x9b66f5, inner: 0xe6ccff, text: '#d1a8ff' };
  return { outer: 0x45b8d4, inner: 0xdffbff, text: '#7ce6ff' };
}

/**
 * Self-contained Arcane / Runesmith technique controller:
 * - tech_staff_focus (Focus Pulse passive cooldown trim + glint)
 * - tech_rune_lance (piercing elemental spear + T2/T3 chain spark + puzzle interaction)
 * - tech_aegis_ward (stepped pixel hex barrier absorbing 1/2 hits with knockback shatter)
 * - tech_resonance_burst (stepped pixel arcane nova with elemental resonance bonuses)
 */
export class ArcaneTechniqueController {
  private host: ArcaneTechniqueHost;
  private lances: ActiveRuneLance[] = [];
  private ward: ActiveAegisWard | null = null;
  private focusPulseCooldownMs = 0;

  constructor(host: ArcaneTechniqueHost) {
    this.host = host;
  }

  hasActiveWard(): boolean {
    return this.ward !== null && this.ward.charges > 0 && this.ward.remainingMs > 0;
  }

  /** Passive Focus Pulse: trims active Rune/technique cooldowns on every 2nd staff swing or Q Rune cast */
  triggerFocusPulse(): void {
    if (this.focusPulseCooldownMs > 0) return;
    const st = useGameStore.getState();
    if (!st.unlockedTechniques.includes('tech_staff_focus')) return;
    this.focusPulseCooldownMs = 650;
    this.host.trimCooldowns(500);
    const p = this.host.getPlayer();
    this.host.spawnDustBurst(p.x, p.y - 12, 0x63d7f2, 4);
  }

  /** Active Technique 1: Piercing elemental Rune Lance (+ T2/T3 chain spark + puzzle hooks) */
  executeRuneLance(tier: AbilityVfxTier, dx: number, dy: number): boolean {
    const st = useGameStore.getState();
    const stats = st.getCombatStats();
    const element: RuneElement = st.activeRune !== 'none' ? st.activeRune : stats.weaponRune;
    const colors = elementTint(element);
    const p = this.host.getPlayer();
    const sx = Math.round(p.x + dx * 12);
    const sy = Math.round(p.y - 10 + dy * 12);
    const angle = Math.atan2(dy, dx);
    const speed = tier >= 3 ? 270 : 240;
    const maxDist = tier >= 3 ? 190 : 162;

    const damage = Math.max(
      9,
      Math.round(stats.attack * 0.8 + stats.runePower * (1.35 + tier * 0.25)),
    );

    const hasSheet = this.host.scene.textures.exists('fx_rune_lance');
    let sprite: Phaser.GameObjects.Image | Phaser.GameObjects.Graphics;
    if (hasSheet) {
      const img = this.host.scene.add
        .image(sx, sy, 'fx_rune_lance', 0)
        .setDepth(1576)
        .setRotation(angle);
      if (element !== 'none') {
        img.setTint(colors.outer);
      }
      sprite = img;
    } else {
      const gfx = this.host.scene.add.graphics().setDepth(1576);
      gfx.fillStyle(colors.outer, 1);
      gfx.fillRect(-9, -2, 18, 4);
      gfx.fillStyle(colors.inner, 1);
      gfx.fillRect(-6, -1, 14, 2);
      gfx.setPosition(sx, sy).setRotation(angle);
      sprite = gfx;
    }

    audioSystem.playRune(element === 'none' ? 'frost' : element);
    this.host.spawnDustBurst(sx, sy, colors.inner, 6);

    this.lances.push({
      sprite,
      isSheet: hasSheet,
      frameTimerMs: 0,
      frameIdx: 0,
      x: sx,
      y: sy,
      vx: dx * speed,
      vy: dy * speed,
      distLeft: maxDist,
      tier,
      element,
      damage,
      hitEnemyIds: new Set(),
    });
    return true;
  }

  /** Active Technique 2: Stepped pixel hex Aegis Ward absorbing 1 hit (2 hits at T3) */
  executeAegisWard(tier: AbilityVfxTier): boolean {
    this.clearWard();
    const p = this.host.getPlayer();
    const charges = tier >= 3 ? 2 : 1;
    const durationMs = tier >= 3 ? 7500 : 6000;

    const gfx = this.host.scene.add.graphics().setDepth(1564);
    let sprite: Phaser.GameObjects.Image | null = null;
    if (this.host.scene.textures.exists('fx_aegis_ward')) {
      sprite = this.host.scene.add
        .image(Math.round(p.x), Math.round(p.y - 10), 'fx_aegis_ward', 0)
        .setDepth(1565)
        .setAlpha(0.84);
    }

    this.ward = {
      charges,
      remainingMs: durationMs,
      tier,
      gfx,
      sprite,
      animTimerMs: 0,
      frameIdx: 0,
    };

    audioSystem.playRune('frost');
    this.host.spawnPixelRingBurst(p.x, p.y - 10, 22, 0x45b8d4, 0xdffbff, 8);
    this.host.spawnFloatingText(
      p.x,
      p.y - 32,
      this.host.callout('combat.aegisWard', 'AEGIS!'),
      '#8be8ff',
    );
    return true;
  }

  /** Active Technique 3: Stepped pixel Resonance Burst (Pass C finale unlock) */
  executeResonanceBurst(tier: AbilityVfxTier): boolean {
    const st = useGameStore.getState();
    const stats = st.getCombatStats();
    const element: RuneElement = st.activeRune !== 'none' ? st.activeRune : stats.weaponRune;
    const colors = elementTint(element);
    const p = this.host.getPlayer();
    const radius = tier >= 3 ? 74 : 60;
    const baseDmg = Math.max(
      12,
      Math.round(stats.attack * 0.7 + stats.runePower * (1.8 + tier * 0.3)),
    );

    audioSystem.playRune(element === 'none' ? 'fire' : element);
    this.host.spawnPixelRingBurst(p.x, p.y - 8, radius, colors.outer, colors.inner, 16);
    this.host.scene.cameras.main.shake(115, 0.005);

    for (const e of this.host.getEnemies()) {
      if (e.dead) continue;
      const dist = Phaser.Math.Distance.Between(p.x, p.y, e.sprite.x, e.sprite.y);
      if (dist > radius) continue;
      const len = dist || 1;
      const kdx = (e.sprite.x - p.x) / len;
      const kdy = (e.sprite.y - p.y) / len;
      const bonus = e.chillTimer > 0 || e.exposedTimer > 0 ? 1.35 : 1.0;
      this.host.damageEnemy(e, Math.round(baseDmg * bonus), element, kdx, kdy, {
        isHeavy: true,
        postureDamage: 4,
        unblockable: true,
        fromRune: true,
      });
    }
    return true;
  }

  /** Hook called by ActionCombatSystem.damagePlayer(): returns true if Aegis Ward absorbed the hit */
  tryAbsorbPlayerHit(fromX: number, fromY: number): boolean {
    if (!this.ward || this.ward.charges <= 0 || this.ward.remainingMs <= 0) return false;
    const p = this.host.getPlayer();
    const tier = this.ward.tier;

    this.ward.charges -= 1;
    this.host.grantInvuln(520);
    this.host.applyHitStop(42);
    audioSystem.playRune('frost');
    this.host.spawnPixelRingBurst(p.x, p.y - 10, 38, 0x63d7f2, 0xffffff, 12);
    this.host.spawnFloatingText(
      p.x,
      p.y - 34,
      this.host.callout('combat.warded', 'WARDED!'),
      '#8be8ff',
    );

    // Knockback shatter wave pushes attackers off the caster
    for (const e of this.host.getEnemies()) {
      if (e.dead) continue;
      const dist = Phaser.Math.Distance.Between(p.x, p.y, e.sprite.x, e.sprite.y);
      if (dist <= 54) {
        const len = dist || 1;
        const kdx = (e.sprite.x - p.x) / len;
        const kdy = (e.sprite.y - p.y) / len;
        const stats = useGameStore.getState().getCombatStats();
        const shatterDmg = Math.max(4, Math.round(stats.runePower * 0.9));
        this.host.damageEnemy(e, shatterDmg, 'frost', kdx, kdy, {
          isHeavy: tier >= 2,
          postureDamage: tier >= 2 ? 3 : 2,
          unblockable: true,
          fromRune: true,
        });
      }
    }

    // Gentle step back from attacker
    const dx = p.x - fromX;
    const dy = p.y - fromY;
    const len = Math.hypot(dx, dy) || 1;
    p.setVelocity((dx / len) * 65, (dy / len) * 65);

    if (this.ward.charges <= 0) {
      this.clearWard();
    }
    return true;
  }

  update(delta: number): void {
    if (this.focusPulseCooldownMs > 0) {
      this.focusPulseCooldownMs = Math.max(0, this.focusPulseCooldownMs - delta);
    }

    this.updateLances(delta);
    this.updateWard(delta);
  }

  private updateLances(delta: number): void {
    const dt = delta / 1000;
    for (let i = this.lances.length - 1; i >= 0; i--) {
      const l = this.lances[i]!;
      const stepX = l.vx * dt;
      const stepY = l.vy * dt;
      l.x += stepX;
      l.y += stepY;
      l.distLeft -= Math.hypot(stepX, stepY);

      l.sprite.setPosition(Math.round(l.x), Math.round(l.y));
      if (l.isSheet) {
        l.frameTimerMs += delta;
        if (l.frameTimerMs >= 70) {
          l.frameTimerMs = 0;
          l.frameIdx = (l.frameIdx + 1) % 4;
          (l.sprite as Phaser.GameObjects.Image).setFrame(l.frameIdx);
        }
      }

      if (l.element !== 'none') {
        this.host.onRuneProjectileStep?.(l.x, l.y, l.element);
      }

      // Hit enemies (piercing lance!)
      for (const e of this.host.getEnemies()) {
        if (e.dead || l.hitEnemyIds.has(e.spawnKey)) continue;
        if (Phaser.Math.Distance.Between(l.x, l.y, e.sprite.x, e.sprite.y - 8) <= 18) {
          l.hitEnemyIds.add(e.spawnKey);
          const len = Math.hypot(l.vx, l.vy) || 1;
          this.host.damageEnemy(e, l.damage, l.element, l.vx / len, l.vy / len, {
            isHeavy: l.tier >= 2,
            postureDamage: l.tier >= 2 ? 3 : 2,
            unblockable: false,
            fromRune: true,
          });
          // T2+ chains an elemental spark to 1 nearby foe (2 at T3)
          if (l.tier >= 2) {
            this.chainSparkFrom(e, l.element, Math.max(5, Math.round(l.damage * 0.55)), l.tier >= 3 ? 2 : 1, l.hitEnemyIds);
          }
        }
      }

      if (l.distLeft <= 0 || !this.host.isPositionWalkable(l.x, l.y + 6)) {
        const colors = elementTint(l.element);
        this.host.spawnDustBurst(l.x, l.y, colors.inner, 5);
        l.sprite.destroy();
        this.lances.splice(i, 1);
      }
    }
  }

  private chainSparkFrom(
    origin: ArcaneCombatEnemy,
    element: RuneElement,
    chainDmg: number,
    maxChains: number,
    alreadyHit: Set<string>,
  ): void {
    const colors = elementTint(element);
    let chained = 0;
    for (const target of this.host.getEnemies()) {
      if (chained >= maxChains) break;
      if (target.dead || target.spawnKey === origin.spawnKey || alreadyHit.has(target.spawnKey)) {
        continue;
      }
      const dist = Phaser.Math.Distance.Between(
        origin.sprite.x,
        origin.sprite.y,
        target.sprite.x,
        target.sprite.y,
      );
      if (dist > 76) continue;
      alreadyHit.add(target.spawnKey);
      chained += 1;

      // Crisp 1px stepped spark line between origin and chained foe
      const line = this.host.scene.add.graphics().setDepth(1578);
      line.lineStyle(2, colors.outer, 0.9);
      line.lineBetween(
        Math.round(origin.sprite.x),
        Math.round(origin.sprite.y - 10),
        Math.round(target.sprite.x),
        Math.round(target.sprite.y - 10),
      );
      line.lineStyle(1, colors.inner, 1);
      line.lineBetween(
        Math.round(origin.sprite.x),
        Math.round(origin.sprite.y - 10),
        Math.round(target.sprite.x),
        Math.round(target.sprite.y - 10),
      );
      this.host.scene.time.delayedCall(120, () => line.destroy());

      const len = dist || 1;
      this.host.damageEnemy(
        target,
        chainDmg,
        element,
        (target.sprite.x - origin.sprite.x) / len,
        (target.sprite.y - origin.sprite.y) / len,
        { isHeavy: false, postureDamage: 1, unblockable: true, fromRune: true },
      );
    }
  }

  private updateWard(delta: number): void {
    if (!this.ward) return;
    this.ward.remainingMs -= delta;
    if (this.ward.remainingMs <= 0 || this.ward.charges <= 0) {
      this.clearWard();
      return;
    }

    const p = this.host.getPlayer();
    const cx = Math.round(p.x);
    const cy = Math.round(p.y - 10);

    // Draw crisp stepped pixel-aligned hex ward border (zero smooth vector glow)
    const g = this.ward.gfx;
    g.clear();
    const blinkLow = this.ward.remainingMs < 1300 && Math.floor(this.ward.remainingMs / 130) % 2 === 0;
    const alpha = blinkLow ? 0.32 : 0.78;
    const r = 13;
    g.lineStyle(1, 0x45b8d4, alpha);
    g.beginPath();
    for (let s = 0; s <= 6; s++) {
      const a = (Math.PI / 3) * s - Math.PI / 6;
      const vx = Math.round(cx + Math.cos(a) * r);
      const vy = Math.round(cy + Math.sin(a) * (r - 1));
      if (s === 0) g.moveTo(vx, vy);
      else g.lineTo(vx, vy);
    }
    g.strokePath();

    // Charge pips above the hex barrier (1 or 2 crisp 2x2 turquoise pixels)
    g.fillStyle(0xdffbff, alpha);
    for (let c = 0; c < this.ward.charges; c++) {
      const ox = this.ward.charges === 2 ? (c === 0 ? -3 : 2) : -1;
      g.fillRect(cx + ox, cy - r - 3, 2, 2);
    }

    if (this.ward.sprite) {
      this.ward.animTimerMs += delta;
      if (this.ward.animTimerMs >= 140) {
        this.ward.animTimerMs = 0;
        this.ward.frameIdx = (this.ward.frameIdx + 1) % 4;
        this.ward.sprite.setFrame(this.ward.frameIdx);
      }
      this.ward.sprite.setPosition(cx, cy).setAlpha(blinkLow ? 0.3 : 0.78);
    }
  }

  private clearWard(): void {
    if (!this.ward) return;
    this.ward.gfx.destroy();
    this.ward.sprite?.destroy();
    this.ward = null;
  }

  destroy(): void {
    for (const l of this.lances) {
      l.sprite.destroy();
    }
    this.lances = [];
    this.clearWard();
  }
}

export type ArcaneDirUnused = Direction;
