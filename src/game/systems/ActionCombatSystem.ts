import Phaser from 'phaser';
import { ENEMY_REGISTRY, ITEM_REGISTRY } from '@/data/registries';
import { ensureCharacterSheet } from '@/game/art/characterCompositor';
import { TILE_SIZE } from '@/game/art/tilesetBuilder';
import { ensureSmearArcTexture, PlayerWeaponRig } from '@/game/art/weaponRenderer';
import { gameEvents } from '@/game/events';
import type { CombatAudioKind } from '@/game/systems/AudioSystem';
import { translate } from '@/i18n';
import { useGameStore } from '@/store/gameStore';
import { getTechniqueById } from '@/systems/abilities';
import type {
  AbilityVfxTier,
  Direction,
  EnemyDefinition,
  MapEnemySpawn,
  RuneElement,
  WeaponAnimStyle,
} from '@/types/game';

type EnemyAiState = 'patrol' | 'chase' | 'telegraph' | 'lunge' | 'recover' | 'staggered';

interface ActiveEnemy {
  spawnKey: string;
  def: EnemyDefinition;
  sprite: Phaser.Physics.Arcade.Sprite;
  sheetKey: string;
  homeX: number;
  homeY: number;
  patrolRadius: number;
  hp: number;
  maxHp: number;
  posture: number;
  maxPosture: number;
  hasGuard: boolean;
  facing: Direction;
  state: EnemyAiState;
  stateTimer: number;
  telegraphMaxMs: number;
  lungeVx: number;
  lungeVy: number;
  lungeDx: number;
  lungeDy: number;
  lungeDealtDamage: boolean;
  knockVx: number;
  knockVy: number;
  knockTimer: number;
  burnTicks: number;
  burnTimer: number;
  chillTimer: number;
  exposedTimer: number; // opened by Shadow disrupt for backstab crits
  hpBg: Phaser.GameObjects.Rectangle;
  hpFill: Phaser.GameObjects.Rectangle;
  guardIcon: Phaser.GameObjects.Text;
  posturePips: Phaser.GameObjects.Rectangle[];
  telegraphIcon: Phaser.GameObjects.Text;
  telegraphZone: Phaser.GameObjects.Graphics;
  dead: boolean;
}

interface ActiveProjectile {
  sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  lifeMs: number;
  damage: number;
  postureDamage: number;
  element: RuneElement;
  fromRune: boolean;
  tier: AbilityVfxTier;
  piercing: boolean;
  hitEnemyIds: Set<string>;
}

interface ShadowEchoInstance {
  sprite: Phaser.GameObjects.Image;
  halo: Phaser.GameObjects.Image;
  x: number;
  y: number;
  remainingMs: number;
  pulseTimer: number;
}

interface PendingAttack {
  phase: 'windup' | 'active' | 'follow';
  timerMs: number;
  activeMs: number;
  followMs: number;
  animStyle: WeaponAnimStyle;
  comboVariant: 0 | 1 | 2;
  dx: number;
  dy: number;
  dir: Direction;
  isRiposte: boolean;
  executedHit: boolean;
}

export interface ActionCombatCallbacks {
  onRuneProjectileStep?: (
    element: Exclude<RuneElement, 'none'>,
    x: number,
    y: number,
  ) => boolean;
  onAudioEvent?: (
    kind: CombatAudioKind,
    opts?: {
      element?: Exclude<RuneElement, 'none'>;
      animStyle?: WeaponAnimStyle;
      comboVariant?: 0 | 1 | 2;
    },
  ) => void;
}

export interface TechniqueExecutionContext {
  scene: Phaser.Scene;
  player: Phaser.Physics.Arcade.Sprite;
  tier: AbilityVfxTier;
  dx: number;
  dy: number;
  dir: Direction;
  aimWorldX?: number;
  aimWorldY?: number;
}

export type TechniqueHandler = (ctx: TechniqueExecutionContext) => boolean;

const techniqueHandlers = new Map<string, TechniqueHandler>();

/**
 * Registers a runtime execution handler for a specific active technique ID.
 * Pass B packs (Shadow Cellar, Arcane, Warrior, Ranger) plug their move VFX/logic in here
 * without coupling core ActionCombatSystem to scenario packs.
 */
export function registerTechniqueHandler(techniqueId: string, handler: TechniqueHandler): void {
  techniqueHandlers.set(techniqueId, handler);
}

function vecToCardinalDir(dx: number, dy: number): Direction {
  if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 'left' : 'right';
  return dy < 0 ? 'up' : 'down';
}

/**
 * Minish Cap × Hyper Light Drifter real-time action combat with:
 * - Decoupled pixel-snapped weapon rig & per-animStyle pixel smear arcs
 * - Multi-phase windup -> active -> follow-through swings + hero body lunge
 * - Enemy duel archetypes (flanker / shielded / charger), ground danger telegraphs & posture breaks
 * - Perfect Dodge i-frame counter (Riposte), Fire guard-crack, Frost Shatter & Shadow flank-step
 * - Future-proof Ability VFX Tier (1 | 2 | 3) hooks
 */
export class ActionCombatSystem {
  private scene: Phaser.Scene;
  private player!: Phaser.Physics.Arcade.Sprite;
  private getFacing!: () => Direction;
  private setFacing?: (dir: Direction) => void;
  private callbacks: ActionCombatCallbacks;
  private weaponRig: PlayerWeaponRig | null = null;
  private enemies: ActiveEnemy[] = [];
  private projectiles: ActiveProjectile[] = [];
  private shadowEcho: ShadowEchoInstance | null = null;
  private staticColliders!: Phaser.Physics.Arcade.StaticGroup;

  private pendingAttack: PendingAttack | null = null;
  private attackCooldownMs = 0;
  private comboStep = 0;
  private comboResetMs = 0;
  private lungeVx = 0;
  private lungeVy = 0;
  private lungeActiveMs = 0;

  private runeCooldownMs = 0;
  private rollCooldownMs = 0;
  private rollActiveMs = 0;
  private rollVx = 0;
  private rollVy = 0;
  private rollGhostTick = 0;
  private riposteReadyMs = 0;

  private playerInvulnMs = 0;
  private hitStopMs = 0;
  private isSafeZone = false;
  private recoveringFromDefeat = false;

  private techniqueCooldownsMs = new Map<string, number>();
  private cooldownHudSyncAccumMs = 0;

  constructor(scene: Phaser.Scene, callbacks: ActionCombatCallbacks = {}) {
    this.scene = scene;
    this.callbacks = callbacks;
  }

  bindPlayer(
    player: Phaser.Physics.Arcade.Sprite,
    getFacing: () => Direction,
    staticColliders: Phaser.Physics.Arcade.StaticGroup,
    isSafeZone: boolean,
    setFacing?: (dir: Direction) => void,
  ): void {
    this.player = player;
    this.getFacing = getFacing;
    this.setFacing = setFacing;
    this.staticColliders = staticColliders;
    this.isSafeZone = isSafeZone;
    this.weaponRig?.destroy();
    this.weaponRig = new PlayerWeaponRig(this.scene, isSafeZone);
  }

  private callout(key: string, fallback: string): string {
    const st = useGameStore.getState();
    return translate(key, st.locale, st.bodyFrame, undefined, fallback);
  }

