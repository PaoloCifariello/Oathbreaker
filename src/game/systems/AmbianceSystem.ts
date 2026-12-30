import Phaser from 'phaser';
import { TILE_SIZE } from '@/game/art/tilesetBuilder';
import type { BuildingDef, GroundTileType, WildlifeSpawn } from '@/types/game';

interface BirdEntity {
  sprite: Phaser.GameObjects.Image;
  homeX: number;
  homeY: number;
  startled: boolean;
  vx: number;
  vy: number;
  flapTimer: number;
}

interface ButterflyEntity {
  sprite: Phaser.GameObjects.Image;
  baseX: number;
  baseY: number;
  phase: number;
  flapTimer: number;
}

export interface CatEntity {
  sprite: Phaser.GameObjects.Image;
  name: string;
  x: number;
  y: number;
  tailTimer: number;
}

/**
 * RDR2-style world micro-details:
 * - Chimney smoke drifting in the golden-hour breeze
 * - Forge sparks rising from Bram's hearth
 * - Startling birds that scatter into the sky when you walk near
 * - Butterflies floating over wildflower meadows
 * - Pettable village cat with tail-flick animation & floating hearts
 * - Footstep dust & tall-grass rustle particles
 * - Floating warm sunlight motes
 */
export class AmbianceSystem {
  private scene: Phaser.Scene;
  private birds: BirdEntity[] = [];
  private butterflies: ButterflyEntity[] = [];
  readonly cats: CatEntity[] = [];
  private chimneyCoords: Array<{ x: number; y: number }> = [];
  private forgeCoords: Array<{ x: number; y: number }> = [];
  private smokeTimer = 0;
  private sparkTimer = 0;
  private moteTimer = 0;
  private stepParticleTimer = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  registerBuildingChimneys(buildings: BuildingDef[]): void {
    for (const b of buildings) {
      if (!b.chimney) continue;
      this.chimneyCoords.push({
        x: b.tileX * TILE_SIZE + b.tileW * TILE_SIZE - 14,
        y: b.tileY * TILE_SIZE + 2,
      });
    }
  }

  registerForge(x: number, y: number): void {
    this.forgeCoords.push({ x, y });
  }

  spawnWildlife(spawns: WildlifeSpawn[]): void {
    for (const w of spawns) {
      const px = w.tileX * TILE_SIZE + 8;
      const py = w.tileY * TILE_SIZE + 8;

      if (w.kind === 'cat') {
        const sprite = this.scene.add.image(px, py, 'wildlife_cat_0');
        sprite.setDepth(py);
        this.cats.push({
          sprite,
          name: w.name ?? 'Cat',
          x: px,
          y: py,
          tailTimer: 0,
        });
      } else if (w.kind === 'bird') {
        const sprite = this.scene.add.image(px, py, 'wildlife_bird_0');
        sprite.setDepth(py + 2);
        this.birds.push({
          sprite,
          homeX: px,
          homeY: py,
          startled: false,
          vx: 0,
          vy: 0,
          flapTimer: Math.random() * 500,
        });
      } else if (w.kind === 'butterfly') {
        const sprite = this.scene.add.image(px, py, 'wildlife_butterfly_0');
        sprite.setDepth(900);
        this.butterflies.push({
          sprite,
          baseX: px,
          baseY: py,
          phase: Math.random() * Math.PI * 2,
          flapTimer: 0,
        });
      }
    }
  }

  spawnHeartBurst(x: number, y: number): void {
    for (let i = 0; i < 3; i++) {
      const heart = this.scene.add.image(x + (i - 1) * 6, y - 8, 'fx_heart');
      heart.setDepth(1500);
      this.scene.tweens.add({
        targets: heart,
        y: y - 26 - i * 4,
        alpha: 0,
        duration: 950 + i * 180,
        ease: 'Sine.easeOut',
        onComplete: () => heart.destroy(),
      });
    }
  }

  spawnMusicNote(x: number, y: number): void {
    const note = this.scene.add.image(x + (Math.random() * 10 - 5), y - 14, 'fx_note');
    note.setDepth(1450);
    this.scene.tweens.add({
      targets: note,
      y: y - 34,
      x: note.x + (Math.random() * 14 - 7),
      alpha: 0,
      duration: 1400,
      ease: 'Sine.easeOut',
      onComplete: () => note.destroy(),
    });
  }

  spawnStepFeedback(x: number, y: number, tileType: GroundTileType, delta: number): void {
    this.stepParticleTimer += delta;
    if (this.stepParticleTimer < 165) return;
    this.stepParticleTimer = 0;

    if (tileType === 'tall_grass' || tileType === 'flowers') {
      // Tactile leaf rustle burst when brushing through meadows!
      for (let i = 0; i < 2; i++) {
        const leaf = this.scene.add.image(
          x + (Math.random() * 8 - 4),
          y - 2,
          'fx_pixel',
        );
        leaf.setTint(i === 0 ? 0x93c466 : 0x568c47);
        leaf.setDepth(y + 4);
        this.scene.tweens.add({
          targets: leaf,
          x: leaf.x + (Math.random() * 14 - 7),
          y: leaf.y - 6 - Math.random() * 5,
          alpha: 0,
          duration: 420,
          ease: 'Quad.easeOut',
          onComplete: () => leaf.destroy(),
        });
      }
    } else if (tileType === 'dirt' || tileType === 'cobble') {
      // Subtle warm footstep dust puff
      const dust = this.scene.add.image(x + (Math.random() * 4 - 2), y, 'fx_pixel');
      dust.setTint(tileType === 'dirt' ? 0xd9bfa0 : 0xd4cbc1);
      dust.setAlpha(0.65);
      dust.setDepth(y - 1);
      this.scene.tweens.add({
        targets: dust,
        y: y - 5,
        scale: 1.8,
        alpha: 0,
        duration: 360,
        onComplete: () => dust.destroy(),
      });
    }
  }

