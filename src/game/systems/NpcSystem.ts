import Phaser from 'phaser';
import { NPC_REGISTRY } from '@/data/registries';
import { ensureCharacterSheet } from '@/game/art/characterCompositor';
import { TILE_SIZE } from '@/game/art/tilesetBuilder';
import { translate } from '@/i18n';
import { useGameStore } from '@/store/gameStore';
import { evaluateWhen } from '@/systems/narrative';
import type { Direction, MapNpcSpawn, NpcDefinition } from '@/types/game';
import type { AmbianceSystem } from './AmbianceSystem';

export interface ActiveNpc {
  def: NpcDefinition;
  sprite: Phaser.Physics.Arcade.Sprite;
  sheetKey: string;
  facing: Direction;
  homeFacing: Direction;
  glanceTimer: number;
  chatterTimer: number;
  behaviorTimer: number;
  bubble?: Phaser.GameObjects.Container;
  badge?: Phaser.GameObjects.Image;
}

/**
 * Manages living Y-sorted NPCs with idle animations, head-turning when approached,
 * subtle role micro-behaviors (bard notes, smith hammer), differentiated pixel badges,
 * and compact crisp pixel-aligned overhead speech bubbles anchored to the speaker.
 */
export class NpcSystem {
  private scene: Phaser.Scene;
  private ambiance: AmbianceSystem;
  readonly npcs: ActiveNpc[] = [];
  private activeBubbleNpcId: string | null = null;

  constructor(scene: Phaser.Scene, ambiance: AmbianceSystem) {
    this.scene = scene;
    this.ambiance = ambiance;
  }

  spawnNpcs(
    spawns: MapNpcSpawn[],
    staticGroup: Phaser.Physics.Arcade.StaticGroup,
    isSafeZone = true,
  ): void {
    const liveFacts = useGameStore.getState().getLiveFacts();
    for (const sp of spawns) {
      if (sp.when && !evaluateWhen(sp.when, liveFacts)) continue;
      const def = NPC_REGISTRY[sp.npcId];
      if (!def) continue;

      const sheetKey = ensureCharacterSheet(this.scene, def.appearance, {
        sheathed: isSafeZone,
        assetId: def.id,
      });
      const px = Math.round(sp.tileX * TILE_SIZE + 8);
      const py = Math.round(sp.tileY * TILE_SIZE + 8);

      const sprite = this.scene.physics.add.sprite(px, py, sheetKey, 0);
      sprite.setOrigin(0.5, 0.85);
      sprite.setImmovable(true);
      sprite.setDepth(py);
      sprite.play(`${sheetKey}_idle_${sp.facing}`);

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

      if (badge) {
        this.scene.tweens.add({
          targets: badge,
          y: py - 39,
          yoyo: true,
          repeat: -1,
          duration: 1200,
          ease: 'Sine.easeInOut',
        });
      }

      this.npcs.push({
        def,
        sprite,
        sheetKey,
        facing: sp.facing,
        homeFacing: sp.facing,
        glanceTimer: 3500 + Math.random() * 5500,
        chatterTimer: 3200 + Math.random() * 6500,
        behaviorTimer: Math.random() * 1400,
        badge,
      });
    }
  }

  update(delta: number, playerX: number, playerY: number, isLocked: boolean): void {
    const glanceDirs: Direction[] = ['down', 'left', 'right'];

    for (const npc of this.npcs) {
      const dist = Phaser.Math.Distance.Between(playerX, playerY, npc.sprite.x, npc.sprite.y);

      // 1. Natural head-turning when approached + organic periodic glance-around when idling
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

      // 2. Role micro-behaviors (Bard strums music notes, Smith hammers softly)
      npc.behaviorTimer += delta;
      if (npc.def.behavior === 'bard' && npc.behaviorTimer > 1900) {
        npc.behaviorTimer = 0;
        this.ambiance.spawnMusicNote(npc.sprite.x, npc.sprite.y - 4);
      } else if (npc.def.behavior === 'smith' && npc.behaviorTimer > 2100) {
        npc.behaviorTimer = 0;
        this.scene.tweens.add({
          targets: npc.sprite,
          y: npc.sprite.y - 2,
          yoyo: true,
          duration: 120,
        });
      }

      // 3. Anchored compact bark bubble (only 1 active at a time so square stays uncluttered!)
      if (
        !isLocked &&
        !this.activeBubbleNpcId &&
        npc.def.ambientLines.length > 0 &&
        dist < 76 &&
        dist > 18
      ) {
        npc.chatterTimer -= delta;
        if (npc.chatterTimer <= 0 && !npc.bubble) {
          npc.chatterTimer = 10000 + Math.random() * 7000;
          const idx = Math.floor(Math.random() * npc.def.ambientLines.length);
          const fallbackLine = npc.def.ambientLines[idx]!;
          const st = useGameStore.getState();
          const localizedLine = translate(
            `npc.${npc.def.id}.bark.${idx}`,
            st.locale,
            st.bodyFrame,
            { playerName: st.playerName },
            fallbackLine,
          );
          this.showAmbientBubble(npc, localizedLine);
        }
      }
    }
  }