  spawnEnemies(spawns: MapEnemySpawn[] | undefined, mapId: string): void {
    if (!spawns?.length) return;
    const defeated = useGameStore.getState().defeatedSpawns;

    for (const sp of spawns) {
      const spawnKey = `${mapId}:${sp.spawnId}`;
      if (defeated[spawnKey]) continue;
      const def = ENEMY_REGISTRY[sp.enemyId];
      if (!def) continue;

      const sheetKey = ensureCharacterSheet(this.scene, def.appearance, {
        sheathed: false,
        assetId: def.id,
      });
      const x = sp.tileX * TILE_SIZE + 8;
      const y = sp.tileY * TILE_SIZE + 8;
      const sprite = this.scene.physics.add.sprite(x, y, sheetKey, 0);
      sprite.setOrigin(0.5, 0.85);
      sprite.setCollideWorldBounds(true);
      sprite.body?.setSize(12, 8);
      sprite.body?.setOffset(10, 29);
      if (def.isBoss) {
        sprite.setScale(1.25);
      }
      sprite.play(`${sheetKey}_idle_down`);
      this.scene.physics.add.collider(sprite, this.staticColliders);

      const barW = def.isBoss ? 28 : 20;
      const hpBg = this.scene.add
        .rectangle(x, y - 36, barW + 2, 4, 0x1a1110, 0.9)
        .setDepth(1640)
        .setVisible(false);
      const hpFill = this.scene.add
        .rectangle(x - barW / 2, y - 36, barW, 2, 0xd94848, 1)
        .setOrigin(0, 0.5)
        .setDepth(1641)
        .setVisible(false);

      const maxPosture = def.maxPosture ?? (def.hasFrontalGuard ? 3 : 2);
      const hasGuard = Boolean(def.hasFrontalGuard);
      const guardIcon = this.scene.add
        .text(x - barW / 2 - 5, y - 32, '🛡', {
          fontFamily: 'Silkscreen, monospace',
          fontSize: '7px',
          color: '#e8c468',
        })
        .setOrigin(0.5)
        .setDepth(1642)
        .setVisible(hasGuard);

      const posturePips: Phaser.GameObjects.Rectangle[] = [];
      for (let i = 0; i < maxPosture; i++) {
        const pip = this.scene.add
          .rectangle(x, y - 31, 4, 2, 0xf2c95c, 1)
          .setDepth(1641)
          .setVisible(hasGuard);
        posturePips.push(pip);
      }

      const telegraphIcon = this.scene.add
        .text(x, y - 43, '!', {
          fontFamily: 'Silkscreen, monospace',
          fontSize: '10px',
          color: '#ff6e59',
          stroke: '#1e1010',
          strokeThickness: 2,
        })
        .setOrigin(0.5)
        .setDepth(1690)
        .setVisible(false);

      const telegraphZone = this.scene.add.graphics().setDepth(5).setVisible(false);

      this.enemies.push({
        spawnKey,
        def,
        sprite,
        sheetKey,
        homeX: x,
        homeY: y,
        patrolRadius: sp.patrolRadius ?? 38,
        hp: def.maxHp,
        maxHp: def.maxHp,
        posture: maxPosture,
        maxPosture,
        hasGuard,
        facing: 'down',
        state: 'patrol',
        stateTimer: 800 + Math.random() * 1200,
        telegraphMaxMs: 560,
        lungeVx: 0,
        lungeVy: 0,
        lungeDx: 0,
        lungeDy: 1,
        lungeDealtDamage: false,
        knockVx: 0,
        knockVy: 0,
        knockTimer: 0,
        burnTicks: 0,
        burnTimer: 0,
        chillTimer: 0,
        exposedTimer: 0,
        hpBg,
        hpFill,
        guardIcon,
        posturePips,
        telegraphIcon,
        telegraphZone,
        dead: false,
      });
    }
  }

  /** Returns active dodge-roll OR micro attack step-lunge velocity override for WorldScene */
  getRollVelocity(): { vx: number; vy: number } | null {
    if (this.rollActiveMs > 0) {
      return { vx: this.rollVx, vy: this.rollVy };
    }
    if (this.lungeActiveMs > 0) {
      return { vx: this.lungeVx, vy: this.lungeVy };
    }
    return null;
  }

  getShadowEchoPosition(): { x: number; y: number } | null {
    if (!this.shadowEcho || this.shadowEcho.remainingMs <= 0) return null;
    return { x: this.shadowEcho.x, y: this.shadowEcho.y };
  }

  isRolling(): boolean {
    return this.rollActiveMs > 0;
  }

  /** Trigger a snappy Space dodge-roll with i-frames + Perfect Dodge Riposte detection! */
  tryDodgeRoll(moveDx: number, moveDy: number): boolean {
    if (this.rollCooldownMs > 0 || this.rollActiveMs > 0 || this.recoveringFromDefeat) {
      return false;
    }
    // Cancel attack windup & crouch cleanly into dodge-roll for crisp action responsiveness
    this.pendingAttack = null;
    this.lungeActiveMs = 0;
    const st = useGameStore.getState();
    if (st.isCrouching) {
      st.setCrouching(false);
    }

    let dx = moveDx;
    let dy = moveDy;
    if (dx === 0 && dy === 0) {
      const f = this.getFacing();
      if (f === 'left') dx = -1;
      else if (f === 'right') dx = 1;
      else if (f === 'up') dy = -1;
      else dy = 1;
    }
    const len = Math.hypot(dx, dy) || 1;
    const rollSpeed = 186;
    this.rollVx = (dx / len) * rollSpeed;
    this.rollVy = (dy / len) * rollSpeed;
    this.rollActiveMs = 205;
    this.rollCooldownMs = 440;
    this.playerInvulnMs = Math.max(this.playerInvulnMs, 285);
    this.rollGhostTick = 0;

    // Check Perfect Dodge window: rolling through an imminent enemy telegraph or active lunge!
    const dodgedIncoming = this.enemies.some((e) => {
      if (e.dead) return false;
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, e.sprite.x, e.sprite.y);
      if (dist > 74) return false;
      return (e.state === 'telegraph' && e.stateTimer <= 340) || e.state === 'lunge';
    });

