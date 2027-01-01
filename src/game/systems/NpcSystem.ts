import Phaser from 'phaser';
import { NPC_REGISTRY } from '@/data/registries';
import { ensureCharacterSheet } from '@/game/art/characterCompositor';
import { TILE_SIZE } from '@/game/art/tilesetBuilder';
import { useGameStore } from '@/store/gameStore';
import { evaluateWhen } from '@/systems/narrative';
import type {
  Direction,
  MapNpcSpawn,
  NpcDefinition,
  NpcWaypoint,
  TimeOfDay,
} from '@/types/game';
import type { AmbianceSystem } from './AmbianceSystem';

const STROLL_SPEED_PX = 24;
const DEFAULT_PAUSE_MIN_MS = 3200;
const DEFAULT_PAUSE_MAX_MS = 4800;

export interface ActiveNpc {
  def: NpcDefinition;
  spawn: MapNpcSpawn;
  sprite: Phaser.Physics.Arcade.Sprite;
  blocker: Phaser.GameObjects.Rectangle;
  sheetKey: string;
  facing: Direction;
  homeFacing: Direction;
  isDuskSlot: boolean;
  waypoints: NpcWaypoint[];
  waypointIdx: number;
  waypointPauseMs: number;
  haltCooldownMs: number;
  isMoving: boolean;
  glanceTimer: number;
  behaviorTimer: number;
  badge?: Phaser.GameObjects.Image;
}

function resolveSchedule(
  spawn: MapNpcSpawn,
  isDusk: boolean,
): { x: number; y: number; facing: Direction; waypoints: NpcWaypoint[] } {
  const anchor = isDusk ? spawn.timeAnchors?.dusk : spawn.timeAnchors?.day;
  const x = anchor?.x ?? spawn.tileX;
  const y = anchor?.y ?? spawn.tileY;
  const facing = anchor?.facing ?? spawn.facing;
  const waypoints =
    anchor?.waypoints ??
    (!isDusk || !spawn.timeAnchors?.dusk ? spawn.waypoints : undefined) ??
    [];
  return { x, y, facing, waypoints };
}

/**
 * Manages living Y-sorted NPCs with day/dusk repositioning anchors,
 * gentle idle strolls that halt on talk or bump, head-turning on approach,
 * subtle role micro-behaviors (bard notes, smith hammer), and pixel badges.
 */
export class NpcSystem {
  private scene: Phaser.Scene;
  private ambiance: AmbianceSystem;
  readonly npcs: ActiveNpc[] = [];

  constructor(scene: Phaser.Scene, ambiance: AmbianceSystem) {
    this.scene = scene;
    this.ambiance = ambiance;
  }

  spawnNpcs(
    spawns: MapNpcSpawn[],
    staticGroup: Phaser.Physics.Arcade.StaticGroup,
    isSafeZone = true,
    timeOfDay: TimeOfDay = 'golden_hour',
  ): void {
    const liveFacts = useGameStore.getState().getLiveFacts();
    const isDusk = timeOfDay === 'dusk';

    for (const sp of spawns) {
      if (sp.when && !evaluateWhen(sp.when, liveFacts)) continue;
      const def = NPC_REGISTRY[sp.npcId];
      if (!def) continue;

      const schedule = resolveSchedule(sp, isDusk);
      const sheetKey = ensureCharacterSheet(this.scene, def.appearance, {
        sheathed: isSafeZone,
        assetId: def.id,
      });
      const px = Math.round(schedule.x * TILE_SIZE + 8);
      const py = Math.round(schedule.y * TILE_SIZE + 8);

      const sprite = this.scene.physics.add.sprite(px, py, sheetKey, 0);
      sprite.setOrigin(0.5, 0.85);
      sprite.setImmovable(true);
      sprite.setDepth(py);
      sprite.play(`${sheetKey}_idle_${schedule.facing}`);

      const blocker = this.scene.add.rectangle(px, py - 2, 12, 8);
      this.scene.physics.add.existing(blocker, true);
      staticGroup.add(blocker);

      // Distinct subtle pixel badges: warm amber diamond for story companions vs. gold pouch for shops
      let badge: Phaser.GameObjects.Image | undefined;
      if (def.isCompanion) {
        badge = this.scene.add.image(px, py - 37, 'fx_badge_story').setDepth(1460);
      } else if (def.role === 'merchant') {
        badge = this.scene.add.image(px, py - 37, 'fx_badge_shop').setDepth(1460);
      }

      this.npcs.push({
        def,
        spawn: sp,
        sprite,
        blocker,
        sheetKey,
        facing: schedule.facing,
        homeFacing: schedule.facing,
        isDuskSlot: isDusk,
        waypoints: schedule.waypoints,
        waypointIdx: schedule.waypoints.length >= 2 ? 1 : 0,
        waypointPauseMs: 2800 + Math.random() * 1800,
        haltCooldownMs: 0,
        isMoving: false,
        glanceTimer: 3500 + Math.random() * 5500,
        behaviorTimer: Math.random() * 1400,
        badge,
      });
    }
  }

