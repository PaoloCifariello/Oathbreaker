import Phaser from 'phaser';
import { TILE_SIZE } from '@/game/art/tilesetBuilder';
import type { LightingSystem } from '@/game/systems/LightingSystem';
import { translate } from '@/i18n';
import { useGameStore } from '@/store/gameStore';
import type { MapPuzzleConfig, RuneElement } from '@/types/game';

export interface PuzzleInteractable {
  id: string;
  x: number;
  y: number;
  radius: number;
  label: string;
  actionHint: string;
  onInteract: () => void;
}

interface BrazierRuntime {
  id: string;
  groupId: string;
  x: number;
  y: number;
  sprite: Phaser.GameObjects.Image;
  lit: boolean;
}

interface FreezeGateRuntime {
  id: string;
  wx: number;
  wy: number;
  waterfall: Phaser.GameObjects.Image;
  bridgeCovers: Phaser.GameObjects.Rectangle[];
  colliders: Phaser.Physics.Arcade.Body[];
  frozenRemainingMs: number;
  permanentlyCalmed: boolean;
  durationMs: number;
}

interface GateRuntime {
  id: string;
  openedByGroupId?: string;
  openedByFlag?: string;
  open: boolean;
  sprites: Phaser.GameObjects.Image[];
  colliders: Phaser.Physics.Arcade.Body[];
}

interface PressureGateRuntime {
  id: string;
  plateX: number;
  plateY: number;
  plateSprite: Phaser.GameObjects.Image;
  gateSprites: Phaser.GameObjects.Image[];
  colliders: Phaser.Physics.Arcade.Body[];
  latched: boolean;
  pressed: boolean;
}

export interface PuzzleAudioCallbacks {
  onPuzzleClick?: () => void;
  onWaterDrain?: () => void;
  onRuneAttune?: () => void;
}

interface DefaultPuzzlePackState {
  waterLevel: 'high' | 'low';
  braziersLit: string[];
  shortcutGatesOpen: string[];
  [key: string]: unknown;
}

const DEFAULT_PUZZLE_STATE: DefaultPuzzlePackState = {
  waterLevel: 'high',
  braziersLit: [],
  shortcutGatesOpen: [],
};

/**
 * Reusable Zelda-style spatial dungeon puzzle system driven declaratively by MapPuzzleConfig.
 * Persists solved states cleanly in the pack's save-safe slice (`packs[packId]`).
 */
export class PuzzleSystem {
  private scene: Phaser.Scene;
  private lighting: LightingSystem;
  private audio: PuzzleAudioCallbacks;
  private config: MapPuzzleConfig | null = null;

  private braziers: BrazierRuntime[] = [];
  private freezeGates: FreezeGateRuntime[] = [];
  private gates: GateRuntime[] = [];
  private pressureGates: PressureGateRuntime[] = [];
  private animatedWaterCovers: Array<{ img: Phaser.GameObjects.Image; phase: number }> = [];
  private animTick = 0;
  private animFrame = 0;

  constructor(scene: Phaser.Scene, lighting: LightingSystem, audio: PuzzleAudioCallbacks = {}) {
    this.scene = scene;
    this.lighting = lighting;
    this.audio = audio;
  }

  private tr(key: string, fallback?: string): string {
    const st = useGameStore.getState();
    return translate(key, st.locale, st.bodyFrame, { playerName: st.playerName }, fallback);
  }