  /**
   * Renders a crisp, compact pixel-aligned speech bubble anchored directly above
   * the speaking NPC's head with a downward pointer tail and clean viewport clamping.
   */
  private showAmbientBubble(npc: ActiveNpc, text: string): void {
    this.activeBubbleNpcId = npc.def.id;

    // Crisp high-DPI text rendered sharply at 3x internal resolution (zero blur at 2x/3x zoom!)
    const label = this.scene.add
      .text(0, 0, text, {
        fontFamily: 'Crimson Pro, Georgia, serif',
        fontSize: '7.5px',
        color: '#faf0da',
        wordWrap: { width: 92 },
        align: 'center',
      })
      .setResolution(3)
      .setOrigin(0.5);

    const padX = 5;
    const padY = 3;
    const bw = Math.ceil(label.width + padX * 2);
    const bh = Math.ceil(label.height + padY * 2);

    // Clamp bubble X gently inside the camera view while keeping tail pointing at the NPC
    const cam = this.scene.cameras.main;
    const halfW = bw / 2;
    const minX = cam.worldView.x + halfW + 8;
    const maxX = cam.worldView.right - halfW - 8;
    const bubbleX = Math.round(Phaser.Math.Clamp(npc.sprite.x, minX, maxX));
    const bubbleY = Math.round(npc.sprite.y - 42 - bh / 2);
    const tailOffsetX = Math.round(
      Phaser.Math.Clamp(npc.sprite.x - bubbleX, -halfW + 6, halfW - 6),
    );

    const g = this.scene.add.graphics();
    // Crisp dark ink outer border + warm brass inner rim + dark walnut fill
    g.fillStyle(0x1a1110, 0.96);
    g.fillRect(-halfW - 1, -bh / 2 - 1, bw + 2, bh + 2);
    g.fillStyle(0xd9a74a, 0.9);
    g.fillRect(-halfW, -bh / 2, bw, bh);
    g.fillStyle(0x261a18, 0.96);
    g.fillRect(-halfW + 1, -bh / 2 + 1, bw - 2, bh - 2);

    // Small downward pixel pointer tail aimed right at the speaker's head
    const tailTop = Math.floor(bh / 2);
    g.fillStyle(0x1a1110, 0.96);
    g.fillRect(tailOffsetX - 3, tailTop, 6, 2);
    g.fillRect(tailOffsetX - 2, tailTop + 2, 4, 2);
    g.fillRect(tailOffsetX - 1, tailTop + 4, 2, 1);
    g.fillStyle(0x261a18, 0.96);
    g.fillRect(tailOffsetX - 2, tailTop - 1, 4, 2);
    g.fillRect(tailOffsetX - 1, tailTop + 1, 2, 2);

    const container = this.scene.add.container(bubbleX, bubbleY + 2, [g, label]);
    container.setDepth(1700);
    container.setAlpha(0);
    npc.bubble = container;

    this.scene.tweens.add({
      targets: container,
      alpha: 1,
      y: bubbleY,
      duration: 200,
      ease: 'Sine.easeOut',
      onComplete: () => {
        this.scene.time.delayedCall(2600, () => {
          this.scene.tweens.add({
            targets: container,
            alpha: 0,
            duration: 320,
            onComplete: () => {
              container.destroy();
              if (npc.bubble === container) npc.bubble = undefined;
              if (this.activeBubbleNpcId === npc.def.id) this.activeBubbleNpcId = null;
            },
          });
        });
      },
    });
  }
}
