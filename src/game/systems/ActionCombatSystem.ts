import Phaser from 'phaser';
import { ENEMY_REGISTRY, ITEM_REGISTRY } from '@/data/registries';
import { ensureCharacterSheet } from '@/game/art/characterCompositor';
import { TILE_SIZE } from '@/game/art/tilesetBuilder';
import { ensureSmearArcTexture, PlayerWeaponRig } from '@/game/art/weaponRenderer';
import { gameEvents } from '@/game/events';
import { audioSystem, type CombatAudioKind } from '@/game/systems/AudioSystem';
import type { LightingSystem } from '@/game/systems/LightingSystem';
import { translate } from '@/i18n';
import { useGameStore } from '@/store/gameStore';
import { getTechniqueById } from '@/systems/abilities';
import type {
  AbilityVfxTier,
  Direction,
  EnemyDefinition,
  MapDefinition,
  MapEnemySpawn,
  RuneElement,
  WeaponAnimStyle,
} from '@/types/game';

type EnemyAiState = 'patrol' | 'chase' | 'telegraph' | 'lunge' | 'recover' | 'staggered';
type EnemyStealthState = 'unaware' | 'suspicious' | 'alert';

export interface StealthLanternTarget {
  lightId: string;
  x: number;
  y: number;
  isLit: () => boolean;
}

export interface StealthOccluderRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface TrainingDummyTarget {
  x: number;
  y: number;
  sprite: Phaser.GameObjects.Image;
}

export interface StealthWorldContext {
  lighting: LightingSystem;
  mapDef: MapDefinition;
  lanterns: StealthLanternTarget[];
  occluders: StealthOccluderRect[];
  trainingDummy?: TrainingDummyTarget | null;
  onSnuffLantern: (lightId: string) => void;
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
  // Opt-in stealth awareness state (active only when def.stealthProfile is defined)
  stealthState: EnemyStealthState;
  awarenessMs: number;
  loseSightMs: number;
  smokeBlindedMs: number;
  lureTarget: { x: number; y: number; timerMs: number } | null;
  waypoints: Array<{ x: number; y: number; waitMs: number; scanFacing?: Direction }>;
  waypointIdx: number;
  waypointWaitMs: number;
  waypointScanDone: boolean;
  peripheralTickMs: number;
  visionCone: Phaser.GameObjects.Graphics | null;
  alertPip: Phaser.GameObjects.Text | null;
  isPracticeSpar: boolean;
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
  startedCrouched: boolean;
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

const INNER_CONE_RATIO = 0.55; // Inner close danger band (always dangerous, even crouched in shadow)
const CROUCH_LIT_RATIO = 0.8; // Outer detection cap when crouched in lantern light
const POINT_BLANK_FACE_RANGE = Math.round(TILE_SIZE * 2.25); // 36px (2.25 tiles): fast ~0.3s detection in face
const CROUCH_BUMP_RANGE = Math.round(TILE_SIZE * 0.75); // 12px (0.75 tiles): tight crouched peripheral check
const STANDING_LATERAL_RANGE = Math.round(TILE_SIZE * 1.6); // 26px (1.625 tiles): standing lateral/rear step awareness
const ALERT_SHOUT_RADIUS = Math.round(TILE_SIZE * 4.5); // 72px (4.5 tiles): local lane alert shout call-in

function getAlternateScanFacing(dir: Direction): Direction {
  if (dir === 'left' || dir === 'right') return 'down';
  return 'right';
}

function getFeetCenter(sprite: Phaser.Physics.Arcade.Sprite): { x: number; y: number } {
  const body = sprite.body as Phaser.Physics.Arcade.Body | null;
  if (body) {
    return { x: body.center.x, y: body.center.y };
  }
  return { x: sprite.x, y: sprite.y - 1 };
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
  private runeCooldownMaxMs = 0;
  private runeHudSyncAccumMs = 0;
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

  private stealthCtx: StealthWorldContext | null = null;
  private smokeClouds: ActiveSmokeCloud[] = [];
  private kunaiProjectiles: ActiveKunai[] = [];
  private playerShadowTinted = false;
  private playerLitPoolTinted = false;
  private playerHurtFlashMs = 0;
  private playerIsWalking = false;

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

  bindStealthWorld(ctx: StealthWorldContext): void {
    this.stealthCtx = ctx;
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
      this.spawnSingleEnemy(sp, spawnKey, false);
    }
  }

