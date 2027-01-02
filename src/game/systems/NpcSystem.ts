import Phaser from 'phaser';
import { NPC_REGISTRY } from '@/data/registries';
import { ensureCharacterSheet } from '@/game/art/characterCompositor';
import { TILE_SIZE } from '@/game/art/tilesetBuilder';
import { useGameStore } from '@/store/gameStore';
import { evaluateWhen } from '@/systems/narrative';
import type {
  Direction,
  MapNpcSpawn,
  NpcActivity,
  NpcDefinition,
  NpcWaypoint,
  TimeOfDay,
} from '@/types/game';
import type { AmbianceSystem } from './AmbianceSystem';
import { audioSystem } from './AudioSystem';

const STROLL_SPEED_PX = 24;
const DEFAULT_PAUSE_MIN_MS = 2800;
const DEFAULT_PAUSE_MAX_MS = 4400;
const POST_DIALOGUE_RESUME_MS = 1350;
const BUMP_PAUSE_MS = 1200;
const BUMP_COOLDOWN_MS = 5500;
const SIDESTEP_DURATION_MS = 480;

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
  blockedByPlayerMs: number;
  bumpCooldownMs: number;
  lookHoldMs: number;
  sidestepTimerMs: number;
  sidestepDx: number;
  sidestepDy: number;
  strikeBounceMs: number;
  activity?: NpcActivity;
  idlePhase: number;
  microActionTimerMs: number;
  microBounceMs: number;
  microBounceDurationMs: number;
  microBounceKind: 'none' | 'drink' | 'dice' | 'bar_tend' | 'craft';
  baseX: number;
  baseY: number;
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

function dirFromDelta(dx: number, dy: number): Direction {
  if (Math.abs(dx) > Math.abs(dy)) {
    return dx < 0 ? 'left' : 'right';
  }
  return dy < 0 ? 'up' : 'down';
}

function facingVector(dir: Direction): { x: number; y: number } {
  if (dir === 'left') return { x: -1, y: 0 };
  if (dir === 'right') return { x: 1, y: 0 };
  if (dir === 'up') return { x: 0, y: -1 };
  return { x: 0, y: 1 };
}

function resolveActivity(def: NpcDefinition, spawn: MapNpcSpawn): NpcActivity | undefined {
  if (spawn.activity) return spawn.activity;
  if (def.activity) return def.activity;
  if (def.behavior === 'bard') return 'bard';
  if (def.behavior === 'smith') return 'smith';
  if (def.behavior === 'watch') return 'watch';
  return undefined;
}

function nextMicroActionDelay(activity?: NpcActivity): number {
  if (activity === 'drink') return 3500 + Math.random() * 2000;
  if (activity === 'dice') return 4000 + Math.random() * 2000;
  if (activity === 'bar_tend') return 3600 + Math.random() * 1800;
  if (activity === 'craft') return 3800 + Math.random() * 1800;
  return 4500 + Math.random() * 2000;
}

/**
 * Manages living Y-sorted NPCs with day/dusk repositioning anchors,
 * multi-stop town loops that reliably resume after dialogue or bump pauses,
 * passing head-turns, sidestep bump reactions, and role micro-behaviors
 * (strolling bard notes, smith anvil strikes with forge-spark bursts).
 */
export class NpcSystem {
  private scene: Phaser.Scene;
  private ambiance: AmbianceSystem;
  private isInteriorMap = false;
  private wasLocked = false;
  readonly npcs: ActiveNpc[] = [];

  constructor(scene: Phaser.Scene, ambiance: AmbianceSystem) {
    this.scene = scene;
    this.ambiance = ambiance;
  }