    this.callbacks.onAudioEvent?.('dodge');
    if (dodgedIncoming) {
      this.riposteReadyMs = 2400;
      this.rollCooldownMs = 260; // snappy stamina/cooldown reward
      this.hitStopMs = 65; // crisp slow-hit dramatic beat!
      this.callbacks.onAudioEvent?.('perfect_dodge');
      this.spawnDustBurst(this.player.x, this.player.y - 6, 0xffe478, 9);
      this.spawnFloatingText(
        this.player.x,
        this.player.y - 34,
        this.callout('combat.perfect', 'PERFECT!'),
        '#ffe875',
      );
      // Crisp stepped golden afterimage at dodge origin
      const ghost = this.scene.add
        .image(this.player.x, this.player.y, this.player.texture.key, this.player.frame.name)
        .setOrigin(0.5, 0.85)
        .setAlpha(0.75)
        .setTint(0xffe478)
        .setDepth(this.player.y - 1);
      this.scene.tweens.add({
        targets: ghost,
        alpha: 0,
        duration: 280,
        onComplete: () => ghost.destroy(),
      });
    } else {
      this.spawnDustBurst(this.player.x, this.player.y - 2, 0xe8d9be, 5);
    }
    return true;
  }

  /** Begin a multi-phase animated weapon attack (windup -> active smear -> follow-through) */
  tryPrimaryAttack(aimWorldX?: number, aimWorldY?: number): boolean {
    if (
      this.isSafeZone ||
      this.attackCooldownMs > 0 ||
      this.pendingAttack ||
      this.rollActiveMs > 0 ||
      this.recoveringFromDefeat
    ) {
      return false;
    }

    const st = useGameStore.getState();
    if (st.isCrouching) {
      st.setCrouching(false);
    }
    const stats = st.getCombatStats();
    const { dx, dy } = this.computeAimVector(aimWorldX, aimWorldY);
    const dir = vecToCardinalDir(dx, dy);
    this.setFacing?.(dir);

    const isRiposte = this.riposteReadyMs > 0;
    if (isRiposte) {
      this.riposteReadyMs = 0;
    }

    const style = stats.animStyle;
    const comboVariant = (
      isRiposte
        ? 2
        : style === 'longsword'
          ? (this.comboStep % 3)
          : (this.comboStep % 2)
    ) as 0 | 1 | 2;

    this.comboStep = (this.comboStep + 1) % 3;
    this.comboResetMs = 880;

    // Distinct per-animStyle timing cadence (windup / active / follow-through)
    let windupMs = 50;
    let activeMs = 100;
    let followMs = 80;
    if (style === 'daggers_dual') {
      windupMs = 34;
      activeMs = 85;
      followMs = 60;
    } else if (style === 'greatsword') {
      windupMs = 112;
      activeMs = 128;
      followMs = 115;
    } else if (style === 'bow') {
      windupMs = 95;
      activeMs = 80;
      followMs = 85;
    } else if (style === 'staff') {
      windupMs = 58;
      activeMs = 95;
      followMs = 75;
    }
    if (isRiposte) {
      windupMs = 28;
    }

    this.attackCooldownMs = windupMs + activeMs + Math.round(followMs * 0.7);
    this.pendingAttack = {
      phase: 'windup',
      timerMs: windupMs,
      activeMs,
      followMs,
      animStyle: style,
      comboVariant,
      dx,
      dy,
      dir,
      isRiposte,
      executedHit: false,
    };

    this.weaponRig?.setSwingPhase('windup', windupMs, style, dir, comboVariant);
    if (style === 'bow') {
      this.callbacks.onAudioEvent?.('windup_bow');
    }
    return true;
  }

  private executeAttackActivePhase(atk: PendingAttack): void {
    const st = useGameStore.getState();
    const stats = st.getCombatStats();
    const tier = st.abilityVfxTier;

    this.weaponRig?.setSwingPhase('active', atk.activeMs, atk.animStyle, atk.dir, atk.comboVariant);

    // Hero body micro step-lunge so every swing carries tactile forward momentum!
    if (atk.animStyle !== 'bow') {
      const lungeSpeed = atk.isRiposte
        ? 155
        : atk.animStyle === 'daggers_dual'
          ? 112
          : atk.animStyle === 'longsword' && atk.comboVariant === 2
            ? 122
            : atk.animStyle === 'greatsword'
              ? 86
              : 62;
      this.lungeVx = atk.dx * lungeSpeed;
      this.lungeVy = atk.dy * lungeSpeed;
      this.lungeActiveMs = atk.isRiposte ? 115 : 80;
    }

    // Spawn custom per-animStyle pixel-snapped smear arc!
    const smearTex = ensureSmearArcTexture(
      this.scene,
      atk.animStyle,
      atk.comboVariant,
      stats.weaponRune,
      tier,
      atk.dir,
      atk.isRiposte,
    );
    const sx = Math.round(this.player.x + atk.dx * (atk.animStyle === 'greatsword' ? 16 : 13));
    const sy = Math.round(this.player.y - 10 + atk.dy * (atk.animStyle === 'greatsword' ? 14 : 12));
    const smear = this.scene.add
      .image(sx, sy, smearTex)
      .setDepth(atk.dir === 'up' ? this.player.y - 2 : this.player.y + 4)
      .setAlpha(0.96);

    this.scene.tweens.add({
      targets: smear,
      alpha: 0,
      duration: Math.max(120, atk.activeMs + 45),
      ease: 'Stepped',
      easeParams: [3],
      onComplete: () => smear.destroy(),
    });

    if (atk.isRiposte) {
      this.spawnFloatingText(
        this.player.x,
        this.player.y - 34,
        this.callout('combat.riposte', 'RIPOSTE!'),
        '#ffe875',
      );
    }

    // Ranged Bow / Staff release
    if (atk.animStyle === 'bow' || atk.animStyle === 'staff') {
      this.callbacks.onAudioEvent?.('shoot', {
        animStyle: atk.animStyle,
        comboVariant: atk.comboVariant,
      });
      const isStaff = atk.animStyle === 'staff';
      const tex = isStaff ? 'fx_projectile_arcane' : 'fx_projectile_arrow';
      const spreadAngles = tier === 3 ? [-0.22, 0, 0.22] : tier === 2 ? [-0.1, 0.1] : [0];
      const baseAngle = Math.atan2(atk.dy, atk.dx);

      for (const offset of spreadAngles) {
        const a = baseAngle + offset;
        const vx = Math.cos(a) * (isStaff ? 205 : 235);
        const vy = Math.sin(a) * (isStaff ? 205 : 235);
        const proj = this.scene.add
          .image(Math.round(this.player.x + Math.cos(a) * 10), Math.round(this.player.y - 10 + Math.sin(a) * 10), tex)
          .setDepth(atk.dir === 'up' ? this.player.y - 2 : this.player.y + 6)
          .setRotation(a);
        this.projectiles.push({
          sprite: proj,
          vx,
          vy,
          lifeMs: 680,
          damage: Math.round(stats.attack * (atk.isRiposte ? 1.7 : isStaff ? 1.05 : 1.0)),
          postureDamage: atk.isRiposte ? 3 : 1,
          element: stats.weaponRune,
          fromRune: false,
          tier,
          piercing: tier >= 2 || atk.isRiposte,
          hitEnemyIds: new Set(),
        });
      }
      return;
    }

    // Melee hit detection (longsword / daggers_dual / greatsword)
    this.callbacks.onAudioEvent?.('slash', {
      animStyle: atk.animStyle,
      comboVariant: atk.comboVariant,
    });
    const isHeavy =
      atk.isRiposte ||
      atk.animStyle === 'greatsword' ||
      (atk.animStyle === 'longsword' && atk.comboVariant === 2);

    const baseMult = atk.isRiposte
      ? 1.85
      : atk.animStyle === 'greatsword'
        ? 1.38
        : atk.animStyle === 'daggers_dual'
          ? 0.96
          : atk.comboVariant === 2
            ? 1.35
            : 1.0;

    const baseDmg = Math.round(stats.attack * baseMult);
    const reach =
      (atk.animStyle === 'greatsword' ? 42 : atk.comboVariant === 2 || atk.isRiposte ? 38 : 32) +
      (tier - 1) * 4;
    const posturePower = atk.isRiposte ? 4 : atk.animStyle === 'greatsword' ? 2 : isHeavy ? 2 : 1;

    if (atk.animStyle === 'greatsword') {
      // Ground shockwave dust on heavy cleave!
      this.spawnDustBurst(sx, sy + 6, 0xd9cbb2, 6 + tier * 2);
    }

    let landedHeavy = false;
    for (const enemy of this.enemies) {
      if (enemy.dead) continue;
      const ex = enemy.sprite.x - this.player.x;
      const ey = enemy.sprite.y - this.player.y;
      const dist = Math.hypot(ex, ey);
      if (dist > reach) continue;
      const dot = dist > 1 ? (ex * atk.dx + ey * atk.dy) / dist : 1;
      const coneMin = atk.animStyle === 'greatsword' ? -0.35 : -0.15;
      if (dot < coneMin && dist > 14) continue;

      this.damageEnemy(enemy, baseDmg, stats.weaponRune, atk.dx, atk.dy, {
        isHeavy,
        isRiposte: atk.isRiposte,
        postureDamage: posturePower,
        unblockable: atk.isRiposte,
      });
      if (isHeavy) landedHeavy = true;
    }

    if (landedHeavy) {
      this.hitStopMs = Math.max(this.hitStopMs, atk.animStyle === 'greatsword' || atk.isRiposte ? 55 : 42);
      this.scene.cameras.main.shake(95, atk.animStyle === 'greatsword' ? 0.0055 : 0.004);
    }
  }

  /** Direct Zelda-style Elemental Rune cast (`Q` / Right-Click) with Tier 1 / 2 / 3 VFX hooks! */
  tryCastRune(aimWorldX?: number, aimWorldY?: number): boolean {
    if (this.runeCooldownMs > 0 || this.recoveringFromDefeat) return false;
    const st = useGameStore.getState();
    const element = st.activeRune;
    if (element === 'none') {
      st.pushToast('No elemental rune attuned yet', 'clue');
      return false;
    }
    if (st.isCrouching) {
      st.setCrouching(false);
    }

    const tier = st.abilityVfxTier;
    this.runeCooldownMs = element === 'shadow' ? 620 : 420;
    const { dx, dy } = this.computeAimVector(aimWorldX, aimWorldY);
    const dir = vecToCardinalDir(dx, dy);
    this.setFacing?.(dir);

    const stats = st.getCombatStats();
    this.callbacks.onAudioEvent?.('rune', { element });

    gameEvents.emit('action:runeCast', {
      element,
      x: this.player.x,
      y: this.player.y - 8,
      dx,
      dy,
    });

    if (element === 'shadow') {
      this.castShadowRune(dx, dy, tier, stats.attack);
      return true;
    }

    if (element === 'fire') {
      this.castFireRune(dx, dy, dir, tier, stats.attack);
      return true;
    }

    this.castFrostRune(dx, dy, tier, stats.attack);
    return true;
  }

  /** Trigger equipped active technique slot `0 | 1 | 2` (`[1]` / `[2]` / `[3]` or HUD pip click) */
  tryTriggerTechniqueSlot(
    slotIndex: 0 | 1 | 2,
    aimWorldX?: number,
    aimWorldY?: number,
  ): boolean {
    if (this.recoveringFromDefeat) return false;
    const st = useGameStore.getState();
    const techId = st.equippedTechniques[slotIndex];
    if (!techId || !st.unlockedTechniques.includes(techId)) return false;

    const def = getTechniqueById(techId);
    if (def && def.kind !== 'active') return false;
    if (this.isSafeZone && !def?.allowInStealth) return false;

    const remaining = this.techniqueCooldownsMs.get(techId) ?? 0;
    if (remaining > 0) {
      const label = def ? this.callout(def.nameKey, def.id) : techId;
      st.pushToast(
        translate('toast.techniqueCooldown', st.locale, st.bodyFrame, { name: label }),
        'clue',
      );
      return false;
    }

    if (!def?.allowInStealth && st.isCrouching) {
      st.setCrouching(false);
    }

    const { dx, dy } = this.computeAimVector(aimWorldX, aimWorldY);
    const dir = vecToCardinalDir(dx, dy);
    this.setFacing?.(dir);
    const tier = st.getEffectiveTechniqueTier(techId);

    const handler = techniqueHandlers.get(techId);
    if (handler) {
      const ok = handler({
        scene: this.scene,
        player: this.player,
        tier,
        dx,
        dy,
        dir,
        aimWorldX,
        aimWorldY,
      });
      if (!ok) return false;
    } else {
      // Minimal default stepped-pixel cue when testing spine hooks before Pass B handlers are registered
      this.spawnDustBurst(this.player.x, this.player.y - 8, 0xb28cff, 6);
      this.callbacks.onAudioEvent?.('rune', { element: 'shadow' });
    }

    const cdMs = def?.cooldownMs ?? 6000;
    if (cdMs > 0) {
      this.techniqueCooldownsMs.set(techId, cdMs);
      this.syncCooldownsToStore();
    }

    gameEvents.emit('ability:techniqueExecuted', {
      techniqueId: techId,
      tier,
      x: this.player.x,
      y: this.player.y - 8,
      dx,
      dy,
    });
    return true;
  }

  clearTechniqueCooldowns(): void {
    if (this.techniqueCooldownsMs.size === 0) return;
    this.techniqueCooldownsMs.clear();
    this.syncCooldownsToStore();
  }

  private syncCooldownsToStore(): void {
    const out: Record<string, number> = {};
    for (const [id, ms] of this.techniqueCooldownsMs.entries()) {
      if (ms > 0) out[id] = Math.ceil(ms);
    }
    useGameStore.getState().setTechniqueCooldowns(out);
  }

  private castFireRune(
    dx: number,
    dy: number,
    dir: Direction,
    tier: AbilityVfxTier,
    attack: number,
  ): void {
    const baseAngle = Math.atan2(dy, dx);
    // Tier 1: single bolt; Tier 2: 3-ember fan; Tier 3: 3-ember fan + Fire Crescent Wave + Ember Ring!
    const angles = tier === 1 ? [0] : [-0.26, 0, 0.26];
    for (const off of angles) {
      const a = baseAngle + off;
      const proj = this.scene.add
        .image(
          Math.round(this.player.x + Math.cos(a) * 10),
          Math.round(this.player.y - 10 + Math.sin(a) * 10),
          'fx_rune_fire',
        )
        .setDepth(1570)
        .setRotation(a);
      this.projectiles.push({
        sprite: proj,
        vx: Math.cos(a) * 188,
        vy: Math.sin(a) * 188,
        lifeMs: 820,
        damage: Math.max(8, Math.round(attack * (0.85 + tier * 0.12))),
        postureDamage: tier >= 2 ? 4 : 2, // Fire cracks/shatters wooden guards!
        element: 'fire',
        fromRune: true,
        tier,
        piercing: tier === 3,
        hitEnemyIds: new Set(),
      });
    }

    if (tier >= 2) {
      const waveTex = ensureSmearArcTexture(this.scene, 'greatsword', 0, 'fire', tier, dir, false);
      const wave = this.scene.add
        .image(Math.round(this.player.x + dx * 16), Math.round(this.player.y - 10 + dy * 14), waveTex)
        .setDepth(1568);
      this.scene.tweens.add({
        targets: wave,
        x: Math.round(wave.x + dx * 22),
        y: Math.round(wave.y + dy * 22),
        alpha: 0,
        duration: 240,
        onComplete: () => wave.destroy(),
      });
    }

    if (tier === 3) {
      // Signature Tier 3 stepped-pixel Ember Ring bursting around the hero!
      this.spawnPixelRingBurst(this.player.x, this.player.y - 6, 46, 0xff9436, 0xffe27a, 14);
      this.scene.cameras.main.shake(110, 0.005);
      for (const e of this.enemies) {
        if (e.dead) continue;
        if (Phaser.Math.Distance.Between(this.player.x, this.player.y, e.sprite.x, e.sprite.y) <= 54) {
          this.damageEnemy(e, Math.round(attack * 0.9), 'fire', dx, dy, {
            isHeavy: true,
            postureDamage: 4,
            unblockable: true,
          });
        }
      }
    }
  }

  private castFrostRune(dx: number, dy: number, tier: AbilityVfxTier, attack: number): void {
    const baseAngle = Math.atan2(dy, dx);
    // Tier 1: single cyan lance; Tier 2: triple shard fan; Tier 3: triple lance + Frost Nova Crystal Burst!
    const angles = tier === 1 ? [0] : [-0.28, 0, 0.28];
    for (const off of angles) {
      const a = baseAngle + off;
      const proj = this.scene.add
        .image(
          Math.round(this.player.x + Math.cos(a) * 10),
          Math.round(this.player.y - 10 + Math.sin(a) * 10),
          'fx_rune_frost',
        )
        .setDepth(1570)
        .setRotation(a);
      this.projectiles.push({
        sprite: proj,
        vx: Math.cos(a) * 204,
        vy: Math.sin(a) * 204,
        lifeMs: 820,
        damage: Math.max(8, Math.round(attack * (0.8 + tier * 0.1))),
        postureDamage: tier >= 2 ? 2 : 1,
        element: 'frost',
        fromRune: true,
        tier,
        piercing: tier === 3,
        hitEnemyIds: new Set(),
      });
    }

    if (tier === 3) {
      // Signature Tier 3 stepped-pixel Frost Nova crystal burst chilling everything around hero!
      this.spawnPixelRingBurst(this.player.x, this.player.y - 6, 52, 0x6fd6ff, 0xffffff, 16);
      this.scene.cameras.main.shake(100, 0.0045);
      for (const e of this.enemies) {
        if (e.dead) continue;
        if (Phaser.Math.Distance.Between(this.player.x, this.player.y, e.sprite.x, e.sprite.y) <= 58) {
          this.damageEnemy(e, Math.round(attack * 0.8), 'frost', dx, dy, {
            isHeavy: false,
            postureDamage: 2,
            unblockable: true,
          });
        }
      }
    }
  }

  private castShadowRune(dx: number, dy: number, tier: AbilityVfxTier, attack: number): void {
    // Always leave a weighted Shadow Echo at origin so Vault I pressure plates ALWAYS work cleanly!
    this.spawnShadowEcho(this.player.x, this.player.y);

    // Tactical Combat Synergy: quick shadow-step / disrupt opening guarded foes to backstab crits!
    let target: ActiveEnemy | null = null;
    let bestDist = 104;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, e.sprite.x, e.sprite.y);
      if (d < bestDist) {
        bestDist = d;
        target = e;
      }
    }

    if (!target) {
      // Quick dark step forward even outside combat
      if (!this.isSafeZone) {
        this.spawnAfterimage(this.player.x, this.player.y, 0x9b5de5);
      }
      return;
    }

    // Leave 1–2 dark stepped pixel afterimages and expose/disrupt enemy guard!
    this.spawnAfterimage(this.player.x, this.player.y, 0x9b5de5);
    const toTargetX = target.sprite.x - this.player.x;
    const toTargetY = target.sprite.y - this.player.y;
    const len = Math.hypot(toTargetX, toTargetY) || 1;
    const nx = toTargetX / len;
    const ny = toTargetY / len;

    // Brief i-frames + snappy shadow-step dash toward flank
    this.playerInvulnMs = Math.max(this.playerInvulnMs, 240);
    this.lungeVx = nx * (tier >= 2 ? 210 : 165);
    this.lungeVy = ny * (tier >= 2 ? 210 : 165);
    this.lungeActiveMs = 110;

    if (tier >= 2) {
      this.spawnAfterimage(
        Math.round(this.player.x + nx * 12),
        Math.round(this.player.y + ny * 12),
        0xc78cff,
      );
    }

    target.exposedTimer = 2600 + tier * 500;
    this.damageEnemy(target, Math.round(attack * (0.65 + tier * 0.2)), 'shadow', nx, ny, {
      isHeavy: tier >= 2,
      postureDamage: tier >= 2 ? 3 : 2,
      unblockable: true,
    });

    if (tier === 3) {
      // Signature Tier 3 Shadow Cross-Blade Blink Phantom!
      const crossTex = ensureSmearArcTexture(
        this.scene,
        'daggers_dual',
        0,
        'shadow',
        3,
        vecToCardinalDir(dx, dy),
        false,
      );
      const cross = this.scene.add
        .image(Math.round(target.sprite.x), Math.round(target.sprite.y - 10), crossTex)
        .setDepth(1610);
      this.scene.tweens.add({
        targets: cross,
        alpha: 0,
        duration: 240,
        onComplete: () => cross.destroy(),
      });
      this.spawnPixelRingBurst(target.sprite.x, target.sprite.y - 8, 34, 0xa864f5, 0xf2dbff, 12);
    }
  }

  private spawnAfterimage(x: number, y: number, tint: number): void {
    const ghost = this.scene.add
      .image(Math.round(x), Math.round(y), this.player.texture.key, this.player.frame.name)
      .setOrigin(0.5, 0.85)
      .setAlpha(0.62)
      .setTint(tint)
      .setDepth(y - 1);
    this.scene.tweens.add({
      targets: ghost,
      alpha: 0,
      duration: 240,
      onComplete: () => ghost.destroy(),
    });
  }

  private spawnPixelRingBurst(
    cx: number,
    cy: number,
    radius: number,
    outerTint: number,
    innerTint: number,
    count: number,
  ): void {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count;
      const dot = this.scene.add
        .image(Math.round(cx), Math.round(cy), 'fx_pixel')
        .setScale(i % 2 === 0 ? 2 : 1.5)
        .setTint(i % 2 === 0 ? outerTint : innerTint)
        .setDepth(1620);
      this.scene.tweens.add({
        targets: dot,
        x: Math.round(cx + Math.cos(a) * radius),
        y: Math.round(cy + Math.sin(a) * radius),
        alpha: 0,
        duration: 260,
        ease: 'Quad.easeOut',
        onComplete: () => dot.destroy(),
      });
    }
  }

  private spawnShadowEcho(x: number, y: number): void {
    if (this.shadowEcho) {
      this.shadowEcho.sprite.destroy();
      this.shadowEcho.halo.destroy();
    }
    const halo = this.scene.add
      .image(Math.round(x), Math.round(y - 6), 'fx_halo_sm')
      .setTint(0xa864f5)
      .setAlpha(0.75)
      .setDepth(y - 2);
    const sprite = this.scene.add
      .image(Math.round(x), Math.round(y), 'fx_shadow_echo')
      .setOrigin(0.5, 0.85)
      .setAlpha(0.88)
      .setDepth(y);

    const durationMs = 14500;
    this.shadowEcho = {
      sprite,
      halo,
      x,
      y,
      remainingMs: durationMs,
      pulseTimer: 900,
    };

    gameEvents.emit('action:shadowEcho', { x, y, durationMs });
    this.spawnDustBurst(x, y - 6, 0xc78cff, 8);
  }

  private computeAimVector(aimWorldX?: number, aimWorldY?: number): { dx: number; dy: number } {
    if (aimWorldX !== undefined && aimWorldY !== undefined) {
      const rx = aimWorldX - this.player.x;
      const ry = aimWorldY - (this.player.y - 10);
      const len = Math.hypot(rx, ry);
      if (len > 4) {
        return { dx: rx / len, dy: ry / len };
      }
    }
    const f = this.getFacing();
    if (f === 'left') return { dx: -1, dy: 0 };
    if (f === 'right') return { dx: 1, dy: 0 };
    if (f === 'up') return { dx: 0, dy: -1 };
    return { dx: 0, dy: 1 };
  }

  private isAttackFromEnemyFront(enemy: ActiveEnemy, hitDx: number, hitDy: number): boolean {
    const f = enemy.facing;
    const fx = f === 'left' ? -1 : f === 'right' ? 1 : 0;
    const fy = f === 'up' ? -1 : f === 'down' ? 1 : 0;
    // Attack coming opposite enemy's facing direction is a frontal hit
    return hitDx * fx + hitDy * fy < -0.2;
  }

  private damageEnemy(
    enemy: ActiveEnemy,
    rawDamage: number,
    element: RuneElement,
    knockDx: number,
    knockDy: number,
    opts: {
      isHeavy?: boolean;
      isRiposte?: boolean;
      postureDamage?: number;
      unblockable?: boolean;
    } = {},
  ): void {
    const isHeavy = Boolean(opts.isHeavy);
    const isRiposte = Boolean(opts.isRiposte);
    const postureDmg = opts.postureDamage ?? 1;

    // 1. Check Frontal Guard (punishes mindless frontal F-mashing on shielded foes!)
    const frontalBlock =
      enemy.hasGuard &&
      enemy.state !== 'staggered' &&
      enemy.exposedTimer <= 0 &&
      !opts.unblockable &&
      this.isAttackFromEnemyFront(enemy, knockDx, knockDy);

    if (frontalBlock) {
      enemy.posture = Math.max(0, enemy.posture - postureDmg);
      enemy.hpBg.setVisible(true);
      enemy.hpFill.setVisible(true);

      if (enemy.posture <= 0) {
        // GUARD BREAK! Staggers enemy cleanly and opens massive damage window
        enemy.state = 'staggered';
        enemy.stateTimer = 2300;
        enemy.telegraphIcon.setVisible(false);
        enemy.telegraphZone.setVisible(false);
        this.hitStopMs = 55;
        this.scene.cameras.main.shake(110, 0.005);
        this.callbacks.onAudioEvent?.('posture_break');
        this.spawnDustBurst(enemy.sprite.x, enemy.sprite.y - 12, 0xffe478, 10);
        this.spawnFloatingText(
          enemy.sprite.x,
          enemy.sprite.y - 38,
          this.callout('combat.break', 'BREAK!'),
          '#ffe875',
        );
      } else {
        // Blocked frontal chip!
        const chip = Math.max(1, Math.round(rawDamage * 0.35));
        enemy.hp = Math.max(1, enemy.hp - chip);
        enemy.knockVx = knockDx * 35;
        enemy.knockVy = knockDy * 35;
        enemy.knockTimer = 70;
        this.callbacks.onAudioEvent?.('guard');
        this.spawnDustBurst(enemy.sprite.x, enemy.sprite.y - 12, 0xe3efff, 5);
        this.spawnFloatingText(
          enemy.sprite.x,
          enemy.sprite.y - 32,
          `${this.callout('combat.guard', 'GUARD')} ${chip}`,
          '#cbd8eb',
        );
        return;
      }
    }

    // 2. Frost Shatter Synergy (Chilled + Heavy/Finisher/Riposte = SHATTER!)
    let shatterTriggered = false;
    if (enemy.chillTimer > 0 && (isHeavy || isRiposte)) {
      shatterTriggered = true;
      enemy.chillTimer = 0;
      enemy.sprite.clearTint();
      this.hitStopMs = 60;
      this.scene.cameras.main.shake(120, 0.006);
      this.callbacks.onAudioEvent?.('shatter');
      this.spawnPixelRingBurst(enemy.sprite.x, enemy.sprite.y - 10, 34, 0x8ce6ff, 0xffffff, 12);
      this.spawnFloatingText(
        enemy.sprite.x,
        enemy.sprite.y - 40,
        this.callout('combat.shatter', 'SHATTER!'),
        '#9eeeff',
      );
    }

    // 3. Backstab / Shadow-Exposed / Staggered / Elemental Weakness multipliers
    const backstab =
      enemy.exposedTimer > 0 || !this.isAttackFromEnemyFront(enemy, knockDx, knockDy);
    const staggerMult = enemy.state === 'staggered' ? 1.55 : 1.0;
    const backstabMult = backstab && enemy.exposedTimer > 0 ? 1.4 : 1.0;
    const shatterMult = shatterTriggered ? 1.55 : 1.0;
    const weakBonus = element !== 'none' && enemy.def.weakElement === element ? 1.5 : 1.0;

    if (enemy.exposedTimer > 0 && backstabMult > 1) {
      enemy.exposedTimer = 0;
    }

    const totalMult = staggerMult * backstabMult * shatterMult * weakBonus;
    const finalDmg = Math.max(2, Math.round(rawDamage * totalMult - enemy.def.defense * 0.55));
    enemy.hp = Math.max(0, enemy.hp - finalDmg);
    enemy.hpBg.setVisible(true);
    enemy.hpFill.setVisible(true);

    // Posture drain on non-blocked hits too (breaks unguarded chargers!)
    if (!frontalBlock && enemy.state !== 'staggered') {
      enemy.posture = Math.max(0, enemy.posture - postureDmg);
      if (enemy.posture <= 0 && enemy.hp > 0) {
        enemy.state = 'staggered';
        enemy.stateTimer = 2100;
        enemy.telegraphIcon.setVisible(false);
        enemy.telegraphZone.setVisible(false);
        this.callbacks.onAudioEvent?.('posture_break');
        this.spawnFloatingText(
          enemy.sprite.x,
          enemy.sprite.y - 38,
          this.callout('combat.break', 'BREAK!'),
          '#ffe875',
        );
      }
    }

    // 4. Elemental Status Effects
    const tier = useGameStore.getState().abilityVfxTier;
    if (element === 'fire') {
      enemy.burnTicks = 2 + tier;
      enemy.burnTimer = 850;
      this.spawnDustBurst(enemy.sprite.x, enemy.sprite.y - 12, 0xff8c38, 6);
    } else if (element === 'frost' && !shatterTriggered) {
      enemy.chillTimer = 3400 + tier * 900;
      enemy.sprite.setTint(0x9ee8ff);
      this.spawnDustBurst(enemy.sprite.x, enemy.sprite.y - 12, 0x7ae2ff, 6);
    } else if (element === 'shadow') {
      const heal = Math.max(2, Math.round(finalDmg * 0.25));
      useGameStore.getState().healPlayer(heal);
      this.spawnFloatingText(this.player.x, this.player.y - 26, `+${heal}`, '#c799ff');
    }

    // 5. Directional Knockback & Crisp White Hit-Flash
    const kbForce = enemy.def.isBoss ? 52 : isHeavy ? 145 : 108;
    enemy.knockVx = knockDx * kbForce;
    enemy.knockVy = knockDy * kbForce;
    enemy.knockTimer = enemy.def.isBoss ? 90 : isHeavy ? 165 : 125;

    enemy.sprite.setTintFill(0xffffff);
    this.scene.time.delayedCall(75, () => {
      if (!enemy.dead && enemy.sprite.active) {
        if (enemy.chillTimer > 0) enemy.sprite.setTint(0x9ee8ff);
        else enemy.sprite.clearTint();
      }
    });

    const isCritLike = isRiposte || shatterTriggered || weakBonus > 1 || backstabMult > 1;
    const color = isCritLike
      ? '#ffe875'
      : element === 'fire'
        ? '#ff9848'
        : element === 'frost'
          ? '#8ce6ff'
          : '#fff5e0';

    this.spawnFloatingText(
      enemy.sprite.x,
      enemy.sprite.y - 28,
      `${finalDmg}${isCritLike ? '!' : ''}`,
      color,
    );
    if (backstabMult > 1 && !shatterTriggered) {
      this.spawnFloatingText(
        enemy.sprite.x,
        enemy.sprite.y - 40,
        this.callout('combat.crit', 'CRIT!'),
        '#ffd966',
      );
    }
    this.callbacks.onAudioEvent?.(isCritLike || isHeavy ? 'crit' : 'hit');

    if (enemy.def.isBoss) {
      useGameStore.getState().setBossHud({
        name: enemy.def.name,
        title: enemy.def.title,
        hp: enemy.hp,
        maxHp: enemy.maxHp,
      });
    }

    if (enemy.hp <= 0) {
      this.handleEnemyDefeated(enemy);
    } else if (enemy.state === 'patrol') {
      enemy.state = 'chase';
    }
  }

  private handleEnemyDefeated(enemy: ActiveEnemy): void {
    enemy.dead = true;
    enemy.hpBg.destroy();
    enemy.hpFill.destroy();
    enemy.guardIcon.destroy();
    enemy.posturePips.forEach((pip) => pip.destroy());
    enemy.telegraphIcon.destroy();
    enemy.telegraphZone.destroy();
    enemy.sprite.setVelocity(0, 0);

    const st = useGameStore.getState();
    st.markSpawnDefeated(enemy.spawnKey);
    st.applyEffects([{ type: 'adjustGold', delta: enemy.def.rewardGold }]);

    if (enemy.def.dropItems.length > 0) {
      const drops = enemy.def.isBoss
        ? enemy.def.dropItems
        : [enemy.def.dropItems[Math.floor(Math.random() * enemy.def.dropItems.length)]!];
      for (const dropId of drops) {
        st.addItem(dropId, 1);
        const item = ITEM_REGISTRY[dropId];
        if (item) {
          st.pushToast(
            translate('toast.looted', st.locale, st.bodyFrame, { name: item.name }),
            'clue',
          );
        }
      }
    }

    if (enemy.def.isBoss) {
      st.setBossHud(null);
      st.setFlag(`defeated_${enemy.def.id}`, true);
      if (enemy.def.id === 'enemy_ironbound_automaton') {
        st.patchPackState('pack-region1-vault1', { bossDefeated: true });
      }
      this.scene.cameras.main.shake(180, 0.008);
    }

    this.spawnDustBurst(enemy.sprite.x, enemy.sprite.y - 10, 0xffe08a, enemy.def.isBoss ? 14 : 8);
    this.spawnFloatingText(enemy.sprite.x, enemy.sprite.y - 24, `+${enemy.def.rewardGold}g`, '#ffe278');

    this.scene.tweens.add({
      targets: enemy.sprite,
      alpha: 0,
      scaleY: 0.4,
      duration: 240,
      onComplete: () => enemy.sprite.destroy(),
    });
  }

  private damagePlayer(rawAttack: number, fromX: number, fromY: number): void {
    if (this.playerInvulnMs > 0 || this.recoveringFromDefeat) return;
    const st = useGameStore.getState();
    const stats = st.getCombatStats();
    const dmg = Math.max(2, Math.round(rawAttack - stats.defense * 0.55));
    st.damagePlayer(dmg);
    this.playerInvulnMs = 680;
    this.callbacks.onAudioEvent?.('playerHurt');
    this.scene.cameras.main.shake(110, 0.005);
    this.spawnFloatingText(this.player.x, this.player.y - 28, `-${dmg}`, '#ff7882');

    this.player.setTint(0xff9aa2);
    this.scene.time.delayedCall(120, () => {
      if (this.player.active) this.player.clearTint();
    });
    const dx = this.player.x - fromX;
    const dy = this.player.y - fromY;
    const len = Math.hypot(dx, dy) || 1;
    this.player.setVelocity((dx / len) * 90, (dy / len) * 90);

    if (useGameStore.getState().hp <= 0) {
      this.recoveringFromDefeat = true;
      st.setBossHud(null);
      const cam = this.scene.cameras.main;
      cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        const cur = useGameStore.getState();
        cur.healPlayer(Math.ceil(cur.maxHp * 0.65));
        cur.pushToast('Mirella tended your wounds back in Alderbrook.', 'affinity');
        cur.travelToMap('alderbrook', 'south_gate');
      });
      cam.fadeOut(320, 20, 14, 13);
    }
  }

  update(delta: number, locked: boolean, isWalking = false): void {
    // Sync player depth to live Y before positioning weapon rig so upward movement/lunges never lag by 1 frame
    this.player.setDepth(this.player.y);
    const st = useGameStore.getState();
    if (st.isCrouching) {
      st.setCrouching(false);
    }
    const stats = st.getCombatStats();
    this.weaponRig?.sync(
      delta,
      this.player.x,
      this.player.y,
      this.player.y,
      this.getFacing(),
      stats.weaponId,
      stats.animStyle,
      stats.bladeProfile,
      stats.weaponUpgrade,
      stats.weaponRune,
      isWalking,
    );

    if (this.hitStopMs > 0) {
      this.hitStopMs = Math.max(0, this.hitStopMs - delta);
      return;
    }

    if (this.attackCooldownMs > 0) this.attackCooldownMs = Math.max(0, this.attackCooldownMs - delta);
    if (this.comboResetMs > 0) {
      this.comboResetMs = Math.max(0, this.comboResetMs - delta);
      if (this.comboResetMs === 0) this.comboStep = 0;
    }
    if (this.lungeActiveMs > 0) this.lungeActiveMs = Math.max(0, this.lungeActiveMs - delta);
    if (this.runeCooldownMs > 0) this.runeCooldownMs = Math.max(0, this.runeCooldownMs - delta);
    if (this.rollCooldownMs > 0) this.rollCooldownMs = Math.max(0, this.rollCooldownMs - delta);
    if (this.riposteReadyMs > 0) {
      this.riposteReadyMs = Math.max(0, this.riposteReadyMs - delta);
      if (this.riposteReadyMs > 0 && this.playerInvulnMs <= 0) {
        this.player.setTint(0xfff0b3);
      } else if (this.riposteReadyMs === 0 && this.playerInvulnMs <= 0) {
        this.player.clearTint();
      }
    }

    if (this.techniqueCooldownsMs.size > 0) {
      let changed = false;
      for (const [id, ms] of this.techniqueCooldownsMs.entries()) {
        const next = Math.max(0, ms - delta);
        if (next <= 0) {
          this.techniqueCooldownsMs.delete(id);
          changed = true;
        } else {
          this.techniqueCooldownsMs.set(id, next);
        }
      }
      this.cooldownHudSyncAccumMs += delta;
      if (changed || this.cooldownHudSyncAccumMs >= 120) {
        this.cooldownHudSyncAccumMs = 0;
        this.syncCooldownsToStore();
      }
    }

    if (this.playerInvulnMs > 0) {
      this.playerInvulnMs = Math.max(0, this.playerInvulnMs - delta);
      this.player.setAlpha(
        this.playerInvulnMs > 0 && Math.floor(this.playerInvulnMs / 65) % 2 === 0 ? 0.58 : 1,
      );
    } else if (this.player.alpha !== 1) {
      this.player.setAlpha(1);
    }

    // Advance multi-phase attack state machine (windup -> active -> follow-through)
    if (this.pendingAttack && !locked) {
      this.pendingAttack.timerMs -= delta;
      if (this.pendingAttack.timerMs <= 0) {
        if (this.pendingAttack.phase === 'windup') {
          this.pendingAttack.phase = 'active';
          this.pendingAttack.timerMs = this.pendingAttack.activeMs;
          this.executeAttackActivePhase(this.pendingAttack);
        } else if (this.pendingAttack.phase === 'active') {
          this.pendingAttack.phase = 'follow';
          this.pendingAttack.timerMs = this.pendingAttack.followMs;
          this.weaponRig?.setSwingPhase(
            'follow',
            this.pendingAttack.followMs,
            this.pendingAttack.animStyle,
            this.pendingAttack.dir,
            this.pendingAttack.comboVariant,
          );
        } else {
          this.pendingAttack = null;
        }
      }
    }

    // Active Dodge-Roll timer + crisp pixel afterimage trail
    if (this.rollActiveMs > 0) {
      this.rollActiveMs = Math.max(0, this.rollActiveMs - delta);
      this.rollGhostTick += delta;
      if (this.rollGhostTick >= 55) {
        this.rollGhostTick = 0;
        this.spawnAfterimage(
          this.player.x,
          this.player.y,
          this.riposteReadyMs > 0 ? 0xffe478 : 0xd9e8ff,
        );
      }
    }

    // Shadow Echo pulse
    if (this.shadowEcho) {
      this.shadowEcho.remainingMs -= delta;
      this.shadowEcho.pulseTimer -= delta;
      const pulseAlpha =
        this.shadowEcho.remainingMs < 2200
          ? Math.floor(this.shadowEcho.remainingMs / 150) % 2 === 0
            ? 0.35
            : 0.85
          : 0.85;
      this.shadowEcho.sprite.setAlpha(pulseAlpha);

      if (this.shadowEcho.pulseTimer <= 0 && !locked) {
        this.shadowEcho.pulseTimer = 1400;
        const ex = this.shadowEcho.x;
        const ey = this.shadowEcho.y;
        this.spawnDustBurst(ex, ey - 8, 0xb875ff, 5);
        for (const enemy of this.enemies) {
          if (enemy.dead) continue;
          if (Phaser.Math.Distance.Between(ex, ey, enemy.sprite.x, enemy.sprite.y) <= 46) {
            this.damageEnemy(enemy, 7, 'shadow', 0, 0, { unblockable: true });
          }
        }
      }

      if (this.shadowEcho.remainingMs <= 0) {
        this.shadowEcho.sprite.destroy();
        this.shadowEcho.halo.destroy();
        this.shadowEcho = null;
      }
    }

    this.updateProjectiles(delta);

    if (locked) {
      for (const e of this.enemies) {
        if (!e.dead) e.sprite.setVelocity(0, 0);
      }
      return;
    }

    this.updateEnemies(delta);
  }

  private updateProjectiles(delta: number): void {
    const dt = delta / 1000;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i]!;
      p.lifeMs -= delta;
      p.sprite.x += p.vx * dt;
      p.sprite.y += p.vy * dt;

      let destroy = p.lifeMs <= 0;

      if (!destroy && p.fromRune && (p.element === 'fire' || p.element === 'frost')) {
        if (this.callbacks.onRuneProjectileStep?.(p.element, p.sprite.x, p.sprite.y)) {
          destroy = true;
        }
      }

      if (!destroy) {
        for (const enemy of this.enemies) {
          if (enemy.dead || p.hitEnemyIds.has(enemy.spawnKey)) continue;
          const dist = Phaser.Math.Distance.Between(
            p.sprite.x,
            p.sprite.y,
            enemy.sprite.x,
            enemy.sprite.y - 10,
          );
          if (dist <= (enemy.def.isBoss ? 22 : 16)) {
            p.hitEnemyIds.add(enemy.spawnKey);
            const len = Math.hypot(p.vx, p.vy) || 1;
            this.damageEnemy(enemy, p.damage, p.element, p.vx / len, p.vy / len, {
              postureDamage: p.postureDamage,
              unblockable: p.fromRune && p.element === 'fire',
            });
            if (!p.piercing) {
              destroy = true;
              break;
            }
          }
        }
      }

      if (destroy) {
        const burstColor =
          p.element === 'fire' ? 0xff9838 : p.element === 'frost' ? 0x80e5ff : 0xffe49e;
        this.spawnDustBurst(p.sprite.x, p.sprite.y, burstColor, 4);
        p.sprite.destroy();
        this.projectiles.splice(i, 1);
      }
    }
  }

  private drawEnemyTelegraphZone(e: ActiveEnemy): void {
    const g = e.telegraphZone;
    g.clear();
    g.setVisible(true);

    const progress = 1 - Math.max(0, e.stateTimer / Math.max(1, e.telegraphMaxMs));
    const sx = Math.round(e.sprite.x);
    const sy = Math.round(e.sprite.y - 2);
    const arch = e.def.archetype ?? 'flanker';
    const laneLen = arch === 'charger' ? 56 : arch === 'flanker' ? 44 : 28;
    const steps = arch === 'shielded' ? 5 : 8;
    const fillColor = progress > 0.65 ? 0xff5a4a : 0xf29f38;
    const alpha = 0.28 + progress * 0.32;

    // Crisp stepped pixel-aligned danger markers along strike vector (zero smooth blur!)
    for (let i = 1; i <= steps; i++) {
      const dist = Math.round((laneLen / steps) * i);
      const px = Math.round(sx + e.lungeDx * dist);
      const py = Math.round(sy + e.lungeDy * dist);
      const w = arch === 'shielded' ? 12 : 8;
      g.fillStyle(fillColor, alpha);
      g.fillRect(px - Math.floor(w / 2), py - 3, w, 6);
      if (i === steps) {
        g.lineStyle(1, 0xffd275, 0.85);
        g.strokeRect(px - Math.floor(w / 2), py - 3, w, 6);
      }
    }
  }

  private updateEnemies(delta: number): void {
    const px = this.player.x;
    const py = this.player.y;
    let bossInRange = false;

    for (const e of this.enemies) {
      if (e.dead) continue;

      if (e.exposedTimer > 0) e.exposedTimer = Math.max(0, e.exposedTimer - delta);

      // Fire Burn DoT with rising pixel ember sparks!
      if (e.burnTicks > 0) {
        e.burnTimer -= delta;
        if (e.burnTimer <= 0) {
          e.burnTicks -= 1;
          e.burnTimer = 850;
          this.spawnDustBurst(e.sprite.x, e.sprite.y - 14, 0xff8c38, 4);
          this.damageEnemy(e, 5, 'none', 0, 0, { unblockable: true });
          if (e.dead) continue;
        }
      }
      if (e.chillTimer > 0) {
        e.chillTimer = Math.max(0, e.chillTimer - delta);
        if (e.chillTimer === 0 && e.state !== 'telegraph') e.sprite.clearTint();
      }

      // Sync overhead HP bar, Guard shield icon & Posture pips
      const barW = e.def.isBoss ? 28 : 20;
      const barY = Math.round(e.sprite.y - (e.def.isBoss ? 45 : 37));
      const ex = Math.round(e.sprite.x);
      e.hpBg.setPosition(ex, barY);
      e.hpFill.setPosition(ex - barW / 2, barY);
      e.hpFill.width = Math.max(1, Math.round((e.hp / e.maxHp) * barW));
      e.telegraphIcon.setPosition(ex, barY - 9);
      e.sprite.setDepth(e.sprite.y);

      const showPosture =
        (e.hasGuard || e.hp < e.maxHp || e.posture < e.maxPosture) && e.state !== 'staggered';
      e.guardIcon.setPosition(ex - barW / 2 - 5, barY + 5).setVisible(e.hasGuard && showPosture);
      const pipSpan = e.maxPosture * 5 - 1;
      for (let i = 0; i < e.posturePips.length; i++) {
        const pip = e.posturePips[i]!;
        pip
          .setPosition(Math.round(ex - pipSpan / 2 + i * 5 + 2), barY + 5)
          .setFillStyle(i < e.posture ? 0xf2c95c : 0x3b312d, 1)
          .setVisible(showPosture);
      }

      if (e.knockTimer > 0) {
        e.knockTimer -= delta;
        e.sprite.setVelocity(e.knockVx, e.knockVy);
        continue;
      }

      const dist = Phaser.Math.Distance.Between(e.sprite.x, e.sprite.y, px, py);
      const arch = e.def.archetype ?? 'flanker';
      const aggroRange = e.def.isBoss ? 152 : 114;
      const attackRange = arch === 'charger' ? 58 : arch === 'flanker' ? 46 : 34;
      const chillFactor = e.chillTimer > 0 ? 0.5 : 1;
      const baseSpeed = (e.def.speed ?? (e.def.isBoss ? 42 : 46)) * chillFactor;

      if (e.def.isBoss && dist < 178) {
        bossInRange = true;
        if (!useGameStore.getState().bossHud) {
          useGameStore.getState().setBossHud({
            name: e.def.name,
            title: e.def.title,
            hp: e.hp,
            maxHp: e.maxHp,
          });
        }
      }

      if (e.state === 'staggered') {
        e.stateTimer -= delta;
        e.sprite.setVelocity(0, 0);
        e.telegraphIcon.setVisible(false);
        e.telegraphZone.setVisible(false);
        // Subtle wobble tint while staggered
        e.sprite.setTint(Math.floor(e.stateTimer / 120) % 2 === 0 ? 0xffe48f : 0xd4a957);
        if (e.stateTimer <= 0) {
          e.posture = e.maxPosture;
          e.state = 'chase';
          if (e.chillTimer > 0) e.sprite.setTint(0x9ee8ff);
          else e.sprite.clearTint();
        }
        continue;
      }

      if (e.state === 'patrol') {
        e.telegraphIcon.setVisible(false);
        e.telegraphZone.setVisible(false);
        if (dist <= aggroRange) {
          e.state = 'chase';
          continue;
        }
        e.stateTimer -= delta;
        if (e.stateTimer <= 0) {
          e.stateTimer = 1400 + Math.random() * 1400;
          const angle = Math.random() * Math.PI * 2;
          const targetX = e.homeX + Math.cos(angle) * e.patrolRadius;
          const targetY = e.homeY + Math.sin(angle) * (e.patrolRadius * 0.65);
          const dx = targetX - e.sprite.x;
          const dy = targetY - e.sprite.y;
          const len = Math.hypot(dx, dy) || 1;
          if (Math.random() < 0.55) {
            e.sprite.setVelocity((dx / len) * 20, (dy / len) * 20);
            this.updateEnemyFacing(e, dx, dy, true);
          } else {
            e.sprite.setVelocity(0, 0);
            e.sprite.play(`${e.sheetKey}_idle_${e.facing}`, true);
          }
        }
      } else if (e.state === 'chase') {
        e.telegraphIcon.setVisible(false);
        e.telegraphZone.setVisible(false);
        if (dist > aggroRange * 1.75) {
          e.state = 'patrol';
          e.sprite.setVelocity(0, 0);
          continue;
        }
        if (dist <= attackRange) {
          // Enter unmistakable duel telegraph with pulled-back windup & pixel danger zone!
          e.state = 'telegraph';
          const rawTele = arch === 'charger' ? 680 : arch === 'shielded' ? 560 : 480;
          e.telegraphMaxMs = Math.round(rawTele * (e.chillTimer > 0 ? 1.35 : 1));
          e.stateTimer = e.telegraphMaxMs;
          const dx = px - e.sprite.x;
          const dy = py - e.sprite.y;
          const len = Math.hypot(dx, dy) || 1;
          e.lungeDx = dx / len;
          e.lungeDy = dy / len;
          const lungeSpeed =
            (arch === 'charger' ? 168 : arch === 'flanker' ? 156 : 118) * chillFactor;
          e.lungeVx = e.lungeDx * lungeSpeed;
          e.lungeVy = e.lungeDy * lungeSpeed;
          e.lungeDealtDamage = false;
          this.updateEnemyFacing(e, dx, dy, false);
          const windupAnim = `${e.sheetKey}_windup_${e.facing}`;
          if (this.scene.anims.exists(windupAnim)) {
            e.sprite.play(windupAnim, true);
          }
          e.telegraphIcon.setVisible(true);
          e.sprite.setTint(0xff9e8a);
          this.callbacks.onAudioEvent?.('enemy_telegraph');
          // Slight pull-back windup step opposite lunge direction!
          e.sprite.setVelocity(-e.lungeDx * 22, -e.lungeDy * 22);
          this.drawEnemyTelegraphZone(e);
          continue;
        }
        const dx = px - e.sprite.x;
        const dy = py - e.sprite.y;
        const len = Math.hypot(dx, dy) || 1;
        e.sprite.setVelocity((dx / len) * baseSpeed, (dy / len) * baseSpeed);
        this.updateEnemyFacing(e, dx, dy, true);
      } else if (e.state === 'telegraph') {
        e.stateTimer -= delta;
        // Stop pullback halfway through windup so silhouette holds tense before lunging!
        if (e.stateTimer < e.telegraphMaxMs * 0.65) {
          e.sprite.setVelocity(0, 0);
        }
        this.drawEnemyTelegraphZone(e);
        if (e.stateTimer <= 0) {
          e.state = 'lunge';
          e.stateTimer = arch === 'charger' ? 260 : 205;
          e.telegraphIcon.setVisible(false);
          e.telegraphZone.setVisible(false);
          const attackAnim = `${e.sheetKey}_attack_${e.facing}`;
          if (this.scene.anims.exists(attackAnim)) {
            e.sprite.play(attackAnim, true);
          }
          this.spawnDustBurst(e.sprite.x, e.sprite.y - 2, 0xd9cbb2, 5);
          if (e.chillTimer > 0) e.sprite.setTint(0x9ee8ff);
          else e.sprite.clearTint();
        }
      } else if (e.state === 'lunge') {
        e.stateTimer -= delta;
        e.sprite.setVelocity(e.lungeVx, e.lungeVy);
        if (!e.lungeDealtDamage && dist <= (e.def.isBoss ? 26 : 20)) {
          e.lungeDealtDamage = true;
          this.damagePlayer(e.def.attack, e.sprite.x, e.sprite.y);
        }
        if (e.stateTimer <= 0) {
          e.sprite.setVelocity(0, 0);
          if (e.def.isBoss) {
            this.spawnPixelRingBurst(e.sprite.x, e.sprite.y - 4, 34, 0xf2c25c, 0xffe9a6, 10);
            if (!e.lungeDealtDamage && dist <= 38) {
              e.lungeDealtDamage = true;
              this.damagePlayer(e.def.attack, e.sprite.x, e.sprite.y);
            }
          }
          e.state = 'recover';
          e.stateTimer = Math.round((e.def.isBoss ? 800 : 680) * (e.chillTimer > 0 ? 1.3 : 1));
          e.sprite.play(`${e.sheetKey}_idle_${e.facing}`, true);
        }
      } else if (e.state === 'recover') {
        e.stateTimer -= delta;
        e.sprite.setVelocity(0, 0);
        if (e.stateTimer <= 0) {
          e.state = 'chase';
        }
      }
    }

    if (!bossInRange && useGameStore.getState().bossHud) {
      useGameStore.getState().setBossHud(null);
    }
  }

  private updateEnemyFacing(e: ActiveEnemy, dx: number, dy: number, walking: boolean): void {
    if (Math.abs(dx) > Math.abs(dy)) {
      e.facing = dx < 0 ? 'left' : 'right';
    } else {
      e.facing = dy < 0 ? 'up' : 'down';
    }
    e.sprite.play(`${e.sheetKey}_${walking ? 'walk' : 'idle'}_${e.facing}`, true);
  }

  private spawnDustBurst(x: number, y: number, tint: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const dist = 6 + Math.random() * 10;
      const dot = this.scene.add
        .image(Math.round(x), Math.round(y), 'fx_pixel')
        .setTint(tint)
        .setDepth(1610);
      this.scene.tweens.add({
        targets: dot,
        x: Math.round(x + Math.cos(ang) * dist),
        y: Math.round(y + Math.sin(ang) * dist - 4),
        alpha: 0,
        duration: 240 + Math.random() * 120,
        onComplete: () => dot.destroy(),
      });
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string): void {
    const label = this.scene.add
      .text(Math.round(x), Math.round(y), text, {
        fontFamily: 'Silkscreen, monospace',
        fontSize: '9px',
        color,
        stroke: '#1e1210',
        strokeThickness: 2,
      })
      .setOrigin(0.5)
      .setDepth(1720);
    this.scene.tweens.add({
      targets: label,
      y: Math.round(y - 16),
      alpha: 0,
      duration: 640,
      ease: 'Quad.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  destroy(): void {
    this.weaponRig?.destroy();
    this.weaponRig = null;
    for (const p of this.projectiles) p.sprite.destroy();
    this.projectiles = [];
    if (this.shadowEcho) {
      this.shadowEcho.sprite.destroy();
      this.shadowEcho.halo.destroy();
      this.shadowEcho = null;
    }
    for (const e of this.enemies) {
      if (!e.dead) {
        e.hpBg.destroy();
        e.hpFill.destroy();
        e.guardIcon.destroy();
        e.posturePips.forEach((pip) => pip.destroy());
        e.telegraphIcon.destroy();
        e.telegraphZone.destroy();
      }
    }
    this.enemies = [];
    this.techniqueCooldownsMs.clear();
    useGameStore.getState().setTechniqueCooldowns({});
    useGameStore.getState().setBossHud(null);
  }
}
