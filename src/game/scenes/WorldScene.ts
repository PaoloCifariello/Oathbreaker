import Phaser from 'phaser';
import { MAP_REGISTRY } from '@/data/registries';
import { ensureCharacterSheet } from '@/game/art/characterCompositor';
import { bakeAutotiledGround, ensureBuildingTexture, TILE_SIZE } from '@/game/art/tilesetBuilder';
import { gameEvents } from '@/game/events';
import { ActionCombatSystem, type StealthLanternTarget, type StealthOccluderRect, type TrainingDummyTarget } from '@/game/systems/ActionCombatSystem';
import { AmbianceSystem } from '@/game/systems/AmbianceSystem';
import { audioSystem, type AmbientSceneProfile } from '@/game/systems/AudioSystem';
import { LightingSystem } from '@/game/systems/LightingSystem';
import { NpcSystem } from '@/game/systems/NpcSystem';
import { PuzzleSystem } from '@/game/systems/PuzzleSystem';
import { translate } from '@/i18n';
import { useGameStore } from '@/store/gameStore';
import { getLoadedAsset } from '@/systems/assets';
import type { Direction, GroundTileType, MapDefinition } from '@/types/game';

interface InteractableTarget {
  id: string;
  x: number;
  y: number;
  radius: number;
  label: string;
  actionHint: string;
  onInteract: () => void;
}

const PLAYER_SPEED = 78;

export class WorldScene extends Phaser.Scene {
  private mapDef!: MapDefinition;
  private player!: Phaser.Physics.Arcade.Sprite;
  private playerSheetKey = '';
  private facing: Direction = 'down';

  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys!: {
    w: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    e: Phaser.Input.Keyboard.Key;
    f: Phaser.Input.Keyboard.Key;
    q: Phaser.Input.Keyboard.Key;
    r: Phaser.Input.Keyboard.Key;
    h: Phaser.Input.Keyboard.Key;
    v: Phaser.Input.Keyboard.Key;
    c: Phaser.Input.Keyboard.Key;
    k: Phaser.Input.Keyboard.Key;
    one: Phaser.Input.Keyboard.Key;
    two: Phaser.Input.Keyboard.Key;
    three: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
    enter: Phaser.Input.Keyboard.Key;
    j: Phaser.Input.Keyboard.Key;
    i: Phaser.Input.Keyboard.Key;
    t: Phaser.Input.Keyboard.Key;
    esc: Phaser.Input.Keyboard.Key;
  };

  private waterTiles: Array<{ img: Phaser.GameObjects.Image; phase: number; prefix: string }> = [];
  private animatedProps: Array<{ img: Phaser.GameObjects.Image; prefix: string }> = [];
  private stealthLanterns: Array<
    StealthLanternTarget & {
      sprite: Phaser.GameObjects.Image;
      lightRadius: number;
      packId?: string;
      interactable: InteractableTarget;
    }
  > = [];
  private stealthOccluders: StealthOccluderRect[] = [];
  private trainingDummy: TrainingDummyTarget | null = null;
  private animFrameTick = 0;
  private animFrameToggle = 0;

  private ambiance!: AmbianceSystem;
  private lighting!: LightingSystem;
  private npcSystem!: NpcSystem;
  private combatSystem!: ActionCombatSystem;
  private puzzleSystem!: PuzzleSystem;
  private interactables: InteractableTarget[] = [];
  private currentTarget: InteractableTarget | null = null;
  private focusMarker!: Phaser.GameObjects.Text;
  private crouchRingGfx!: Phaser.GameObjects.Graphics;
  private lanternCueGfx!: Phaser.GameObjects.Graphics;
  private lanternCueLabel!: Phaser.GameObjects.Text;
  private litRimGfx!: Phaser.GameObjects.Graphics;
  private wasCrouching = false;
  private unsubEvents: Array<() => void> = [];
  private portalCooldown = 0;
  private isTransitioning = false;

  constructor() {
    super('WorldScene');
  }

