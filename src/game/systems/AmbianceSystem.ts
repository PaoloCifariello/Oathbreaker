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

interface GullEntity {
  sprite: Phaser.GameObjects.Image;
  baseX: number;
  baseY: number;
  radiusX: number;
  radiusY: number;
  phase: number;
  speed: number;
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
 * RDR2-style world micro-details — 100% crisp pixel sprites (zero vector circles!):
 * - Pixel chimney smoke drifting in the golden-hour breeze
 * - Forge sparks & embers rising from Bram's hearth
 * - Startling birds that scatter into the sky when you walk near
 * - Butterflies floating over wildflower meadows
 * - Pettable village cat with contact shadow, tail-flick & floating hearts
 * - Footstep dust & tall-grass rustle particles
 * - Floating warm sunlit pollen pixels
 */
export class AmbianceSystem {
  private scene: Phaser.Scene;
  private birds: BirdEntity[] = [];
  private butterflies: ButterflyEntity[] = [];
  private gulls: GullEntity[] = [];
  readonly cats: CatEntity[] = [];
  private chimneyCoords: Array<{ x: number; y: number; hasEmbers: boolean }> = [];
  private forgeCoords: Array<{ x: number; y: number }> = [];
  private coastalSprayCoords: Array<{ x: number; y: number }> = [];
  private smokeTimer = 0;
  private sparkTimer = 0;
  private moteTimer = 0;
  private sprayTimer = 0;
  private stepParticleTimer = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  registerBuildingChimneys(buildings: BuildingDef[]): void {
    for (const b of buildings) {
      if (!b.chimney) continue;
      this.chimneyCoords.push({
        x: b.tileX * TILE_SIZE + b.tileW * TILE_SIZE - 15,
        y: b.tileY * TILE_SIZE + 2,
        hasEmbers: b.kind === 'smithy' || b.kind === 'cottage_forsale',
      });
    }
  }

  registerForge(x: number, y: number): void {
    this.forgeCoords.push({ x, y });
  }

  registerCoastalSpray(x: number, y: number): void {
    this.coastalSprayCoords.push({ x, y });
  }

  spawnWildlife(spawns: WildlifeSpawn[]): void {
    for (const w of spawns) {
      const px = Math.round(w.tileX * TILE_SIZE + 8);
      const py = Math.round(w.tileY * TILE_SIZE + 8);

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
      } else if (w.kind === 'gull') {
        const sprite = this.scene.add.image(px, py, 'wildlife_gull_0');
        sprite.setDepth(1440);
        this.gulls.push({
          sprite,
          baseX: px,
          baseY: py,
          radiusX: 46 + Math.random() * 34,
          radiusY: 18 + Math.random() * 14,
          phase: Math.random() * Math.PI * 2,
          speed: 0.45 + Math.random() * 0.25,
          flapTimer: Math.random() * 300,
        });
      }
    }
  }

  spawnHeartBurst(x: number, y: number): void {
    for (let i = 0; i < 3; i++) {
      const heart = this.scene.add.image(Math.round(x + (i - 1) * 6), Math.round(y - 8), 'fx_heart');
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
    const note = this.scene.add.image(
      Math.round(x + (Math.random() * 10 - 5)),
      Math.round(y - 16),
      'fx_note',
    );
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
      for (let i = 0; i < 2; i++) {
        const leaf = this.scene.add.image(
          Math.round(x + (Math.random() * 8 - 4)),
          Math.round(y - 2),
          'fx_pixel',
        );
        leaf.setTint(i === 0 ? 0xb3bd66 : 0x688c4e);
        leaf.setDepth(y + 4);
        this.scene.tweens.add({
          targets: leaf,
          x: leaf.x + (Math.random() * 12 - 6),
          y: leaf.y - 6 - Math.random() * 4,
          alpha: 0,
          duration: 420,
          ease: 'Quad.easeOut',
          onComplete: () => leaf.destroy(),
        });
      }
    } else if (tileType === 'dirt' || tileType === 'cobble') {
      const dust = this.scene.add.image(Math.round(x + (Math.random() * 4 - 2)), Math.round(y), 'fx_pixel');
      dust.setTint(tileType === 'dirt' ? 0xd6b68d : 0xd8c9b0);
      dust.setAlpha(0.55);
      dust.setDepth(y - 1);
      this.scene.tweens.add({
        targets: dust,
        y: y - 5,
        alpha: 0,
        duration: 360,
        onComplete: () => dust.destroy(),
      });
    }
  }