  update(time: number, delta: number, playerX: number, playerY: number): void {
    // 1. Lazy golden-hour chimney smoke puffs
    this.smokeTimer += delta;
    if (this.smokeTimer > 520) {
      this.smokeTimer = 0;
      for (const c of this.chimneyCoords) {
        const puff = this.scene.add.circle(c.x, c.y, 2.5, 0xf2ece1, 0.42);
        puff.setDepth(1300);
        this.scene.tweens.add({
          targets: puff,
          x: c.x + 14 + Math.random() * 8,
          y: c.y - 24 - Math.random() * 10,
          scale: 2.3,
          alpha: 0,
          duration: 2400,
          ease: 'Sine.easeOut',
          onComplete: () => puff.destroy(),
        });
      }
    }

    // 2. Blacksmith forge glowing sparks
    this.sparkTimer += delta;
    if (this.sparkTimer > 240) {
      this.sparkTimer = 0;
      for (const f of this.forgeCoords) {
        const spark = this.scene.add.image(
          f.x + (Math.random() * 10 - 5),
          f.y - 4,
          'fx_pixel',
        );
        spark.setTint(Math.random() > 0.4 ? 0xffc857 : 0xff6e30);
        spark.setDepth(f.y + 20);
        this.scene.tweens.add({
          targets: spark,
          x: spark.x + (Math.random() * 14 - 7),
          y: spark.y - 14 - Math.random() * 10,
          alpha: 0,
          duration: 750,
          ease: 'Sine.easeOut',
          onComplete: () => spark.destroy(),
        });
      }
    }

    // 3. Golden floating pollen / sunlight dust motes around the camera
    this.moteTimer += delta;
    if (this.moteTimer > 380) {
      this.moteTimer = 0;
      const cam = this.scene.cameras.main;
      const mx = cam.worldView.x + Math.random() * cam.worldView.width;
      const my = cam.worldView.y + Math.random() * cam.worldView.height;
      const mote = this.scene.add.circle(mx, my, 1, 0xfff0b3, 0.55);
      mote.setDepth(1400);
      this.scene.tweens.add({
        targets: mote,
        x: mx + 12,
        y: my - 8,
        alpha: 0,
        duration: 2600,
        onComplete: () => mote.destroy(),
      });
    }

    // 4. Startling sparrows
    for (const b of this.birds) {
      const dist = Phaser.Math.Distance.Between(playerX, playerY, b.sprite.x, b.sprite.y);
      if (!b.startled && dist < 44) {
        b.startled = true;
        const angle = Math.atan2(b.sprite.y - playerY, b.sprite.x - playerX) - 0.5;
        b.vx = Math.cos(angle) * 68;
        b.vy = Math.sin(angle) * 40 - 46;
        b.sprite.setFlipX(b.vx < 0);
        b.sprite.setDepth(1420);
      }

      if (b.startled) {
        b.sprite.x += (b.vx * delta) / 1000;
        b.sprite.y += (b.vy * delta) / 1000;
        b.flapTimer += delta;
        if (b.flapTimer > 110) {
          b.flapTimer = 0;
          b.sprite.setTexture(b.sprite.texture.key === 'wildlife_bird_0' ? 'wildlife_bird_1' : 'wildlife_bird_0');
        }
        // Gently circle back once player walks far away
        if (b.sprite.y < -40 || b.sprite.x < -40 || b.sprite.x > 700) {
          b.sprite.setVisible(false);
          if (Phaser.Math.Distance.Between(playerX, playerY, b.homeX, b.homeY) > 160) {
            b.startled = false;
            b.sprite.setPosition(b.homeX, b.homeY);
            b.sprite.setTexture('wildlife_bird_0');
            b.sprite.setDepth(b.homeY + 2);
            b.sprite.setVisible(true);
          }
        }
      } else {
        // Occasional cute hop/peck while perched
        b.flapTimer += delta;
        if (b.flapTimer > 2200) {
          b.flapTimer = Math.random() * 800;
          b.sprite.setFlipX(Math.random() > 0.5);
          this.scene.tweens.add({
            targets: b.sprite,
            y: b.homeY - 2,
            yoyo: true,
            duration: 140,
          });
        }
      }
    }

    // 5. Drifting butterflies
    for (const bf of this.butterflies) {
      const t = time * 0.0014 + bf.phase;
      bf.sprite.x = bf.baseX + Math.sin(t) * 18;
      bf.sprite.y = bf.baseY + Math.cos(t * 1.4) * 10;
      bf.flapTimer += delta;
      if (bf.flapTimer > 160) {
        bf.flapTimer = 0;
        bf.sprite.setTexture(
          bf.sprite.texture.key === 'wildlife_butterfly_0'
            ? 'wildlife_butterfly_1'
            : 'wildlife_butterfly_0',
        );
      }
    }

    // 6. Cinder the cat's gentle tail-flick
    for (const cat of this.cats) {
      cat.tailTimer += delta;
      if (cat.tailTimer > 900) {
        cat.tailTimer = 0;
        cat.sprite.setTexture(
          cat.sprite.texture.key === 'wildlife_cat_0' ? 'wildlife_cat_1' : 'wildlife_cat_0',
        );
      }
    }
  }
}