  build(
    config: MapPuzzleConfig | undefined,
    staticColliders: Phaser.Physics.Arcade.StaticGroup,
  ): PuzzleInteractable[] {
    this.config = config ?? null;
    this.braziers = [];
    this.freezeGates = [];
    this.gates = [];
    this.pressureGates = [];
    this.animatedWaterCovers = [];

    if (!config) return [];
    const interactables: PuzzleInteractable[] = [];
    const packState = useGameStore
      .getState()
      .getPackState<DefaultPuzzlePackState>(config.packId, DEFAULT_PUZZLE_STATE);

    // 1. Iron Shortcut & Puzzle Gates
    for (const gateDef of config.gates ?? []) {
      const groupBraziers = (config.braziers ?? []).filter(
        (b) => b.groupId === gateDef.openedByGroupId,
      );
      const alreadyByGroup =
        Boolean(gateDef.openedByGroupId) &&
        groupBraziers.length > 0 &&
        groupBraziers.every((b) => packState.braziersLit.includes(b.id));
      const alreadyByFlag = Boolean(
        gateDef.openedByFlag && useGameStore.getState().flags[gateDef.openedByFlag],
      );
      const alreadySaved = packState.shortcutGatesOpen.includes(gateDef.id);
      const open = alreadyByGroup || alreadyByFlag || alreadySaved;

      const sprites: Phaser.GameObjects.Image[] = [];
      const colliders: Phaser.Physics.Arcade.Body[] = [];

      for (const t of gateDef.tiles) {
        const px = t.tileX * TILE_SIZE + 8;
        const py = t.tileY * TILE_SIZE + 9;
        const spr = this.scene.add
          .image(px, py, open ? 'prop_iron_gate_open' : 'prop_iron_gate_closed')
          .setOrigin(0.5, 0.5)
          .setDepth(open ? 3 : py + 8);
        sprites.push(spr);

        const col = this.scene.add.rectangle(px, py, TILE_SIZE, TILE_SIZE);
        this.scene.physics.add.existing(col, true);
        staticColliders.add(col);
        const body = col.body as Phaser.Physics.Arcade.Body;
        body.enable = !open;
        colliders.push(body);
      }

      this.gates.push({
        id: gateDef.id,
        openedByGroupId: gateDef.openedByGroupId,
        openedByFlag: gateDef.openedByFlag,
        open,
        sprites,
        colliders,
      });
    }

    // 2. Fire Rune Braziers
    for (const br of config.braziers ?? []) {
      const px = br.tileX * TILE_SIZE + 8;
      const py = br.tileY * TILE_SIZE + 12;
      const lit = packState.braziersLit.includes(br.id);

      const sprite = this.scene.add
        .image(px, py, lit ? 'prop_brazier_on_0' : 'prop_brazier_off')
        .setOrigin(0.5, 0.85)
        .setDepth(py);

      if (lit) {
        this.lighting.addWarmLight(px, py - 10, 56);
      }

      const col = this.scene.add.rectangle(px, py - 3, 14, 10);
      this.scene.physics.add.existing(col, true);
      staticColliders.add(col);

      this.braziers.push({ id: br.id, groupId: br.groupId, x: px, y: py, sprite, lit });

      interactables.push({
        id: `brazier_${br.id}`,
        x: px,
        y: py,
        radius: 26,
        label: 'puzzle.brazier.label',
        actionHint: 'Inspect',
        onInteract: () => {
          const cur = this.braziers.find((b) => b.id === br.id);
          useGameStore
            .getState()
            .showExamine(
              this.tr('puzzle.brazier.title'),
              cur?.lit ? this.tr('puzzle.brazier.lit') : this.tr('puzzle.brazier.unlit'),
            );
        },
      });
    }

    // 3. Frost Rune Freeze-Gates (rushing waterfalls with glowing Frost glyph; permanently calm when sluice drains!)
    const drainedInitially = packState.waterLevel === 'low';
    const calmedGateIds = new Set<string>();
    if (drainedInitially) {
      for (const v of config.valves ?? []) {
        for (const id of v.calmsFreezeGateIds ?? []) calmedGateIds.add(id);
      }
    }

    for (const fg of config.freezeGates ?? []) {
      const wx = fg.waterfallTileX * TILE_SIZE + 8;
      const wy = fg.waterfallTileY * TILE_SIZE + 8;
      const isCalmed = calmedGateIds.has(fg.id);
      const waterfall = this.scene.add
        .image(wx, wy, isCalmed ? 'prop_waterfall_calm' : 'prop_waterfall_0')
        .setOrigin(0.5, 0.5)
        .setDepth(wy + 6);

      const bridgeCovers: Phaser.GameObjects.Rectangle[] = [];
      const colliders: Phaser.Physics.Arcade.Body[] = [];

      for (const bt of fg.bridgeTiles) {
        const bx = bt.tileX * TILE_SIZE + 8;
        const by = bt.tileY * TILE_SIZE + 8;
        const cover = this.scene.add
          .rectangle(bx, by, TILE_SIZE, TILE_SIZE, 0x2c6882, isCalmed ? 0 : 0.92)
          .setDepth(4)
          .setVisible(!isCalmed);
        bridgeCovers.push(cover);

        const col = this.scene.add.rectangle(bx, by, TILE_SIZE, TILE_SIZE);
        this.scene.physics.add.existing(col, true);
        staticColliders.add(col);
        const body = col.body as Phaser.Physics.Arcade.Body;
        body.enable = !isCalmed;
        colliders.push(body);
      }

      this.freezeGates.push({
        id: fg.id,
        wx,
        wy,
        waterfall,
        bridgeCovers,
        colliders,
        frozenRemainingMs: 0,
        permanentlyCalmed: isCalmed,
        durationMs: fg.durationMs ?? 8500,
      });

      interactables.push({
        id: `freeze_${fg.id}`,
        x: wx,
        y: wy + 14,
        radius: 30,
        label: 'puzzle.spillway.label',
        actionHint: 'Inspect',
        onInteract: () => {
          const cur = this.freezeGates.find((g) => g.id === fg.id);
          useGameStore
            .getState()
            .showExamine(
              this.tr('puzzle.spillway.label'),
              cur?.permanentlyCalmed
                ? this.tr('puzzle.spillway.calmed')
                : this.tr('puzzle.spillway.rushing'),
            );
        },
      });
    }

    // 4. Water-Level Sluice Valves (drain flooded dungeon rooms cleanly!)
    for (const valve of config.valves ?? []) {
      const vx = valve.tileX * TILE_SIZE + 8;
      const vy = valve.tileY * TILE_SIZE + 11;
      const drained = packState.waterLevel === 'low';

      const valveSprite = this.scene.add
        .image(vx, vy, drained ? 'prop_valve_on' : 'prop_valve_off')
        .setOrigin(0.5, 0.85)
        .setDepth(vy);

      const vCol = this.scene.add.rectangle(vx, vy - 3, 14, 10);
      this.scene.physics.add.existing(vCol, true);
      staticColliders.add(vCol);

      const waterOverlays: Phaser.GameObjects.Image[] = [];
      const waterColliders: Phaser.Physics.Arcade.Body[] = [];

      if (!drained) {
        for (const dt of valve.drainsTiles) {
          const dx = dt.tileX * TILE_SIZE;
          const dy = dt.tileY * TILE_SIZE;
          const phase = (dt.tileX + dt.tileY) % 3;
          const img = this.scene.add
            .image(dx, dy, `tile_water_${phase}`)
            .setOrigin(0)
            .setDepth(3);
          waterOverlays.push(img);
          this.animatedWaterCovers.push({ img, phase });

          const col = this.scene.add.rectangle(dx + 8, dy + 8, TILE_SIZE, TILE_SIZE);
          this.scene.physics.add.existing(col, true);
          staticColliders.add(col);
          waterColliders.push(col.body as Phaser.Physics.Arcade.Body);
        }
      }

      interactables.push({
        id: `valve_${valve.id}`,
        x: vx,
        y: vy,
        radius: 28,
        label: `valve.${valve.id}.label`,
        actionHint: drained ? 'Inspect' : 'Turn Valve',
        onInteract: () => {
          const st = useGameStore.getState();
          const vLabel = this.tr(`valve.${valve.id}.label`, valve.label);
          const curState = st.getPackState<DefaultPuzzlePackState>(
            valve.packId,
            DEFAULT_PUZZLE_STATE,
          );
          if (curState.waterLevel === 'low') {
            st.showExamine(vLabel, this.tr('puzzle.valve.drainedText'));
            return;
          }
          st.patchPackState(valve.packId, { waterLevel: 'low' });
          valveSprite.setTexture('prop_valve_on');
          this.audio.onWaterDrain?.();
          this.scene.cameras.main.shake(220, 0.006);
          for (const body of waterColliders) {
            body.enable = false;
          }
          for (const img of waterOverlays) {
            this.scene.tweens.add({
              targets: img,
              alpha: 0,
              duration: 520,
              onComplete: () => img.setVisible(false),
            });
          }
          // Permanently calm/drain linked West Millrace spillways so return & chest are effortless!
          for (const fgId of valve.calmsFreezeGateIds ?? []) {
            const fg = this.freezeGates.find((g) => g.id === fgId);
            if (!fg) continue;
            fg.permanentlyCalmed = true;
            fg.frozenRemainingMs = 0;
            fg.waterfall.setTexture('prop_waterfall_calm');
            for (const body of fg.colliders) {
              body.enable = false;
            }
            for (const cover of fg.bridgeCovers) {
              this.scene.tweens.add({
                targets: cover,
                alpha: 0,
                duration: 420,
                onComplete: () => cover.setVisible(false),
              });
            }
          }
          st.pushToast(this.tr('puzzle.valve.drainToast'), 'clue');
        },
      });
    }

    // 5. Shadow Echo Pressure Plates (with optional far-side permanent latch lever!)
    for (const pg of config.pressureGates ?? []) {
      const px = pg.plateTileX * TILE_SIZE + 8;
      const py = pg.plateTileY * TILE_SIZE + 8;
      const latched = packState.shortcutGatesOpen.includes(pg.id);

      const plateSprite = this.scene.add
        .image(px, py, latched ? 'prop_plate_down' : 'prop_plate_up')
        .setOrigin(0.5, 0.5)
        .setDepth(3);

      const gateSprites: Phaser.GameObjects.Image[] = [];
      const colliders: Phaser.Physics.Arcade.Body[] = [];

      for (const gt of pg.gateTiles) {
        const gx = gt.tileX * TILE_SIZE + 8;
        const gy = gt.tileY * TILE_SIZE + 9;
        const spr = this.scene.add
          .image(gx, gy, latched ? 'prop_iron_gate_open' : 'prop_iron_gate_closed')
          .setOrigin(0.5, 0.5)
          .setDepth(latched ? 3 : gy + 8);
        gateSprites.push(spr);

        const col = this.scene.add.rectangle(gx, gy, TILE_SIZE, TILE_SIZE);
        this.scene.physics.add.existing(col, true);
        staticColliders.add(col);
        const body = col.body as Phaser.Physics.Arcade.Body;
        body.enable = !latched;
        colliders.push(body);
      }

      const runtime: PressureGateRuntime = {
        id: pg.id,
        plateX: px,
        plateY: py,
        plateSprite,
        gateSprites,
        colliders,
        latched,
        pressed: latched,
      };
      this.pressureGates.push(runtime);

      if (pg.latchLeverTile) {
        const lx = pg.latchLeverTile.tileX * TILE_SIZE + 8;
        const ly = pg.latchLeverTile.tileY * TILE_SIZE + 11;
        const leverSpr = this.scene.add
          .image(lx, ly, latched ? 'prop_valve_on' : 'prop_valve_off')
          .setOrigin(0.5, 0.85)
          .setDepth(ly);

        interactables.push({
          id: `latch_${pg.id}`,
          x: lx,
          y: ly,
          radius: 26,
          label: 'puzzle.latch.label',
          actionHint: latched ? 'Inspect' : 'Latch Open',
          onInteract: () => {
            if (runtime.latched) {
              useGameStore
                .getState()
                .showExamine(this.tr('puzzle.latch.label'), this.tr('puzzle.latch.openText'));
              return;
            }
            runtime.latched = true;
            this.setPressureGateState(runtime, true);
            leverSpr.setTexture('prop_valve_on');
            const st = useGameStore.getState();
            const cur = st.getPackState<DefaultPuzzlePackState>(config.packId, DEFAULT_PUZZLE_STATE);
            const nextGates = Array.from(new Set([...cur.shortcutGatesOpen, pg.id]));
            st.patchPackState(config.packId, { shortcutGatesOpen: nextGates });
            this.audio.onPuzzleClick?.();
            st.pushToast(this.tr('puzzle.latch.toast'), 'clue');
          },
        });
      }
    }

    // 6. Elemental Rune Attunement Pedestals (guarantees zero soft-locks!)
    for (const ped of config.pedestals ?? []) {
      const px = ped.tileX * TILE_SIZE + 8;
      const py = ped.tileY * TILE_SIZE + 12;
      this.scene.add
        .image(px, py, `prop_pedestal_${ped.element}`)
        .setOrigin(0.5, 0.85)
        .setDepth(py);

      const haloTint =
        ped.element === 'fire' ? 0xff9838 : ped.element === 'frost' ? 0x7ae2ff : 0xb875ff;
      this.scene.add
        .image(px, py - 14, 'fx_halo_sm')
        .setTint(haloTint)
        .setAlpha(0.75)
        .setDepth(py - 2);

      const col = this.scene.add.rectangle(px, py - 3, 14, 10);
      this.scene.physics.add.existing(col, true);
      staticColliders.add(col);

      interactables.push({
        id: `pedestal_${ped.id}`,
        x: px,
        y: py,
        radius: 28,
        label: `pedestal.${ped.id}.title`,
        actionHint: 'Attune',
        onInteract: () => {
          const st = useGameStore.getState();
          st.unlockRune(ped.element);
          this.audio.onRuneAttune?.();
          st.showExamine(
            this.tr(`pedestal.${ped.id}.title`, ped.title),
            this.tr(`pedestal.${ped.id}.text`, ped.examineText),
          );
        },
      });
    }

    return interactables;
  }

