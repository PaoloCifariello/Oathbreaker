import Phaser from 'phaser';
import { ENEMY_REGISTRY, ITEM_REGISTRY } from '@/data/registries';
import { ensureCharacterSheet } from '@/game/art/characterCompositor';
import { TILE_SIZE } from '@/game/art/tilesetBuilder';
import { gameEvents } from '@/game/events';
import { useGameStore } from '@/store/gameStore';
import type { Direction, EnemyDefinition, MapEnemySpawn, RuneElement } from '@/types/game';

type EnemyAiState = 'patrol' | 'chase' | 'telegraph' | 'lunge' | 'recover';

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
  facing: Direction;
  state: EnemyAiState;
  stateTimer: number;
  lungeVx: number;
  lungeVy: number;
  lungeDealtDamage: boolean;
  knockVx: number;
  knockVy: number;
  knockTimer: number;
  burnTicks: number;
  burnTimer: number;
  chillTimer: number;
  hpBg: Phaser.GameObjects.Rectangle;
  hpFill: Phaser.GameObjects.Rectangle;
  telegraphIcon: Phaser.GameObjects.Text;
  dead: boolean;
}

interface ActiveProjectile {
  sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  lifeMs: number;
  damage: number;
  element: RuneElement;
  fromRune: boolean;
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

export interface ActionCombatCallbacks {
  onRuneProjectileStep?: (
    element: Exclude<RuneElement, 'none'>,
    x: number,
    y: number,
  ) => boolean;
  onAudioEvent?: (
    kind: 'slash' | 'shoot' | 'dodge' | 'hit' | 'crit' | 'playerHurt' | 'rune',
    element?: Exclude<RuneElement, 'none'>,
  ) => void;
}

/**
 * Minish Cap-style real-time on-map action combat & direct elemental Rune casting.
 * Unifies exploration, dungeon combat, and Fire/Frost/Shadow spatial puzzles with zero scene freezes.
 */
export class ActionCombatSystem {
  private scene: Phaser.Scene;
  private player!: Phaser.Physics.Arcade.Sprite;
  private getFacing!: () => Direction;
  private callbacks: ActionCombatCallbacks;
  private enemies: ActiveEnemy[] = [];
  private projectiles: ActiveProjectile[] = [];
  private shadowEcho: ShadowEchoInstance | null = null;
  private staticColliders!: Phaser.Physics.Arcade.StaticGroup;

  private attackCooldownMs = 0;
  private comboStep = 0;
  private comboResetMs = 0;
  private runeCooldownMs = 0;
  private rollCooldownMs = 0;
  private rollActiveMs = 0;
  private rollVx = 0;
  private rollVy = 0;
  private rollGhostTick = 0;
  private playerInvulnMs = 0;
  private hitStopMs = 0;
  private isSafeZone = false;
  private recoveringFromDefeat = false;

  constructor(scene: Phaser.Scene, callbacks: ActionCombatCallbacks = {}) {
    this.scene = scene;
    this.callbacks = callbacks;
  }

  bindPlayer(
    player: Phaser.Physics.Arcade.Sprite,
    getFacing: () => Direction,
    staticColliders: Phaser.Physics.Arcade.StaticGroup,
    isSafeZone: boolean,
  ): void {
    this.player = player;
    this.getFacing = getFacing;
    this.staticColliders = staticColliders;
    this.isSafeZone = isSafeZone;
  }

