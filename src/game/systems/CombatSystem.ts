import Phaser from 'phaser';
import { ITEM_BY_ID } from '@/data/items';
import { ENEMY_REGISTRY } from '@/data/registries';
import { ensureCharacterSheet } from '@/game/art/characterCompositor';
import { TILE_SIZE } from '@/game/art/tilesetBuilder';
import { gameEvents } from '@/game/events';
import { useGameStore } from '@/store/gameStore';
import type { EnemyDefinition, MapEnemySpawn, RuneElement } from '@/types/game';

export interface RoamingEnemy {
  spawnId: string;
  def: EnemyDefinition;
  sprite: Phaser.Physics.Arcade.Sprite;
  sheetKey: string;
  homeX: number;
  homeY: number;
  patrolRadius: number;
  patrolAngle: number;
  defeated: boolean;
}

/**
 * Seamless on-map Chrono Trigger / Sea of Stars turn-based + timed-hit combat system.
 * Battles happen directly on the live map with zero screen cut:
 * - Camera zooms gently onto the skirmish
 * - Attack / Weapon Skill triggers a golden Timed Crit sweet spot
 * - Enemy wind-up triggers a cyan Timed Parry sweet spot
 * - Fire / Frost / Shadow runes unleash elemental effects & particles
 */
export class CombatSystem {
  private scene: Phaser.Scene;
  readonly enemies: RoamingEnemy[] = [];

  private player!: Phaser.Physics.Arcade.Sprite;
  private getPlayerSheetKey!: () => string;
  private getBaseZoom: () => number = () => 2;

  private activeEnemy: RoamingEnemy | null = null;
  private playerOrigin = { x: 0, y: 0 };
  private enemyOrigin = { x: 0, y: 0 };
  private pendingAttackKind: 'attack' | 'skill' = 'attack';
  private timingElapsed = 0;
  private timingDuration = 900;
  private timingHitSuccess = false;
  private unsubEvents: Array<() => void> = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  bindPlayer(
    player: Phaser.Physics.Arcade.Sprite,
    getSheetKey: () => string,
    getBaseZoom?: () => number,
  ): void {
    this.player = player;
    this.getPlayerSheetKey = getSheetKey;
    if (getBaseZoom) this.getBaseZoom = getBaseZoom;

    this.unsubEvents.push(
      gameEvents.on('combat:playerAction', (action) => this.handlePlayerAction(action)),
      gameEvents.on('combat:timingTap', () => this.handleTimingTap()),
    );
  }

  destroy(): void {
    this.unsubEvents.forEach((fn) => fn());
    this.unsubEvents = [];
  }

  spawnEnemies(spawns: MapEnemySpawn[] = [], mapId: string): void {
    const defeatedMap = useGameStore.getState().defeatedSpawns;

    for (const sp of spawns) {
      const uniqueKey = `${mapId}:${sp.spawnId}`;
      if (defeatedMap[uniqueKey]) continue;

      const def = ENEMY_REGISTRY[sp.enemyId];
      if (!def) continue;

      const sheetKey = ensureCharacterSheet(this.scene, def.appearance);
      const px = sp.tileX * TILE_SIZE + 8;
      const py = sp.tileY * TILE_SIZE + 8;

      const sprite = this.scene.physics.add.sprite(px, py, sheetKey, 0);
      sprite.setOrigin(0.5, 0.85);
      sprite.setDepth(py);
      sprite.play(`${sheetKey}_idle_down`);

      this.enemies.push({
        spawnId: uniqueKey,
        def,
        sprite,
        sheetKey,
        homeX: px,
        homeY: py,
        patrolRadius: sp.patrolRadius ?? 18,
        patrolAngle: Math.random() * Math.PI * 2,
        defeated: false,
      });
    }
  }