  /** Called every step as a player Fire or Frost Rune projectile flies across the map */
  handleRuneProjectileStep(element: Exclude<RuneElement, 'none'>, x: number, y: number): boolean {
    if (!this.config) return false;

    if (element === 'fire') {
      for (const b of this.braziers) {
        if (b.lit) continue;
        if (Phaser.Math.Distance.Between(x, y, b.x, b.y - 8) <= 22) {
          this.igniteBrazier(b);
          return true;
        }
      }
    } else if (element === 'frost') {
      for (const fg of this.freezeGates) {
        if (fg.permanentlyCalmed) continue;
        if (Phaser.Math.Distance.Between(x, y, fg.wx, fg.wy) <= 28) {
          this.freezeWaterfall(fg);
          return true;
        }
      }
    }
    return false;
  }

  private igniteBrazier(brazier: BrazierRuntime): void {
    if (!this.config) return;
    brazier.lit = true;
    brazier.sprite.setTexture('prop_brazier_on_0');
    this.lighting.addWarmLight(brazier.x, brazier.y - 10, 56);
    this.audio.onPuzzleClick?.();

    const st = useGameStore.getState();
    const cur = st.getPackState<DefaultPuzzlePackState>(this.config.packId, DEFAULT_PUZZLE_STATE);
    const nextLit = Array.from(new Set([...cur.braziersLit, brazier.id]));
    st.patchPackState(this.config.packId, { braziersLit: nextLit });

    // Check if all braziers in this group are now lit
    const groupBraziers = this.braziers.filter((b) => b.groupId === brazier.groupId);
    if (groupBraziers.every((b) => b.lit)) {
      let openedAny = false;
      for (const gate of this.gates) {
        if (!gate.open && gate.openedByGroupId === brazier.groupId) {
          this.openGate(gate);
          openedAny = true;
        }
      }
      if (openedAny) {
        this.scene.cameras.main.shake(180, 0.005);
        this.audio.onWaterDrain?.();
        st.pushToast(this.tr('puzzle.brazier.toastGate'), 'clue');
      }
    } else {
      st.pushToast(this.tr('puzzle.brazier.toastOne'), 'gold');
    }
  }