  /** Spawns a non-reward rematch copy of an enemy (used by Kestrel's optional [Practice Spar]) */
  resetSparEnemy(sp: MapEnemySpawn, mapId: string): void {
    const spawnKey = `${mapId}:${sp.spawnId}`;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i]!;
      if (e.spawnKey === spawnKey) {
        if (!e.dead) {
          e.hpBg.destroy();
          e.hpFill.destroy();
          e.guardIcon.destroy();
          e.posturePips.forEach((p) => p.destroy());
          e.telegraphIcon.destroy();
          e.telegraphZone.destroy();
          e.visionCone?.destroy();
          e.alertPip?.destroy();
          e.sprite.destroy();
        }
        this.enemies.splice(i, 1);
      }
    }
    this.spawnSingleEnemy(sp, spawnKey, true);
  }

  private spawnSingleEnemy(
    sp: MapEnemySpawn,
    spawnKey: string,
    isPracticeSpar: boolean,
  ): void {
    const def = ENEMY_REGISTRY[sp.enemyId];
    if (!def) return;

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
      sprite.setScale(1.18);
    }
    const initFacing: Direction = sp.facing ?? 'down';
    sprite.play(`${sheetKey}_idle_${initFacing}`);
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

    const hasStealth = Boolean(def.stealthProfile);
    const visionCone = hasStealth ? this.scene.add.graphics().setDepth(4) : null;
    const alertPip = hasStealth
      ? this.scene.add
          .text(x, y - 44, '?', {
            fontFamily: 'Silkscreen, monospace',
            fontSize: '9px',
            color: '#ffbe4d',
            stroke: '#1b1116',
            strokeThickness: 2,
          })
          .setOrigin(0.5)
          .setDepth(1692)
          .setVisible(false)
      : null;

    const waypoints = (sp.patrolWaypoints ?? []).map((wp) => ({
      x: wp.tileX * TILE_SIZE + 8,
      y: wp.tileY * TILE_SIZE + 8,
      waitMs: wp.waitMs ?? 1500,
      scanFacing: wp.scanFacing,
    }));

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
      facing: initFacing,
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
      stealthState: 'unaware',
      awarenessMs: 0,
      loseSightMs: 0,
      smokeBlindedMs: 0,
      lureTarget: null,
      waypoints,
      waypointIdx: 0,
      waypointWaitMs: 600,
      waypointScanDone: false,
      peripheralTickMs: 0,
      visionCone,
      alertPip,
      isPracticeSpar,
      dead: false,
    });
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
    const startedCrouched = st.isCrouching;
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
      startedCrouched,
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
    let preservedStealthTakedown = false;
    for (const enemy of this.enemies) {
      if (enemy.dead) continue;
      const ex = enemy.sprite.x - this.player.x;
      const ey = enemy.sprite.y - this.player.y;
      const dist = Math.hypot(ex, ey);
      if (dist > reach) continue;
      const dot = dist > 1 ? (ex * atk.dx + ey * atk.dy) / dist : 1;
      const coneMin = atk.animStyle === 'greatsword' ? -0.35 : -0.15;
      if (dot < coneMin && dist > 14) continue;

      const res = this.damageEnemy(enemy, baseDmg, stats.weaponRune, atk.dx, atk.dy, {
        isHeavy,
        isRiposte: atk.isRiposte,
        postureDamage: posturePower,
        unblockable: atk.isRiposte,
        animStyle: atk.animStyle,
      });
      if (res.backstabKill) {
        preservedStealthTakedown = true;
      }
      if (isHeavy) landedHeavy = true;
    }

    // Practice Training Dummy feedback (lets player safely test Backstab & swings in Kestrel's alcove!)
    const dummy = this.stealthCtx?.trainingDummy;
    if (dummy) {
      const dxD = dummy.x - this.player.x;
      const dyD = dummy.y - this.player.y;
      const dDist = Math.hypot(dxD, dyD);
      if (dDist <= reach + 6) {
        const practiceBackstab =
          st.unlockedTechniques.includes('tech_shadow_crouch') && this.player.y < dummy.y;
        this.hitTrainingDummy(practiceBackstab);
        if (practiceBackstab) preservedStealthTakedown = true;
      }
    }

    // Preserve stealth crouch after a clean lethal backstab takedown; otherwise stand up on melee swings
    if (atk.startedCrouched && !preservedStealthTakedown && st.isCrouching) {
      st.setCrouching(false);
    }

    if (landedHeavy) {
      this.hitStopMs = Math.max(this.hitStopMs, atk.animStyle === 'greatsword' || atk.isRiposte ? 55 : 42);
      this.scene.cameras.main.shake(95, atk.animStyle === 'greatsword' ? 0.0055 : 0.004);
    }
  }

  /** Direct Zelda-style Elemental Rune cast (`Q` / Right-Click) with real baseline cooldowns & RUNE scaling headroom */
  tryCastRune(aimWorldX?: number, aimWorldY?: number): boolean {
    if (this.recoveringFromDefeat) return false;
    const st = useGameStore.getState();
    const element = st.activeRune;
    if (element === 'none') {
      st.pushToast('No elemental rune attuned yet', 'clue');
      return false;
    }
    if (this.runeCooldownMs > 0) {
      const runeName = translate(`hud.rune.${element}`, st.locale, st.bodyFrame, undefined, element);
      st.pushToast(
        translate('toast.runeCooldown', st.locale, st.bodyFrame, { name: runeName }),
        'clue',
      );
      return false;
    }
    if (st.isCrouching) {
      st.setCrouching(false);
    }

    const tier = st.abilityVfxTier;
    const stats = st.getCombatStats();
    // Real elemental Rune cooldowns (3.5s / 4.0s / 4.5s baseline) with room for future RUNE stat scaling
    const baseCooldownMs = element === 'fire' ? 3500 : element === 'frost' ? 4000 : 4500;
    const scaledCooldownMs = Math.max(2000, baseCooldownMs - stats.runePower * 120);
    this.runeCooldownMs = scaledCooldownMs;
    this.runeCooldownMaxMs = scaledCooldownMs;
    this.runeHudSyncAccumMs = 0;
    st.setRuneCooldown(scaledCooldownMs, scaledCooldownMs);

    const { dx, dy } = this.computeAimVector(aimWorldX, aimWorldY);
    const dir = vecToCardinalDir(dx, dy);
    this.setFacing?.(dir);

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
    if (techId === 'tech_smoke_bomb') {
      this.executeSmokeBomb(tier);
    } else if (techId === 'tech_snuff_kunai') {
      this.executeSnuffKunai(tier, dx, dy, aimWorldX, aimWorldY);
    } else if (techId === 'tech_night_step') {
      this.executeNightStepAmbush(tier, dx, dy);
    } else if (handler) {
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
      // Minimal default stepped-pixel cue when testing spine hooks before pack handlers exist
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
    this.runeCooldownMs = 0;
    this.runeCooldownMaxMs = 0;
    useGameStore.getState().setRuneCooldown(0, 0);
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

  private hitTrainingDummy(isBackstabPractice: boolean): void {
    const dummy = this.stealthCtx?.trainingDummy;
    if (!dummy) return;
    this.scene.tweens.add({
      targets: dummy.sprite,
      angle: { from: -9, to: 9 },
      duration: 75,
      yoyo: true,
      repeat: 1,
      onComplete: () => dummy.sprite.setAngle(0),
    });
    if (isBackstabPractice) {
      audioSystem.playEvent('backstab_crit');
      this.spawnPixelRingBurst(dummy.x, dummy.y - 12, 22, 0xa864f5, 0xffe27a, 8);
      this.spawnFloatingText(
        dummy.x,
        dummy.y - 34,
        this.callout('combat.backstab', 'BACKSTAB!'),
        '#e3b8ff',
      );
    } else {
      this.callbacks.onAudioEvent?.('hit');
      this.spawnDustBurst(dummy.x, dummy.y - 10, 0xe8d9be, 5);
    }
  }

  /** Technique 2: Smoke Bomb (stepped pixel cloud, breaks LOS, drops alert -> suspicious, T3 snuffs lanterns) */
  private executeSmokeBomb(tier: AbilityVfxTier): void {
    const cx = Math.round(this.player.x);
    const cy = Math.round(this.player.y - 6);
    const radius = tier === 3 ? 58 : tier === 2 ? 52 : 42;
    const durationMs = tier === 3 ? 6000 : tier === 2 ? 5500 : 4500;

    audioSystem.playEvent('smoke_poof');
    const gfx = this.scene.add.graphics().setDepth(1560);
    const sprites: Phaser.GameObjects.Image[] = [];

    if (this.scene.textures.exists('fx_smoke_cloud')) {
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
        const img = this.scene.add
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
    this.spawnDustBurst(cx, cy, tier === 3 ? 0xc799ff : 0xc8d4e3, 10 + tier * 2);

    // Immediately blind/reset guards caught inside the smoke blast!
    for (const e of this.enemies) {
      if (e.dead) continue;
      const d = Phaser.Math.Distance.Between(cx, cy, e.sprite.x, e.sprite.y);
      if (d <= radius + 16) {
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

    // Tier 3 Smoke Bomb snuffs every lit lantern inside its cloud radius!
    if (tier >= 3 && this.stealthCtx) {
      for (const l of this.stealthCtx.lanterns) {
        if (!l.isLit()) continue;
        if (Phaser.Math.Distance.Between(cx, cy, l.x, l.y) <= radius + 10) {
          this.stealthCtx.onSnuffLantern(l.lightId);
        }
      }
    }
  }

  /**
   * Technique 3: Snuff Kunai (facing + narrow-cone snap toward nearest lit lantern/guard ahead;
   * pointer aiming used only when explicitly supplied).
   */
  private executeSnuffKunai(
    tier: AbilityVfxTier,
    dx: number,
    dy: number,
    aimWorldX?: number,
    aimWorldY?: number,
  ): void {
    let dirX = dx;
    let dirY = dy;

    // Gentle narrow-cone snap (~26 deg) when using keyboard facing (no explicit pointer coordinates)
    if (aimWorldX === undefined && aimWorldY === undefined) {
      const snapCos = Math.cos((26 * Math.PI) / 180);
      let bestTarget: { x: number; y: number; score: number } | null = null;

      // Priority 1: Lit snuffable lanterns ahead
      for (const l of this.stealthCtx?.lanterns ?? []) {
        if (!l.isLit()) continue;
        const rx = l.x - this.player.x;
        const ry = l.y - (this.player.y - 10);
        const dist = Math.hypot(rx, ry);
        if (dist < 10 || dist > 142) continue;
        const dot = (rx * dx + ry * dy) / dist;
        if (dot >= snapCos) {
          const score = dist - 35; // prefer lanterns slightly over guards
          if (!bestTarget || score < bestTarget.score) {
            bestTarget = { x: l.x, y: l.y, score };
          }
        }
      }

      // Priority 2: Enemies or practice dummy ahead
      for (const e of this.enemies) {
        if (e.dead) continue;
        const rx = e.sprite.x - this.player.x;
        const ry = e.sprite.y - 10 - (this.player.y - 10);
        const dist = Math.hypot(rx, ry);
        if (dist < 10 || dist > 140) continue;
        const dot = (rx * dx + ry * dy) / dist;
        if (dot >= snapCos) {
          if (!bestTarget || dist < bestTarget.score) {
            bestTarget = { x: e.sprite.x, y: e.sprite.y - 10, score: dist };
          }
        }
      }

      if (bestTarget) {
        const rx = bestTarget.x - this.player.x;
        const ry = bestTarget.y - (this.player.y - 10);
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
    const texKey = this.scene.textures.exists('fx_kunai') ? 'fx_kunai' : 'fx_projectile_arrow';

    for (const off of spread) {
      const a = baseAngle + off;
      const vx = Math.cos(a) * speed;
      const vy = Math.sin(a) * speed;
      const sprite = this.scene.add
        .image(
          Math.round(this.player.x + Math.cos(a) * 10),
          Math.round(this.player.y - 10 + Math.sin(a) * 10),
          texKey,
        )
        .setDepth(1575)
        .setRotation(a);
      this.kunaiProjectiles.push({
        sprite,
        vx,
        vy,
        distLeft: 136,
        tier,
        damage: Math.max(3, Math.round(stats.attack * 0.5)),
        hitEnemyIds: new Set(),
      });
    }
  }

  /**
   * Technique 4: Night-Step Ambush (collision-safe placement chain behind -> left/right flank -> front;
   * stepped violet afterimages + cross-slash smear + daggers_dual synergy).
   */
  private executeNightStepAmbush(tier: AbilityVfxTier, dx: number, dy: number): void {
    const st = useGameStore.getState();
    const startedCrouched = st.isCrouching;
    const startX = this.player.x;
    const startY = this.player.y;
    const stats = st.getCombatStats();
    const daggerSynergy = stats.animStyle === 'daggers_dual' ? 1.2 : 1.0;

    // Locate closest enemy within 82px (prefer forward cone)
    let target: ActiveEnemy | null = null;
    let bestScore = Infinity;
    for (const e of this.enemies) {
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

    let destX = startX;
    let destY = startY;
    let strikeDx = dx;
    let strikeDy = dy;

    if (target) {
      // Enemy facing vector (rear is opposite enemy facing!)
      const ef = target.facing;
      const fx = ef === 'left' ? -1 : ef === 'right' ? 1 : 0;
      const fy = ef === 'up' ? -1 : ef === 'down' ? 1 : 0;
      const tx = target.sprite.x;
      const ty = target.sprite.y;
      const offset = 20;

      // Collision-safe fallback placement chain: behind -> left flank -> right flank -> front melee
      const candidates: Array<[number, number]> = [
        [tx - fx * offset, ty - fy * offset],
        [tx - fy * offset, ty + fx * offset],
        [tx + fy * offset, ty - fx * offset],
        [tx + fx * offset, ty + fy * offset],
      ];

      let placed = false;
      for (const [cx, cy] of candidates) {
        if (this.isPositionWalkable(cx, cy)) {
          destX = cx;
          destY = cy;
          placed = true;
          break;
        }
      }
      if (!placed) {
        destX = startX;
        destY = startY;
      }

      const toX = tx - destX;
      const toY = ty - destY;
      const len = Math.hypot(toX, toY) || 1;
      strikeDx = toX / len;
      strikeDy = toY / len;
    } else {
      // No target nearby: collision-safe forward shadow-step up to 58px
      for (let step = 58; step >= 16; step -= 8) {
        const cx = startX + dx * step;
        const cy = startY + dy * step;
        if (this.isPositionWalkable(cx, cy)) {
          destX = cx;
          destY = cy;
          break;
        }
      }
    }

    // Spawn stepped violet afterimages along blink path (T1: 1, T2: 2, T3: 3)
    const ghostCount = tier;
    for (let i = 0; i < ghostCount; i++) {
      const frac = ghostCount === 1 ? 0 : i / ghostCount;
      this.spawnAfterimage(
        startX + (destX - startX) * frac,
        startY + (destY - startY) * frac,
        i % 2 === 0 ? 0x9b5de5 : 0xc78cff,
      );
    }

    this.player.setPosition(Math.round(destX), Math.round(destY));
    this.player.setVelocity(0, 0);
    this.playerInvulnMs = Math.max(this.playerInvulnMs, 260);
    const strikeDir = vecToCardinalDir(strikeDx, strikeDy);
    this.setFacing?.(strikeDir);

    // Wide stepped violet cross-slash smear
    const smearA = ensureSmearArcTexture(this.scene, 'daggers_dual', 0, 'shadow', tier, strikeDir, true);
    const sx = Math.round(destX + strikeDx * 14);
    const sy = Math.round(destY - 10 + strikeDy * 12);
    const slashImg = this.scene.add.image(sx, sy, smearA).setDepth(1612).setAlpha(0.96);
    this.scene.tweens.add({
      targets: slashImg,
      alpha: 0,
      duration: 210,
      ease: 'Stepped',
      easeParams: [3],
      onComplete: () => slashImg.destroy(),
    });

    audioSystem.playEvent('backstab_crit');
    if (tier >= 3) {
      this.spawnPixelRingBurst(sx, sy, 36, 0xa864f5, 0xf2dbff, 14);
      this.scene.cameras.main.shake(95, 0.0045);
    }

    let nightStepSilentKill = false;
    if (target) {
      const ambushMult = 1 + stats.ambushBonus;
      const dmg = Math.round(stats.attack * 1.65 * daggerSynergy * ambushMult);
      const res = this.damageEnemy(target, dmg, 'shadow', strikeDx, strikeDy, {
        isHeavy: true,
        postureDamage: tier >= 2 ? 3 : 2,
        unblockable: !this.isAttackFromEnemyFront(target, strikeDx, strikeDy),
        animStyle: stats.animStyle,
      });
      nightStepSilentKill = res.killed && (res.backstabKill || !target.def.isBoss);
      this.hitStopMs = Math.max(this.hitStopMs, 55);
    } else if (
      this.stealthCtx?.trainingDummy &&
      Phaser.Math.Distance.Between(destX, destY, this.stealthCtx.trainingDummy.x, this.stealthCtx.trainingDummy.y) <= 44
    ) {
      this.hitTrainingDummy(true);
      nightStepSilentKill = true;
    }

    // Preserve crouch if Night-Step scored a clean silent takedown; stand up otherwise
    if (startedCrouched && !nightStepSilentKill && st.isCrouching) {
      st.setCrouching(false);
    }
  }

  /** Checks world bounds, walkable ground tiles, and solid prop colliders for safe Night-Step placement */
  private isPositionWalkable(x: number, y: number): boolean {
    const map = this.stealthCtx?.mapDef;
    if (!map) return true;
    const pad = 12;
    const worldW = map.width * TILE_SIZE;
    const worldH = map.height * TILE_SIZE;
    if (x < pad || x > worldW - pad || y < pad + 10 || y > worldH - pad) return false;

    const tx = Math.floor(x / TILE_SIZE);
    const ty = Math.floor((y - 2) / TILE_SIZE);
    const tile = map.ground[ty]?.[tx];
    if (!tile || tile === 'water' || tile === 'deep_sea_water' || tile === 'int_wall') {
      return false;
    }

    for (const r of this.stealthCtx?.occluders ?? []) {
      if (x >= r.x - 6 && x <= r.x + r.w + 6 && y >= r.y - 4 && y <= r.y + r.h + 4) {
        return false;
      }
    }
    return true;
  }

  /** Line-of-sight check with ~7px inset margin on crates/walls (no corner jitter!) + smoke occlusion */
  private hasLineOfSight(ax: number, ay: number, bx: number, by: number): boolean {
    const dist = Math.hypot(bx - ax, by - ay);
    if (dist <= 4) return true;
    const steps = Math.max(2, Math.ceil(dist / 6));
    const map = this.stealthCtx?.mapDef;
    const occluders = this.stealthCtx?.occluders ?? [];

    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const sx = ax + (bx - ax) * t;
      const sy = ay + (by - ay) * t;

      // Smoke cloud breaks LOS completely
      for (const cloud of this.smokeClouds) {
        const cdx = sx - cloud.x;
        const cdy = sy - cloud.y;
        if (cdx * cdx + cdy * cdy <= cloud.radius * cloud.radius) {
          return false;
        }
      }

      if (map) {
        const tx = Math.floor(sx / TILE_SIZE);
        const ty = Math.floor(sy / TILE_SIZE);
        if (map.ground[ty]?.[tx] === 'int_wall') {
          return false;
        }
      }

      // Solid crate/pillar/grate occlusion with ~7px edge margin to prevent corner flicker
      for (const r of occluders) {
        const margin = Math.min(7, Math.floor(Math.min(r.w, r.h) * 0.3));
        if (
          sx >= r.x + margin &&
          sx <= r.x + r.w - margin &&
          sy >= r.y + margin &&
          sy <= r.y + r.h - margin
        ) {
          return false;
        }
      }
    }
    return true;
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
            fromRune: true,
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
            fromRune: true,
          });
        }
      }
    }
  }

  /**
   * Shadow Rune (Mark / Blind + Puzzle Echo):
   * - Always drops a weighted Shadow Echo at origin so Vault pressure plates work cleanly.
   * - Emits a short-range Shadow Veil wave that Marks (next physical strike bypasses guard for +35%)
   *   and briefly disorients / interrupts telegraphs — never steals Shinobi's BACKSTAB! or self-crits.
   */
  private castShadowRune(dx: number, dy: number, tier: AbilityVfxTier, attack: number): void {
    // 1. Always leave a weighted Shadow Echo at origin for Vault pressure plates
    this.spawnShadowEcho(this.player.x, this.player.y);

    // 2. Short-range directional Shadow Veil pulse (84px forward cone; no free i-frame teleport nuke)
    const maxRange = tier >= 3 ? 96 : 84;
    const maxTargets = tier >= 3 ? 2 : 1;
    const pulseX = Math.round(this.player.x + dx * 22);
    const pulseY = Math.round(this.player.y - 8 + dy * 18);
    this.spawnPixelRingBurst(pulseX, pulseY, tier >= 2 ? 32 : 24, 0x8e5ce6, 0xe3c2ff, tier >= 2 ? 10 : 8);

    const candidates: Array<{ enemy: ActiveEnemy; score: number }> = [];
    for (const e of this.enemies) {
      if (e.dead) continue;
      const rx = e.sprite.x - this.player.x;
      const ry = e.sprite.y - this.player.y;
      const dist = Math.hypot(rx, ry);
      if (dist > maxRange) continue;
      const dot = dist > 1 ? (rx * dx + ry * dy) / dist : 1;
      // Favor enemies in front of the cast direction (or right next to the caster)
      if (dist > 34 && dot < 0.1) continue;
      candidates.push({ enemy: e, score: dist - dot * 24 });
    }
    candidates.sort((a, b) => a.score - b.score);

    const picked = candidates.slice(0, maxTargets);
    for (const { enemy } of picked) {
      const rx = enemy.sprite.x - this.player.x;
      const ry = enemy.sprite.y - this.player.y;
      const len = Math.hypot(rx, ry) || 1;
      const nx = rx / len;
      const ny = ry / len;

      // Light non-crit chip damage FIRST (strictly before applying exposedTimer so it never self-crits!)
      const chipDmg = Math.max(3, Math.round(attack * (0.28 + tier * 0.06)));
      this.damageEnemy(enemy, chipDmg, 'shadow', nx, ny, {
        isHeavy: false,
        postureDamage: 1,
        unblockable: false,
        fromRune: true,
      });

      if (enemy.dead) continue;

      // Apply Shadow Mark (next physical weapon strike bypasses frontal guard & deals +35% follow-up dmg)
      enemy.exposedTimer = 3200 + tier * 450;

      // Brief tactical blind/disorient: interrupts active windup/telegraph or briefly stalls next swing
      // (deliberately separate from smokeBlindedMs so Shadow Rune never grants free frontal BACKSTAB!)
      if (enemy.state === 'telegraph') {
        enemy.state = 'staggered';
        enemy.stateTimer = 1100 + tier * 200;
        enemy.telegraphIcon.setVisible(false);
        enemy.telegraphZone.setVisible(false);
      } else if (enemy.state !== 'staggered') {
        enemy.state = 'recover';
        enemy.stateTimer = Math.max(enemy.stateTimer, 850 + tier * 150);
      }

      enemy.sprite.setTint(0xc799ff);
      this.scene.time.delayedCall(260, () => {
        if (!enemy.dead && enemy.sprite.active) {
          if (enemy.chillTimer > 0) enemy.sprite.setTint(0x9ee8ff);
          else enemy.sprite.clearTint();
        }
      });

      this.spawnPixelRingBurst(enemy.sprite.x, enemy.sprite.y - 10, 22, 0xa864f5, 0xf2dbff, 8);
      this.spawnFloatingText(
        enemy.sprite.x,
        enemy.sprite.y - 40,
        this.callout('combat.marked', 'MARKED!'),
        '#dfb8ff',
      );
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
      fromRune?: boolean;
      animStyle?: WeaponAnimStyle;
    } = {},
  ): { killed: boolean; backstabKill: boolean } {
    const st = useGameStore.getState();
    const isHeavy = Boolean(opts.isHeavy);
    const isRiposte = Boolean(opts.isRiposte);
    const isFromRune = Boolean(opts.fromRune);
    const postureDmg = opts.postureDamage ?? 1;

    // 0. Shadow Crouch & Backstab Crit Check!
    // Must approach strictly from behind/deep flank (outside enemy's frontal danger cone) OR target is smoke-blinded
    const eFeet = getFeetCenter(enemy.sprite);
    const pFeet = getFeetCenter(this.player);
    const toPlayerX = pFeet.x - eFeet.x;
    const toPlayerY = pFeet.y - eFeet.y;
    const toPlayerDist = Math.hypot(toPlayerX, toPlayerY) || 1;
    const ef = enemy.facing;
    const efx = ef === 'left' ? -1 : ef === 'right' ? 1 : 0;
    const efy = ef === 'up' ? -1 : ef === 'down' ? 1 : 0;
    const playerInFrontDot = (toPlayerX * efx + toPlayerY * efy) / toPlayerDist;
    const coneHalfCos = enemy.def.stealthProfile
      ? Math.cos(((enemy.def.stealthProfile.coneAngleDeg * Math.PI) / 180) * 0.5)
      : 0.35;
    const outsideFrontalCone = playerInFrontDot < Math.min(0.25, coneHalfCos);
    const fromRear = outsideFrontalCone && !this.isAttackFromEnemyFront(enemy, knockDx, knockDy);
    const targetVulnerableToBackstab =
      enemy.smokeBlindedMs > 0 ||
      (enemy.def.stealthProfile
        ? enemy.stealthState !== 'alert'
        : enemy.state === 'patrol');
    const isStealthBackstab =
      !isFromRune &&
      st.unlockedTechniques.includes('tech_shadow_crouch') &&
      targetVulnerableToBackstab &&
      (enemy.smokeBlindedMs > 0 || fromRear);

    // 1. Check Frontal Guard (punishes mindless frontal F-mashing on shielded foes!)
    const frontalBlock =
      enemy.hasGuard &&
      enemy.state !== 'staggered' &&
      enemy.exposedTimer <= 0 &&
      !isStealthBackstab &&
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
        // Blocked frontal chip (daggers bounce weaker off shields/guards than heavy steel!)
        const chipFactor = opts.animStyle === 'daggers_dual' ? 0.25 : 0.35;
        const chip = Math.max(1, Math.round(rawDamage * chipFactor));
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
        return { killed: false, backstabKill: false };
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

    // 3. Backstab / Shadow-Marked Follow-Up / Smoke-Blinded Ambush / Staggered / Elemental Weakness multipliers
    const combatStats = st.getCombatStats();
    const consumeMark = !isFromRune && enemy.exposedTimer > 0;
    const staggerMult = enemy.state === 'staggered' ? 1.55 : 1.0;
    const crouchTier = isStealthBackstab ? st.getEffectiveTechniqueTier('tech_shadow_crouch') : 1;
    const daggerBackstabSynergy = opts.animStyle === 'daggers_dual' ? 1.15 : 1.0;
    const ambushWindow = !isFromRune && (isStealthBackstab || enemy.smokeBlindedMs > 0 || consumeMark);
    const gearAmbushMult = ambushWindow ? 1 + combatStats.ambushBonus : 1.0;
    const backstabMult = isStealthBackstab
      ? (crouchTier >= 3 ? 2.7 : 2.4) * daggerBackstabSynergy
      : consumeMark
        ? 1.35
        : 1.0;
    const shatterMult = shatterTriggered ? 1.55 : 1.0;
    const weakBonus = element !== 'none' && enemy.def.weakElement === element ? 1.5 : 1.0;

    if (consumeMark) {
      enemy.exposedTimer = 0;
    }

    const totalMult = staggerMult * backstabMult * gearAmbushMult * shatterMult * weakBonus;
    let finalDmg = Math.max(2, Math.round(rawDamage * totalMult - enemy.def.defense * 0.55));

    // Lethal stealth takedown on regular guards (!isBoss); heavy ambush-scaled burst + full posture shatter on Boss!
    if (isStealthBackstab) {
      if (!enemy.def.isBoss) {
        finalDmg = Math.max(finalDmg, enemy.hp);
      } else {
        const basePct = crouchTier >= 3 ? 0.4 : 0.36;
        const scaledPct = Math.min(0.54, basePct * (1 + combatStats.ambushBonus * 0.45));
        const bossBurst = Math.round(enemy.maxHp * scaledPct);
        finalDmg = Math.max(finalDmg, bossBurst);
        if (enemy.hp === enemy.maxHp) {
          finalDmg = Math.min(finalDmg, enemy.maxHp - 1);
        }
      }
    }

    enemy.hp = Math.max(0, enemy.hp - finalDmg);
    enemy.hpBg.setVisible(true);
    enemy.hpFill.setVisible(true);

    if (isStealthBackstab) {
      this.hitStopMs = Math.max(this.hitStopMs, 65);
      this.scene.cameras.main.shake(105, 0.005);
      enemy.posture = 0;
      if (enemy.hp > 0) {
        enemy.state = 'staggered';
        enemy.stateTimer = 2100;
        enemy.telegraphIcon.setVisible(false);
        enemy.telegraphZone.setVisible(false);
      }
      // Crisp stepped violet X-flash cross burst on lethal/heavy backstab!
      const crossTex = ensureSmearArcTexture(
        this.scene,
        'daggers_dual',
        0,
        'shadow',
        crouchTier,
        this.getFacing(),
        true,
      );
      const xFlash = this.scene.add
        .image(Math.round(enemy.sprite.x), Math.round(enemy.sprite.y - 12), crossTex)
        .setDepth(1614)
        .setAlpha(0.95);
      this.scene.tweens.add({
        targets: xFlash,
        alpha: 0,
        duration: 180,
        ease: 'Stepped',
        easeParams: [3],
        onComplete: () => xFlash.destroy(),
      });
      this.spawnPixelRingBurst(
        enemy.sprite.x,
        enemy.sprite.y - 12,
        crouchTier >= 3 ? 34 : 24,
        crouchTier >= 3 ? 0xe64566 : 0xa864f5,
        0xffe27a,
        crouchTier >= 3 ? 12 : 8,
      );
      this.spawnFloatingText(
        enemy.sprite.x,
        enemy.sprite.y - 42,
        this.callout('combat.backstab', 'BACKSTAB!'),
        crouchTier >= 3 ? '#ff99b8' : '#e3b8ff',
      );
      audioSystem.playEvent('backstab_crit');
      if (enemy.hp <= 0 && crouchTier >= 2) {
        // Brief T2/T3 shadow-fade shimmer on silent kill!
        this.player.setAlpha(0.55);
        this.scene.time.delayedCall(400, () => {
          if (this.player.active && this.playerInvulnMs <= 0) this.player.setAlpha(1);
        });
      }
    }

    // Posture drain on non-blocked hits too (breaks unguarded chargers!)
    if (!frontalBlock && !isStealthBackstab && enemy.state !== 'staggered') {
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
    } else if (element === 'shadow' && !isFromRune) {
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

    const isShadowMarkChip = isFromRune && element === 'shadow';
    const isCritLike =
      !isShadowMarkChip && (isRiposte || shatterTriggered || weakBonus > 1 || backstabMult > 1);
    const color = isCritLike
      ? '#ffe875'
      : element === 'fire'
        ? '#ff9848'
        : element === 'frost'
          ? '#8ce6ff'
          : isShadowMarkChip
            ? '#d7b0ff'
            : '#fff5e0';

    this.spawnFloatingText(
      enemy.sprite.x,
      enemy.sprite.y - 28,
      `${finalDmg}${isCritLike ? '!' : ''}`,
      color,
    );
    if (backstabMult > 1 && !shatterTriggered && !isStealthBackstab) {
      this.spawnFloatingText(
        enemy.sprite.x,
        enemy.sprite.y - 40,
        this.callout('combat.crit', 'CRIT!'),
        '#ffd966',
      );
    }
    if (!isStealthBackstab) {
      this.callbacks.onAudioEvent?.(isCritLike || isHeavy ? 'crit' : 'hit');
    }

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
      return { killed: true, backstabKill: isStealthBackstab };
    } else {
      if (enemy.def.stealthProfile && enemy.smokeBlindedMs <= 0) {
        enemy.stealthState = 'alert';
        enemy.awarenessMs = enemy.def.stealthProfile.alertFillMs;
        enemy.loseSightMs = 0;
      }
      if (enemy.state === 'patrol') {
        enemy.state = 'chase';
      }
      return { killed: false, backstabKill: false };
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
    enemy.visionCone?.destroy();
    enemy.alertPip?.destroy();
    enemy.sprite.setVelocity(0, 0);

    const st = useGameStore.getState();
    if (!enemy.isPracticeSpar) {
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
    }

    if (enemy.def.isBoss) {
      st.setBossHud(null);
      if (!enemy.isPracticeSpar) {
        st.setFlag(`defeated_${enemy.def.id}`, true);
        if (enemy.def.id === 'enemy_ironbound_automaton') {
          st.patchPackState('pack-region1-vault1', { bossDefeated: true });
        }
        if (enemy.def.id === 'enemy_cellar_captain') {
          st.patchPackState('pack-shadow-cellar-shinobi', { trialCleared: true });
        }
      }
      this.scene.cameras.main.shake(180, 0.008);
    }

    this.spawnDustBurst(enemy.sprite.x, enemy.sprite.y - 10, 0xffe08a, enemy.def.isBoss ? 14 : 8);
    if (!enemy.isPracticeSpar) {
      this.spawnFloatingText(enemy.sprite.x, enemy.sprite.y - 24, `+${enemy.def.rewardGold}g`, '#ffe278');
    }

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
    this.playerHurtFlashMs = 140;
    this.scene.time.delayedCall(120, () => {
      if (this.player.active && this.playerHurtFlashMs <= 0) {
        if (this.playerShadowTinted) this.player.setTint(0x7480b5);
        else if (this.playerLitPoolTinted) this.player.setTint(0xffe5b4);
        else this.player.clearTint();
      }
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
    this.playerIsWalking = isWalking && !locked;
    // Sync player depth to live Y before positioning weapon rig so upward movement/lunges never lag by 1 frame
    this.player.setDepth(this.player.y);
    const st = useGameStore.getState();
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
      st.isCrouching,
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
    if (this.runeCooldownMs > 0) {
      this.runeCooldownMs = Math.max(0, this.runeCooldownMs - delta);
      this.runeHudSyncAccumMs += delta;
      if (this.runeCooldownMs === 0 || this.runeHudSyncAccumMs >= 120) {
        this.runeHudSyncAccumMs = 0;
        st.setRuneCooldown(Math.ceil(this.runeCooldownMs), this.runeCooldownMaxMs);
      }
    }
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
        this.shadowEcho.pulseTimer = 1500;
        const ex = this.shadowEcho.x;
        const ey = this.shadowEcho.y;
        // Pure visual pulse indicating weighted puzzle Echo (no free passive turret DPS)
        this.spawnDustBurst(ex, ey - 8, 0xb875ff, 4);
      }

      if (this.shadowEcho.remainingMs <= 0) {
        this.shadowEcho.sprite.destroy();
        this.shadowEcho.halo.destroy();
        this.shadowEcho = null;
      }
    }

    if (this.playerHurtFlashMs > 0) {
      this.playerHurtFlashMs = Math.max(0, this.playerHurtFlashMs - delta);
    }

    // Dynamic shadow-pocket vs lantern-pool readability on the hero sprite itself
    const pFeet = getFeetCenter(this.player);
    const inShadow = this.stealthCtx?.lighting.isPointInShadow(pFeet.x, pFeet.y) ?? false;
    const inLitPool = this.stealthCtx?.lighting.isPointInActiveLightPool(pFeet.x, pFeet.y) ?? false;
    this.playerShadowTinted = inShadow;
    this.playerLitPoolTinted = inLitPool;
    if (this.playerHurtFlashMs <= 0 && this.riposteReadyMs <= 0) {
      if (inShadow) {
        this.player.setTint(st.isCrouching ? 0x6d78ad : 0x8e98c4);
      } else if (inLitPool) {
        this.player.setTint(0xffe5b4);
      } else {
        this.player.clearTint();
      }
    }
    const anyAlertGuard = this.enemies.some(
      (e) => !e.dead && Boolean(e.def.stealthProfile) && e.stealthState === 'alert',
    );
    st.setStealthVisibility(
      anyAlertGuard ? 'spotted' : !st.isCrouching ? 'standing' : inShadow ? 'shadow' : 'lit',
    );

    this.updateSmokeClouds(delta);
    this.updateKunai(delta);
    this.updateProjectiles(delta);

    if (locked) {
      for (const e of this.enemies) {
        if (!e.dead) e.sprite.setVelocity(0, 0);
      }
      return;
    }

    this.updateEnemies(delta);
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

      // Stepped pixel ring + discrete frame progression (zero smooth blur!)
      const ratio = c.remainingMs / c.maxMs;
      const alpha = ratio < 0.25 ? Math.max(0.2, Math.floor((ratio / 0.25) * 3) * 0.26) : 0.72;
      c.gfx.clear();
      c.gfx.fillStyle(c.tier >= 3 ? 0x3b2c52 : 0x2e3545, alpha * 0.55);
      // Quantized stepped octagon cloud silhouette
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
    for (let i = this.kunaiProjectiles.length - 1; i >= 0; i--) {
      const k = this.kunaiProjectiles[i]!;
      const stepX = k.vx * dt;
      const stepY = k.vy * dt;
      k.sprite.x += stepX;
      k.sprite.y += stepY;
      k.distLeft -= Math.hypot(stepX, stepY);

      let done = false;

      // 1. Check hit against lit snuffable lanterns!
      for (const l of this.stealthCtx?.lanterns ?? []) {
        if (!l.isLit()) continue;
        if (Phaser.Math.Distance.Between(k.sprite.x, k.sprite.y, l.x, l.y) <= 15) {
          this.stealthCtx?.onSnuffLantern(l.lightId);
          this.lureNearestGuard(l.x, l.y, 118, 3500);
          done = true;
          break;
        }
      }

      // 2. Check hit against enemies (chip dmg + telegraph interrupt!)
      if (!done) {
        for (const e of this.enemies) {
          if (e.dead || k.hitEnemyIds.has(e.spawnKey)) continue;
          if (Phaser.Math.Distance.Between(k.sprite.x, k.sprite.y, e.sprite.x, e.sprite.y - 10) <= 15) {
            k.hitEnemyIds.add(e.spawnKey);
            const len = Math.hypot(k.vx, k.vy) || 1;
            const interrupted = e.state === 'telegraph';
            if (interrupted) {
              e.telegraphIcon.setVisible(false);
              e.telegraphZone.setVisible(false);
              e.state = k.tier >= 2 ? 'staggered' : 'recover';
              e.stateTimer = k.tier >= 2 ? 1050 : 480;
              this.spawnFloatingText(e.sprite.x, e.sprite.y - 38, this.callout('combat.break', 'BREAK!'), '#ffe875');
            }
            if (k.tier >= 3) {
              e.exposedTimer = 2200;
            }
            this.damageEnemy(e, k.damage, 'none', k.vx / len, k.vy / len, { postureDamage: 1 });
            done = true;
            break;
          }
        }
      }

      // 3. Check hit against Training Dummy
      if (!done && this.stealthCtx?.trainingDummy) {
        const d = this.stealthCtx.trainingDummy;
        if (Phaser.Math.Distance.Between(k.sprite.x, k.sprite.y, d.x, d.y - 8) <= 14) {
          this.hitTrainingDummy(false);
          done = true;
        }
      }

      // 4. Wall / crate clink or end of range -> metallic clink lure!
      if (!done) {
        const map = this.stealthCtx?.mapDef;
        const tx = Math.floor(k.sprite.x / TILE_SIZE);
        const ty = Math.floor(k.sprite.y / TILE_SIZE);
        const hitWall = map ? map.ground[ty]?.[tx] === 'int_wall' : false;
        const hitCrate = (this.stealthCtx?.occluders ?? []).some(
          (r) =>
            k.sprite.x >= r.x &&
            k.sprite.x <= r.x + r.w &&
            k.sprite.y >= r.y &&
            k.sprite.y <= r.y + r.h,
        );
        if (hitWall || hitCrate || k.distLeft <= 0) {
          audioSystem.playEvent('kunai_clink');
          this.spawnPixelRingBurst(k.sprite.x, k.sprite.y, 18, 0xd9e8ff, 0xffe27a, 6);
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
    let best: ActiveEnemy | null = null;
    let bestDist = maxRange;
    for (const e of this.enemies) {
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
      this.updateEnemyFacing(best, lx - best.sprite.x, ly - best.sprite.y, false);
      audioSystem.playEvent('guard_suspicious');
    }
  }

  private drawStealthVisionCone(e: ActiveEnemy): void {
    const g = e.visionCone;
    const profile = e.def.stealthProfile;
    if (!g || !profile) return;
    g.clear();
    if (e.dead || e.state === 'staggered' || e.smokeBlindedMs > 0) return;

    const st = useGameStore.getState();
    const eFeet = getFeetCenter(e.sprite);
    const pFeet = getFeetCenter(this.player);
    const ox = Math.round(eFeet.x);
    const oy = Math.round(eFeet.y);
    const inShadow = this.stealthCtx?.lighting.isPointInShadow(pFeet.x, pFeet.y) ?? false;
    const crouchedInShadow = st.isCrouching && inShadow;
    const crouchedInLight = st.isCrouching && !inShadow;

    const baseAngle =
      e.facing === 'right'
        ? 0
        : e.facing === 'left'
          ? Math.PI
          : e.facing === 'up'
            ? -Math.PI / 2
            : Math.PI / 2;
    const halfRad = ((profile.coneAngleDeg * Math.PI) / 180) * 0.5;
    const fullRange = profile.sightRange;
    const innerRange = Math.round(fullRange * INNER_CONE_RATIO);
    const crouchLitRange = Math.round(fullRange * CROUCH_LIT_RATIO);
    const activeOuterRange = crouchedInShadow
      ? innerRange
      : crouchedInLight
        ? crouchLitRange
        : fullRange;

    const color =
      e.stealthState === 'alert'
        ? 0xe64545
        : e.stealthState === 'suspicious'
          ? 0xff9c38
          : 0xe6c26e;
    const innerEdgeColor =
      e.stealthState === 'alert'
        ? 0xff8086
        : e.stealthState === 'suspicious'
          ? 0xffc266
          : 0xffe08a;

    const rays = 13;
    const rayHits: Array<{ angle: number; hitDist: number }> = [];
    for (let i = 0; i <= rays; i++) {
      const a = baseAngle - halfRad + (halfRad * 2 * i) / rays;
      let hitDist = fullRange;
      for (let d = 8; d <= fullRange; d += 6) {
        const sx = ox + Math.cos(a) * d;
        const sy = oy + Math.sin(a) * d;
        if (!this.hasLineOfSight(ox, oy, sx, sy)) {
          hitDist = Math.max(8, d - 6);
          break;
        }
      }
      rayHits.push({ angle: a, hitDist });
    }

    const fillWedge = (maxDist: number, fillAlpha: number) => {
      g.fillStyle(color, fillAlpha);
      g.beginPath();
      g.moveTo(ox, oy);
      for (const r of rayHits) {
        const d = Math.min(r.hitDist, maxDist);
        g.lineTo(Math.round(ox + Math.cos(r.angle) * d), Math.round(oy + Math.sin(r.angle) * d));
      }
      g.closePath();
      g.fillPath();
    };

    const drawArcLine = (maxDist: number, lineColor: number, lineAlpha: number, dashed: boolean) => {
      g.lineStyle(1, lineColor, lineAlpha);
      for (let i = 0; i < rayHits.length - 1; i++) {
        if (dashed && i % 2 === 1) continue;
        const r0 = rayHits[i]!;
        const r1 = rayHits[i + 1]!;
        const d0 = Math.min(r0.hitDist, maxDist);
        const d1 = Math.min(r1.hitDist, maxDist);
        g.beginPath();
        g.moveTo(Math.round(ox + Math.cos(r0.angle) * d0), Math.round(oy + Math.sin(r0.angle) * d0));
        g.lineTo(Math.round(ox + Math.cos(r1.angle) * d1), Math.round(oy + Math.sin(r1.angle) * d1));
        g.strokePath();
      }
    };

    if (crouchedInShadow) {
      // Crouched in shadow: bright active danger zone visibly collapses straight down to the inner close band!
      // Outer band renders only as a very faint ghost tint + stepped dashed outer rim (shows standing-up reach).
      fillWedge(fullRange, 0.04);
      drawArcLine(fullRange, color, 0.16, true);
      fillWedge(
        innerRange,
        e.stealthState === 'alert' ? 0.3 : e.stealthState === 'suspicious' ? 0.26 : 0.22,
      );
      drawArcLine(innerRange, innerEdgeColor, 0.6, false);
    } else if (crouchedInLight) {
      // Crouched in light: faint ghost beyond 80%, softer active fill to 80%, bright inner danger band
      fillWedge(fullRange, 0.04);
      drawArcLine(fullRange, color, 0.14, true);
      fillWedge(
        activeOuterRange,
        e.stealthState === 'alert' ? 0.16 : e.stealthState === 'suspicious' ? 0.13 : 0.09,
      );
      fillWedge(
        innerRange,
        e.stealthState === 'alert' ? 0.22 : e.stealthState === 'suspicious' ? 0.19 : 0.16,
      );
      drawArcLine(innerRange, innerEdgeColor, 0.45, false);
    } else {
      // Standing: full active danger reach across both outer & inner bands!
      fillWedge(
        fullRange,
        e.stealthState === 'alert' ? 0.2 : e.stealthState === 'suspicious' ? 0.17 : 0.14,
      );
      fillWedge(
        innerRange,
        e.stealthState === 'alert' ? 0.24 : e.stealthState === 'suspicious' ? 0.21 : 0.18,
      );
      drawArcLine(innerRange, innerEdgeColor, 0.45, false);
      drawArcLine(fullRange, color, 0.28, false);
    }

    // Subtle 360-deg peripheral step-awareness tick ONLY when triggered or hovered very close
    const noiseMult = st.getCombatStats().noiseMult;
    const peripheralR = Math.round(
      (st.isCrouching ? CROUCH_BUMP_RANGE : STANDING_LATERAL_RANGE) * noiseMult,
    );
    const distToPlayer = Math.hypot(pFeet.x - eFeet.x, pFeet.y - eFeet.y);
    if (e.peripheralTickMs > 0 || distToPlayer <= peripheralR + 10) {
      const tickAlpha = e.peripheralTickMs > 0 ? 0.55 : 0.22;
      const tickColor = e.peripheralTickMs > 0 ? 0xffbe4d : 0xd9c28c;
      g.lineStyle(1, tickColor, tickAlpha);
      for (let i = 0; i < 8; i++) {
        const a0 = (Math.PI * 2 * i) / 8;
        const a1 = a0 + Math.PI / 10;
        g.beginPath();
        g.moveTo(Math.round(ox + Math.cos(a0) * peripheralR), Math.round(oy + Math.sin(a0) * peripheralR));
        g.lineTo(Math.round(ox + Math.cos(a1) * peripheralR), Math.round(oy + Math.sin(a1) * peripheralR));
        g.strokePath();
      }
    }
  }

  private updateStealthGuard(e: ActiveEnemy, delta: number, _rawDist: number, _px: number, _py: number): boolean {
    const profile = e.def.stealthProfile;
    if (!profile) return false;

    if (e.peripheralTickMs > 0) {
      e.peripheralTickMs = Math.max(0, e.peripheralTickMs - delta);
    }

    const st = useGameStore.getState();
    const combatStats = st.getCombatStats();
    const stealthFillMult = Math.max(0.55, Math.min(1.4, 1 - combatStats.stealthBonus));
    const standHearRange = Math.round(STANDING_LATERAL_RANGE * combatStats.noiseMult);
    const crouchBumpRange = Math.max(8, Math.round(CROUCH_BUMP_RANGE * combatStats.noiseMult));
    // Single-source-of-truth foot/hitbox centers shared identically with drawStealthVisionCone()
    const eFeet = getFeetCenter(e.sprite);
    const pFeet = getFeetCenter(this.player);
    const dx = pFeet.x - eFeet.x;
    const dy = pFeet.y - eFeet.y;
    const dist = Math.hypot(dx, dy);
    const inShadow = this.stealthCtx?.lighting.isPointInShadow(pFeet.x, pFeet.y) ?? false;

    const fullRange = profile.sightRange;
    const innerRange = Math.round(fullRange * INNER_CONE_RATIO);
    const crouchLitRange = Math.round(fullRange * CROUCH_LIT_RATIO);

    if (e.smokeBlindedMs > 0) {
      e.smokeBlindedMs = Math.max(0, e.smokeBlindedMs - delta);
    }

    const fx = e.facing === 'left' ? -1 : e.facing === 'right' ? 1 : 0;
    const fy = e.facing === 'up' ? -1 : e.facing === 'down' ? 1 : 0;
    const len = dist || 1;
    const dot = (dx * fx + dy * fy) / len;
    const cosHalf = Math.cos(((profile.coneAngleDeg * Math.PI) / 180) * 0.5);

    const hasLOS =
      e.smokeBlindedMs <= 0 &&
      this.hasLineOfSight(eFeet.x, eFeet.y, pFeet.x, pFeet.y);
    const inConeAngle = dot >= cosHalf;

    // Fair Two-Zone Stealth Detection + 360-deg Peripheral Step Awareness:
    // - Standing: 100% cone (~0.40s) + ~1.6-tile (26px) moving lateral/rear step awareness (~0.50s)
    // - Crouched in light: 80% cone (~0.75s), point-blank face (~0.30s)
    // - Crouched in shadow: outer 55%..100% safe to skirt; inner 0..55% (~3.0 tiles) detects (~1.05s),
    //   and close face-to-face (<= 2.25 tiles / 36px) detects fast (~0.30s)!
    // - Crouched moving peripheral brush (~0.75 tile / 12px) turns guard with '?' without blocking rear backstabs.
    let detectFillRate = 0;
    let peripheralTriggered = false;
    if (hasLOS) {
      if (!st.isCrouching) {
        if (inConeAngle && dist <= fullRange) {
          detectFillRate = profile.alertFillMs / 400; // ~0.40s full alert
        } else if (this.playerIsWalking && dist <= standHearRange) {
          detectFillRate = profile.alertFillMs / 500; // ~0.50s standing lateral/rear step sound
          peripheralTriggered = true;
        }
      } else if (!inShadow) {
        if (inConeAngle && dist <= POINT_BLANK_FACE_RANGE) {
          detectFillRate = profile.alertFillMs / 300; // ~0.30s face-to-face in light
        } else if (inConeAngle && dist <= crouchLitRange) {
          detectFillRate = profile.alertFillMs / 750; // ~0.75s crouched in light
        }
      } else {
        // Crouched in shadow: inner close band ALWAYS detects (fast face-to-face, forgiving outer-inner)
        if (inConeAngle && dist <= POINT_BLANK_FACE_RANGE) {
          detectFillRate = profile.alertFillMs / 300; // ~0.30s close face-to-face, never invisible!
        } else if (inConeAngle && dist <= innerRange) {
          detectFillRate = profile.alertFillMs / 1050; // ~1.05s inner band rim
        }
      }

      // Tight crouched moving bump check scaled by gear noiseMult
      if (detectFillRate === 0 && st.isCrouching && this.playerIsWalking && dist <= crouchBumpRange) {
        detectFillRate = profile.alertFillMs / 950;
        peripheralTriggered = true;
      }
    }

    // Apply equipped gear stealthBonus (Shinobi slows detection; heavy brigandine speeds it up!)
    if (detectFillRate > 0) {
      detectFillRate *= stealthFillMult;
    }

    const seesPlayer = detectFillRate > 0;
    if (peripheralTriggered) {
      e.peripheralTickMs = 500;
      e.lureTarget = { x: pFeet.x, y: pFeet.y, timerMs: 1400 };
    }

    // Update alert pip (`?` / `!`) position & visibility
    if (e.alertPip) {
      const pipY = Math.round(e.sprite.y - (e.def.isBoss ? 52 : 44));
      e.alertPip.setPosition(Math.round(e.sprite.x), pipY);
      if (e.stealthState === 'alert') {
        e.alertPip.setText('!').setColor('#ff5e66').setVisible(e.state !== 'telegraph');
      } else if (e.stealthState === 'suspicious') {
        e.alertPip.setText('?').setColor('#ffbe4d').setVisible(true);
      } else {
        e.alertPip.setVisible(false);
      }
    }

    if (e.stealthState === 'alert') {
      if (!hasLOS || dist > 150) {
        e.loseSightMs += delta;
        if (e.loseSightMs >= profile.loseSightMs) {
          e.stealthState = 'suspicious';
          e.awarenessMs = profile.alertFillMs * 0.45;
          e.loseSightMs = 0;
          e.state = 'patrol';
          e.sprite.setVelocity(0, 0);
        }
      } else {
        e.loseSightMs = 0;
      }
      this.drawStealthVisionCone(e);
      return false; // Let normal duel AI run while alert!
    }

    if (seesPlayer) {
      e.awarenessMs = Math.min(profile.alertFillMs, e.awarenessMs + delta * detectFillRate);
      if ((e.awarenessMs >= 140 || peripheralTriggered) && e.stealthState === 'unaware') {
        e.stealthState = 'suspicious';
        audioSystem.playEvent('guard_suspicious');
      }
      if (e.stealthState === 'suspicious') {
        this.updateEnemyFacing(e, dx, dy, false);
        e.sprite.setVelocity(0, 0);
      }
      if (e.awarenessMs >= profile.alertFillMs) {
        e.stealthState = 'alert';
        e.loseSightMs = 0;
        e.lureTarget = null;
        e.state = 'chase';
        audioSystem.playEvent('guard_alert');
        this.propagateLocalAlertShout(e);
        this.drawStealthVisionCone(e);
        return false;
      }
    } else {
      e.awarenessMs = Math.max(0, e.awarenessMs - delta * 0.55);
      if (e.awarenessMs <= 0 && !e.lureTarget) {
        e.stealthState = 'unaware';
      }
    }

    // Handle lure / waypoint pause-and-scan patrol cleanly while unaware or suspicious
    if (e.lureTarget) {
      e.lureTarget.timerMs -= delta;
      const ldx = e.lureTarget.x - e.sprite.x;
      const ldy = e.lureTarget.y - e.sprite.y;
      const lDist = Math.hypot(ldx, ldy);
      if (lDist > 22 && e.lureTarget.timerMs > 1200) {
        e.sprite.setVelocity((ldx / lDist) * 26, (ldy / lDist) * 26);
        this.updateEnemyFacing(e, ldx, ldy, true);
      } else {
        e.sprite.setVelocity(0, 0);
        this.updateEnemyFacing(e, ldx, ldy, false);
      }
      if (e.lureTarget.timerMs <= 0) {
        e.lureTarget = null;
        if (e.awarenessMs <= 0) e.stealthState = 'unaware';
      }
    } else if (e.stealthState === 'unaware' && e.waypoints.length > 0) {
      const wp = e.waypoints[e.waypointIdx % e.waypoints.length]!;
      const wdx = wp.x - e.sprite.x;
      const wdy = wp.y - e.sprite.y;
      const wDist = Math.hypot(wdx, wdy);
      if (wDist <= 6) {
        e.sprite.setVelocity(0, 0);
        // Waypoint pause-and-scan: glance to alternate direction halfway through pause!
        if (!e.waypointScanDone && e.waypointWaitMs <= wp.waitMs * 0.58) {
          e.waypointScanDone = true;
          e.facing = wp.scanFacing ?? getAlternateScanFacing(e.facing);
        }
        e.sprite.play(`${e.sheetKey}_idle_${e.facing}`, true);
        e.waypointWaitMs -= delta;
        if (e.waypointWaitMs <= 0) {
          e.waypointIdx = (e.waypointIdx + 1) % e.waypoints.length;
          e.waypointWaitMs = e.waypoints[e.waypointIdx]!.waitMs;
          e.waypointScanDone = false;
        }
      } else {
        const patrolSpeed = 24;
        e.sprite.setVelocity((wdx / wDist) * patrolSpeed, (wdy / wDist) * patrolSpeed);
        this.updateEnemyFacing(e, wdx, wdy, true);
      }
    } else if (e.stealthState === 'unaware') {
      e.sprite.setVelocity(0, 0);
      e.sprite.play(`${e.sheetKey}_idle_${e.facing}`, true);
    }

    this.drawStealthVisionCone(e);
    return true; // Stealth patrol handled this frame; skip default auto-aggro!
  }

  /** Local '!' shout call-in: alerts nearby guards in the same lane/room (~4.5 tiles), never map-wide */
  private propagateLocalAlertShout(source: ActiveEnemy): void {
    const sFeet = getFeetCenter(source.sprite);
    this.spawnPixelRingBurst(sFeet.x, sFeet.y - 10, 26, 0xff5e66, 0xffe27a, 8);
    for (const other of this.enemies) {
      if (other === source || other.dead || !other.def.stealthProfile) continue;
      if (other.stealthState === 'alert' || other.smokeBlindedMs > 0) continue;
      const oFeet = getFeetCenter(other.sprite);
      const d = Phaser.Math.Distance.Between(sFeet.x, sFeet.y, oFeet.x, oFeet.y);
      if (d <= ALERT_SHOUT_RADIUS) {
        other.stealthState = 'alert';
        other.awarenessMs = other.def.stealthProfile.alertFillMs;
        other.loseSightMs = 0;
        other.lureTarget = null;
        other.state = 'chase';
      }
    }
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
              fromRune: p.fromRune,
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
        e.visionCone?.clear();
        // Subtle wobble tint while staggered
        e.sprite.setTint(Math.floor(e.stateTimer / 120) % 2 === 0 ? 0xffe48f : 0xd4a957);
        if (e.stateTimer <= 0) {
          e.posture = e.maxPosture;
          e.state = e.def.stealthProfile && e.stealthState !== 'alert' ? 'patrol' : 'chase';
          if (e.chillTimer > 0) e.sprite.setTint(0x9ee8ff);
          else e.sprite.clearTint();
        }
        continue;
      }

      // Opt-in Stealth AI runs ONLY for enemies with stealthProfile!
      if (e.def.stealthProfile) {
        const handledByStealth = this.updateStealthGuard(e, delta, dist, px, py);
        if (handledByStealth) continue;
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
    for (const k of this.kunaiProjectiles) k.sprite.destroy();
    this.kunaiProjectiles = [];
    for (const c of this.smokeClouds) {
      c.gfx.destroy();
      c.sprites.forEach((s) => s.destroy());
    }
    this.smokeClouds = [];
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
        e.visionCone?.destroy();
        e.alertPip?.destroy();
      }
    }
    this.enemies = [];
    this.techniqueCooldownsMs.clear();
    useGameStore.getState().setTechniqueCooldowns({});
    useGameStore.getState().setBossHud(null);
  }
}