  private spawnSingleNpc(
    sp: MapNpcSpawn,
    staticGroup: Phaser.Physics.Arcade.StaticGroup,
    isSafeZone: boolean,
    isDusk: boolean,
    hideBadges: boolean,
  ): ActiveNpc | null {
    const def = NPC_REGISTRY[sp.npcId];
    if (!def) return null;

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
    if (!hideBadges && !sp.hideBadge) {
      if (def.isCompanion) {
        badge = this.scene.add.image(px, py - 37, 'fx_badge_story').setDepth(1460);
      } else if (def.role === 'merchant') {
        badge = this.scene.add.image(px, py - 37, 'fx_badge_shop').setDepth(1460);
      }
    }

    const activity = resolveActivity(def, sp);
    const active: ActiveNpc = {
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
      waypointPauseMs: 1800 + Math.random() * 1800,
      haltCooldownMs: 0,
      blockedByPlayerMs: 0,
      bumpCooldownMs: 0,
      lookHoldMs: 0,
      sidestepTimerMs: 0,
      sidestepDx: 0,
      sidestepDy: 0,
      strikeBounceMs: 0,
      activity,
      idlePhase: Math.random() * Math.PI * 2,
      microActionTimerMs: 1400 + Math.random() * 2600,
      microBounceMs: 0,
      microBounceDurationMs: 340,
      microBounceKind: 'none',
      baseX: px,
      baseY: py,
      isMoving: false,
      glanceTimer: 3500 + Math.random() * 5500,
      behaviorTimer: Math.random() * 1200,
      badge,
    };
    this.npcs.push(active);
    return active;
  }

  private matchesSpawnConditions(sp: MapNpcSpawn, liveFacts: ReturnType<typeof useGameStore.getState>['facts']): boolean {
    if (sp.when && !evaluateWhen(sp.when, liveFacts)) return false;
    if (sp.whenAny && !sp.whenAny.some((group) => evaluateWhen(group, liveFacts))) return false;
    return true;
  }

  spawnNpcs(
    spawns: MapNpcSpawn[],
    staticGroup: Phaser.Physics.Arcade.StaticGroup,
    isSafeZone = true,
    timeOfDay: TimeOfDay = 'golden_hour',
    hideBadges = false,
    isInterior = false,
  ): void {
    this.isInteriorMap = isInterior;
    const liveFacts = useGameStore.getState().getLiveFacts();
    const isDusk = timeOfDay === 'dusk' || timeOfDay === 'night';

    for (const sp of spawns) {
      if (!this.matchesSpawnConditions(sp, liveFacts)) continue;
      this.spawnSingleNpc(sp, staticGroup, isSafeZone, isDusk, hideBadges);
    }
  }

  /**
   * Live-reconciles conditional NPC spawns (when / whenAny) after a time-of-day toggle:
   * despawns NPCs who went off-duty/indoors and spawns newly arrived NPCs without map reload.
   */
  syncConditionalSpawns(
    spawns: MapNpcSpawn[],
    staticGroup: Phaser.Physics.Arcade.StaticGroup,
    isSafeZone: boolean,
    timeOfDay: TimeOfDay,
    hideBadges: boolean,
    player?: Phaser.Physics.Arcade.Sprite,
  ): { added: ActiveNpc[]; removedIds: string[] } {
    const liveFacts = useGameStore.getState().getLiveFacts();
    const isDusk = timeOfDay === 'dusk' || timeOfDay === 'night';
    const removedIds: string[] = [];
    const added: ActiveNpc[] = [];

    // 1. Remove active NPCs whose spawn predicates no longer hold
    for (let i = this.npcs.length - 1; i >= 0; i--) {
      const npc = this.npcs[i]!;
      if (!this.matchesSpawnConditions(npc.spawn, liveFacts)) {
        this.scene.tweens.killTweensOf(npc.sprite);
        npc.sprite.destroy();
        staticGroup.remove(npc.blocker, true, true);
        npc.badge?.destroy();
        removedIds.push(npc.def.id);
        this.npcs.splice(i, 1);
      }
    }

    // 2. Spawn newly eligible NPCs not currently active
    const activeSet = new Set(this.npcs.map((n) => n.def.id));
    for (const sp of spawns) {
      if (activeSet.has(sp.npcId)) continue;
      if (!this.matchesSpawnConditions(sp, liveFacts)) continue;
      const created = this.spawnSingleNpc(sp, staticGroup, isSafeZone, isDusk, hideBadges);
      if (created) {
        if (player && Phaser.Math.Distance.Between(player.x, player.y, created.baseX, created.baseY) < 16) {
          const dy = player.y >= created.baseY ? 16 : -16;
          player.setPosition(Math.round(player.x), Math.round(created.baseY + dy));
        }
        added.push(created);
        activeSet.add(sp.npcId);
      }
    }

    return { added, removedIds };
  }