  update(delta: number, isLocked: boolean): void {
    const store = useGameStore.getState();

    // 1. Update active timed-hit / timed-parry bar sweep
    if (store.combat && (store.combat.phase === 'player_timing' || store.combat.phase === 'enemy_windup')) {
      this.timingElapsed += delta;
      const progress = Math.min(1, this.timingElapsed / this.timingDuration);
      store.patchCombat({ timingProgress: progress });

      if (progress >= 1) {
        if (store.combat.phase === 'player_timing') {
          this.resolvePlayerStrike();
        } else if (store.combat.phase === 'enemy_windup') {
          this.resolveEnemyStrike();
        }
      }
      return;
    }

    if (store.combat || isLocked) return;

    // 2. Gentle overworld patrol & proximity ambush trigger
    for (const en of this.enemies) {
      if (en.defeated) continue;

      en.patrolAngle += (delta / 1000) * 0.75;
      const targetX = en.homeX + Math.cos(en.patrolAngle) * en.patrolRadius;
      const targetY = en.homeY + Math.sin(en.patrolAngle * 0.7) * (en.patrolRadius * 0.45);
      const dx = targetX - en.sprite.x;
      const dy = targetY - en.sprite.y;
      en.sprite.x += dx * 0.03;
      en.sprite.y += dy * 0.03;
      en.sprite.setDepth(en.sprite.y);

      const dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
      en.sprite.play(`${en.sheetKey}_walk_${dir}`, true);

      const dist = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        en.sprite.x,
        en.sprite.y,
      );
      if (dist < 24) {
        this.startBattle(en);
        break;
      }
    }
  }

  startBattle(enemy: RoamingEnemy): void {
    if (this.activeEnemy || enemy.defeated) return;
    this.activeEnemy = enemy;
    this.player.setVelocity(0, 0);

    const midX = (this.player.x + enemy.sprite.x) / 2;
    const midY = (this.player.y + enemy.sprite.y) / 2;
    this.playerOrigin = { x: midX - 28, y: midY };
    this.enemyOrigin = { x: midX + 28, y: midY };

    // Smooth Chrono Trigger-style slide into stance right on the live map!
    this.scene.tweens.add({
      targets: this.player,
      x: this.playerOrigin.x,
      y: this.playerOrigin.y,
      duration: 280,
      ease: 'Quad.easeOut',
    });
    this.scene.tweens.add({
      targets: enemy.sprite,
      x: this.enemyOrigin.x,
      y: this.enemyOrigin.y,
      duration: 280,
      ease: 'Quad.easeOut',
    });

    this.player.play(`${this.getPlayerSheetKey()}_idle_right`, true);
    enemy.sprite.play(`${enemy.sheetKey}_idle_left`, true);
    this.player.setDepth(midY + 2);
    enemy.sprite.setDepth(midY + 2);

    // Gentle cinematic zoom toward battle midpoint (no screen cut!)
    const cam = this.scene.cameras.main;
    cam.stopFollow();
    cam.pan(midX, midY, 320, 'Sine.easeOut');
    cam.zoomTo(this.getBaseZoom() * 1.25, 320, 'Sine.easeOut');

    useGameStore.getState().setCombat({
      enemyId: enemy.def.id,
      enemyName: enemy.def.name,
      enemyHp: enemy.def.maxHp,
      enemyMaxHp: enemy.def.maxHp,
      enemyAttack: enemy.def.attack,
      enemyDefense: enemy.def.defense,
      phase: 'player_menu',
      log: `${enemy.def.name} blocks the trail! Choose your move.`,
      playerGuarding: false,
      enemyBurnTurns: 0,
      enemyChilledTurns: 0,
      timingProgress: 0,
      timingKind: null,
      timingResolved: false,
      lastFeedback: null,
      rewardGold: enemy.def.rewardGold,
      rewardItems: enemy.def.dropItems,
    });
  }

  private handlePlayerAction(action: {
    kind: 'attack' | 'skill' | 'guard' | 'flee' | 'item';
    itemInstanceId?: string;
  }): void {
    const store = useGameStore.getState();
    const combat = store.combat;
    if (!combat || combat.phase !== 'player_menu' || !this.activeEnemy) return;

    if (action.kind === 'flee') {
      store.patchCombat({ phase: 'animating', log: 'You slip cleanly out of reach!' });
      this.scene.time.delayedCall(450, () => this.endBattle(false, true));
      return;
    }

    if (action.kind === 'guard') {
      this.spawnFloatingText(this.player.x, this.player.y - 24, 'GUARD UP', '#9ce0ff');
      store.patchCombat({
        phase: 'animating',
        playerGuarding: true,
        log: 'You brace your stance, ready to turn the next blow.',
      });
      this.scene.time.delayedCall(520, () => this.beginEnemyTurn());
      return;
    }

    if (action.kind === 'item' && action.itemInstanceId) {
      const ok = store.useConsumable(action.itemInstanceId);
      if (!ok) return;
      this.spawnSparkBurst(this.player.x, this.player.y - 12, 0x8ef096, 8);
      this.spawnFloatingText(this.player.x, this.player.y - 24, '+HEAL', '#8ef096');
      store.patchCombat({
        phase: 'animating',
        playerGuarding: false,
        log: 'Warm cider steadies your breath.',
      });
      this.scene.time.delayedCall(560, () => this.beginEnemyTurn());
      return;
    }

    // Attack or Weapon Skill -> start golden Timed Crit sweep!
    this.pendingAttackKind = action.kind === 'skill' ? 'skill' : 'attack';
    this.timingElapsed = 0;
    this.timingDuration = action.kind === 'skill' ? 860 : 940;
    this.timingHitSuccess = false;

    const stats = store.getCombatStats();
    store.patchCombat({
      phase: 'player_timing',
      playerGuarding: false,
      timingKind: 'crit',
      timingProgress: 0,
      timingResolved: false,
      lastFeedback: null,
      log:
        action.kind === 'skill'
          ? `Channeling ${stats.skillName} — tap [SPACE] in the gold zone for a CRIT!`
          : 'Lunging forward — tap [SPACE] in the gold zone for a CRIT!',
    });

    // Visually lunge hero forward toward enemy
    this.scene.tweens.add({
      targets: this.player,
      x: this.enemyOrigin.x - 16,
      duration: 240,
      ease: 'Quad.easeOut',
    });
  }

  private handleTimingTap(): void {
    const store = useGameStore.getState();
    const combat = store.combat;
    if (!combat || combat.timingResolved) return;

    const p = combat.timingProgress;
    if (combat.phase === 'player_timing') {
      const hit = p >= 0.56 && p <= 0.86;
      this.timingHitSuccess = hit;
      store.patchCombat({
        timingResolved: true,
        lastFeedback: hit ? 'TIMED CRIT!' : 'GOOD HIT',
      });
      this.resolvePlayerStrike();
    } else if (combat.phase === 'enemy_windup') {
      const hit = p >= 0.54 && p <= 0.86;
      this.timingHitSuccess = hit;
      store.patchCombat({
        timingResolved: true,
        lastFeedback: hit ? 'PARRIED!' : 'MISSED PARRY',
      });
      this.resolveEnemyStrike();
    }
  }

  private resolvePlayerStrike(): void {
    const store = useGameStore.getState();
    const combat = store.combat;
    const enemy = this.activeEnemy;
    if (!combat || !enemy || combat.phase !== 'player_timing') return;

    const stats = store.getCombatStats();
    const baseMult = this.pendingAttackKind === 'skill' ? 1.38 : 1.0;
    const critMult = this.timingHitSuccess ? 1.5 : 1.0;
    const rawDamage = Math.max(
      2,
      Math.round((stats.attack * baseMult - combat.enemyDefense * 0.55) * critMult),
    );

    const nextEnemyHp = Math.max(0, combat.enemyHp - rawDamage);
    const rune: RuneElement = stats.weaponRune;

    // Elemental rune visual & tactical effects!
    let extraNote = '';
    let nextBurn = combat.enemyBurnTurns;
    let nextChill = combat.enemyChilledTurns;
    let sparkColor = this.timingHitSuccess ? 0xffe27a : 0xfff5d6;

    if (rune === 'fire') {
      nextBurn = 2;
      sparkColor = 0xff7830;
      extraNote = ' • Ignited (Burn)!';
    } else if (rune === 'frost') {
      nextChill = 2;
      sparkColor = 0x5cd2fa;
      extraNote = ' • Chilled (-ATK)!';
    } else if (rune === 'shadow') {
      const drain = Math.max(2, Math.round(rawDamage * 0.3));
      store.healPlayer(drain);
      sparkColor = 0xb56bf7;
      extraNote = ` • Drained +${drain} HP!`;
      this.spawnFloatingText(this.player.x, this.player.y - 26, `+${drain}`, '#d79eff');
    }

    // Impact juice: hit-stop shake + spark burst + enemy flash + floating damage number
    this.spawnSparkBurst(enemy.sprite.x, enemy.sprite.y - 14, sparkColor, this.timingHitSuccess ? 14 : 8);
    this.spawnFloatingText(
      enemy.sprite.x,
      enemy.sprite.y - 28,
      this.timingHitSuccess ? `${rawDamage}! CRIT` : `${rawDamage}`,
      this.timingHitSuccess ? '#ffe27a' : '#ffffff',
    );
    enemy.sprite.setTintFill(0xffffff);
    this.scene.time.delayedCall(90, () => enemy.sprite.clearTint());
    if (this.timingHitSuccess) {
      this.scene.cameras.main.shake(110, 0.005);
    }

    // Return hero to battle stance
    this.scene.tweens.add({
      targets: this.player,
      x: this.playerOrigin.x,
      duration: 240,
      ease: 'Quad.easeOut',
    });

    store.patchCombat({
      phase: 'animating',
      enemyHp: nextEnemyHp,
      enemyBurnTurns: nextBurn,
      enemyChilledTurns: nextChill,
      timingKind: null,
      timingProgress: 0,
      log: `${this.timingHitSuccess ? 'TIMED CRIT! ' : ''}Dealt ${rawDamage} damage${extraNote}`,
    });

    if (nextEnemyHp <= 0) {
      this.scene.time.delayedCall(580, () => this.handleVictory());
    } else {
      this.scene.time.delayedCall(660, () => this.beginEnemyTurn());
    }
  }

  private beginEnemyTurn(): void {
    const store = useGameStore.getState();
    const combat = store.combat;
    const enemy = this.activeEnemy;
    if (!combat || !enemy) return;

    // Apply Fire Burn DOT first
    if (combat.enemyBurnTurns > 0) {
      const burnDmg = 4;
      const hpAfterBurn = Math.max(0, combat.enemyHp - burnDmg);
      this.spawnSparkBurst(enemy.sprite.x, enemy.sprite.y - 14, 0xff7830, 8);
      this.spawnFloatingText(enemy.sprite.x, enemy.sprite.y - 26, `-${burnDmg} BURN`, '#ff9947');
      store.patchCombat({
        enemyHp: hpAfterBurn,
        enemyBurnTurns: combat.enemyBurnTurns - 1,
      });
      if (hpAfterBurn <= 0) {
        this.scene.time.delayedCall(540, () => this.handleVictory());
        return;
      }
    }

    // Telegraph enemy strike -> cyan Timed Parry sweep!
    this.timingElapsed = 0;
    this.timingDuration = 940;
    this.timingHitSuccess = false;

    store.patchCombat({
      phase: 'enemy_windup',
      timingKind: 'parry',
      timingProgress: 0,
      timingResolved: false,
      lastFeedback: null,
      log: `${enemy.def.name} winds up — tap [SPACE] in the blue zone to PARRY!`,
    });

    this.scene.tweens.add({
      targets: enemy.sprite,
      x: this.playerOrigin.x + 16,
      duration: 280,
      ease: 'Quad.easeOut',
    });
  }

  private resolveEnemyStrike(): void {
    const store = useGameStore.getState();
    const combat = store.combat;
    const enemy = this.activeEnemy;
    if (!combat || !enemy || combat.phase !== 'enemy_windup') return;

    const stats = store.getCombatStats();
    let incoming = Math.max(2, combat.enemyAttack - Math.round(stats.defense * 0.6));
    if (combat.enemyChilledTurns > 0) {
      incoming = Math.max(1, Math.round(incoming * 0.72));
    }
    if (combat.playerGuarding) {
      incoming = Math.max(1, Math.round(incoming * 0.5));
    }
    if (this.timingHitSuccess) {
      incoming = Math.max(1, Math.round(incoming * 0.45));
    }

    store.damagePlayer(incoming);
    this.spawnSparkBurst(
      this.player.x,
      this.player.y - 14,
      this.timingHitSuccess ? 0x70d9ff : 0xf25c6e,
      this.timingHitSuccess ? 12 : 8,
    );
    this.spawnFloatingText(
      this.player.x,
      this.player.y - 28,
      this.timingHitSuccess ? `PARRY! -${incoming}` : `-${incoming}`,
      this.timingHitSuccess ? '#8ce3ff' : '#ff7b89',
    );

    this.player.setTintFill(this.timingHitSuccess ? 0x99e8ff : 0xff99a6);
    this.scene.time.delayedCall(90, () => this.player.clearTint());

    // Return enemy to stance
    this.scene.tweens.add({
      targets: enemy.sprite,
      x: this.enemyOrigin.x,
      duration: 240,
      ease: 'Quad.easeOut',
    });

    const playerHpAfter = useGameStore.getState().hp;
    if (playerHpAfter <= 0) {
      store.patchCombat({
        phase: 'defeat',
        timingKind: null,
        log: 'You stagger back—retreating safely to Alderbrook to catch your breath.',
      });
      this.scene.time.delayedCall(1200, () => this.handleDefeat());
      return;
    }

    store.patchCombat({
      phase: 'player_menu',
      playerGuarding: false,
      enemyChilledTurns: Math.max(0, combat.enemyChilledTurns - 1),
      timingKind: null,
      timingProgress: 0,
      log: this.timingHitSuccess
        ? `Parried! Took only ${incoming} damage. Your move!`
        : `${enemy.def.name} struck for ${incoming} damage. Your move!`,
    });
  }

  private handleVictory(): void {
    const store = useGameStore.getState();
    const enemy = this.activeEnemy;
    const combat = store.combat;
    if (!enemy || !combat) return;

    enemy.defeated = true;
    store.markSpawnDefeated(enemy.spawnId);
    this.spawnSparkBurst(enemy.sprite.x, enemy.sprite.y - 12, 0xffe285, 18);
    this.scene.tweens.add({
      targets: enemy.sprite,
      alpha: 0,
      y: enemy.sprite.y - 10,
      duration: 420,
      onComplete: () => enemy.sprite.destroy(),
    });

    store.applyEffects([{ type: 'addGold', amount: combat.rewardGold }]);
    const itemNames: string[] = [];
    for (const itemId of combat.rewardItems) {
      store.addItem(itemId, 1);
      const def = ITEM_BY_ID[itemId];
      if (def) itemNames.push(def.name);
    }

    const lootLine =
      itemNames.length > 0
        ? `Victory! Found +${combat.rewardGold}g and ${itemNames.join(', ')}!`
        : `Victory! Claimed +${combat.rewardGold}g.`;

    store.patchCombat({
      phase: 'victory',
      log: lootLine,
    });
    store.pushToast(lootLine, 'gold');

    this.scene.time.delayedCall(1250, () => this.endBattle(true, false));
  }

  private handleDefeat(): void {
    const store = useGameStore.getState();
    store.healPlayer(store.maxHp);
    this.endBattle(false, true);
    store.travelToMap('alderbrook', 'south_gate');
    store.showExamine(
      'Back at Alderbrook',
      'Mirella’s warm spiced cider and a quiet bench bring your strength back. Consider reforging your gear at Bram’s Forge or stocking up at Corin’s stall before heading back up the ridge!',
    );
  }

  private endBattle(_won: boolean, fled: boolean): void {
    if (fled && this.activeEnemy && !this.activeEnemy.defeated) {
      // Nudge player slightly away from enemy after fleeing so they don't immediately re-trigger
      this.player.y += 28;
    }
    this.activeEnemy = null;
    useGameStore.getState().setCombat(null);

    const cam = this.scene.cameras.main;
    cam.zoomTo(this.getBaseZoom(), 280, 'Sine.easeOut');
    cam.startFollow(this.player, true, 0.12, 0.12);
  }

  private spawnSparkBurst(x: number, y: number, tint: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const sp = this.scene.add.image(x, y, 'fx_pixel');
      sp.setTint(tint);
      sp.setDepth(1720);
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const dist = 12 + Math.random() * 18;
      this.scene.tweens.add({
        targets: sp,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        alpha: 0,
        scale: 1.5,
        duration: 380 + Math.random() * 160,
        ease: 'Quad.easeOut',
        onComplete: () => sp.destroy(),
      });
    }
  }

  private spawnFloatingText(x: number, y: number, msg: string, color: string): void {
    const txt = this.scene.add
      .text(x, y, msg, {
        fontFamily: 'Silkscreen, monospace',
        fontSize: '9px',
        color,
        stroke: '#211412',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(1750);

    this.scene.tweens.add({
      targets: txt,
      y: y - 18,
      alpha: 0,
      duration: 820,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
  }
}