  /**
   * Repositions NPCs with declarative `timeAnchors` cleanly when toggling between Day and Dusk.
   */
  applyTimeOfDay(timeOfDay: TimeOfDay, player?: Phaser.Physics.Arcade.Sprite): boolean {
    const nextIsDusk = timeOfDay === 'dusk';
    let phaseChanged = false;

    for (const npc of this.npcs) {
      if (npc.isDuskSlot === nextIsDusk) continue;
      phaseChanged = true;
      npc.isDuskSlot = nextIsDusk;

      if (!npc.spawn.timeAnchors) continue;

      const schedule = resolveSchedule(npc.spawn, nextIsDusk);
      const px = Math.round(schedule.x * TILE_SIZE + 8);
      const py = Math.round(schedule.y * TILE_SIZE + 8);

      // Keep the player from getting pinned inside a freshly relocated NPC blocker
      if (player && Phaser.Math.Distance.Between(player.x, player.y, px, py) < 16) {
        const dy = player.y >= py ? 16 : -16;
        player.setPosition(Math.round(player.x), Math.round(py + dy));
      }

      this.scene.tweens.killTweensOf(npc.sprite);
      npc.sprite.setPosition(px, py);
      npc.facing = schedule.facing;
      npc.homeFacing = schedule.facing;
      npc.waypoints = schedule.waypoints;
      npc.waypointIdx = schedule.waypoints.length >= 2 ? 1 : 0;
      npc.waypointPauseMs = 2600 + Math.random() * 1600;
      npc.haltCooldownMs = 0;
      npc.isMoving = false;
      npc.sprite.play(`${npc.sheetKey}_idle_${npc.facing}`, true);
      this.syncNpcVisuals(npc, 0);
    }

    return phaseChanged;
  }

  update(
    time: number,
    delta: number,
    playerX: number,
    playerY: number,
    isLocked: boolean,
  ): void {
    const glanceDirs: Direction[] = ['down', 'left', 'right'];

    for (const npc of this.npcs) {
      const dist = Phaser.Math.Distance.Between(playerX, playerY, npc.sprite.x, npc.sprite.y);
      const bumpedOrTalking = isLocked || dist < 28;

      if (bumpedOrTalking) {
        npc.haltCooldownMs = isLocked ? 900 : 1200;
        if (npc.isMoving) {
          npc.isMoving = false;
          npc.sprite.play(`${npc.sheetKey}_idle_${npc.facing}`, true);
        }
      } else if (npc.haltCooldownMs > 0) {
        npc.haltCooldownMs = Math.max(0, npc.haltCooldownMs - delta);
      }

      // 1. Gentle 2-4 tile idle stroll (halts immediately if player talks to or bumps into NPC)
      if (!bumpedOrTalking && npc.haltCooldownMs <= 0 && npc.waypoints.length >= 2) {
        this.stepGentleStroll(npc, delta, playerX, playerY);
      }

      // 2. Natural head-turning when approached + organic periodic glance-around when idling
      if (!npc.isMoving) {
        let desiredFacing: Direction = npc.facing;
        if (dist < 44) {
          const dx = playerX - npc.sprite.x;
          const dy = playerY - npc.sprite.y;
          if (Math.abs(dx) > Math.abs(dy)) {
            desiredFacing = dx < 0 ? 'left' : 'right';
          } else {
            desiredFacing = dy < 0 ? 'up' : 'down';
          }
        } else if (npc.def.behavior === 'idle' || npc.def.behavior === 'watch') {
          npc.glanceTimer -= delta;
          if (npc.glanceTimer <= 0) {
            npc.glanceTimer = 4200 + Math.random() * 5200;
            desiredFacing =
              Math.random() < 0.55
                ? npc.homeFacing
                : glanceDirs[Math.floor(Math.random() * glanceDirs.length)]!;
          }
        } else {
          desiredFacing = npc.homeFacing;
        }

        if (desiredFacing !== npc.facing) {
          npc.facing = desiredFacing;
          npc.sprite.play(`${npc.sheetKey}_idle_${npc.facing}`, true);
        }
      }

      // 3. Role micro-behaviors (Bard strums music notes, Smith hammers softly while at the forge)
      npc.behaviorTimer += delta;
      if (!npc.isMoving && npc.def.behavior === 'bard' && npc.behaviorTimer > 1900) {
        npc.behaviorTimer = 0;
        this.ambiance.spawnMusicNote(npc.sprite.x, npc.sprite.y - 4);
      } else if (
        !npc.isMoving &&
        !npc.isDuskSlot &&
        npc.def.behavior === 'smith' &&
        npc.behaviorTimer > 2100
      ) {
        npc.behaviorTimer = 0;
        const baseY = npc.sprite.y;
        this.scene.tweens.add({
          targets: npc.sprite,
          y: baseY - 2,
          yoyo: true,
          duration: 120,
        });
      }

      this.syncNpcVisuals(npc, time);
    }
  }