  spawnEnemies(spawns: MapEnemySpawn[] | undefined, mapId: string): void {
    if (!spawns?.length) return;
    const defeated = useGameStore.getState().defeatedSpawns;

    for (const sp of spawns) {
      const spawnKey = `${mapId}:${sp.spawnId}`;
      if (defeated[spawnKey]) continue;
      const def = ENEMY_REGISTRY[sp.enemyId];
      if (!def) continue;

      const sheetKey = ensureCharacterSheet(this.scene, def.appearance, { sheathed: false });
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
      const telegraphIcon = this.scene.add
        .text(x, y - 42, '!', {
          fontFamily: 'Silkscreen, monospace',
          fontSize: '10px',
          color: '#ff6e59',
          stroke: '#1e1010',
          strokeThickness: 2,
        })
        .setOrigin(0.5)
        .setDepth(1690)
        .setVisible(false);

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
        facing: 'down',
        state: 'patrol',
        stateTimer: 800 + Math.random() * 1200,
        lungeVx: 0,
        lungeVy: 0,
        lungeDealtDamage: false,
        knockVx: 0,
        knockVy: 0,
        knockTimer: 0,
        burnTicks: 0,
        burnTimer: 0,
        chillTimer: 0,
        hpBg,
        hpFill,
        telegraphIcon,
        dead: false,
      });
    }
  }

  getRollVelocity(): { vx: number; vy: number } | null {
    if (this.rollActiveMs <= 0) return null;
    return { vx: this.rollVx, vy: this.rollVy };
  }

  getShadowEchoPosition(): { x: number; y: number } | null {
    if (!this.shadowEcho || this.shadowEcho.remainingMs <= 0) return null;
    return { x: this.shadowEcho.x, y: this.shadowEcho.y };
  }

  isRolling(): boolean {
    return this.rollActiveMs > 0;
  }

  /** Trigger a snappy Space dodge-roll with brief i-frames */
  tryDodgeRoll(moveDx: number, moveDy: number): boolean {
    if (this.rollCooldownMs > 0 || this.rollActiveMs > 0 || this.recoveringFromDefeat) {
      return false;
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
    const rollSpeed = 182;
    this.rollVx = (dx / len) * rollSpeed;
    this.rollVy = (dy / len) * rollSpeed;
    this.rollActiveMs = 200;
    this.rollCooldownMs = 460;
    this.playerInvulnMs = Math.max(this.playerInvulnMs, 260);
    this.rollGhostTick = 0;

    this.callbacks.onAudioEvent?.('dodge');
    this.spawnDustBurst(this.player.x, this.player.y - 2, 0xe8d9be, 5);
    return true;
  }

  /** Trigger an instant on-map melee combo slash or ranged shot */
  tryPrimaryAttack(aimWorldX?: number, aimWorldY?: number): boolean {
    if (this.isSafeZone || this.attackCooldownMs > 0 || this.rollActiveMs > 0 || this.recoveringFromDefeat) {
      return false;
    }

    const stats = useGameStore.getState().getCombatStats();
    const { dx, dy } = this.computeAimVector(aimWorldX, aimWorldY);

    if (stats.weaponVisual === 'bow' || stats.weaponVisual === 'staff') {
      this.attackCooldownMs = 320;
      const isStaff = stats.weaponVisual === 'staff';
      const tex = isStaff ? 'fx_projectile_arcane' : 'fx_projectile_arrow';
      const proj = this.scene.add
        .image(this.player.x + dx * 10, this.player.y - 10 + dy * 10, tex)
        .setDepth(1560);
      proj.setRotation(Math.atan2(dy, dx));
      this.projectiles.push({
        sprite: proj,
        vx: dx * 215,
        vy: dy * 215,
        lifeMs: 650,
        damage: Math.round(stats.attack * (isStaff ? 1.05 : 1.0)),
        element: stats.weaponRune,
        fromRune: false,
        hitEnemyIds: new Set(),
      });
      this.callbacks.onAudioEvent?.('shoot');
      return true;
    }

    // Snappy 3-hit melee crescent slash (Minish Cap feel!)
    this.comboStep = (this.comboStep + 1) % 3;
    const isFinisher = this.comboStep === 0;
    this.comboResetMs = 820;
    this.attackCooldownMs = isFinisher ? 310 : 210;

    const sx = this.player.x + dx * 14;
    const sy = this.player.y - 10 + dy * 14;
    const slash = this.scene.add
      .image(sx, sy, isFinisher ? 'fx_slash_finisher' : 'fx_slash_arc')
      .setDepth(1580)
      .setRotation(Math.atan2(dy, dx))
      .setScale(isFinisher ? 1.25 : 1.0);
    if (this.comboStep === 2) {
      slash.setFlipY(true);
    }

    this.scene.tweens.add({
      targets: slash,
      alpha: 0,
      scaleX: isFinisher ? 1.45 : 1.18,
      scaleY: isFinisher ? 1.45 : 1.18,
      duration: 145,
      ease: 'Quad.easeOut',
      onComplete: () => slash.destroy(),
    });

    this.callbacks.onAudioEvent?.('slash');

    const baseDmg = Math.round(stats.attack * (isFinisher ? 1.38 : 1.0));
    const reach = isFinisher ? 36 : 30;
    let landed = false;

    for (const enemy of this.enemies) {
      if (enemy.dead) continue;
      const ex = enemy.sprite.x - this.player.x;
      const ey = enemy.sprite.y - this.player.y;
      const dist = Math.hypot(ex, ey);
      if (dist > reach) continue;
      // Generous 140-degree front cone check
      const dot = dist > 1 ? (ex * dx + ey * dy) / dist : 1;
      if (dot < -0.15 && dist > 14) continue;

      this.damageEnemy(enemy, baseDmg, stats.weaponRune, dx, dy, isFinisher);
      landed = true;
    }

    if (landed && isFinisher) {
      this.hitStopMs = 40;
      this.scene.cameras.main.shake(90, 0.004);
    }
    return true;
  }

  /** Direct Zelda-style Elemental Rune cast (Fire / Frost / Shadow) — works in combat & puzzles! */
  tryCastRune(aimWorldX?: number, aimWorldY?: number): boolean {
    if (this.runeCooldownMs > 0 || this.recoveringFromDefeat) return false;
    const st = useGameStore.getState();
    const element = st.activeRune;
    if (element === 'none') {
      st.pushToast('No elemental rune attuned yet', 'clue');
      return false;
    }

    this.runeCooldownMs = element === 'shadow' ? 650 : 420;
    const { dx, dy } = this.computeAimVector(aimWorldX, aimWorldY);
    const stats = st.getCombatStats();
    this.callbacks.onAudioEvent?.('rune', element);

    gameEvents.emit('action:runeCast', {
      element,
      x: this.player.x,
      y: this.player.y - 8,
      dx,
      dy,
    });

    if (element === 'shadow') {
      this.spawnShadowEcho(this.player.x, this.player.y);
      return true;
    }

    // Fire or Frost projectile that interacts with BOTH enemies AND dungeon puzzles!
    const tex = element === 'fire' ? 'fx_rune_fire' : 'fx_rune_frost';
    const speed = element === 'fire' ? 182 : 196;
    const proj = this.scene.add
      .image(this.player.x + dx * 10, this.player.y - 10 + dy * 10, tex)
      .setDepth(1570)
      .setRotation(Math.atan2(dy, dx));

    this.projectiles.push({
      sprite: proj,
      vx: dx * speed,
      vy: dy * speed,
      lifeMs: 820,
      damage: Math.max(8, Math.round(stats.attack * 0.92)),
      element,
      fromRune: true,
      hitEnemyIds: new Set(),
    });
    return true;
  }

  private spawnShadowEcho(x: number, y: number): void {
    if (this.shadowEcho) {
      this.shadowEcho.sprite.destroy();
      this.shadowEcho.halo.destroy();
    }
    const halo = this.scene.add
      .image(x, y - 6, 'fx_halo_sm')
      .setTint(0xa864f5)
      .setAlpha(0.75)
      .setDepth(y - 2);
    const sprite = this.scene.add
      .image(x, y, 'fx_shadow_echo')
      .setOrigin(0.5, 0.85)
      .setAlpha(0.88)
      .setDepth(y);

    const durationMs = 9500;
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

  private damageEnemy(
    enemy: ActiveEnemy,
    rawDamage: number,
    element: RuneElement,
    knockDx: number,
    knockDy: number,
    isCrit: boolean,
  ): void {
    const weakBonus = element !== 'none' && enemy.def.weakElement === element ? 1.5 : 1.0;
    const finalDmg = Math.max(2, Math.round(rawDamage * weakBonus - enemy.def.defense * 0.6));
    enemy.hp = Math.max(0, enemy.hp - finalDmg);
    enemy.hpBg.setVisible(true);
    enemy.hpFill.setVisible(true);

    // Elemental status reactions
    if (element === 'fire') {
      enemy.burnTicks = 3;
      enemy.burnTimer = 900;
      this.spawnDustBurst(enemy.sprite.x, enemy.sprite.y - 12, 0xff8c38, 6);
    } else if (element === 'frost') {
      enemy.chillTimer = 3600;
      this.spawnDustBurst(enemy.sprite.x, enemy.sprite.y - 12, 0x7ae2ff, 6);
    } else if (element === 'shadow') {
      const heal = Math.max(2, Math.round(finalDmg * 0.25));
      useGameStore.getState().healPlayer(heal);
      this.spawnFloatingText(this.player.x, this.player.y - 26, `+${heal}`, '#c799ff');
    }

    // Crisp knockback (boss resists knockback slightly)
    const kbForce = enemy.def.isBoss ? 52 : 110;
    enemy.knockVx = knockDx * kbForce;
    enemy.knockVy = knockDy * kbForce;
    enemy.knockTimer = enemy.def.isBoss ? 90 : 140;

    // Brief hit flash
    enemy.sprite.setTintFill(0xffffff);
    this.scene.time.delayedCall(70, () => {
      if (!enemy.dead && enemy.sprite.active) {
        if (enemy.chillTimer > 0) enemy.sprite.setTint(0x9ee8ff);
        else enemy.sprite.clearTint();
      }
    });

    const color =
      weakBonus > 1
        ? '#ffe875'
        : isCrit
          ? '#ffd166'
          : element === 'fire'
            ? '#ff9848'
            : element === 'frost'
              ? '#8ce6ff'
              : '#fff5e0';
    this.spawnFloatingText(
      enemy.sprite.x,
      enemy.sprite.y - 28,
      `${finalDmg}${weakBonus > 1 ? '!' : ''}`,
      color,
    );
    this.callbacks.onAudioEvent?.(isCrit || weakBonus > 1 ? 'crit' : 'hit');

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
    enemy.telegraphIcon.destroy();
    enemy.sprite.setVelocity(0, 0);

    const st = useGameStore.getState();
    st.markSpawnDefeated(enemy.spawnKey);
    st.applyEffects([{ type: 'addGold', amount: enemy.def.rewardGold }]);

    if (enemy.def.dropItems.length > 0) {
      const drops = enemy.def.isBoss
        ? enemy.def.dropItems
        : [enemy.def.dropItems[Math.floor(Math.random() * enemy.def.dropItems.length)]!];
      for (const dropId of drops) {
        st.addItem(dropId, 1);
        const item = ITEM_REGISTRY[dropId];
        if (item) {
          st.pushToast(`Looted ${item.name}`, 'clue');
        }
      }
    }

    if (enemy.def.isBoss) {
      st.setBossHud(null);
      st.setFlag(`defeated_${enemy.def.id}`, true);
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

    // Slight flash + knock nudge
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

  update(delta: number, locked: boolean): void {
    if (this.hitStopMs > 0) {
      this.hitStopMs = Math.max(0, this.hitStopMs - delta);
      return;
    }

    if (this.attackCooldownMs > 0) this.attackCooldownMs = Math.max(0, this.attackCooldownMs - delta);
    if (this.comboResetMs > 0) {
      this.comboResetMs = Math.max(0, this.comboResetMs - delta);
      if (this.comboResetMs === 0) this.comboStep = 0;
    }
    if (this.runeCooldownMs > 0) this.runeCooldownMs = Math.max(0, this.runeCooldownMs - delta);
    if (this.rollCooldownMs > 0) this.rollCooldownMs = Math.max(0, this.rollCooldownMs - delta);
    if (this.playerInvulnMs > 0) {
      this.playerInvulnMs = Math.max(0, this.playerInvulnMs - delta);
      this.player.setAlpha(this.playerInvulnMs > 0 && Math.floor(this.playerInvulnMs / 65) % 2 === 0 ? 0.58 : 1);
    } else if (this.player.alpha !== 1) {
      this.player.setAlpha(1);
    }

    // Active Dodge-Roll timer + crisp pixel afterimage trail
    if (this.rollActiveMs > 0) {
      this.rollActiveMs = Math.max(0, this.rollActiveMs - delta);
      this.rollGhostTick += delta;
      if (this.rollGhostTick >= 55) {
        this.rollGhostTick = 0;
        const ghost = this.scene.add
          .image(this.player.x, this.player.y, this.player.texture.key, this.player.frame.name)
          .setOrigin(0.5, 0.85)
          .setAlpha(0.45)
          .setTint(0xd9e8ff)
          .setDepth(this.player.y - 1);
        this.scene.tweens.add({
          targets: ghost,
          alpha: 0,
          duration: 180,
          onComplete: () => ghost.destroy(),
        });
      }
    }

    // Update Shadow Echo (pulses shadow damage + lingers to hold down dungeon plates!)
    if (this.shadowEcho) {
      this.shadowEcho.remainingMs -= delta;
      this.shadowEcho.pulseTimer -= delta;
      const pulseAlpha = this.shadowEcho.remainingMs < 1500
        ? (Math.floor(this.shadowEcho.remainingMs / 120) % 2 === 0 ? 0.35 : 0.85)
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
            this.damageEnemy(enemy, 7, 'shadow', 0, 0, false);
          }
        }
      }

      if (this.shadowEcho.remainingMs <= 0) {
        this.shadowEcho.sprite.destroy();
        this.shadowEcho.halo.destroy();
        this.shadowEcho = null;
      }
    }

    // Update active projectiles (arrows, arcane orbs, Fire & Frost runes!)
    this.updateProjectiles(delta);

    // Update enemies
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

      // Let PuzzleSystem react at the exact moment a Fire or Frost bolt hits a brazier/waterfall!
      if (!destroy && p.fromRune && (p.element === 'fire' || p.element === 'frost')) {
        if (this.callbacks.onRuneProjectileStep?.(p.element, p.sprite.x, p.sprite.y)) {
          destroy = true;
        }
      }

      // Check enemy collision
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
            this.damageEnemy(enemy, p.damage, p.element, p.vx / len, p.vy / len, false);
            destroy = true;
            break;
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

  private updateEnemies(delta: number): void {
    const px = this.player.x;
    const py = this.player.y;
    let bossInRange = false;

    for (const e of this.enemies) {
      if (e.dead) continue;

      // Status ticks (Fire burn & Frost chill)
      if (e.burnTicks > 0) {
        e.burnTimer -= delta;
        if (e.burnTimer <= 0) {
          e.burnTicks -= 1;
          e.burnTimer = 950;
          this.damageEnemy(e, 5, 'none', 0, 0, false);
          if (e.dead) continue;
        }
      }
      if (e.chillTimer > 0) {
        e.chillTimer = Math.max(0, e.chillTimer - delta);
        if (e.chillTimer === 0) e.sprite.clearTint();
      }

      // Sync overhead HP bar & telegraph
      const barW = e.def.isBoss ? 28 : 20;
      const barY = e.sprite.y - (e.def.isBoss ? 44 : 36);
      e.hpBg.setPosition(Math.round(e.sprite.x), Math.round(barY));
      e.hpFill.setPosition(Math.round(e.sprite.x - barW / 2), Math.round(barY));
      e.hpFill.width = Math.max(1, Math.round((e.hp / e.maxHp) * barW));
      e.telegraphIcon.setPosition(Math.round(e.sprite.x), Math.round(barY - 8));
      e.sprite.setDepth(e.sprite.y);

      if (e.knockTimer > 0) {
        e.knockTimer -= delta;
        e.sprite.setVelocity(e.knockVx, e.knockVy);
        continue;
      }

      const dist = Phaser.Math.Distance.Between(e.sprite.x, e.sprite.y, px, py);
      const aggroRange = e.def.isBoss ? 148 : 108;
      const attackRange = e.def.isBoss ? 42 : 32;
      const baseSpeed = (e.def.speed ?? (e.def.isBoss ? 40 : 45)) * (e.chillTimer > 0 ? 0.52 : 1);

      if (e.def.isBoss && dist < 175) {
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

      if (e.state === 'patrol') {
        e.telegraphIcon.setVisible(false);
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
        if (dist > aggroRange * 1.75) {
          e.state = 'patrol';
          e.sprite.setVelocity(0, 0);
          continue;
        }
        if (dist <= attackRange) {
          // Enter unmistakable Minish Cap telegraph wind-up!
          e.state = 'telegraph';
          e.stateTimer = e.def.isBoss ? 600 : 520;
          e.sprite.setVelocity(0, 0);
          const dx = px - e.sprite.x;
          const dy = py - e.sprite.y;
          const len = Math.hypot(dx, dy) || 1;
          const lungeSpeed = e.def.isBoss ? 128 : 138;
          e.lungeVx = (dx / len) * lungeSpeed;
          e.lungeVy = (dy / len) * lungeSpeed;
          e.lungeDealtDamage = false;
          this.updateEnemyFacing(e, dx, dy, false);
          e.telegraphIcon.setVisible(true);
          e.sprite.setTint(0xffb5a3);
          continue;
        }
        const dx = px - e.sprite.x;
        const dy = py - e.sprite.y;
        const len = Math.hypot(dx, dy) || 1;
        e.sprite.setVelocity((dx / len) * baseSpeed, (dy / len) * baseSpeed);
        this.updateEnemyFacing(e, dx, dy, true);
      } else if (e.state === 'telegraph') {
        e.stateTimer -= delta;
        e.sprite.setVelocity(0, 0);
        if (e.stateTimer <= 0) {
          e.state = 'lunge';
          e.stateTimer = 210;
          e.telegraphIcon.setVisible(false);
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
          // Boss finishes its lunge with a telegraphed floor shockwave dust ring!
          if (e.def.isBoss) {
            this.spawnDustBurst(e.sprite.x, e.sprite.y - 4, 0xf2c25c, 10);
            if (!e.lungeDealtDamage && dist <= 38) {
              e.lungeDealtDamage = true;
              this.damagePlayer(e.def.attack, e.sprite.x, e.sprite.y);
            }
          }
          e.state = 'recover';
          e.stateTimer = e.def.isBoss ? 780 : 680;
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
        .image(x, y, 'fx_pixel')
        .setTint(tint)
        .setDepth(1610);
      this.scene.tweens.add({
        targets: dot,
        x: x + Math.cos(ang) * dist,
        y: y + Math.sin(ang) * dist - 4,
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
      y: y - 16,
      alpha: 0,
      duration: 620,
      ease: 'Quad.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  destroy(): void {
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
        e.telegraphIcon.destroy();
      }
    }
    this.enemies = [];
    useGameStore.getState().setBossHud(null);
  }
}
