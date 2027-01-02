import Phaser from 'phaser';
import { TILE_SIZE } from '@/game/art/tilesetBuilder';
import type { ActiveNpc } from '@/game/systems/NpcSystem';
import { translate } from '@/i18n';
import { useGameStore } from '@/store/gameStore';
import { evaluateWhen, type FactBlackboard } from '@/systems/narrative';
import type { AmbientBarkDef, BarkTimePhase, TimeOfDay } from '@/types/game';

const BARK_RADIUS_PX = 5.5 * TILE_SIZE; // ~4-6 tiles
const BARK_FADE_IN_MS = 180;
const BARK_HOLD_MS = 3100;
const BARK_FADE_OUT_MS = 220;
const NPC_COOLDOWN_MIN_MS = 14000;
const NPC_COOLDOWN_MAX_MS = 20000;
const GLOBAL_GAP_MS = 1500;
const APPROACH_DELAY_MIN_MS = 500;
const APPROACH_DELAY_MAX_MS = 1050;

interface ActiveBarkBubble {
  npc: ActiveNpc;
  container: Phaser.GameObjects.Container;
  graphics: Phaser.GameObjects.Graphics;
  bw: number;
  bh: number;
  elapsedMs: number;
  holdMs: number;
  lastTailOffsetX: number;
}

function matchesTimePhase(phase: BarkTimePhase | undefined, timeOfDay: TimeOfDay): boolean {
  if (!phase) return true;
  if (phase === 'day') return timeOfDay !== 'dusk' && timeOfDay !== 'night';
  if (phase === 'dusk') return timeOfDay === 'dusk' || timeOfDay === 'night';
  return phase === timeOfDay;
}

/** Rejects empty strings or unresolved raw dotted translation keys (e.g. `bark.inn.tamsin_1`). */
function isValidBarkText(text: string, key: string): boolean {
  const trimmed = text.trim();
  if (!trimmed || trimmed === key) return false;
  if (/^[a-z0-9_]+(\.[a-z0-9_]+){2,}$/i.test(trimmed)) return false;
  return true;
}

/**
 * Passive floating overheard bark system for WorldScene.
 * Shows crisp pixel-aligned speech pills above nearby NPCs (zero [E] clicking),
 * honoring per-NPC cooldowns, timePhase/fact predicates, and modal/dialogue locks.
 */
export class AmbientBarkSystem {
  private scene: Phaser.Scene;
  private npcCooldowns = new Map<string, number>();
  private reactionCooldowns = new Map<string, number>();
  private approachDelays = new Map<string, number>();
  private lastBarkKeyByNpc = new Map<string, string>();
  private globalCooldownMs = 450;
  private active: ActiveBarkBubble | null = null;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  onTimeChanged(): void {
    this.clearActiveBubble();
    // Trim long cooldowns so toggling [T] lets players hear fresh day/dusk barks naturally
    for (const [npcId, remaining] of this.npcCooldowns.entries()) {
      if (remaining > 1800) {
        this.npcCooldowns.set(npcId, 1200);
      }
    }
    this.globalCooldownMs = Math.min(this.globalCooldownMs, 600);
  }