  private openGate(gate: GateRuntime): void {
    gate.open = true;
    for (const spr of gate.sprites) {
      spr.setTexture('prop_iron_gate_open');
      spr.setDepth(3);
    }
    for (const body of gate.colliders) {
      body.enable = false;
    }
    if (this.config) {
      const st = useGameStore.getState();
      const cur = st.getPackState<DefaultPuzzlePackState>(this.config.packId, DEFAULT_PUZZLE_STATE);
      st.patchPackState(this.config.packId, {
        shortcutGatesOpen: Array.from(new Set([...cur.shortcutGatesOpen, gate.id])),
      });
    }
  }

  private freezeWaterfall(fg: FreezeGateRuntime): void {
    const wasFrozen = fg.frozenRemainingMs > 0;
    fg.frozenRemainingMs = fg.durationMs;
    fg.waterfall.setTexture('prop_waterfall_frozen');
    for (const cover of fg.bridgeCovers) {
      cover.setFillStyle(0x9ee8ff, 0.95);
    }
    for (const body of fg.colliders) {
      body.enable = false;
    }
    this.audio.onPuzzleClick?.();
    if (!wasFrozen) {
      useGameStore.getState().pushToast(this.tr('puzzle.spillway.frozenToast'), 'clue');
    }
  }

  private setPressureGateState(pg: PressureGateRuntime, active: boolean): void {
    if (pg.pressed === active) return;
    pg.pressed = active;
    pg.plateSprite.setTexture(active ? 'prop_plate_down' : 'prop_plate_up');
    for (const spr of pg.gateSprites) {
      spr.setTexture(active ? 'prop_iron_gate_open' : 'prop_iron_gate_closed');
      spr.setDepth(active ? 3 : spr.y + 8);
    }
    for (const body of pg.colliders) {
      body.enable = !active;
    }
    this.audio.onPuzzleClick?.();
  }