  private stepGentleStroll(
    npc: ActiveNpc,
    delta: number,
    playerX: number,
    playerY: number,
  ): void {
    if (npc.waypointPauseMs > 0) {
      npc.waypointPauseMs = Math.max(0, npc.waypointPauseMs - delta);
      if (npc.isMoving) {
        npc.isMoving = false;
        npc.sprite.play(`${npc.sheetKey}_idle_${npc.facing}`, true);
      }
      return;
    }

    const target = npc.waypoints[npc.waypointIdx];
    if (!target) return;

    const tx = target.x * TILE_SIZE + 8;
    const ty = target.y * TILE_SIZE + 8;
    const dx = tx - npc.sprite.x;
    const dy = ty - npc.sprite.y;
    const step = (STROLL_SPEED_PX * delta) / 1000;

    let nx = npc.sprite.x;
    let ny = npc.sprite.y;
    let moveDir: Direction = npc.facing;

    if (Math.abs(dx) > 0.75) {
      const mx = Math.sign(dx) * Math.min(Math.abs(dx), step);
      nx += mx;
      moveDir = dx < 0 ? 'left' : 'right';
    } else if (Math.abs(dy) > 0.75) {
      nx = tx;
      const my = Math.sign(dy) * Math.min(Math.abs(dy), step);
      ny += my;
      moveDir = dy < 0 ? 'up' : 'down';
    }

    // Never push into the player if they step into the stroll path
    if (Phaser.Math.Distance.Between(playerX, playerY, nx, ny) < 22) {
      npc.haltCooldownMs = 1100;
      if (npc.isMoving) {
        npc.isMoving = false;
        npc.sprite.play(`${npc.sheetKey}_idle_${npc.facing}`, true);
      }
      return;
    }

    npc.sprite.setPosition(nx, ny);
    const arrived = Math.abs(tx - nx) <= 0.75 && Math.abs(ty - ny) <= 0.75;
    if (arrived) {
      npc.sprite.setPosition(Math.round(tx), Math.round(ty));
      npc.isMoving = false;
      npc.homeFacing = target.facing ?? moveDir;
      npc.facing = npc.homeFacing;
      npc.sprite.play(`${npc.sheetKey}_idle_${npc.facing}`, true);
      npc.waypointIdx = (npc.waypointIdx + 1) % npc.waypoints.length;
      npc.waypointPauseMs =
        target.pauseMs ??
        DEFAULT_PAUSE_MIN_MS + Math.random() * (DEFAULT_PAUSE_MAX_MS - DEFAULT_PAUSE_MIN_MS);
      return;
    }

    if (!npc.isMoving || npc.facing !== moveDir) {
      npc.facing = moveDir;
      npc.isMoving = true;
      npc.sprite.play(`${npc.sheetKey}_walk_${npc.facing}`, true);
    }
  }

  private syncNpcVisuals(npc: ActiveNpc, time: number): void {
    const sx = Math.round(npc.sprite.x);
    const sy = Math.round(npc.sprite.y);
    npc.sprite.setDepth(sy);
    npc.blocker.setPosition(sx, sy - 2);
    const body = npc.blocker.body as Phaser.Physics.Arcade.StaticBody | null;
    body?.updateFromGameObject();
    if (npc.badge) {
      const bob = Math.sin(time * 0.004) * 1.5;
      npc.badge.setPosition(sx, Math.round(sy - 37 + bob));
    }
  }
}