  update(
    delta: number,
    playerX: number,
    playerY: number,
    npcs: readonly ActiveNpc[],
    effectiveTimeOfDay: TimeOfDay,
    suppressBarks: boolean,
  ): void {
    if (suppressBarks) {
      this.clearActiveBubble();
      return;
    }

    // Tick per-NPC & global cooldowns
    if (this.globalCooldownMs > 0) {
      this.globalCooldownMs = Math.max(0, this.globalCooldownMs - delta);
    }
    for (const [npcId, cd] of this.npcCooldowns.entries()) {
      if (cd > 0) {
        this.npcCooldowns.set(npcId, Math.max(0, cd - delta));
      }
    }
    for (const [npcId, cd] of this.reactionCooldowns.entries()) {
      if (cd > 0) {
        this.reactionCooldowns.set(npcId, Math.max(0, cd - delta));
      }
    }

    // Animate & anchor active speech pill to its speaker (tracks strolling NPCs cleanly!)
    if (this.active) {
      this.active.elapsedMs += delta;
      this.syncActiveBubblePosition(this.active);
      const t = this.active.elapsedMs;
      const totalMs = BARK_FADE_IN_MS + this.active.holdMs + BARK_FADE_OUT_MS;
      if (t < BARK_FADE_IN_MS) {
        this.active.container.setAlpha(t / BARK_FADE_IN_MS);
      } else if (t < BARK_FADE_IN_MS + this.active.holdMs) {
        this.active.container.setAlpha(1);
      } else if (t < totalMs) {
        const outProgress = (t - BARK_FADE_IN_MS - this.active.holdMs) / BARK_FADE_OUT_MS;
        this.active.container.setAlpha(Math.max(0, 1 - outProgress));
      } else {
        this.clearActiveBubble();
        this.globalCooldownMs = GLOBAL_GAP_MS;
      }
      return;
    }

    if (this.globalCooldownMs > 0 || npcs.length === 0) return;

    // Track approach beat for nearby NPCs and pick the closest eligible speaker
    let bestCandidate: ActiveNpc | null = null;
    let bestDist = Infinity;

    for (const npc of npcs) {
      const hasBarks =
        (npc.def.ambientBarks && npc.def.ambientBarks.length > 0) ||
        npc.def.ambientLines.length > 0;
      if (!hasBarks) continue;

      const dist = Phaser.Math.Distance.Between(playerX, playerY, npc.sprite.x, npc.sprite.y);
      const npcId = npc.def.id;

      if (dist > BARK_RADIUS_PX) {
        this.approachDelays.delete(npcId);
        continue;
      }

      const cd = this.npcCooldowns.get(npcId) ?? 0;
      if (cd > 0) continue;

      let delay = this.approachDelays.get(npcId);
      if (delay === undefined) {
        delay =
          APPROACH_DELAY_MIN_MS + Math.random() * (APPROACH_DELAY_MAX_MS - APPROACH_DELAY_MIN_MS);
      } else {
        delay = Math.max(0, delay - delta);
      }
      this.approachDelays.set(npcId, delay);

      if (delay <= 0 && dist < bestDist) {
        bestDist = dist;
        bestCandidate = npc;
      }
    }

    if (!bestCandidate) return;

    const store = useGameStore.getState();
    const liveFacts = store.getLiveFacts();
    const picked = this.pickBarkText(bestCandidate, effectiveTimeOfDay, liveFacts);
    if (!picked) {
      this.npcCooldowns.set(bestCandidate.def.id, 4000);
      return;
    }

    this.lastBarkKeyByNpc.set(bestCandidate.def.id, picked.key);
    this.npcCooldowns.set(
      bestCandidate.def.id,
      NPC_COOLDOWN_MIN_MS + Math.random() * (NPC_COOLDOWN_MAX_MS - NPC_COOLDOWN_MIN_MS),
    );
    this.approachDelays.delete(bestCandidate.def.id);
    this.spawnBubble(bestCandidate, picked.text);
  }

  private pickBarkText(
    npc: ActiveNpc,
    effectiveTimeOfDay: TimeOfDay,
    liveFacts: FactBlackboard,
  ): { key: string; text: string } | null {
    const st = useGameStore.getState();
    const lastKey = this.lastBarkKeyByNpc.get(npc.def.id);

    if (npc.def.ambientBarks && npc.def.ambientBarks.length > 0) {
      const eligible = npc.def.ambientBarks.filter(
        (b: AmbientBarkDef) =>
          matchesTimePhase(b.timePhase, effectiveTimeOfDay) && evaluateWhen(b.when, liveFacts),
      );
      if (eligible.length > 0) {
        const pool =
          eligible.length > 1 ? eligible.filter((b) => b.textKey !== lastKey) : eligible;
        const chosen = pool[Math.floor(Math.random() * pool.length)] ?? eligible[0]!;
        const text = translate(
          chosen.textKey,
          st.locale,
          st.bodyFrame,
          { playerName: st.playerName },
          '',
        );
        if (isValidBarkText(text, chosen.textKey)) return { key: chosen.textKey, text };
      }
    }

    if (npc.def.ambientLines.length === 0) return null;
    const indices = npc.def.ambientLines.map((_, idx) => idx);
    const pool =
      indices.length > 1
        ? indices.filter((idx) => `npc.${npc.def.id}.bark.${idx}` !== lastKey)
        : indices;
    const idx = pool[Math.floor(Math.random() * pool.length)] ?? 0;
    const key = `npc.${npc.def.id}.bark.${idx}`;
    const fallback = npc.def.ambientLines[idx] ?? '';
    const text = translate(key, st.locale, st.bodyFrame, { playerName: st.playerName }, fallback);
    return isValidBarkText(text, key) ? { key, text } : null;
  }