  update(
    delta: number,
    playerX: number,
    playerY: number,
    shadowEchoPos: { x: number; y: number } | null,
  ): void {
    this.animTick += delta;
    if (this.animTick >= 420) {
      this.animTick = 0;
      this.animFrame = (this.animFrame + 1) % 6;
      const f2 = this.animFrame % 2;
      const f3 = this.animFrame % 3;

      for (const b of this.braziers) {
        if (b.lit) b.sprite.setTexture(`prop_brazier_on_${f2}`);
      }
      for (const fg of this.freezeGates) {
        if (!fg.permanentlyCalmed && fg.frozenRemainingMs <= 0) {
          fg.waterfall.setTexture(`prop_waterfall_${f2}`);
        }
      }
      for (const wc of this.animatedWaterCovers) {
        if (wc.img.visible) {
          wc.img.setTexture(`tile_water_${(wc.phase + f3) % 3}`);
        }
      }
    }

    // Update temporary Frost freeze-gates
    for (const fg of this.freezeGates) {
      if (fg.frozenRemainingMs > 0) {
        fg.frozenRemainingMs = Math.max(0, fg.frozenRemainingMs - delta);
        // Flash ice bridge during final 1.6s as a clear visual thaw warning
        if (fg.frozenRemainingMs > 0 && fg.frozenRemainingMs < 1600) {
          const blink = Math.floor(fg.frozenRemainingMs / 150) % 2 === 0;
          for (const cover of fg.bridgeCovers) {
            cover.setFillStyle(blink ? 0xdff7ff : 0x59a6c4, 0.92);
          }
        }
        if (fg.frozenRemainingMs <= 0) {
          // Wait briefly if player is still standing on a frozen bridge tile so they never get stuck!
          const playerOnBridge = fg.bridgeCovers.some(
            (c) => Math.abs(playerX - c.x) < 12 && Math.abs(playerY - c.y) < 12,
          );
          if (playerOnBridge) {
            fg.frozenRemainingMs = 350;
          } else {
            fg.waterfall.setTexture('prop_waterfall_0');
            for (const cover of fg.bridgeCovers) {
              cover.setFillStyle(0x2c6882, 0.92);
            }
            for (const body of fg.colliders) {
              body.enable = true;
            }
          }
        }
      }
    }

    // Update Shadow Echo Pressure Plates
    for (const pg of this.pressureGates) {
      if (pg.latched) continue;
      const playerOn = Phaser.Math.Distance.Between(playerX, playerY, pg.plateX, pg.plateY) <= 15;
      const echoOn = Boolean(
        shadowEchoPos &&
          Phaser.Math.Distance.Between(shadowEchoPos.x, shadowEchoPos.y, pg.plateX, pg.plateY) <= 16,
      );
      this.setPressureGateState(pg, playerOn || echoOn);
    }
  }
}
