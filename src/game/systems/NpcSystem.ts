import Phaser from 'phaser';
import { NPC_REGISTRY } from '@/data/registries';
import { ensureCharacterSheet } from '@/game/art/characterCompositor';
import { TILE_SIZE } from '@/game/art/tilesetBuilder';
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
  questMark?: Phaser.GameObjects.Text;
}

/**
 * Manages living Y-sorted NPCs with idle animations, head-turning when approached,
 * subtle role micro-behaviors (bard notes, smith sparks), and ambient speech bubbles.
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
  ): void {
    for (const sp of spawns) {
      const def = NPC_REGISTRY[sp.npcId];
      if (!def) continue;

      const sheetKey = ensureCharacterSheet(this.scene, def.appearance, {
        sheathed: isSafeZone,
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

      // Subtle floating gold diamond above key story/companion NPCs
      let questMark: Phaser.GameObjects.Text | undefined;
      if (def.isCompanion) {
        questMark = this.scene.add
          .text(px, py - 37, '◆', {
            fontFamily: 'Silkscreen, monospace',
            fontSize: '8px',
            color: '#ffe285',
            stroke: '#26191b',
            strokeThickness: 2,
          })
          .setOrigin(0.5)
          .setDepth(1460);
        this.scene.tweens.add({
          targets: questMark,
          y: py - 40,
          yoyo: true,
          repeat: -1,
          duration: 1100,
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
        chatterTimer: 2500 + Math.random() * 5500,
        behaviorTimer: Math.random() * 1400,
        questMark,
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

      // 2. Role micro-behaviors (Bard strums music notes, Smith hammers sparks!)
      npc.behaviorTimer += delta;
      if (npc.def.behavior === 'bard' && npc.behaviorTimer > 1900) {
        npc.behaviorTimer = 0;
        this.ambiance.spawnMusicNote(npc.sprite.x, npc.sprite.y - 4);
      } else if (npc.def.behavior === 'smith' && npc.behaviorTimer > 2100) {
        npc.behaviorTimer = 0;
        // Subtle hammer swing hop
        this.scene.tweens.add({
          targets: npc.sprite,
          y: npc.sprite.y - 2,
          yoyo: true,
          duration: 120,
        });
      }

      // 3. Ambient overheard chatter bubble when strolling nearby
      if (!isLocked && npc.def.ambientLines.length > 0 && dist < 86 && dist > 20) {
        npc.chatterTimer -= delta;
        if (npc.chatterTimer <= 0 && !npc.bubble) {
          npc.chatterTimer = 8500 + Math.random() * 6500;
          const line =
            npc.def.ambientLines[Math.floor(Math.random() * npc.def.ambientLines.length)]!;
          this.showAmbientBubble(npc, line);
        }
      }
    }
  }

  private showAmbientBubble(npc: ActiveNpc, text: string): void {
    const label = this.scene.add
      .text(0, 0, text, {
        fontFamily: 'Crimson Pro, Georgia, serif',
        fontSize: '9px',
        color: '#faf1dc',
        wordWrap: { width: 128 },
        align: 'center',
      })
      .setOrigin(0.5);

    const padX = 6;
    const padY = 4;
    const bg = this.scene.add.rectangle(
      0,
      0,
      label.width + padX * 2,
      label.height + padY * 2,
      0x261a18,
      0.95,
    );
    bg.setStrokeStyle(1, 0xd9a74a, 0.85);

    const container = this.scene.add.container(npc.sprite.x, npc.sprite.y - 44, [bg, label]);
    container.setDepth(1700);
    container.setAlpha(0);
    npc.bubble = container;

    this.scene.tweens.add({
      targets: container,
      alpha: 1,
      y: npc.sprite.y - 48,
      duration: 240,
      onComplete: () => {
        this.scene.time.delayedCall(3200, () => {
          this.scene.tweens.add({
            targets: container,
            alpha: 0,
            duration: 320,
            onComplete: () => {
              container.destroy();
              if (npc.bubble === container) npc.bubble = undefined;
            },
          });
        });
      },
    });
  }
}