  create(): void {
    this.waterTiles = [];
    this.animatedProps = [];
    this.stealthLanterns = [];
    this.stealthOccluders = [];
    this.trainingDummy = null;
    this.interactables = [];
    this.currentTarget = null;
    this.wasCrouching = useGameStore.getState().isCrouching;
    this.portalCooldown = 650;
    this.isTransitioning = false;

    this.ensurePackFxTextures();

    const store = useGameStore.getState();
    const map = MAP_REGISTRY[store.currentMapId] ?? MAP_REGISTRY['alderbrook']!;
    this.mapDef = map;

    const worldW = map.width * TILE_SIZE;
    const worldH = map.height * TILE_SIZE;
    this.physics.world.setBounds(0, 0, worldW, worldH);

    const staticColliders = this.physics.add.staticGroup();
    this.ambiance = new AmbianceSystem(this);
    this.lighting = new LightingSystem(
      this,
      worldW,
      worldH,
      map.isInterior
        ? 'golden_hour'
        : map.lightingPreset === 'dusk' ||
            map.lightingPreset === 'coastal_night' ||
            map.lightingPreset === 'cellar_undercroft'
          ? 'dusk'
          : store.timeOfDay,
      Boolean(map.isInterior),
      map.lightingPreset,
    );
    this.npcSystem = new NpcSystem(this, this.ambiance);
    this.puzzleSystem = new PuzzleSystem(this, this.lighting, {
      onPuzzleClick: () => audioSystem.playPuzzleClick(),
      onWaterDrain: () => audioSystem.playWaterDrain(),
      onRuneAttune: () => audioSystem.playChest(),
    });
    this.combatSystem = new ActionCombatSystem(this, {
      onRuneProjectileStep: (element, x, y) =>
        this.puzzleSystem.handleRuneProjectileStep(element, x, y),
      onAudioEvent: (kind, opts) => {
        audioSystem.playCombatEvent(kind, opts);
      },
    });

    // Crossfade procedural ambient bed matched to the current map & Vault water state
    const ambientProfile: AmbientSceneProfile =
      map.lightingPreset === 'coastal_night'
        ? 'coastal_alley'
        : map.lightingPreset === 'cellar_undercroft'
          ? 'shadow_cellar'
          : map.id === 'vault1_cistern'
            ? 'vault_cistern'
            : map.id === 'alderbrook_tower_int'
              ? 'interior_draft'
              : map.isInterior
                ? 'interior_hearth'
                : map.id === 'alderbrook'
                  ? 'village_outdoors'
                  : 'woods_outdoors';
    const vaultState = store.getPackState<{ waterLevel?: 'high' | 'low' }>(
      'pack-region1-vault1',
      { waterLevel: 'high' },
    );
    audioSystem.setAmbientScene(ambientProfile, vaultState.waterLevel ?? 'high');

    // 1. Render organic multi-variant ground tiles & water colliders
    this.renderGround(map, staticColliders);

    // 2. Render buildings (auto-colliders, overhanging roofs, warm windows, chimney smoke)
    this.renderBuildings(map, staticColliders);

    // 3. Render hand-crafted props, foliage, lights & interactive points
    this.renderProps(map, staticColliders);

    // 3b. Render lootable Treasure Chests & spatial dungeon puzzles
    this.renderChests(map, staticColliders);
    const puzzleInteractables = this.puzzleSystem.build(map.puzzles, staticColliders);
    this.interactables.push(...puzzleInteractables);

    // 4. Spawn living wildlife (pettable cat, startling birds, butterflies)
    this.ambiance.spawnWildlife(map.wildlife);
    for (const cat of this.ambiance.cats) {
      this.interactables.push({
        id: `cat_${cat.name}`,
        x: cat.x,
        y: cat.y,
        radius: 26,
        label: cat.name,
        actionHint: 'Pet',
        onInteract: () => {
          this.ambiance.spawnHeartBurst(cat.x, cat.y);
          useGameStore.getState().recordCatPet();
        },
      });
    }

    // 5. Spawn Y-sorted living NPCs (sheathed peaceful stances in safe towns!)
    this.npcSystem.spawnNpcs(map.npcs, staticColliders, Boolean(map.isSafeZone));
    for (const npc of this.npcSystem.npcs) {
      this.interactables.push({
        id: npc.def.id,
        x: npc.sprite.x,
        y: npc.sprite.y,
        radius: 28,
        label: npc.def.name,
        actionHint: 'Speak',
        onInteract: () => {
          useGameStore.getState().openDialogue(npc.def.id);
        },
      });
    }

    // 6. Spawn player with live layered chibi appearance (sheathed in safe towns; decoupled WeaponRig in combat!)
    const spawn =
      map.spawnPoints[store.spawnPointId] ??
      Object.values(map.spawnPoints)[0] ?? { tileX: 17, tileY: 22, facing: 'up' as Direction };
    this.facing = spawn.facing;
    this.playerSheetKey = ensureCharacterSheet(this, store.appearance, {
      sheathed: Boolean(map.isSafeZone),
      hideDrawnWeapon: !map.isSafeZone,
      isPlayer: true,
    });
    this.player = this.physics.add.sprite(
      spawn.tileX * TILE_SIZE + 8,
      spawn.tileY * TILE_SIZE + 8,
      this.playerSheetKey,
      0,
    );
    this.player.setOrigin(0.5, 0.85);
    this.player.setCollideWorldBounds(true);
    // Forgiving foot collider for crisp Zelda/Stardew corner sliding
    this.player.body?.setSize(12, 8);
    this.player.body?.setOffset(10, 29);
    this.player.play(`${this.playerSheetKey}_idle_${this.facing}`);

    this.crouchRingGfx = this.add.graphics().setDepth(6);
    this.lanternCueGfx = this.add.graphics().setDepth(1612);
    this.litRimGfx = this.add
      .graphics()
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(1614);
    this.lanternCueLabel = this.add
      .text(0, 0, '', {
        fontFamily: 'Silkscreen, monospace',
        fontSize: '7px',
        color: '#ffe599',
        stroke: '#261a1e',
        strokeThickness: 2,
      })
      .setOrigin(0.5)
      .setDepth(1685)
      .setVisible(false);

    this.physics.add.collider(this.player, staticColliders);

    // 6b. Bind ActionCombatSystem & decoupled WeaponRig + spawn non-respawning visible enemies
    this.combatSystem.bindPlayer(
      this.player,
      () => this.facing,
      staticColliders,
      Boolean(map.isSafeZone),
      (dir) => {
        this.facing = dir;
      },
    );
    this.combatSystem.bindStealthWorld({
      lighting: this.lighting,
      mapDef: map,
      lanterns: this.stealthLanterns,
      occluders: this.stealthOccluders,
      trainingDummy: this.trainingDummy,
      onSnuffLantern: (lightId) => this.setLanternLitState(lightId, false),
    });
    this.combatSystem.spawnEnemies(map.enemies, map.id);

    // Lightweight dev/preview console helper to inspect Tier 1/2/3 VFX & Runes cleanly
    (window as unknown as Record<string, unknown>).__oathVault = {
      setVfxTier: (tier: 1 | 2 | 3) => useGameStore.getState().setAbilityVfxTier(tier),
      unlockAllRunes: () => {
        const s = useGameStore.getState();
        s.unlockRune('fire');
        s.unlockRune('frost');
        s.unlockRune('shadow');
      },
    };

    // 6c. Add subtle portal travel beacons
    for (const portal of map.portals) {
      const px = Math.round((portal.tileX + portal.tileW / 2) * TILE_SIZE);
      const py = Math.round((portal.tileY + portal.tileH / 2) * TILE_SIZE);
      const chevron = this.add
        .text(px, py - 4, portal.tileY <= 2 ? '▲' : '▼', {
          fontFamily: 'Silkscreen, monospace',
          fontSize: '8px',
          color: '#ffe285',
          stroke: '#26191b',
          strokeThickness: 2,
        })
        .setOrigin(0.5)
        .setDepth(1420);
      this.tweens.add({
        targets: chevron,
        y: py - 8,
        yoyo: true,
        repeat: -1,
        duration: 850,
        ease: 'Sine.easeInOut',
      });
    }

    // Crisp pixel-art chevron marker above focused interactive object/NPC (no vector circle!)
    this.focusMarker = this.add
      .text(0, 0, '▼', {
        fontFamily: 'Silkscreen, monospace',
        fontSize: '8px',
        color: '#ffe999',
        stroke: '#261a1e',
        strokeThickness: 2,
      })
      .setOrigin(0.5)
      .setDepth(1680)
      .setVisible(false);

    // 7. Crisp integer pixel-perfect camera (interiors center cozily at 3x; exteriors fill 100% of viewport!)
    const cam = this.cameras.main;
    cam.setRoundPixels(true);
    const applyCameraLayout = () => {
      if (map.isInterior) {
        cam.setZoom(3);
        cam.removeBounds();
        cam.stopFollow();
        cam.centerOn(worldW / 2, worldH / 2);
      } else {
        cam.setZoom(this.computeCoverZoom(worldW, worldH));
        cam.setBounds(0, 0, worldW, worldH);
        cam.startFollow(this.player, true, 0.12, 0.12);
      }
    };
    applyCameraLayout();
    cam.fadeIn(160, 20, 14, 13);

    const onResize = () => {
      if (!this.scene.isActive()) return;
      applyCameraLayout();
    };
    this.scale.on(Phaser.Scale.Events.RESIZE, onResize);

    // 8. Input bindings (enableCapture=false so HTML inputs & DialogueOverlay NEVER lose keys!)
    const kb = this.input.keyboard!;
    this.cursors = kb.createCursorKeys();
    this.keys = {
      w: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W, false),
      a: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A, false),
      s: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S, false),
      d: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D, false),
      e: kb.addKey(Phaser.Input.Keyboard.KeyCodes.E, false),
      f: kb.addKey(Phaser.Input.Keyboard.KeyCodes.F, false),
      q: kb.addKey(Phaser.Input.Keyboard.KeyCodes.Q, false),
      r: kb.addKey(Phaser.Input.Keyboard.KeyCodes.R, false),
      h: kb.addKey(Phaser.Input.Keyboard.KeyCodes.H, false),
      v: kb.addKey(Phaser.Input.Keyboard.KeyCodes.V, false),
      c: kb.addKey(Phaser.Input.Keyboard.KeyCodes.C, false),
      k: kb.addKey(Phaser.Input.Keyboard.KeyCodes.K, false),
      one: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ONE, false),
      two: kb.addKey(Phaser.Input.Keyboard.KeyCodes.TWO, false),
      three: kb.addKey(Phaser.Input.Keyboard.KeyCodes.THREE, false),
      space: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE, false),
      enter: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER, false),
      j: kb.addKey(Phaser.Input.Keyboard.KeyCodes.J, false),
      i: kb.addKey(Phaser.Input.Keyboard.KeyCodes.I, false),
      t: kb.addKey(Phaser.Input.Keyboard.KeyCodes.T, false),
      esc: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC, false),
    };
    kb.clearCaptures();

    // Mouse controls: Left-Click = Strike, Right-Click = Cast Active Rune
    this.input.mouse?.disableContextMenu();
    const onPointerDown = (pointer: Phaser.Input.Pointer) => {
      const st = useGameStore.getState();
      if (st.isWorldInputLocked() || st.examineNotice) return;
      if (pointer.rightButtonDown()) {
        this.combatSystem.tryCastRune(pointer.worldX, pointer.worldY);
      } else if (pointer.leftButtonDown()) {
        this.combatSystem.tryPrimaryAttack(pointer.worldX, pointer.worldY);
      }
    };
    this.input.on('pointerdown', onPointerDown);

    // 9. Subscribe to live appearance, travel & time-of-day updates from React UI
    this.unsubEvents.push(
      gameEvents.on('player:appearanceChanged', (appearance) => {
        if (!this.scene.isActive()) return;
        this.playerSheetKey = ensureCharacterSheet(this, appearance, {
          sheathed: Boolean(this.mapDef.isSafeZone),
          hideDrawnWeapon: !this.mapDef.isSafeZone,
          isPlayer: true,
        });
        this.player.play(`${this.playerSheetKey}_idle_${this.facing}`, true);
      }),
      gameEvents.on('world:timeChanged', (tod) => {
        this.lighting.setTimeOfDay(tod);
      }),
      gameEvents.on('world:travel', () => {
        if (this.scene.isActive()) {
          this.scene.restart();
        }
      }),
      gameEvents.on('ability:triggerSlot', ({ slotIndex }) => {
        if (!this.scene.isActive()) return;
        const st = useGameStore.getState();
        if (st.isWorldInputLocked() || st.examineNotice) return;
        this.combatSystem.tryTriggerTechniqueSlot(slotIndex);
      }),
      gameEvents.on('ability:cooldownsCleared', () => {
        if (!this.scene.isActive()) return;
        this.combatSystem.clearTechniqueCooldowns();
      }),
      gameEvents.on('shadow:practiceSpar', () => {
        if (!this.scene.isActive() || this.mapDef.id !== 'shadow_cellar') return;
        const bossSpawn = this.mapDef.enemies?.find((e) => e.enemyId === 'enemy_cellar_captain');
        if (bossSpawn) {
          this.combatSystem.resetSparEnemy(bossSpawn, this.mapDef.id);
        }
        this.setLanternLitState('cellar_L6', true, true);
        this.setLanternLitState('cellar_L7', true, true);
      }),
    );

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, onResize);
      this.input.off('pointerdown', onPointerDown);
      this.unsubEvents.forEach((fn) => fn());
      this.unsubEvents = [];
      this.combatSystem.destroy();
    });
  }

  /** Registers baked pack FX spritesheets (smoke cloud, kunai, stealth eye) into Phaser once loaded */
  private ensurePackFxTextures(): void {
    const fxIds = ['fx_smoke_cloud', 'fx_kunai', 'fx_stealth_eye'] as const;
    for (const id of fxIds) {
      if (this.textures.exists(id)) continue;
      const loaded = getLoadedAsset(id);
      if (!loaded) continue;
      const tex = this.textures.addSpriteSheet(id, loaded.image, {
        frameWidth: loaded.manifest.frameWidth,
        frameHeight: loaded.manifest.frameHeight,
      });
      tex?.setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
  }

  private setLanternLitState(lightId: string, lit: boolean, silent = false): void {
    const entry = this.stealthLanterns.find((l) => l.lightId === lightId);
    if (!entry) return;
    const changed = this.lighting.setLightEnabled(lightId, lit);
    if (!changed) return;

    entry.sprite.setTexture(lit ? 'prop_hanging_lantern_lit' : 'prop_hanging_lantern_snuffed');
    entry.interactable.actionHint = lit ? 'Snuff' : 'Relight';
    if (!silent) {
      audioSystem.playEvent(lit ? 'hearth_crackle' : 'lantern_snuff');
    }

    if (entry.packId) {
      const st = useGameStore.getState();
      const slice = st.getPackState<{ snuffedLanternIds?: string[] }>(entry.packId, {
        snuffedLanternIds: [],
      });
      const current = new Set(slice.snuffedLanternIds ?? []);
      if (lit) current.delete(lightId);
      else current.add(lightId);
      st.patchPackState(entry.packId, { snuffedLanternIds: Array.from(current) });
    }
  }

  /**
   * Computes the minimum crisp integer zoom (>= 2) needed so the map fills
   * the entire viewport with zero dark side or bottom bands at any resolution.
   */
  private computeCoverZoom(worldW: number, worldH: number): number {
    const cam = this.cameras.main;
    const minZoomX = cam.width / worldW;
    const minZoomY = cam.height / worldH;
    return Math.max(2, Math.ceil(Math.max(minZoomX, minZoomY)));
  }

  private tr(key: string, fallback?: string): string {
    const st = useGameStore.getState();
    return translate(key, st.locale, st.bodyFrame, { playerName: st.playerName }, fallback);
  }

  private renderChests(
    map: MapDefinition,
    staticColliders: Phaser.Physics.Arcade.StaticGroup,
  ): void {
    if (!map.chests?.length) return;
    const flags = useGameStore.getState().flags;

    for (const ch of map.chests) {
      const px = ch.tileX * TILE_SIZE + 8;
      const py = ch.tileY * TILE_SIZE + 10;
      const flagKey = `chest_opened_${ch.id}`;
      const opened = Boolean(flags[flagKey]);

      const sprite = this.add
        .image(px, py, opened ? 'prop_chest_open' : 'prop_chest_closed')
        .setOrigin(0.5, 0.85)
        .setDepth(py);

      const col = this.add.rectangle(px, py - 3, 14, 10);
      this.physics.add.existing(col, true);
      staticColliders.add(col);

      this.interactables.push({
        id: `chest_${ch.id}`,
        x: px,
        y: py,
        radius: 26,
        label: this.tr('chest.label', 'Ironbound Chest'),
        actionHint: opened ? 'Inspect' : 'Open',
        onInteract: () => {
          const st = useGameStore.getState();
          if (st.flags[flagKey]) {
            st.showExamine(this.tr('chest.label'), this.tr('chest.empty'));
            return;
          }
          st.setFlag(flagKey, true);
          sprite.setTexture('prop_chest_open');
          audioSystem.playChest();
          if (ch.gold) st.applyEffects([{ type: 'adjustGold', delta: ch.gold }]);
          if (ch.items) {
            for (const it of ch.items) {
              st.addItem(it.itemId, it.qty ?? 1);
            }
          }
          st.showExamine(
            this.tr('chest.foundTitle'),
            this.tr(`chest.${ch.id}.text`, ch.examineText ?? this.tr('chest.defaultLoot')),
          );
        },
      });
    }
  }

  private transitionToMap(mapId: string, spawnId: string): void {
    if (this.isTransitioning) return;
    this.isTransitioning = true;
    audioSystem.playDoor();
    this.player.setVelocity(0, 0);
    const cam = this.cameras.main;
    cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      useGameStore.getState().travelToMap(mapId, spawnId);
    });
    cam.fadeOut(150, 20, 14, 13);
  }

  private renderGround(map: MapDefinition, staticColliders: Phaser.Physics.Arcade.StaticGroup): void {
    // 1. Animated water / deep_sea_water tiles + interior perimeter wall colliders
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        const t = map.ground[y]?.[x] ?? 'grass';
        if (t === 'water' || t === 'deep_sea_water') {
          const phase = (x + y) % 3;
          const prefix = t === 'deep_sea_water' ? 'tile_deep_sea_water' : 'tile_water';
          const img = this.add.image(x * TILE_SIZE, y * TILE_SIZE, `${prefix}_${phase}`).setOrigin(0);
          img.setDepth(0);
          this.waterTiles.push({ img, phase, prefix });

          const block = this.add.rectangle(x * TILE_SIZE + 8, y * TILE_SIZE + 8, TILE_SIZE, TILE_SIZE);
          this.physics.add.existing(block, true);
          staticColliders.add(block);
        } else if (t === 'int_wall') {
          const block = this.add.rectangle(x * TILE_SIZE + 8, y * TILE_SIZE + 8, TILE_SIZE, TILE_SIZE);
          this.physics.add.existing(block, true);
          staticColliders.add(block);
        }
      }
    }

    // 2. Seamless 8-neighbor autotiled terrain, rounded edges, riverbanks & crafted wooden bridge
    const groundKey = bakeAutotiledGround(this, map);
    this.add.image(0, 0, groundKey).setOrigin(0).setDepth(1);
  }

  private renderBuildings(
    map: MapDefinition,
    staticColliders: Phaser.Physics.Arcade.StaticGroup,
  ): void {
    this.ambiance.registerBuildingChimneys(map.buildings);

    for (const b of map.buildings) {
      const texKey = ensureBuildingTexture(this, b);
      const px = b.tileX * TILE_SIZE;
      const py = b.tileY * TILE_SIZE;
      const w = b.tileW * TILE_SIZE;
      const h = b.tileH * TILE_SIZE;

      const img = this.add.image(px, py, texKey).setOrigin(0);
      // Y-sort by building doorstep baseline so player walks cleanly behind roof eaves
      img.setDepth(py + h - 6);

      // Solid footprint covering walls (leaving top roof eaves walkable behind)
      const wallH = Math.floor(h * 0.56);
      const col = this.add.rectangle(px + w / 2, py + h - wallH / 2 - 4, w - 8, wallH);
      this.physics.add.existing(col, true);
      staticColliders.add(col);

      // Subtle warm glow leaking from lit building windows
      if (b.kind !== 'tower') {
        this.lighting.addWarmLight(px + 15, py + h - 22, 42);
        this.lighting.addWarmLight(px + w - 15, py + h - 22, 42);
      }

      if (b.doorPortal) {
        const dp = b.doorPortal;
        this.interactables.push({
          id: `door_${b.id}`,
          x: px + w / 2,
          y: py + h + 2,
          radius: 26,
          label: `bldg.${b.id}.name`,
          actionHint: 'Enter',
          onInteract: () => {
            const st = useGameStore.getState();
            const bName = this.tr(`bldg.${b.id}.name`, b.name);
            if (dp.requiredFlag && !st.flags[dp.requiredFlag]) {
              st.showExamine(
                bName,
                this.tr(`bldg.${b.id}.locked`, dp.lockedText ?? this.tr('door.lockedDefault')),
              );
              return;
            }
            this.transitionToMap(dp.targetMapId, dp.targetSpawnId);
          },
        });
      } else if (b.doorExamineText) {
        this.interactables.push({
          id: `door_${b.id}`,
          x: px + w / 2,
          y: py + h + 2,
          radius: 26,
          label: `bldg.${b.id}.name`,
          actionHint: 'Inspect',
          onInteract: () => {
            const bName = this.tr(`bldg.${b.id}.name`, b.name);
            useGameStore
              .getState()
              .showExamine(bName, this.tr(`bldg.${b.id}.examine`, b.doorExamineText!));
          },
        });
      }
    }
  }

  private renderProps(map: MapDefinition, staticColliders: Phaser.Physics.Arcade.StaticGroup): void {
    const initialFlags = useGameStore.getState().flags;
    for (const pr of map.props) {
      if (pr.portalOnInteract?.revealWhenFlag && !initialFlags[pr.portalOnInteract.revealWhenFlag]) {
        continue;
      }
      const px = pr.tileX * TILE_SIZE + 8;
      const py = pr.tileY * TILE_SIZE + 12;

      const isAnimated =
        pr.kind === 'fountain' || pr.kind === 'anvil_forge' || pr.kind === 'hearth_fire';

      // Dynamic toggleable Hanging Lantern (map-prefixed lightId, snuffable + [E] relightable!)
      if (pr.kind === 'hanging_lantern') {
        const stNow = useGameStore.getState();
        const lightId = pr.lightId ?? pr.id;
        const persistedSnuffed = pr.lanternPackId
          ? (
              stNow.getPackState<{ snuffedLanternIds?: string[] }>(pr.lanternPackId, {
                snuffedLanternIds: [],
              }).snuffedLanternIds ?? []
            ).includes(lightId)
          : false;
        const startLit = !persistedSnuffed;
        const img = this.add
          .image(px, py, startLit ? 'prop_hanging_lantern_lit' : 'prop_hanging_lantern_snuffed')
          .setOrigin(0.5, 0.85)
          .setDepth(py);

        const lightRadius = pr.lightRadius ?? 52;
        this.lighting.addWarmLight(px, py - 12, lightRadius, {
          id: lightId,
          enabled: startLit,
        });

        const interactable: InteractableTarget = {
          id: `lantern_${lightId}`,
          x: px,
          y: py,
          radius: 30,
          label: `prop.${pr.id}.title`,
          actionHint: startLit ? 'Snuff' : 'Relight',
          onInteract: () => {
            const litNow = this.lighting.isLightEnabled(lightId);
            this.setLanternLitState(lightId, !litNow);
            useGameStore.getState().setNearbyPrompt({
              label: this.tr(`prop.${pr.id}.title`, pr.examineTitle ?? 'Hanging Lantern'),
              actionHint: !litNow ? 'Snuff' : 'Relight',
            });
          },
        };
        if (pr.lanternSnuffable !== false) {
          this.interactables.push(interactable);
          this.stealthLanterns.push({
            lightId,
            x: px,
            y: py - 10,
            lightRadius,
            isLit: () => this.lighting.isLightEnabled(lightId),
            sprite: img,
            packId: pr.lanternPackId,
            interactable,
          });
        }
        continue;
      }

      // Lockable Iron Alley Grate (opens cleanly from unlatch flag or [E] latch interaction!)
      if (pr.kind === 'alley_grate') {
        const isOpen = pr.grateFlag ? Boolean(initialFlags[pr.grateFlag]) : false;
        const img = this.add
          .image(px, py, isOpen ? 'prop_alley_grate_open' : 'prop_alley_grate_closed')
          .setOrigin(0.5, 0.85)
          .setDepth(py);

        let grateCol: Phaser.GameObjects.Rectangle | null = null;
        if (!isOpen && pr.solid !== false) {
          grateCol = this.add.rectangle(px, py - 4, 22, 12);
          this.physics.add.existing(grateCol, true);
          staticColliders.add(grateCol);
        }

        if (pr.portalOnInteract) {
          const poi = pr.portalOnInteract;
          this.interactables.push({
            id: pr.id,
            x: px,
            y: py,
            radius: 30,
            label: `prop.${pr.id}.title`,
            actionHint: isOpen ? (poi.actionHint ?? 'Enter') : 'Examine',
            onInteract: () => {
              const st = useGameStore.getState();
              const title = this.tr(`prop.${pr.id}.title`, pr.examineTitle ?? 'Iron Grate');
              if (poi.requiredFlag && !st.flags[poi.requiredFlag]) {
                if (pr.gratePackId && pr.gratePackKey && !poi.lockedText) {
                  st.setFlag(poi.requiredFlag, true);
                  st.patchPackState(pr.gratePackId, { [pr.gratePackKey]: true });
                  img.setTexture('prop_alley_grate_open');
                  grateCol?.destroy();
                  audioSystem.playDoor();
                  st.pushToast(this.tr('toast.grateUnlatched'), 'clue');
                  return;
                }
                st.showExamine(title, this.tr(`prop.${pr.id}.text`, poi.lockedText ?? this.tr('passage.lockedDefault')));
                return;
              }
              this.transitionToMap(poi.targetMapId, poi.targetSpawnId);
            },
          });
        } else if (pr.grateFlag) {
          const gFlag = pr.grateFlag;
          this.interactables.push({
            id: pr.id,
            x: px,
            y: py,
            radius: 30,
            label: `prop.${pr.id}.title`,
            actionHint: isOpen ? 'Inspect' : 'Latch Open',
            onInteract: () => {
              const st = useGameStore.getState();
              const title = this.tr(`prop.${pr.id}.title`, pr.examineTitle ?? 'Iron Grate');
              if (!st.flags[gFlag]) {
                st.setFlag(gFlag, true);
                if (pr.gratePackId && pr.gratePackKey) {
                  st.patchPackState(pr.gratePackId, { [pr.gratePackKey]: true });
                }
                img.setTexture('prop_alley_grate_open');
                grateCol?.destroy();
                audioSystem.playDoor();
                st.pushToast(this.tr('toast.grateUnlatched'), 'clue');
              } else if (pr.examineText) {
                st.showExamine(title, this.tr(`prop.${pr.id}.text`, pr.examineText));
              }
            },
          });
        }
        continue;
      }

      const texKey = isAnimated ? `prop_${pr.kind}_0` : `prop_${pr.kind}`;
      const img = this.add.image(px, py, texKey).setOrigin(0.5, 0.85);
      const isFlatFloorProp =
        pr.kind === 'lilypad' ||
        pr.kind === 'river_rock' ||
        pr.kind === 'muddy_prints' ||
        pr.kind === 'door_mat' ||
        pr.kind === 'watchtower_trapdoor' ||
        pr.kind === 'tremor_fissure';
      img.setDepth(isFlatFloorProp ? 2 : pr.kind === 'stone_arch' || pr.kind === 'harbor_arch_stub' ? py + 12 : py);

      if (pr.kind === 'training_dummy') {
        this.trainingDummy = { x: px, y: py, sprite: img };
      }

      if (isAnimated) {
        this.animatedProps.push({ img, prefix: `prop_${pr.kind}` });
      }

      // Subtle breeze / tide sway on trees, reeds & harbor mooring posts
      if (
        pr.kind === 'oak_tree' ||
        pr.kind === 'cypress_tree' ||
        pr.kind === 'pine_tree' ||
        pr.kind === 'birch_tree' ||
        pr.kind === 'reeds' ||
        pr.kind === 'mooring_post'
      ) {
        this.tweens.add({
          targets: img,
          angle: { from: -1.0, to: 1.0 },
          duration: (pr.kind === 'reeds' || pr.kind === 'mooring_post' ? 1700 : 2500) + Math.random() * 900,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }

      if (pr.kind === 'anvil_forge') {
        this.ambiance.registerForge(px - 8, py - 10);
      }

      if (pr.lightRadius) {
        const lx = pr.kind === 'anvil_forge' ? px - 8 : px;
        const ly = pr.kind === 'anvil_forge' ? py - 10 : py - 14;
        this.lighting.addWarmLight(lx, ly, pr.lightRadius, { id: pr.lightId });
      }

      if (pr.solid) {
        const cw =
          pr.kind === 'fountain' || pr.kind === 'oath_relief' || pr.kind === 'harbor_arch_stub'
            ? 36
            : pr.kind === 'anvil_forge' || pr.kind === 'flower_cart' || pr.kind === 'mill_wheel'
              ? 30
              : pr.kind === 'notice_board' || pr.kind === 'bench' || pr.kind === 'planter' || pr.kind === 'tunnel_grille'
                ? 22
                : pr.kind === 'woodpile' || pr.kind === 'weapon_rack'
                  ? 18
                  : 14;
        const ch = pr.kind === 'fountain' ? 18 : 12;
        const col = this.add.rectangle(px, py - 4, cw, ch);
        this.physics.add.existing(col, true);
        staticColliders.add(col);

        // Register solid crates, barrels & arches as vision/collision occluders for stealth AI
        if (
          pr.kind === 'crate' ||
          pr.kind === 'barrel' ||
          pr.kind === 'harbor_arch_stub' ||
          pr.kind === 'woodpile'
        ) {
          this.stealthOccluders.push({
            x: px - cw / 2,
            y: py - 4 - ch / 2,
            w: cw,
            h: ch,
          });
        }
      }

      if (pr.openModal) {
        this.interactables.push({
          id: pr.id,
          x: px,
          y: py,
          radius: 30,
          label: `prop.${pr.id}.title`,
          actionHint: 'Open',
          onInteract: () => {
            useGameStore.getState().openModal(pr.openModal!);
          },
        });
      } else if (pr.portalOnInteract) {
        const poi = pr.portalOnInteract;
        const alreadyDiscovered = !pr.onExamineFlag || Boolean(initialFlags[pr.onExamineFlag]);
        const targetEntry: InteractableTarget = {
          id: pr.id,
          x: px,
          y: py,
          radius: pr.kind === 'tunnel_grille' ? 36 : 28,
          label: `prop.${pr.id}.title`,
          actionHint: alreadyDiscovered ? (poi.actionHint ?? 'Enter') : 'Examine',
          onInteract: () => {
            const st = useGameStore.getState();
            const pTitle = this.tr(`prop.${pr.id}.title`, pr.examineTitle ?? 'Passage');
            if (pr.examineText && pr.onExamineFlag && !st.flags[pr.onExamineFlag]) {
              if (pr.onExamineEffects) {
                st.applyEffects(pr.onExamineEffects);
              }
              if (pr.onExamineFlag === 'vault1_twist_witnessed') {
                st.patchPackState('pack-region1-vault1', {
                  twistWitnessed: true,
                  watchtowerShortcutOpen: true,
                });
              }
              st.showExamine(
                pTitle,
                this.tr(`prop.${pr.id}.text`, pr.examineText),
                pr.onExamineFlag,
              );
              targetEntry.actionHint = poi.actionHint ?? 'Climb';
              st.setNearbyPrompt({ label: pTitle, actionHint: targetEntry.actionHint });
              return;
            }
            if (poi.requiredFlag && !st.flags[poi.requiredFlag]) {
              st.showExamine(pTitle, poi.lockedText ?? this.tr('passage.lockedDefault'));
              return;
            }
            this.transitionToMap(poi.targetMapId, poi.targetSpawnId);
          },
        };
        this.interactables.push(targetEntry);
      } else if (pr.examineText) {
        this.interactables.push({
          id: pr.id,
          x: px,
          y: py,
          radius:
            pr.kind === 'fountain' ||
            pr.kind === 'stone_arch' ||
            pr.kind === 'sealed_gate' ||
            pr.kind === 'broken_cart' ||
            pr.kind === 'oath_relief' ||
            pr.kind === 'tunnel_grille'
              ? 36
              : 26,
          label: `prop.${pr.id}.title`,
          actionHint: 'Examine',
          onInteract: () => {
            const st = useGameStore.getState();
            if (pr.id === 'inn_cask' && !st.flags['sipped_inn_cider']) {
              st.healPlayer(15);
              st.pushToast(this.tr('toast.innCider'), 'affinity');
            }
            if (pr.onExamineEffects && (!pr.onExamineFlag || !st.flags[pr.onExamineFlag])) {
              st.applyEffects(pr.onExamineEffects);
            }
            st.showExamine(
              this.tr(`prop.${pr.id}.title`, pr.examineTitle ?? 'Notice'),
              this.tr(`prop.${pr.id}.text`, pr.examineText!),
              pr.onExamineFlag,
            );
          },
        });
      }
    }
  }

  private getPlayerFeetCenter(): { x: number; y: number } {
    const body = this.player.body as Phaser.Physics.Arcade.Body | null;
    if (body) {
      return { x: body.center.x, y: body.center.y };
    }
    return { x: this.player.x, y: this.player.y - 1 };
  }

  /** Brief stepped cloak-dip dust puff on [C] crouch toggle for snappy tactile feedback */
  private spawnCrouchTogglePuff(enteringCrouch: boolean): void {
    const feet = this.getPlayerFeetCenter();
    const tint = enteringCrouch ? 0x9b88c9 : 0xd8c9b0;
    const dirs = [
      { dx: -8, dy: 0 },
      { dx: 8, dy: 0 },
      { dx: -5, dy: 2 },
      { dx: 5, dy: 2 },
    ];
    for (const d of dirs) {
      const puff = this.add
        .image(Math.round(feet.x + d.dx * 0.35), Math.round(feet.y + 1), 'fx_pixel')
        .setScale(2)
        .setTint(tint)
        .setAlpha(0.9)
        .setDepth(feet.y + 2);
      this.tweens.add({
        targets: puff,
        x: Math.round(feet.x + d.dx),
        y: Math.round(feet.y + 1 + d.dy),
        alpha: 0,
        duration: 150,
        ease: 'Stepped',
        easeParams: [3],
        onComplete: () => puff.destroy(),
      });
    }
  }

  /**
   * Crisp stepped pixel oval foot posture ring rendered ONLY while crouched:
   * - Violet/indigo when crouched AND hidden inside shadow
   * - Warm amber when crouched BUT exposed inside an active lantern pool
   */
  private renderCrouchPostureRing(crouching: boolean): void {
    this.crouchRingGfx.clear();
    if (!crouching) return;

    const feet = this.getPlayerFeetCenter();
    const cx = Math.round(feet.x);
    const cy = Math.round(feet.y + 2);
    const inShadow = this.lighting.isPointInShadow(feet.x, feet.y);

    const fillHex = inShadow ? 0x5c37a6 : 0xd98026;
    const rimHex = inShadow ? 0xb580ff : 0xffc154;

    // Stepped pixel oval interior (rx=8, ry=4)
    this.crouchRingGfx.fillStyle(fillHex, inShadow ? 0.24 : 0.28);
    this.crouchRingGfx.fillRect(cx - 5, cy - 3, 10, 6);
    this.crouchRingGfx.fillRect(cx - 7, cy - 2, 14, 4);

    // Crisp 1px stepped pixel perimeter segments (zero anti-aliased strokes)
    this.crouchRingGfx.fillStyle(rimHex, 0.92);
    // Top & bottom flats
    this.crouchRingGfx.fillRect(cx - 4, cy - 4, 8, 1);
    this.crouchRingGfx.fillRect(cx - 4, cy + 3, 8, 1);
    // Diagonal shoulders
    this.crouchRingGfx.fillRect(cx - 6, cy - 3, 2, 1);
    this.crouchRingGfx.fillRect(cx + 4, cy - 3, 2, 1);
    this.crouchRingGfx.fillRect(cx - 6, cy + 2, 2, 1);
    this.crouchRingGfx.fillRect(cx + 4, cy + 2, 2, 1);
    // Side edges
    this.crouchRingGfx.fillRect(cx - 8, cy - 2, 2, 1);
    this.crouchRingGfx.fillRect(cx + 6, cy - 2, 2, 1);
    this.crouchRingGfx.fillRect(cx - 8, cy + 1, 2, 1);
    this.crouchRingGfx.fillRect(cx + 6, cy + 1, 2, 1);
    this.crouchRingGfx.fillRect(cx - 9, cy - 1, 1, 2);
    this.crouchRingGfx.fillRect(cx + 8, cy - 1, 1, 2);
  }

  /**
   * Subtle stepped warm-amber rim highlight on the hero when standing inside an active lantern pool
   * on dark/stealth maps so light -> shadow transitions read immediately on the sprite itself.
   */
  private renderHeroLitPoolRim(crouching: boolean): void {
    this.litRimGfx.clear();
    const feet = this.getPlayerFeetCenter();
    if (!this.lighting.isPointInActiveLightPool(feet.x, feet.y)) return;

    const px = Math.round(this.player.x);
    const py = Math.round(this.player.y);
    const topY = crouching ? py - 24 : py - 29;
    const shoulderY = crouching ? py - 15 : py - 18;

    this.litRimGfx.fillStyle(0xffd27a, 0.34);
    // Crown glint pixels
    this.litRimGfx.fillRect(px - 3, topY, 6, 1);
    this.litRimGfx.fillRect(px - 4, topY + 1, 1, 2);
    this.litRimGfx.fillRect(px + 3, topY + 1, 1, 2);
    // Shoulder rim ticks
    this.litRimGfx.fillRect(px - 6, shoulderY, 2, 1);
    this.litRimGfx.fillRect(px + 4, shoulderY, 2, 1);
  }

  /**
   * Makes snuffable hanging lanterns self-explanatory (separate from decorative lights):
   * - Draws a faint stepped amber pixel rim at each lit lantern's effective light radius (`radius * 0.82`)
   *   when crouched nearby or while Snuff Kunai is equipped
   * - Draws crisp stepped corner target brackets + `[E] Snuff` (or `[1/2/3] Snuff` for Kunai) on the nearest lit lantern
   */
  private renderSnuffableLanternCues(crouching: boolean, time: number): void {
    this.lanternCueGfx.clear();
    this.lanternCueLabel.setVisible(false);
    if (this.stealthLanterns.length === 0) return;

    const store = useGameStore.getState();
    const kunaiSlot = store.unlockedTechniques.includes('tech_snuff_kunai')
      ? store.equippedTechniques.indexOf('tech_snuff_kunai')
      : -1;
    const hasKunaiEquipped = kunaiSlot >= 0;
    const feet = this.getPlayerFeetCenter();

    let bestLantern: (typeof this.stealthLanterns)[number] | null = null;
    let bestDist = Infinity;

    for (const lantern of this.stealthLanterns) {
      if (!lantern.isLit()) continue;
      const lx = Math.round(lantern.x);
      const ly = Math.round(lantern.y - 2);
      const effR = Math.round(lantern.lightRadius * 0.82);
      const dist = Phaser.Math.Distance.Between(feet.x, feet.y, lx, ly);

      // Show faint stepped amber rim around effective light boundary when crouching nearby or with Snuff Kunai equipped
      const rimReach = hasKunaiEquipped ? Math.max(148, effR + 72) : crouching ? effR + 60 : 40;
      if ((crouching || hasKunaiEquipped || dist <= 38) && dist <= rimReach) {
        this.lanternCueGfx.fillStyle(0xffbe55, crouching || hasKunaiEquipped ? 0.36 : 0.24);
        const steps = 28;
        for (let i = 0; i < steps; i++) {
          if (i % 2 === 1) continue; // crisp dashed stepped perimeter
          const a = (Math.PI * 2 * i) / steps;
          const rx = Math.round(lx + Math.cos(a) * effR);
          const ry = Math.round(ly + Math.sin(a) * effR);
          this.lanternCueGfx.fillRect(rx, ry, 2, 1);
        }
      }

      const targetMaxDist = hasKunaiEquipped ? 136 : crouching ? 72 : 34;
      if (dist <= targetMaxDist && dist < bestDist) {
        bestDist = dist;
        bestLantern = lantern;
      }
    }

    if (!bestLantern) return;

    const bx = Math.round(bestLantern.x);
    const by = Math.round(bestLantern.y - 1);
    const pulse = Math.floor(time / 280) % 2 === 0 ? 0 : 1;
    const half = 7 + pulse;

    // Crisp stepped corner target brackets around the lantern head
    const drawCorner = (cx: number, cy: number, dx: number, dy: number) => {
      this.lanternCueGfx.fillStyle(0x261a1e, 0.85);
      this.lanternCueGfx.fillRect(dx > 0 ? cx + 1 : cx - 1, cy + 1, 3, 1);
      this.lanternCueGfx.fillStyle(0xffe599, 0.96);
      this.lanternCueGfx.fillRect(dx > 0 ? cx : cx - 2, cy, 3, 1);
      this.lanternCueGfx.fillRect(cx, dy > 0 ? cy : cy - 2, 1, 3);
    };
    drawCorner(bx - half, by - half, 1, 1);
    drawCorner(bx + half, by - half, -1, 1);
    drawCorner(bx - half, by + half, 1, -1);
    drawCorner(bx + half, by + half, -1, -1);

    const snuffWord = this.tr('hud.prompt.Snuff', 'Snuff');
    if (bestDist <= 32) {
      this.lanternCueLabel
        .setText(`[E] ${snuffWord}`)
        .setPosition(bx, by - 16)
        .setVisible(true);
    } else if (hasKunaiEquipped && bestDist <= 136) {
      this.lanternCueLabel
        .setText(`[${kunaiSlot + 1}] ${snuffWord}`)
        .setPosition(bx, by - 16)
        .setVisible(true);
    } else if (crouching) {
      this.lanternCueLabel
        .setText(`[E] ${snuffWord}`)
        .setPosition(bx, by - 16)
        .setVisible(true);
    }
  }

  private isEditableElementFocused(): boolean {
    const el = document.activeElement as HTMLElement | null;
    if (!el) return false;
    return (
      el.tagName === 'INPUT' ||
      el.tagName === 'TEXTAREA' ||
      el.isContentEditable
    );
  }

  update(time: number, delta: number): void {
    const store = useGameStore.getState();

    // Pause Phaser keyboard listener completely whenever typing in HTML inputs or on Character Creator
    const shouldDisableKb = store.screen !== 'playing' || this.isEditableElementFocused();
    if (this.input.keyboard && this.input.keyboard.enabled === shouldDisableKb) {
      this.input.keyboard.enabled = !shouldDisableKb;
    }

    // Water & animated props keep flowing even while reading dialogue!
    this.animFrameTick += delta;
    if (this.animFrameTick > 440) {
      this.animFrameTick = 0;
      this.animFrameToggle = (this.animFrameToggle + 1) % 6;
      const waterFrame = this.animFrameToggle % 3;
      const propFrame = this.animFrameToggle % 2;

      for (const wt of this.waterTiles) {
        wt.img.setTexture(`${wt.prefix}_${(wt.phase + waterFrame) % 3}`);
      }
      for (const ap of this.animatedProps) {
        ap.img.setTexture(`${ap.prefix}_${propFrame}`);
      }
    }

    // Hotkeys when playing (Gear 'I', Journal 'J', Techniques 'K', Time 'T', Rune 'R', Heal 'H', Dev VFX 'V')
    const isDev = Boolean((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV);
    if (store.screen === 'playing' && !store.activeDialogue && !this.isEditableElementFocused()) {
      if (Phaser.Input.Keyboard.JustDown(this.keys.i)) {
        store.toggleModal('inventory');
      }
      if (
        Phaser.Input.Keyboard.JustDown(this.keys.k) &&
        (store.unlockedTechniques.length > 0 || isDev)
      ) {
        store.openTechniquesView();
      }
      if (Phaser.Input.Keyboard.JustDown(this.keys.j)) {
        store.toggleModal('journal');
      }
      if (Phaser.Input.Keyboard.JustDown(this.keys.t)) {
        store.cycleTimeOfDay();
      }
      if (Phaser.Input.Keyboard.JustDown(this.keys.r) && !store.activeModal) {
        store.cycleActiveRune();
      }
      if (Phaser.Input.Keyboard.JustDown(this.keys.h) && !store.activeModal) {
        store.quickHeal();
      }
      if (isDev && Phaser.Input.Keyboard.JustDown(this.keys.v) && !store.activeModal) {
        store.cycleAbilityVfxTier();
      }
      if (Phaser.Input.Keyboard.JustDown(this.keys.esc) && store.activeModal) {
        store.openModal(null);
      }
    }

    const locked = store.isWorldInputLocked();
    this.lighting.update(time);
    this.ambiance.update(time, delta, this.player.x, this.player.y);
    this.npcSystem.update(delta, this.player.x, this.player.y, locked);

    const isMovingNow =
      !locked &&
      (this.cursors.left.isDown ||
        this.keys.a.isDown ||
        this.cursors.right.isDown ||
        this.keys.d.isDown ||
        this.cursors.up.isDown ||
        this.keys.w.isDown ||
        this.cursors.down.isDown ||
        this.keys.s.isDown);
    this.combatSystem.update(delta, locked, isMovingNow);
    this.puzzleSystem.update(
      delta,
      this.player.x,
      this.player.y,
      this.combatSystem.getShadowEchoPosition(),
    );

    if (this.portalCooldown > 0) {
      this.portalCooldown = Math.max(0, this.portalCooldown - delta);
    }

    if (locked) {
      this.player.setVelocity(0, 0);
      this.player.play(`${this.playerSheetKey}_idle_${this.facing}`, true);
      this.focusMarker.setVisible(false);
      return;
    }

    const ePressed =
      Phaser.Input.Keyboard.JustDown(this.keys.e) ||
      Phaser.Input.Keyboard.JustDown(this.keys.enter);
    const spacePressed = Phaser.Input.Keyboard.JustDown(this.keys.space);

    // Dismiss examine toast cleanly on E/Space/Enter
    if (store.examineNotice && (ePressed || spacePressed)) {
      store.closeExamine();
      return;
    }

    // Real-time Action Combat, Elemental Rune Casts & Minimal Ability Spine Inputs
    if (Phaser.Input.Keyboard.JustDown(this.keys.f)) {
      if (store.examineNotice) store.closeExamine();
      this.combatSystem.tryPrimaryAttack();
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.q)) {
      if (store.examineNotice) store.closeExamine();
      this.combatSystem.tryCastRune();
    }
    if (
      Phaser.Input.Keyboard.JustDown(this.keys.c) &&
      store.unlockedTechniques.includes('tech_shadow_crouch')
    ) {
      if (store.examineNotice) store.closeExamine();
      store.setCrouching(!store.isCrouching);
    }
    if (!store.examineNotice) {
      if (Phaser.Input.Keyboard.JustDown(this.keys.one)) {
        this.combatSystem.tryTriggerTechniqueSlot(0);
      } else if (Phaser.Input.Keyboard.JustDown(this.keys.two)) {
        this.combatSystem.tryTriggerTechniqueSlot(1);
      } else if (Phaser.Input.Keyboard.JustDown(this.keys.three)) {
        this.combatSystem.tryTriggerTechniqueSlot(2);
      }
    }

    // Unmistakable crouched pose anchored strictly at the feet + cloak-dip dust puff + posture ring
    const crouchingNow = useGameStore.getState().isCrouching;
    const targetScaleX = crouchingNow ? 1.08 : 1;
    const targetScaleY = crouchingNow ? 0.82 : 1;
    if (this.player.scaleX !== targetScaleX || this.player.scaleY !== targetScaleY) {
      this.player.setScale(targetScaleX, targetScaleY);
    }
    if (crouchingNow !== this.wasCrouching) {
      this.wasCrouching = crouchingNow;
      this.spawnCrouchTogglePuff(crouchingNow);
      if (crouchingNow) {
        audioSystem.playEvent('cloak_rustle');
      }
    }
    this.renderCrouchPostureRing(crouchingNow);
    this.renderHeroLitPoolRim(crouchingNow);
    this.renderSnuffableLanternCues(crouchingNow, time);

    // Smooth 8-directional Zelda/Stardew movement (+ snappy Space dodge-roll!)
    let vx = 0;
    let vy = 0;
    if (this.cursors.left.isDown || this.keys.a.isDown) vx -= 1;
    if (this.cursors.right.isDown || this.keys.d.isDown) vx += 1;
    if (this.cursors.up.isDown || this.keys.w.isDown) vy -= 1;
    if (this.cursors.down.isDown || this.keys.s.isDown) vy += 1;

    if (spacePressed && !this.currentTarget) {
      this.combatSystem.tryDodgeRoll(vx, vy);
    }

    const rollVel = this.combatSystem.getRollVelocity();
    if (rollVel) {
      this.player.setVelocity(rollVel.vx, rollVel.vy);
      this.player.play(`${this.playerSheetKey}_walk_${this.facing}`, true);
    } else if (vx !== 0 || vy !== 0) {
      if (store.examineNotice) store.closeExamine();
      const len = Math.hypot(vx, vy);
      const crouchMult = crouchingNow
        ? store.getEffectiveTechniqueTier('tech_shadow_crouch') >= 2
          ? 0.72
          : 0.62
        : 1;
      const moveSpeed = PLAYER_SPEED * crouchMult;
      vx = (vx / len) * moveSpeed;
      vy = (vy / len) * moveSpeed;
      this.player.setVelocity(vx, vy);

      if (Math.abs(vx) > Math.abs(vy)) {
        this.facing = vx < 0 ? 'left' : 'right';
      } else {
        this.facing = vy < 0 ? 'up' : 'down';
      }
      this.player.play(`${this.playerSheetKey}_walk_${this.facing}`, true);

      // Tactile footstep dust / tall-grass rustle + surface-aware foley (quiet & dustless while crouched!)
      const tx = Math.floor(this.player.x / TILE_SIZE);
      const ty = Math.floor(this.player.y / TILE_SIZE);
      const tileType: GroundTileType = this.mapDef.ground[ty]?.[tx] ?? 'grass';
      if (!crouchingNow) {
        this.ambiance.spawnStepFeedback(this.player.x, this.player.y, tileType, delta);
        audioSystem.playStep(tileType, this.mapDef.id === 'vault1_cistern');
      } else {
        audioSystem.playStealthStep();
      }

      // Subtle shoreline water ripple when stepping right along a brook/canal bank
      const touchesWater =
        this.mapDef.ground[ty - 1]?.[tx] === 'water' ||
        this.mapDef.ground[ty + 1]?.[tx] === 'water' ||
        this.mapDef.ground[ty]?.[tx - 1] === 'water' ||
        this.mapDef.ground[ty]?.[tx + 1] === 'water';
      if (touchesWater && tileType !== 'bridge') {
        audioSystem.playWaterEdge();
      }

      // Gently modulate Alderbrook brook & blacksmith forge ambient proximity
      if (this.mapDef.id === 'alderbrook') {
        const brookDist = Math.abs(this.player.x - 26 * TILE_SIZE);
        const fountainDist = Phaser.Math.Distance.Between(
          this.player.x,
          this.player.y,
          16 * TILE_SIZE + 8,
          13 * TILE_SIZE + 8,
        );
        const waterProx = Math.max(
          Math.max(0, 1 - brookDist / 170),
          Math.max(0, 1 - fountainDist / 120) * 0.7,
        );
        const forgeDist = Phaser.Math.Distance.Between(
          this.player.x,
          this.player.y,
          11 * TILE_SIZE + 8,
          16 * TILE_SIZE + 8,
        );
        const forgeProx = Math.max(0, 1 - forgeDist / 140);
        audioSystem.updateOutdoorProximity(waterProx, forgeProx);
      }
    } else {
      this.player.setVelocity(0, 0);
      this.player.play(`${this.playerSheetKey}_idle_${this.facing}`, true);
    }

    // Crisp Y-sorting depth
    this.player.setDepth(this.player.y);

    // Check seamless map portals when walking across a trail boundary
    if (this.portalCooldown <= 0) {
      const ptx = this.player.x / TILE_SIZE;
      const pty = this.player.y / TILE_SIZE;
      for (const portal of this.mapDef.portals) {
        if (
          ptx >= portal.tileX &&
          ptx <= portal.tileX + portal.tileW &&
          pty >= portal.tileY &&
          pty <= portal.tileY + portal.tileH
        ) {
          if (portal.targetMapId && portal.targetSpawnId) {
            this.portalCooldown = 1000;
            this.transitionToMap(portal.targetMapId, portal.targetSpawnId);
            return;
          }
        }
      }
    }

    // Find closest interactable in range
    let closest: InteractableTarget | null = null;
    let bestDist = Infinity;
    for (const target of this.interactables) {
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, target.x, target.y);
      if (d <= target.radius && d < bestDist) {
        bestDist = d;
        closest = target;
      }
    }

    if (closest?.id !== this.currentTarget?.id) {
      this.currentTarget = closest;
      store.setNearbyPrompt(
        closest
          ? {
              label:
                closest.label.includes('.') && !closest.label.includes(' ')
                  ? this.tr(closest.label, closest.label)
                  : closest.label,
              actionHint: closest.actionHint,
            }
          : null,
      );
    }

    if (closest) {
      this.focusMarker.setVisible(true);
      const bob = Math.round(Math.sin(time * 0.008) * 2);
      this.focusMarker.setPosition(Math.round(closest.x), Math.round(closest.y - 30 + bob));
    } else {
      this.focusMarker.setVisible(false);
    }

    if ((ePressed || spacePressed) && closest) {
      closest.onInteract();
    }
  }
}
