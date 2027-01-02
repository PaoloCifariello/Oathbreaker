import Phaser from 'phaser';
import { TILE_SIZE } from '@/game/art/tilesetBuilder';
import type { BuildingDef, GroundTileType, TimeOfDay, WildlifeSpawn } from '@/types/game';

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

export interface CatWaypoint {
  x: number;
  y: number;
  restMs: number;
}

export interface CatEntity {
  sprite: Phaser.GameObjects.Image;
  name: string;
  x: number;
  y: number;
  tailTimer: number;
  waypoints: CatWaypoint[];
  waypointIdx: number;
  state: 'resting' | 'walking';
  restTimerMs: number;
  awakeTimerMs: number;
  stepTimerMs: number;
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
  private brookCoords: Array<{ x: number; y: number }> = [];
  private smokeTimer = 0;
  private sparkTimer = 0;
  private moteTimer = 0;
  private sprayTimer = 0;
  private leafTimer = 0;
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

  registerBrookTile(tileX: number, tileY: number): void {
    this.brookCoords.push({
      x: tileX * TILE_SIZE + 8,
      y: tileY * TILE_SIZE + 8,
    });
  }

  spawnForgeStrikeBurst(x: number, y: number): void {
    for (let i = 0; i < 6; i++) {
      const spark = this.scene.add.image(
        Math.round(x + (Math.random() * 6 - 3)),
        Math.round(y + (Math.random() * 4 - 2)),
        'fx_pixel',
      );
      spark.setTint(i % 2 === 0 ? 0xffe480 : 0xff7b29);
      spark.setDepth(Math.round(y + 28));
      const angle = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
      const dist = 10 + Math.random() * 12;
      this.scene.tweens.add({
        targets: spark,
        x: Math.round(spark.x + Math.cos(angle) * dist),
        y: Math.round(spark.y + Math.sin(angle) * dist - 4),
        alpha: 0,
        duration: 420 + Math.random() * 220,
        ease: 'Stepped',
        easeParams: [4],
        onComplete: () => spark.destroy(),
      });
    }
  }

  petCat(cat: CatEntity): void {
    cat.awakeTimerMs = 2400;
    cat.restTimerMs = Math.max(cat.restTimerMs, 2600);
    cat.state = 'resting';
    cat.sprite.setTexture('wildlife_cat_1');
    this.spawnHeartBurst(cat.x, cat.y);
  }