  /**
   * Triggers a grounded micro-reaction bark (player bump or drawing steel/Runes in town)
   * using the same pixel-aligned speech pill with a per-NPC reaction cooldown.
   */
  triggerReactionBark(
    npc: ActiveNpc,
    textKey: string,
    opts?: { holdMs?: number; cooldownMs?: number; overrideActive?: boolean },
  ): boolean {
    const npcId = npc.def.id;
    const reactCd = this.reactionCooldowns.get(npcId) ?? 0;
    if (reactCd > 0) return false;
    if (this.active && !opts?.overrideActive) return false;

    const st = useGameStore.getState();
    const text = translate(textKey, st.locale, st.bodyFrame, { playerName: st.playerName }, '');
    if (!isValidBarkText(text, textKey)) return false;

    this.reactionCooldowns.set(npcId, opts?.cooldownMs ?? 5200);
    this.npcCooldowns.set(npcId, Math.max(this.npcCooldowns.get(npcId) ?? 0, 8000));
    this.spawnBubble(npc, text, opts?.holdMs ?? 2400);
    return true;
  }

  private spawnBubble(npc: ActiveNpc, text: string, holdMs = BARK_HOLD_MS): void {
    this.clearActiveBubble();

    const label = this.scene.add
      .text(0, 0, text, {
        fontFamily: 'Crimson Pro, Georgia, serif',
        fontSize: '7.5px',
        color: '#faf0da',
        wordWrap: { width: 102 },
        align: 'center',
      })
      .setResolution(3)
      .setOrigin(0.5);

    const padX = 6;
    const padY = 3;
    const bw = Math.ceil(label.width + padX * 2);
    const bh = Math.ceil(label.height + padY * 2);

    const graphics = this.scene.add.graphics();
    const container = this.scene.add.container(0, 0, [graphics, label]);
    container.setDepth(1700);
    container.setAlpha(0);

    const active: ActiveBarkBubble = {
      npc,
      container,
      graphics,
      bw,
      bh,
      elapsedMs: 0,
      holdMs,
      lastTailOffsetX: Number.NaN,
    };
    this.active = active;
    this.syncActiveBubblePosition(active);
  }

  private syncActiveBubblePosition(active: ActiveBarkBubble): void {
    const { npc, container, graphics, bw, bh } = active;
    const cam = this.scene.cameras.main;
    const halfW = Math.floor(bw / 2);
    const minX = cam.worldView.x + halfW + 8;
    const maxX = cam.worldView.right - halfW - 8;
    const bubbleX = Math.round(Phaser.Math.Clamp(npc.sprite.x, minX, maxX));
    const lift = active.elapsedMs < BARK_FADE_IN_MS
      ? Math.round((1 - active.elapsedMs / BARK_FADE_IN_MS) * 2)
      : 0;
    const bubbleY = Math.round(npc.sprite.y - 42 - bh / 2 + lift);
    const tailOffsetX = Math.round(
      Phaser.Math.Clamp(npc.sprite.x - bubbleX, -halfW + 6, halfW - 6),
    );

    container.setPosition(bubbleX, bubbleY);

    if (tailOffsetX !== active.lastTailOffsetX) {
      active.lastTailOffsetX = tailOffsetX;
      this.redrawPillFrame(graphics, bw, bh, tailOffsetX);
    }
  }

  private redrawPillFrame(
    g: Phaser.GameObjects.Graphics,
    bw: number,
    bh: number,
    tailOffsetX: number,
  ): void {
    g.clear();
    const left = -Math.floor(bw / 2);
    const top = -Math.floor(bh / 2);

    // Pixel-stepped speech pill: dark ink outer contour (notched 1px corners)
    g.fillStyle(0x1a1110, 0.96);
    g.fillRect(left, top - 1, bw, bh + 2);
    g.fillRect(left - 1, top, bw + 2, bh);

    // Warm parchment/brass 1px inner border
    g.fillStyle(0xd9a74a, 0.92);
    g.fillRect(left, top, bw, bh);

    // Dark walnut speech pill body
    g.fillStyle(0x261a18, 0.96);
    g.fillRect(left + 1, top + 1, bw - 2, bh - 2);

    // Crisp downward pixel pointer tail aimed at speaker's head
    const tailTop = top + bh;
    g.fillStyle(0x1a1110, 0.96);
    g.fillRect(tailOffsetX - 3, tailTop, 6, 2);
    g.fillRect(tailOffsetX - 2, tailTop + 2, 4, 2);
    g.fillRect(tailOffsetX - 1, tailTop + 4, 2, 1);
    g.fillStyle(0x261a18, 0.96);
    g.fillRect(tailOffsetX - 2, tailTop - 1, 4, 2);
    g.fillRect(tailOffsetX - 1, tailTop + 1, 2, 2);
  }

  clearActiveBubble(): void {
    if (!this.active) return;
    this.active.container.destroy();
    this.active = null;
  }

  destroy(): void {
    this.clearActiveBubble();
    this.npcCooldowns.clear();
    this.reactionCooldowns.clear();
    this.approachDelays.clear();
    this.lastBarkKeyByNpc.clear();
  }
}