  /**
   * Repositions NPCs with declarative `timeAnchors` cleanly when toggling between Day and Dusk.
   */
  applyTimeOfDay(timeOfDay: TimeOfDay, player?: Phaser.Physics.Arcade.Sprite): boolean {
    const nextIsDusk = timeOfDay === 'dusk' || timeOfDay === 'night';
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
      npc.baseX = px;
      npc.baseY = py;
      npc.sprite.setPosition(px, py);
      npc.facing = schedule.facing;
      npc.homeFacing = schedule.facing;
      npc.waypoints = schedule.waypoints;
      npc.waypointIdx = schedule.waypoints.length >= 2 ? 1 : 0;
      npc.waypointPauseMs = 1800 + Math.random() * 1400;
      npc.haltCooldownMs = 0;
      npc.blockedByPlayerMs = 0;
      npc.sidestepTimerMs = 0;
      npc.strikeBounceMs = 0;
      npc.microBounceMs = 0;
      npc.microBounceKind = 'none';
      npc.isMoving = false;
      npc.sprite.play(`${npc.sheetKey}_idle_${npc.facing}`, true);
      this.syncNpcVisuals(npc, 0);
    }

    return phaseChanged;
  }

  /** Finds the nearest active NPC within maxRadius (optionally preferring a specific NPC id in range). */
  findNearestNpc(
    x: number,
    y: number,
    maxRadius: number,
    preferNpcId?: string,
  ): ActiveNpc | null {
    if (preferNpcId) {
      const preferred = this.npcs.find((n) => n.def.id === preferNpcId);
      if (
        preferred &&
        Phaser.Math.Distance.Between(x, y, preferred.sprite.x, preferred.sprite.y) <= maxRadius
      ) {
        return preferred;
      }
    }
    let best: ActiveNpc | null = null;
    let bestDist = Infinity;
    for (const npc of this.npcs) {
      const d = Phaser.Math.Distance.Between(x, y, npc.sprite.x, npc.sprite.y);
      if (d <= maxRadius && d < bestDist) {
        bestDist = d;
        best = npc;
      }
    }
    return best;
  }

  /** Turns an NPC toward a point (e.g. player swinging steel) and pauses their stroll briefly. */
  facePointAndPause(npc: ActiveNpc, targetX: number, targetY: number, pauseMs = 1400): void {
    npc.haltCooldownMs = Math.max(npc.haltCooldownMs, pauseMs);
    npc.waypointPauseMs = Math.min(npc.waypointPauseMs, 300);
    npc.lookHoldMs = Math.max(npc.lookHoldMs, pauseMs);
    npc.isMoving = false;
    npc.facing = dirFromDelta(targetX - npc.sprite.x, targetY - npc.sprite.y);
    npc.sprite.play(`${npc.sheetKey}_idle_${npc.facing}`, true);
  }

  update(
    time: number,
    delta: number,
    playerX: number,
    playerY: number,
    isLocked: boolean,
    playerVx = 0,
    playerVy = 0,
    onBump?: (npc: ActiveNpc) => void,
  ): void {
    const glanceDirs: Direction[] = ['down', 'left', 'right'];
    const playerSpeed = Math.hypot(playerVx, playerVy);
    const dialogueJustClosed = this.wasLocked && !isLocked;
    this.wasLocked = isLocked;

    for (const npc of this.npcs) {
      const dist = Phaser.Math.Distance.Between(playerX, playerY, npc.baseX, npc.baseY);

      if (npc.bumpCooldownMs > 0) {
        npc.bumpCooldownMs = Math.max(0, npc.bumpCooldownMs - delta);
      }

      // Freeze cleanly during active dialogue/modal, then reliably resume 1.35-1.7s after close
      // (NEVER stay permanently locked just because the player is still standing at talk range!)
      if (isLocked) {
        npc.haltCooldownMs = POST_DIALOGUE_RESUME_MS;
        npc.blockedByPlayerMs = 0;
        npc.microBounceMs = 0;
        if (npc.isMoving) {
          npc.isMoving = false;
          npc.sprite.play(`${npc.sheetKey}_idle_${npc.facing}`, true);
        }
      } else {
        if (dialogueJustClosed && dist < 44) {
          // Ensure a crisp 1.35-1.65s resume beat rather than waiting out a stale 4s waypoint pause
          npc.haltCooldownMs = POST_DIALOGUE_RESUME_MS;
          npc.waypointPauseMs = Math.min(npc.waypointPauseMs, 300);
        }

        // Detect active player bump into villager (moving directly into tight contact)
        if (npc.bumpCooldownMs <= 0 && dist < 19 && playerSpeed > 45) {
          const toNpcX = npc.baseX - playerX;
          const toNpcY = npc.baseY - playerY;
          const toNpcLen = Math.hypot(toNpcX, toNpcY) || 1;
          const approachDot = (playerVx * toNpcX + playerVy * toNpcY) / (playerSpeed * toNpcLen);
          if (approachDot > 0.35) {
            npc.bumpCooldownMs = BUMP_COOLDOWN_MS;
            npc.haltCooldownMs = BUMP_PAUSE_MS;
            npc.waypointPauseMs = Math.min(npc.waypointPauseMs, 300);
            npc.lookHoldMs = BUMP_PAUSE_MS;
            npc.isMoving = false;
            npc.facing = dirFromDelta(playerX - npc.baseX, playerY - npc.baseY);
            npc.sprite.play(`${npc.sheetKey}_idle_${npc.facing}`, true);

            // Brief perpendicular/away 5px sidestep visual recoil (never pushes into walls)
            const perpX = -playerVy / playerSpeed;
            const perpY = playerVx / playerSpeed;
            const sideSign = Math.random() < 0.5 ? 1 : -1;
            npc.sidestepDx = Math.round((perpX * sideSign * 4) + (toNpcX / toNpcLen) * 2);
            npc.sidestepDy = Math.round((perpY * sideSign * 4) + (toNpcY / toNpcLen) * 2);
            npc.sidestepTimerMs = SIDESTEP_DURATION_MS;
            onBump?.(npc);
          }
        }

        if (npc.haltCooldownMs > 0) {
          npc.haltCooldownMs = Math.max(0, npc.haltCooldownMs - delta);
        }
      }

      // 1. Multi-stop town stroll (resumes automatically once haltCooldownMs expires!)
      if (!isLocked && npc.haltCooldownMs <= 0 && npc.waypoints.length >= 2) {
        this.stepGentleStroll(npc, delta, playerX, playerY);
      }

      // 2. Natural head-turning toward passing player, nearby companions/music & return to homeFacing
      if (!npc.isMoving) {
        let desiredFacing: Direction = npc.facing;
        if (dist < 50) {
          desiredFacing = dirFromDelta(playerX - npc.baseX, playerY - npc.baseY);
          npc.lookHoldMs = Math.max(npc.lookHoldMs, 420);
        } else if (npc.lookHoldMs > 0) {
          npc.lookHoldMs = Math.max(0, npc.lookHoldMs - delta);
        } else if (npc.activity !== 'smith') {
          npc.glanceTimer -= delta;
          if (npc.glanceTimer <= 0) {
            npc.glanceTimer = 4200 + Math.random() * 4800;
            const homeBias =
              npc.activity === 'dice' || npc.activity === 'bar_tend' ? 0.68 : 0.48;
            const roll = Math.random();
            if (roll < homeBias) {
              desiredFacing = npc.homeFacing;
            } else {
              const focusPeer = this.findSocialFocusNpc(npc);
              if (focusPeer && roll < homeBias + 0.34) {
                desiredFacing = dirFromDelta(
                  focusPeer.baseX - npc.baseX,
                  focusPeer.baseY - npc.baseY,
                );
              } else {
                desiredFacing = glanceDirs[Math.floor(Math.random() * glanceDirs.length)]!;
              }
            }
          }
        } else {
          desiredFacing = npc.homeFacing;
        }

        if (desiredFacing !== npc.facing) {
          npc.facing = desiredFacing;
          npc.sprite.play(`${npc.sheetKey}_idle_${npc.facing}`, true);
        }
      }

      // 3. Systemic role micro-behaviors (clean stepped pixel tells, paused on talk/bump)
      const activity = npc.activity;
      const canRunMicro = !isLocked && npc.haltCooldownMs <= 0;
      npc.behaviorTimer += delta;
      const bardInterval = npc.isMoving ? 2350 : 1850;
      if (activity === 'bard' && canRunMicro && npc.behaviorTimer > bardInterval) {
        npc.behaviorTimer = 0;
        this.ambiance.spawnMusicNote(npc.sprite.x, npc.sprite.y - 6);
        if (dist < 190 && Math.random() < 0.65) {
          audioSystem.playEvent('lute_pluck');
        }
      } else if (
        activity === 'smith' &&
        canRunMicro &&
        !npc.isMoving &&
        !npc.isDuskSlot &&
        !this.isInteriorMap &&
        npc.behaviorTimer > 1950
      ) {
        npc.behaviorTimer = 0;
        npc.strikeBounceMs = 210;
        // Emit crisp anvil forge-spark burst whenever Bram is at the anvil/forge side
        if (npc.facing === 'right' || npc.facing === 'up') {
          this.ambiance.spawnForgeStrikeBurst(npc.baseX + 10, npc.baseY - 12);
        }
      } else if (
        canRunMicro &&
        !npc.isMoving &&
        (activity === 'drink' ||
          activity === 'dice' ||
          activity === 'bar_tend' ||
          activity === 'craft')
      ) {
        npc.microActionTimerMs -= delta;
        if (npc.microActionTimerMs <= 0) {
          npc.microActionTimerMs = nextMicroActionDelay(activity);
          const fv = facingVector(npc.facing);
          if (activity === 'drink') {
            npc.microBounceKind = 'drink';
            npc.microBounceDurationMs = 340;
            npc.microBounceMs = 340;
            this.ambiance.spawnDrinkSparkle(
              npc.baseX + fv.x * 6,
              npc.baseY - 12 + fv.y * 3,
            );
          } else if (activity === 'dice') {
            npc.microBounceKind = 'dice';
            npc.microBounceDurationMs = 380;
            npc.microBounceMs = 380;
            const tableX = npc.baseX + fv.x * 16;
            const tableY = npc.baseY - 10 + fv.y * 12;
            this.ambiance.spawnDiceGlint(tableX, tableY);
          } else if (activity === 'bar_tend') {
            npc.microBounceKind = 'bar_tend';
            npc.microBounceDurationMs = 380;
            npc.microBounceMs = 380;
            this.ambiance.spawnBarSteam(
              npc.baseX + fv.x * 6,
              npc.baseY - 8 + fv.y * 8,
            );
          } else if (activity === 'craft') {
            npc.microBounceKind = 'craft';
            npc.microBounceDurationMs = 320;
            npc.microBounceMs = 320;
            const isArcane =
              npc.def.id === 'npc_orla' || npc.def.appearance.weapon === 'staff';
            this.ambiance.spawnCraftShimmer(
              npc.baseX + fv.x * 7,
              npc.baseY - 12 + fv.y * 4,
              isArcane,
            );
          }
        }
      }

      // Apply pixel-aligned idle presence, bump sidestep & role micro-offsets without drifting off lane
      let offX = 0;
      let offY = 0;
      if (npc.sidestepTimerMs > 0) {
        npc.sidestepTimerMs = Math.max(0, npc.sidestepTimerMs - delta);
        const progress = 1 - npc.sidestepTimerMs / SIDESTEP_DURATION_MS;
        const curve = Math.sin(progress * Math.PI);
        offX = Math.round(npc.sidestepDx * curve);
        offY = Math.round(npc.sidestepDy * curve);
      }
      if (npc.strikeBounceMs > 0) {
        npc.strikeBounceMs = Math.max(0, npc.strikeBounceMs - delta);
        const strikeCurve = Math.sin((1 - npc.strikeBounceMs / 210) * Math.PI);
        offY -= Math.round(strikeCurve * 2);
      }
      if (npc.microBounceMs > 0) {
        npc.microBounceMs = Math.max(0, npc.microBounceMs - delta);
        const p = 1 - npc.microBounceMs / Math.max(1, npc.microBounceDurationMs);
        if (npc.microBounceKind === 'dice') {
          // Crisp 2-beat wrist-rattle bounce
          const rattle = Math.sin(p * Math.PI * 2);
          offY -= rattle > 0.25 ? 1 : 0;
          offX += rattle < -0.35 ? 1 : 0;
        } else if (npc.microBounceKind === 'bar_tend') {
          // Subtle lateral counter-wipe bob
          offX += p < 0.5 ? -1 : 1;
          offY -= p > 0.2 && p < 0.8 ? 1 : 0;
        } else {
          // Gentle 1px mug-lift or craft nod
          offY -= Math.sin(p * Math.PI) > 0.35 ? 1 : 0;
        }
      } else if (!npc.isMoving && canRunMicro && npc.sidestepTimerMs <= 0 && npc.strikeBounceMs <= 0) {
        if (activity === 'bard') {
          // Rhythmic 2-beat musical sway (strictly integer pixel steps)
          const beat = Math.floor((time + npc.idlePhase * 400) / 520) % 4;
          offX += beat === 0 ? -1 : beat === 2 ? 1 : 0;
          offY += beat === 0 || beat === 2 ? -1 : 0;
        } else {
          // Subtle 1px rhythmic idle breath/nod so idle NPCs never look bolted to the floor
          const breath = Math.sin(time * 0.0021 + npc.idlePhase);
          if (breath > 0.78) {
            offY -= 1;
          }
        }
      }
      if (npc.spawn.tipsySway && !npc.isMoving) {
        npc.sprite.setAngle(Math.sin(time * 0.0022) * 2.4);
      } else if (npc.sprite.angle !== 0) {
        npc.sprite.setAngle(0);
      }
      npc.sprite.setPosition(Math.round(npc.baseX + offX), Math.round(npc.baseY + offY));
      this.syncNpcVisuals(npc, time);
    }
  }

  /** Finds a nearby playing bard or companion within earshot for natural idle head-turns. */
  private findSocialFocusNpc(self: ActiveNpc): ActiveNpc | null {
    let nearestPeer: ActiveNpc | null = null;
    let bestDist = 128;
    for (const other of this.npcs) {
      if (other === self) continue;
      const d = Phaser.Math.Distance.Between(self.baseX, self.baseY, other.baseX, other.baseY);
      if (d > 128) continue;
      if (other.activity === 'bard') {
        return other;
      }
      if (d < bestDist) {
        bestDist = d;
        nearestPeer = other;
      }
    }
    return nearestPeer;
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
    const dx = tx - npc.baseX;
    const dy = ty - npc.baseY;
    const step = (STROLL_SPEED_PX * delta) / 1000;

    let nx = npc.baseX;
    let ny = npc.baseY;
    let moveDir: Direction = npc.facing;

    if (Math.abs(dx) > 0.75) {
      nx += Math.sign(dx) * Math.min(Math.abs(dx), step);
      moveDir = dx < 0 ? 'left' : 'right';
    } else if (Math.abs(dy) > 0.75) {
      nx = tx;
      ny += Math.sign(dy) * Math.min(Math.abs(dy), step);
      moveDir = dy < 0 ? 'up' : 'down';
    }

    const curDist = Phaser.Math.Distance.Between(playerX, playerY, npc.baseX, npc.baseY);
    const nextDist = Phaser.Math.Distance.Between(playerX, playerY, nx, ny);

    // Allow stepping AWAY from or past the player freely; only yield when stepping directly INTO them
    if (nextDist < 17 && nextDist < curDist) {
      // Try alternate orthogonal axis if available before pausing
      let sidestepped = false;
      if (Math.abs(dx) > 0.75 && Math.abs(dy) > 0.75) {
        const altY = npc.baseY + Math.sign(dy) * Math.min(Math.abs(dy), step);
        const altDist = Phaser.Math.Distance.Between(playerX, playerY, npc.baseX, altY);
        if (altDist >= 17 || altDist >= curDist) {
          nx = npc.baseX;
          ny = altY;
          moveDir = dy < 0 ? 'up' : 'down';
          sidestepped = true;
        }
      }

      if (!sidestepped) {
        npc.blockedByPlayerMs += delta;
        if (npc.isMoving) {
          npc.isMoving = false;
          npc.sprite.play(`${npc.sheetKey}_idle_${npc.facing}`, true);
        }
        // If player stays parked right in the NPC's lane, smoothly move on to the next stop
        if (npc.blockedByPlayerMs >= 850) {
          npc.blockedByPlayerMs = 0;
          npc.waypointIdx = (npc.waypointIdx + 1) % npc.waypoints.length;
        }
        return;
      }
    }

    npc.blockedByPlayerMs = 0;
    npc.baseX = nx;
    npc.baseY = ny;

    const arrived = Math.abs(tx - nx) <= 0.75 && Math.abs(ty - ny) <= 0.75;
    if (arrived) {
      npc.baseX = Math.round(tx);
      npc.baseY = Math.round(ty);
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