  spawnWildlife(spawns: WildlifeSpawn[]): void {
    for (const w of spawns) {
      const px = Math.round(w.tileX * TILE_SIZE + 8);
      const py = Math.round(w.tileY * TILE_SIZE + 8);

      if (w.kind === 'cat') {
        const sprite = this.scene.add.image(px, py, 'wildlife_cat_sleep_0');
        sprite.setDepth(py);
        const waypoints: CatWaypoint[] = (w.waypoints ?? []).map((wp) => ({
          x: Math.round(wp.tileX * TILE_SIZE + 8),
          y: Math.round(wp.tileY * TILE_SIZE + 8),
          restMs: wp.restMs ?? 7200,
        }));
        this.cats.push({
          sprite,
          name: w.name ?? 'Cat',
          x: px,
          y: py,
          tailTimer: 0,
          waypoints,
          waypointIdx: waypoints.length >= 2 ? 1 : 0,
          state: 'resting',
          restTimerMs: 3600 + Math.random() * 2400,
          awakeTimerMs: 0,
          stepTimerMs: 0,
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
      y: Math.round(y - 34),
      x: Math.round(note.x + (Math.random() * 14 - 7)),
      alpha: 0,
      duration: 1400,
      ease: 'Stepped',
      easeParams: [8],
      onComplete: () => note.destroy(),
    });
  }

  /** Tiny warm amber clink/foam sparkle for tavern drinkers */
  spawnDrinkSparkle(x: number, y: number): void {
    for (let i = 0; i < 2; i++) {
      const px = Math.round(x + (i === 0 ? -2 : 2) + (Math.random() * 2 - 1));
      const py = Math.round(y - i * 2);
      const drop = this.scene.add.image(px, py, 'fx_pixel');
      drop.setTint(i === 0 ? 0xffd97d : 0xfff2cc);
      drop.setAlpha(0.85);
      drop.setDepth(Math.round(y + 24));
      this.scene.tweens.add({
        targets: drop,
        x: Math.round(px + (i === 0 ? -3 : 3)),
        y: Math.round(py - 7 - i * 2),
        alpha: 0,
        duration: 520 + i * 110,
        ease: 'Stepped',
        easeParams: [4],
        onComplete: () => drop.destroy(),
      });
    }
  }

  /** Crisp ivory pixel dice-pip glint above an adjacent dice table */
  spawnDiceGlint(x: number, y: number): void {
    for (let i = 0; i < 3; i++) {
      const px = Math.round(x + (i - 1) * 4);
      const py = Math.round(y + (i % 2 === 0 ? 0 : -2));
      const pip = this.scene.add.image(px, py, 'fx_pixel');
      pip.setTint(i === 1 ? 0xfff9e8 : 0xe3d6b8);
      pip.setAlpha(0.9);
      pip.setDepth(Math.round(y + 26));
      this.scene.tweens.add({
        targets: pip,
        x: Math.round(px + (i - 1) * 2),
        y: Math.round(py - 5 - (i % 2) * 3),
        alpha: 0,
        duration: 460 + i * 80,
        ease: 'Stepped',
        easeParams: [4],
        onComplete: () => pip.destroy(),
      });
    }
  }

  /** Subtle warm steam/shimmer glint rising along a tavern bar counter */
  spawnBarSteam(x: number, y: number): void {
    for (let i = 0; i < 2; i++) {
      const px = Math.round(x + (i === 0 ? -3 : 3));
      const py = Math.round(y);
      const wisp = this.scene.add.image(px, py, 'fx_pixel');
      wisp.setTint(i === 0 ? 0xffe6b8 : 0xfff4dc);
      wisp.setAlpha(0.68);
      wisp.setDepth(Math.round(y + 22));
      this.scene.tweens.add({
        targets: wisp,
        x: Math.round(px + (i === 0 ? 2 : -1)),
        y: Math.round(py - 10 - i * 3),
        alpha: 0,
        duration: 760 + i * 140,
        ease: 'Stepped',
        easeParams: [5],
        onComplete: () => wisp.destroy(),
      });
    }
  }

  /** Subtle craft glint (soft indigo/chalk shimmer for arcane scholars; warm linen/gold for outfitters) */
  spawnCraftShimmer(x: number, y: number, isArcane = false): void {
    for (let i = 0; i < 2; i++) {
      const px = Math.round(x + (i === 0 ? -3 : 3));
      const py = Math.round(y - i * 2);
      const speck = this.scene.add.image(px, py, 'fx_pixel');
      speck.setTint(
        isArcane
          ? i === 0
            ? 0x9aaeff
            : 0xe8eeff
          : i === 0
            ? 0xf5d792
            : 0xd9c2e8,
      );
      speck.setAlpha(isArcane ? 0.85 : 0.72);
      speck.setDepth(Math.round(y + 24));
      this.scene.tweens.add({
        targets: speck,
        x: Math.round(px + (i === 0 ? -2 : 3)),
        y: Math.round(py - 8 - i * 2),
        alpha: 0,
        duration: 620 + i * 120,
        ease: 'Stepped',
        easeParams: [4],
        onComplete: () => speck.destroy(),
      });
    }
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

  update(
    time: number,
    delta: number,
    playerX: number,
    playerY: number,
    timeOfDay: TimeOfDay = 'golden_hour',
  ): void {
    const isNight = timeOfDay === 'night';
    // 1. Stepped pixel chimney smoke puffs (+ occasional orange hearth ember from smithy/cottage!)
    this.smokeTimer += delta;
    if (this.smokeTimer > 580) {
      this.smokeTimer = 0;
      for (const c of this.chimneyCoords) {
        const key = Math.random() > 0.5 ? 'fx_smoke_0' : 'fx_smoke_1';
        const puff = this.scene.add.image(Math.round(c.x), Math.round(c.y), key);
        puff.setAlpha(0.56);
        puff.setDepth(1300);
        this.scene.tweens.add({
          targets: puff,
          x: Math.round(c.x + 14 + Math.random() * 8),
          y: Math.round(c.y - 24 - Math.random() * 10),
          alpha: 0,
          duration: 2400,
          ease: 'Stepped',
          easeParams: [6],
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
            x: Math.round(c.x + 10 + Math.random() * 8),
            y: Math.round(c.y - 18 - Math.random() * 8),
            alpha: 0,
            duration: 1150,
            ease: 'Stepped',
            easeParams: [5],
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

    // 3. Golden pixel sunlight motes (cool sparse moonlight flecks at night)
    this.moteTimer += delta;
    if (this.moteTimer > (isNight ? 780 : 420)) {
      this.moteTimer = 0;
      const cam = this.scene.cameras.main;
      const mx = Math.round(cam.worldView.x + Math.random() * cam.worldView.width);
      const my = Math.round(cam.worldView.y + Math.random() * cam.worldView.height);
      const mote = this.scene.add.image(mx, my, 'fx_pixel');
      mote.setTint(isNight ? 0xb4ccff : 0xffe9a3);
      mote.setAlpha(isNight ? 0.34 : 0.5);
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

    // 4. Startling sparrows (roosting at night)
    for (const b of this.birds) {
      if (isNight) {
        if (b.sprite.visible) b.sprite.setVisible(false);
        continue;
      }
      if (!b.startled && !b.sprite.visible) b.sprite.setVisible(true);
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

    // 5. Drifting butterflies (hidden at night)
    for (const bf of this.butterflies) {
      bf.sprite.setVisible(!isNight);
      if (isNight) continue;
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

    // 6. Cinder the orange village cat: wanders between sunny porch spots and curls up to rest
    for (const cat of this.cats) {
      if (cat.awakeTimerMs > 0) {
        cat.awakeTimerMs = Math.max(0, cat.awakeTimerMs - delta);
      }
      if (cat.state === 'walking' && cat.waypoints.length >= 2) {
        const target = cat.waypoints[cat.waypointIdx]!;
        const dx = target.x - cat.x;
        const dy = target.y - cat.y;
        const step = (16 * delta) / 1000;
        if (Math.abs(dx) > 0.8) {
          cat.x += Math.sign(dx) * Math.min(Math.abs(dx), step);
          cat.sprite.setFlipX(dx > 0);
        } else if (Math.abs(dy) > 0.8) {
          cat.x = target.x;
          cat.y += Math.sign(dy) * Math.min(Math.abs(dy), step);
        }
        cat.sprite.setPosition(Math.round(cat.x), Math.round(cat.y));
        cat.sprite.setDepth(Math.round(cat.y));
        cat.stepTimerMs += delta;
        if (cat.stepTimerMs > 240) {
          cat.stepTimerMs = 0;
          cat.sprite.setTexture(
            cat.sprite.texture.key === 'wildlife_cat_0' ? 'wildlife_cat_1' : 'wildlife_cat_0',
          );
        }
        if (Math.abs(target.x - cat.x) <= 0.8 && Math.abs(target.y - cat.y) <= 0.8) {
          cat.x = target.x;
          cat.y = target.y;
          cat.sprite.setPosition(Math.round(cat.x), Math.round(cat.y));
          cat.sprite.setDepth(Math.round(cat.y));
          cat.state = 'resting';
          cat.restTimerMs = target.restMs + Math.random() * 2400;
          cat.waypointIdx = (cat.waypointIdx + 1) % cat.waypoints.length;
          cat.sprite.setTexture('wildlife_cat_sleep_0');
        }
      } else {
        cat.tailTimer += delta;
        if (cat.awakeTimerMs > 0) {
          if (cat.tailTimer > 700) {
            cat.tailTimer = 0;
            cat.sprite.setTexture(
              cat.sprite.texture.key === 'wildlife_cat_0' ? 'wildlife_cat_1' : 'wildlife_cat_0',
            );
          }
        } else if (cat.tailTimer > 1300) {
          cat.tailTimer = 0;
          if (cat.waypoints.length >= 2) {
            cat.sprite.setTexture(
              cat.sprite.texture.key === 'wildlife_cat_sleep_0'
                ? 'wildlife_cat_sleep_1'
                : 'wildlife_cat_sleep_0',
            );
          } else {
            cat.sprite.setTexture(
              cat.sprite.texture.key === 'wildlife_cat_0' ? 'wildlife_cat_1' : 'wildlife_cat_0',
            );
          }
        }
        if (cat.waypoints.length >= 2 && cat.awakeTimerMs <= 0) {
          cat.restTimerMs -= delta;
          if (cat.restTimerMs <= 0) {
            cat.state = 'walking';
            cat.sprite.setTexture('wildlife_cat_0');
          }
        }
      }
    }

    // 7. Drifting autumn & olive leaves floating gently southward down the brook
    if (this.brookCoords.length > 0) {
      this.leafTimer += delta;
      if (this.leafTimer > 760) {
        this.leafTimer = 0;
        const idx = Math.floor(Math.random() * this.brookCoords.length);
        const pt = this.brookCoords[idx]!;
        const leafKey = Math.random() > 0.45 ? 'fx_leaf_0' : 'fx_leaf_1';
        const leaf = this.scene.add
          .image(
            Math.round(pt.x + (Math.random() * 8 - 4)),
            Math.round(pt.y + (Math.random() * 6 - 3)),
            leafKey,
          )
          .setAlpha(0.88)
          .setDepth(1.5);
        this.scene.tweens.add({
          targets: leaf,
          x: Math.round(leaf.x + (Math.random() * 10 - 5)),
          y: Math.round(leaf.y + 34 + Math.random() * 18),
          alpha: 0,
          duration: 3200,
          ease: 'Stepped',
          easeParams: [12],
          onComplete: () => leaf.destroy(),
        });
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