  update(time: number, delta: number, playerX: number, playerY: number): void {
    // 1. Crisp pixel chimney smoke puffs (+ occasional orange hearth ember from smithy/cottage!)
    this.smokeTimer += delta;
    if (this.smokeTimer > 560) {
      this.smokeTimer = 0;
      for (const c of this.chimneyCoords) {
        const key = Math.random() > 0.5 ? 'fx_smoke_0' : 'fx_smoke_1';
        const puff = this.scene.add.image(Math.round(c.x), Math.round(c.y), key);
        puff.setAlpha(0.5);
        puff.setDepth(1300);
        this.scene.tweens.add({
          targets: puff,
          x: c.x + 14 + Math.random() * 8,
          y: c.y - 24 - Math.random() * 10,
          alpha: 0,
          duration: 2400,
          ease: 'Sine.easeOut',
          onComplete: () => puff.destroy(),
        });

        if (c.hasEmbers && Math.random() < 0.42) {
          const ember = this.scene.add.image(
            Math.round(c.x + (Math.random() * 4 - 2)),
            Math.round(c.y),
            'fx_pixel',
          );
          ember.setTint(Math.random() > 0.4 ? 0xff8c38 : 0xffd269);
          ember.setDepth(1310);
          this.scene.tweens.add({
            targets: ember,
            x: c.x + 10 + Math.random() * 8,
            y: c.y - 18 - Math.random() * 8,
            alpha: 0,
            duration: 1150,
            ease: 'Sine.easeOut',
            onComplete: () => ember.destroy(),
          });
        }
      }
    }

    // 2. Blacksmith forge glowing sparks & rising hearth smoke
    this.sparkTimer += delta;
    if (this.sparkTimer > 220) {
      this.sparkTimer = 0;
      for (const f of this.forgeCoords) {
        const spark = this.scene.add.image(
          Math.round(f.x + (Math.random() * 10 - 5)),
          Math.round(f.y - 4),
          'fx_pixel',
        );
        spark.setTint(Math.random() > 0.35 ? 0xffc857 : 0xff6e30);
        spark.setDepth(f.y + 24);
        this.scene.tweens.add({
          targets: spark,
          x: spark.x + (Math.random() * 14 - 7),
          y: spark.y - 16 - Math.random() * 10,
          alpha: 0,
          duration: 780,
          ease: 'Sine.easeOut',
          onComplete: () => spark.destroy(),
        });
      }
    }

    // 3. Golden pixel sunlight motes (crisp 1x1 / 2x2 pixels, zero vector circles)
    this.moteTimer += delta;
    if (this.moteTimer > 420) {
      this.moteTimer = 0;
      const cam = this.scene.cameras.main;
      const mx = Math.round(cam.worldView.x + Math.random() * cam.worldView.width);
      const my = Math.round(cam.worldView.y + Math.random() * cam.worldView.height);
      const mote = this.scene.add.image(mx, my, 'fx_pixel');
      mote.setTint(0xffe9a3);
      mote.setAlpha(0.5);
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
          b.sprite.setTexture(
            b.sprite.texture.key === 'wildlife_bird_0' ? 'wildlife_bird_1' : 'wildlife_bird_0',
          );
        }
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
      bf.sprite.x = Math.round(bf.baseX + Math.sin(t) * 18);
      bf.sprite.y = Math.round(bf.baseY + Math.cos(t * 1.4) * 10);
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

    // 7. Drifting coastal gulls wheeling lazily over Saltwood Bay
    for (const g of this.gulls) {
      const t = time * 0.001 * g.speed + g.phase;
      const nextX = Math.round(g.baseX + Math.cos(t) * g.radiusX);
      const nextY = Math.round(g.baseY + Math.sin(t * 1.2) * g.radiusY);
      g.sprite.setFlipX(nextX < g.sprite.x);
      g.sprite.setPosition(nextX, nextY);
      g.flapTimer += delta;
      if (g.flapTimer > 420) {
        g.flapTimer = 0;
        g.sprite.setTexture(
          g.sprite.texture.key === 'wildlife_gull_0' ? 'wildlife_gull_1' : 'wildlife_gull_0',
        );
      }
    }

    // 8. Stepped 2x2 white coastal sea-spray flecks along surf cliffs
    if (this.coastalSprayCoords.length > 0) {
      this.sprayTimer += delta;
      if (this.sprayTimer > 380) {
        this.sprayTimer = 0;
        const idx = Math.floor(Math.random() * this.coastalSprayCoords.length);
        const pt = this.coastalSprayCoords[idx]!;
        const spray = this.scene.add
          .image(Math.round(pt.x + (Math.random() * 10 - 5)), Math.round(pt.y), 'fx_pixel')
          .setScale(2)
          .setTint(0xeefaf7)
          .setAlpha(0.75)
          .setDepth(14);
        this.scene.tweens.add({
          targets: spray,
          y: spray.y - 7,
          x: spray.x + (Math.random() * 6 - 3),
          alpha: 0,
          duration: 520,
          ease: 'Stepped',
          easeParams: [3],
          onComplete: () => spray.destroy(),
        });
      }
    }
  }
}
