import Phaser from 'phaser';
import { MAP_REGISTRY } from '@/data/registries';
import { ensureCharacterSheet } from '@/game/art/characterCompositor';
import { bakeAutotiledGround, ensureBuildingTexture, TILE_SIZE } from '@/game/art/tilesetBuilder';
import { gameEvents } from '@/game/events';
import { AmbientBarkSystem } from '@/game/scene/AmbientBarkSystem';
import { SceneActorBridge } from '@/game/scene/SceneActorBridge';
import { SceneCameraBridge } from '@/game/scene/SceneCameraBridge';
import { WorldStealthOverlay } from '@/game/scene/stealthOverlay';
import { ActionCombatSystem, type StealthLanternTarget, type StealthOccluderRect, type TrainingDummyTarget } from '@/game/systems/ActionCombatSystem';
import { AmbianceSystem } from '@/game/systems/AmbianceSystem';
import { audioSystem, type AmbientSceneProfile } from '@/game/systems/AudioSystem';
import { LightingSystem } from '@/game/systems/LightingSystem';
import { musicSystem, resolveMusicTrack } from '@/game/systems/MusicSystem';
import { NpcSystem } from '@/game/systems/NpcSystem';
import { PuzzleSystem } from '@/game/systems/PuzzleSystem';
import { translate } from '@/i18n';
import { useGameStore } from '@/store/gameStore';
import { getLoadedAsset } from '@/systems/assets';
import { evaluateWhen } from '@/systems/narrative';
import {
  getPortalOverride,
  getSignpostBinding,
  getWorldMapNodeForMapId,
} from '@/systems/worldMap';
import type { Direction, GroundTileType, MapDefinition, TimeOfDay } from '@/types/game';

interface InteractableTarget {
  id: string;
  x: number;
  y: number;
  getPosition?: () => { x: number; y: number };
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
  private ambientBarkSystem!: AmbientBarkSystem;
  private sceneCameraBridge!: SceneCameraBridge;
  private sceneActorBridge!: SceneActorBridge;
  private lastPlayerTileX = -1;
  private lastPlayerTileY = -1;
  private combatSystem!: ActionCombatSystem;
  private puzzleSystem!: PuzzleSystem;
  private staticColliders!: Phaser.Physics.Arcade.StaticGroup;
  private interactables: InteractableTarget[] = [];
  private currentTarget: InteractableTarget | null = null;
  private focusMarker!: Phaser.GameObjects.Text;
  private stealthOverlay!: WorldStealthOverlay;
  private unsubEvents: Array<() => void> = [];
  private portalCooldown = 0;
  private triggerCooldownMs = 0;
  private townWarningCooldownMs = 0;
  private bumpBarkIndex = 0;
  private wasDialogueOpen = false;
  private wasLocked = false;
  private postUnlockInputGraceMs = 0;
  private isTransitioning = false;
  private bedSleepFading = false;
  private innMugsThisVisit = 0;
  private tipsySwayRemainingMs = 0;
  private tipsySwayPhase = 0;
  private baseCameraZoom = 3;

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
    this.portalCooldown = 650;
    this.triggerCooldownMs = 450;
    this.townWarningCooldownMs = 0;
    this.wasDialogueOpen = false;
    this.wasLocked = false;
    this.postUnlockInputGraceMs = 0;
    this.isTransitioning = false;
    this.bedSleepFading = false;
    this.innMugsThisVisit = 0;
    this.tipsySwayRemainingMs = 0;
    this.tipsySwayPhase = 0;
    this.lastPlayerTileX = -1;
    this.lastPlayerTileY = -1;
    this.baseCameraZoom = 3;

    this.ensurePackFxTextures();

    const store = useGameStore.getState();
    const map = MAP_REGISTRY[store.currentMapId] ?? MAP_REGISTRY['alderbrook']!;
    this.mapDef = map;

    // Auto-discover linked World Map landmark on entering a map (silent if already known)
    const enteredNode = getWorldMapNodeForMapId(map.id);
    if (enteredNode && !enteredNode.lockedStub) {
      store.discoverWorldMapNode(enteredNode.id, true);
    }

    const worldW = map.width * TILE_SIZE;
    const worldH = map.height * TILE_SIZE;
    this.physics.world.setBounds(0, 0, worldW, worldH);

    const staticColliders = this.physics.add.staticGroup();
    this.staticColliders = staticColliders;
    this.ambiance = new AmbianceSystem(this);
    const effectiveTimeOfDay = this.resolveEffectiveTimeOfDay(map, store.timeOfDay);
    this.lighting = new LightingSystem(
      this,
      worldW,
      worldH,
      effectiveTimeOfDay,
      Boolean(map.isInterior),
      map.lightingPreset,
    );
    this.npcSystem = new NpcSystem(this, this.ambiance);
    this.ambientBarkSystem = new AmbientBarkSystem(this);
    this.puzzleSystem = new PuzzleSystem(this, this.lighting, {
      onPuzzleClick: () => audioSystem.playPuzzleClick(),
      onWaterDrain: () => audioSystem.playWaterDrain(),
      onRuneAttune: () => audioSystem.playChest(),
    });
    this.combatSystem = new ActionCombatSystem(this, {
      onRuneProjectileStep: (element, x, y) => {
        if (this.puzzleSystem.handleRuneProjectileStep(element, x, y)) {
          return true;
        }
        return this.checkRuneTargetProps(element, x, y);
      },
      onAudioEvent: (kind, opts) => {
        audioSystem.playCombatEvent(kind, opts);
      },
      onTownCombatAction: (kind) => {
        this.handleTownCombatReaction(kind);
      },
    });

    // Crossfade procedural ambient bed matched to the current map & Vault water state
    const ambientProfile: AmbientSceneProfile =
      map.lightingPreset === 'coastal_day'
        ? 'coastal_day'
        : map.lightingPreset === 'coastal_night'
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
    this.syncMusicTrack();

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

    // 4. Spawn living wildlife (wandering pettable cat, startling birds, butterflies)
    this.ambiance.setInteriorMode(Boolean(map.isInterior), worldW, worldH);
    this.ambiance.spawnWildlife(map.wildlife, store.getLiveFacts());
    for (const cat of this.ambiance.cats) {
      this.registerCatInteractable(cat);
    }

    // 5. Spawn Y-sorted living NPCs (sheathed peaceful stances in safe towns!)
    const hideBadges = map.hideNpcBadges ?? Boolean(map.isInterior);
    this.npcSystem.spawnNpcs(
      map.npcs,
      staticColliders,
      Boolean(map.isSafeZone),
      store.timeOfDay,
      hideBadges,
      Boolean(map.isInterior),
    );
    for (const npc of this.npcSystem.npcs) {
      this.interactables.push({
        id: npc.def.id,
        x: npc.sprite.x,
        y: npc.sprite.y,
        getPosition: () => ({ x: npc.sprite.x, y: npc.sprite.y }),
        radius: npc.spawn.interactRadius ?? 28,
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

    this.stealthOverlay = new WorldStealthOverlay(this, store.isCrouching);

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
    this.sceneCameraBridge = new SceneCameraBridge(
      this,
      this.player,
      Boolean(map.isInterior),
      worldW,
      worldH,
    );
    this.sceneActorBridge = new SceneActorBridge(this, map.id);
    const applyCameraLayout = () => {
      if (map.isInterior) {
        const zoom = 3;
        this.baseCameraZoom = zoom;
        cam.setZoom(zoom);
        if (!this.sceneCameraBridge.isCameraOwned()) {
          const viewW = cam.width / zoom;
          const viewH = cam.height / zoom;
          if (worldW > viewW || worldH > viewH) {
            const bx = worldW > viewW ? 0 : -(viewW - worldW) / 2;
            const bw = worldW > viewW ? worldW : viewW;
            const by = worldH > viewH ? 0 : -(viewH - worldH) / 2;
            const bh = worldH > viewH ? worldH : viewH;
            cam.setBounds(bx, by, bw, bh);
            cam.startFollow(this.player, true, 0.14, 0.14);
          } else {
            cam.removeBounds();
            cam.stopFollow();
            cam.centerOn(worldW / 2, worldH / 2);
          }
        }
      } else {
        const minZoom = map.id === 'alderbrook' ? 3 : 2;
        const zoom = this.computeCoverZoom(worldW, worldH, minZoom);
        this.baseCameraZoom = zoom;
        cam.setZoom(zoom);
        cam.setBounds(0, 0, worldW, worldH);
        if (!this.sceneCameraBridge.isCameraOwned()) {
          cam.startFollow(this.player, true, 0.12, 0.12);
        }
      }
    };
    applyCameraLayout();
    const activeSceneFade = useGameStore.getState().activeScene?.fadeAlpha ?? 0;
    if (activeSceneFade < 0.9) {
      cam.fadeIn(160, 20, 14, 13);
    }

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
      if (st.isWorldInputLocked() || st.examineNotice || this.postUnlockInputGraceMs > 0) return;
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
        if (!this.scene.isActive()) return;
        const effTod = this.resolveEffectiveTimeOfDay(this.mapDef, tod);
        this.lighting.setTimeOfDay(effTod);
        this.syncMusicTrack();
        const { added, removedIds } = this.reconcileConditionalNpcs(tod);
        this.reconcileConditionalWildlife();
        const phaseChanged = this.npcSystem.applyTimeOfDay(tod, this.player);
        if (phaseChanged || added.length > 0 || removedIds.length > 0) {
          this.ambientBarkSystem.onTimeChanged();
        }
      }),
      gameEvents.on('world:syncNpcs', () => {
        if (!this.scene.isActive()) return;
        this.syncMusicTrack();
        const tod = useGameStore.getState().timeOfDay;
        const { added, removedIds } = this.reconcileConditionalNpcs(tod);
        this.reconcileConditionalWildlife();
        if (added.length > 0 || removedIds.length > 0) {
          this.ambientBarkSystem.onTimeChanged();
        }
      }),
      gameEvents.on('world:travel', () => {
        if (this.scene.isActive()) {
          this.scene.restart();
        }
      }),
      gameEvents.on('ability:triggerSlot', ({ slotIndex }) => {
        if (!this.scene.isActive()) return;
        const st = useGameStore.getState();
        if (st.isWorldInputLocked() || st.examineNotice || this.postUnlockInputGraceMs > 0) return;
        this.combatSystem.tryTriggerTechniqueSlot(slotIndex);
      }),
      gameEvents.on('ability:cooldownsCleared', () => {
        if (!this.scene.isActive()) return;
        this.combatSystem.clearTechniqueCooldowns();
      }),
      gameEvents.on('world:nudgePlayer', ({ dx, dy }) => {
        if (!this.scene.isActive() || !this.player) return;
        const maxX = Math.max(TILE_SIZE, (this.mapDef.width - 1) * TILE_SIZE);
        const maxY = Math.max(TILE_SIZE, (this.mapDef.height - 1) * TILE_SIZE);
        const nx = Phaser.Math.Clamp(Math.round(this.player.x + dx), TILE_SIZE, maxX);
        const ny = Phaser.Math.Clamp(Math.round(this.player.y + dy), TILE_SIZE, maxY);
        this.player.setPosition(nx, ny);
        this.player.setVelocity(0, 0);
        if (Math.abs(dx) >= Math.abs(dy) && dx !== 0) {
          this.facing = dx < 0 ? 'left' : 'right';
        } else if (dy !== 0) {
          this.facing = dy < 0 ? 'up' : 'down';
        }
        this.triggerCooldownMs = Math.max(this.triggerCooldownMs, 1600);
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
      this.clearTipsySway();
      this.scale.off(Phaser.Scale.Events.RESIZE, onResize);
      this.input.off('pointerdown', onPointerDown);
      this.unsubEvents.forEach((fn) => fn());
      this.unsubEvents = [];
      this.sceneCameraBridge.destroy();
      this.sceneActorBridge.destroy();
      this.ambientBarkSystem.destroy();
      this.combatSystem.destroy();
    });

    // Notify SceneDirector once the scene, player, and camera bridge are live
    useGameStore.getState().notifyWorldSceneReady(map.id);
  }

  private syncMusicTrack(): void {
    const st = useGameStore.getState();
    if (st.screen !== 'playing') {
      musicSystem.setRoomMuffled(false);
      musicSystem.setTrack('silent');
      return;
    }
    const stage = st.getLiveFacts()['prologue.stage'];
    const track = resolveMusicTrack(this.mapDef, st.timeOfDay, stage);
    const isUpstairsTavern =
      this.mapDef.id.endsWith('_inn_upstairs_int') && track === 'tavern_hearth';
    musicSystem.setRoomMuffled(isUpstairsTavern);
    musicSystem.setTrack(track);
  }

  private reconcileConditionalNpcs(tod: TimeOfDay) {
    const hideBadges = this.mapDef.hideNpcBadges ?? Boolean(this.mapDef.isInterior);
    const { added, removedIds } = this.npcSystem.syncConditionalSpawns(
      this.mapDef.npcs,
      this.staticColliders,
      Boolean(this.mapDef.isSafeZone),
      tod,
      hideBadges,
      this.player,
    );
    if (removedIds.length > 0) {
      const removedSet = new Set(removedIds);
      this.interactables = this.interactables.filter((t) => !removedSet.has(t.id));
      if (this.currentTarget && removedSet.has(this.currentTarget.id)) {
        this.currentTarget = null;
        useGameStore.getState().setNearbyPrompt(null);
      }
    }
    for (const npc of added) {
      this.interactables.push({
        id: npc.def.id,
        x: npc.sprite.x,
        y: npc.sprite.y,
        getPosition: () => ({ x: npc.sprite.x, y: npc.sprite.y }),
        radius: npc.spawn.interactRadius ?? 28,
        label: npc.def.name,
        actionHint: 'Speak',
        onInteract: () => {
          useGameStore.getState().openDialogue(npc.def.id);
        },
      });
    }
    return { added, removedIds };
  }

  private registerCatInteractable(cat: AmbianceSystem['cats'][number]): void {
    this.interactables.push({
      id: `cat_${cat.name}`,
      x: cat.x,
      y: cat.y,
      getPosition: () => ({ x: cat.x, y: cat.y }),
      radius: 26,
      label: cat.name,
      actionHint: 'Pet',
      onInteract: () => {
        this.ambiance.petCat(cat);
        useGameStore.getState().recordCatPet();
      },
    });
  }

  private reconcileConditionalWildlife(): void {
    const liveFacts = useGameStore.getState().getLiveFacts();
    const { addedCats, removedCatNames } = this.ambiance.syncConditionalWildlife(
      this.mapDef.wildlife,
      liveFacts,
    );
    if (removedCatNames.length > 0) {
      const removedSet = new Set(removedCatNames.map((n) => `cat_${n}`));
      this.interactables = this.interactables.filter((t) => !removedSet.has(t.id));
      if (this.currentTarget && removedSet.has(this.currentTarget.id)) {
        this.currentTarget = null;
        useGameStore.getState().setNearbyPrompt(null);
      }
    }
    for (const cat of addedCats) {
      this.registerCatInteractable(cat);
    }
  }

  private resolveEffectiveTimeOfDay(
    map: MapDefinition,
    storeTimeOfDay: TimeOfDay,
  ): TimeOfDay {
    if (map.isInterior) return storeTimeOfDay === 'night' ? 'night' : 'golden_hour';
    if (map.lightingPreset === 'night') return 'night';
    if (
      map.lightingPreset === 'dusk' ||
      map.lightingPreset === 'coastal_night' ||
      map.lightingPreset === 'cellar_undercroft'
    ) {
      return 'dusk';
    }
    return storeTimeOfDay;
  }

  /** Registers baked pack FX spritesheets (smoke, kunai, stealth eye, Arcane lance/ward) into Phaser */
  private ensurePackFxTextures(): void {
    const fxIds = [
      'fx_smoke_cloud',
      'fx_kunai',
      'fx_stealth_eye',
      'fx_rune_lance',
      'fx_aegis_ward',
    ] as const;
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
  private computeCoverZoom(worldW: number, worldH: number, minZoom = 2): number {
    const cam = this.cameras.main;
    const minZoomX = cam.width / worldW;
    const minZoomY = cam.height / worldH;
    return Math.max(minZoom, Math.ceil(Math.max(minZoomX, minZoomY)));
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

  private checkRuneTargetProps(
    element: 'fire' | 'frost' | 'shadow',
    x: number,
    y: number,
  ): boolean {
    const store = useGameStore.getState();
    const liveFacts = store.getLiveFacts();
    for (const pr of this.mapDef.props) {
      if (!pr.onRuneHitFact) continue;
      if (pr.onRuneHitElement && pr.onRuneHitElement !== element) continue;
      const px = pr.tileX * TILE_SIZE + 8;
      const py = pr.tileY * TILE_SIZE + 8;
      if (Phaser.Math.Distance.Between(x, y, px, py) <= 26) {
        if (liveFacts[pr.onRuneHitFact] !== true) {
          store.setFact(pr.onRuneHitFact, true);
          audioSystem.playRune(element);
          audioSystem.playLootChime();
          if (pr.onRuneHitToastKey) {
            store.pushToast(this.tr(pr.onRuneHitToastKey), 'clue');
          }
        }
        return true;
      }
    }
    return false;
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
        if (t === 'water' || t === 'deep_sea_water' || t === 'turquoise_sea') {
          const phase = (x + y) % 3;
          const prefix =
            t === 'turquoise_sea'
              ? 'tile_turquoise_sea'
              : t === 'deep_sea_water'
                ? 'tile_deep_sea_water'
                : 'tile_water';
          const img = this.add.image(x * TILE_SIZE, y * TILE_SIZE, `${prefix}_${phase}`).setOrigin(0);
          img.setDepth(0);
          this.waterTiles.push({ img, phase, prefix });

          const block = this.add.rectangle(x * TILE_SIZE + 8, y * TILE_SIZE + 8, TILE_SIZE, TILE_SIZE);
          this.physics.add.existing(block, true);
          staticColliders.add(block);

          if (t === 'water' && !map.isInterior && y < map.height - 2) {
            this.ambiance.registerBrookTile(x, y);
          }

          if (
            t === 'turquoise_sea' &&
            (x + y) % 4 === 0 &&
            (map.ground[y - 1]?.[x] === 'cliff_rock' || map.ground[y - 1]?.[x] === 'coastal_sand')
          ) {
            this.ambiance.registerCoastalSpray(x * TILE_SIZE + 8, y * TILE_SIZE + 4);
          }
        } else if (t === 'int_wall' || t === 'cliff_rock') {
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

  private isClosedForTimePhase(closedDuringPhases?: TimeOfDay[]): boolean {
    if (!closedDuringPhases?.length) return false;
    const st = useGameStore.getState();
    if (closedDuringPhases.includes(st.timeOfDay)) return true;
    const stage = st.getLiveFacts()['prologue.stage'];
    if (closedDuringPhases.includes('dusk') && stage === 'dusk_arrival') {
      return true;
    }
    if (closedDuringPhases.includes('night') && stage === 'night_pursuit') {
      return true;
    }
    return false;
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
            if (dp.blockedWhen && evaluateWhen(dp.blockedWhen, st.getLiveFacts())) {
              audioSystem.playUiBlip();
              st.showExamine(bName, this.tr(dp.blockedTextKey ?? 'door.lockedDefault'));
              return;
            }
            if (this.isClosedForTimePhase(dp.closedDuringPhases)) {
              audioSystem.playUiBlip();
              st.showExamine(bName, this.tr(dp.closedTextKey ?? 'door.lockedDefault'));
              return;
            }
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
        this.trainingDummy = { x: px, y: py, sprite: img, drill: pr.dummyDrill };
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
      } else if (pr.kind === 'hearth_fire') {
        this.ambiance.registerHearth(px, py - 10);
      } else if (pr.kind === 'inn_candle') {
        this.ambiance.registerCandle(px, py - 14);
      }

      if (pr.lightRadius) {
        const lx = pr.kind === 'anvil_forge' ? px - 8 : px;
        const ly =
          pr.kind === 'anvil_forge'
            ? py - 10
            : pr.kind === 'lighthouse_beacon'
              ? py - 44
              : py - 14;
        this.lighting.addWarmLight(lx, ly, pr.lightRadius, {
          id: pr.lightId,
          isFlame: pr.kind === 'hearth_fire' || pr.kind === 'inn_candle',
        });
      }

      if (pr.solid) {
        const cw =
          pr.kind === 'fountain' ||
          pr.kind === 'oath_relief' ||
          pr.kind === 'harbor_arch_stub' ||
          pr.kind === 'sea_cave_arch'
            ? 36
            : pr.kind === 'anvil_forge' ||
                pr.kind === 'flower_cart' ||
                pr.kind === 'market_stall' ||
                pr.kind === 'mill_wheel' ||
                pr.kind === 'lighthouse_beacon' ||
                pr.kind === 'boat_skiff'
              ? 30
              : pr.kind === 'laundry_line' || pr.kind === 'ledger_desk'
                ? 28
                : pr.kind === 'notice_board' ||
                    pr.kind === 'bench' ||
                    pr.kind === 'planter' ||
                    pr.kind === 'inn_table' ||
                    pr.kind === 'inn_table_cloth' ||
                    pr.kind === 'inn_table_cards' ||
                    pr.kind === 'inn_table_maps' ||
                    pr.kind === 'bottle_shelf' ||
                    pr.kind === 'inn_stairs_up' ||
                    pr.kind === 'inn_stairs_down' ||
                    pr.kind === 'tunnel_grille'
                  ? 24
                  : pr.kind === 'inn_bed'
                    ? 24
                    : pr.kind === 'woodpile' || pr.kind === 'weapon_rack' || pr.kind === 'inn_door'
                      ? 18
                      : pr.kind === 'wood_fence' ||
                          pr.kind === 'stone_wall_low' ||
                          pr.kind === 'bar_counter_h' ||
                          pr.kind === 'bar_counter_v' ||
                          pr.kind === 'bar_counter_corner_bl' ||
                          pr.kind === 'bar_counter_corner_br' ||
                          pr.kind === 'tall_oak_cask'
                        ? 16
                        : pr.kind === 'wood_stool' || pr.kind === 'inn_candle'
                          ? 10
                          : 14;
        const ch =
          pr.kind === 'inn_bed'
            ? 24
            : pr.kind === 'fountain' ||
                pr.kind === 'inn_stairs_up' ||
                pr.kind === 'inn_stairs_down'
              ? 18
              : pr.kind === 'bar_counter_v'
                ? 16
                : pr.kind === 'wood_stool' || pr.kind === 'inn_candle'
                  ? 8
                  : 12;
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

      const portalOverride = getPortalOverride(map.id, pr.id);
      const effectivePortal = portalOverride
        ? {
            targetMapId: portalOverride.targetMapId,
            targetSpawnId: portalOverride.targetSpawnId,
            actionHint: portalOverride.actionHint ?? 'Enter',
            requiredFlag: portalOverride.requiredFlag,
            lockedText: portalOverride.lockedText,
          }
        : pr.portalOnInteract;
      const signpostBinding = getSignpostBinding(map.id, pr.id);

      if (pr.openModal) {
        this.interactables.push({
          id: pr.id,
          x: px,
          y: py,
          radius: 30,
          label: `prop.${pr.id}.title`,
          actionHint: 'Open',
          onInteract: () => {
            const st = useGameStore.getState();
            if (this.isClosedForTimePhase(pr.closedDuringPhases)) {
              audioSystem.playUiBlip();
              st.showExamine(
                this.tr(`prop.${pr.id}.title`, pr.examineTitle ?? 'Closed'),
                this.tr(pr.closedTextKey ?? 'door.lockedDefault'),
              );
              return;
            }
            st.openModal(pr.openModal!);
          },
        });
      } else if (effectivePortal) {
        const poi = effectivePortal;
        const alreadyDiscovered = !pr.onExamineFlag || Boolean(initialFlags[pr.onExamineFlag]);
        const titleKey = pr.examineTitleKey ?? `prop.${pr.id}.title`;
        const targetEntry: InteractableTarget = {
          id: pr.id,
          x: px,
          y: py,
          radius: pr.kind === 'tunnel_grille' || pr.kind === 'harbor_arch_stub' ? 36 : 28,
          label: titleKey,
          actionHint: alreadyDiscovered ? (poi.actionHint ?? 'Enter') : 'Examine',
          onInteract: () => {
            const st = useGameStore.getState();
            const pTitle = this.tr(titleKey, pr.examineTitle ?? 'Passage');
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
      } else if (signpostBinding) {
        this.interactables.push({
          id: pr.id,
          x: px,
          y: py,
          radius: 30,
          label: `prop.${pr.id}.title`,
          actionHint: 'Travel',
          onInteract: () => {
            const st = useGameStore.getState();
            st.discoverWorldMapNode(signpostBinding.nodeId, true);
            st.openWorldMap('travel');
          },
        });
      } else if (pr.innAction?.kind === 'drink_tap') {
        const act = pr.innAction;
        const titleKey = pr.examineTitleKey ?? `prop.${pr.id}.title`;
        this.interactables.push({
          id: pr.id,
          x: px,
          y: py,
          radius: 28,
          label: titleKey,
          actionHint: 'Drink',
          onInteract: () => {
            const st = useGameStore.getState();
            const liveFacts = st.getLiveFacts();
            const title = this.tr(titleKey, pr.examineTitle ?? 'Cask');
            if (liveFacts['prologue.stage'] === 'night_pursuit' || st.timeOfDay === 'night') {
              audioSystem.playUiBlip();
              st.showExamine(title, this.tr(act.closedNightKey ?? 'inn.drink.closed_night'));
              return;
            }
            if (st.gold < act.goldCost) {
              audioSystem.playUiBlip();
              st.showExamine(title, this.tr(act.brokeKey));
              return;
            }
            st.applyEffects([{ type: 'adjustGold', delta: -act.goldCost }]);
            audioSystem.playEvent('cider_pour');
            st.healPlayer(act.healHp);
            if (act.flagToSet) {
              st.setFact(act.flagToSet, true);
            }
            this.innMugsThisVisit += 1;
            if (this.innMugsThisVisit >= 2) {
              this.tipsySwayRemainingMs = 9000;
              st.showExamine(title, this.tr(act.tipsyKey));
            } else {
              st.showExamine(title, this.tr(act.toastKey));
            }
          },
        });
      } else if (pr.innAction?.kind === 'paid_bed') {
        const act = pr.innAction;
        this.interactables.push({
          id: pr.id,
          x: px,
          y: py,
          radius: 30,
          label: act.titleKey,
          actionHint: 'Sleep',
          onInteract: () => {
            const st = useGameStore.getState();
            const liveFacts = st.getLiveFacts();
            const title = this.tr(act.titleKey, pr.examineTitle ?? 'Bed');
            if (liveFacts[act.paidFact] !== true) {
              audioSystem.playUiBlip();
              st.showExamine(title, this.tr(act.unrentedKey));
              return;
            }
            st.showExamine(title, '', undefined, [
              {
                label: this.tr(act.sleepLabelKey),
                tag: 'action',
                onSelect: () => {
                  const cur = useGameStore.getState();
                  cur.closeExamine();
                  cur.setFact(act.paidFact, false);
                  cur.healPlayer(cur.maxHp);
                  this.clearTipsySway();
                  this.innMugsThisVisit = 0;
                  audioSystem.playEvent('floor_bed_creak');
                  audioSystem.playEvent('candle_puff');

                  const curFacts = cur.getLiveFacts();
                  if (
                    act.prologueStageFact &&
                    act.prologueSleepFact &&
                    curFacts[act.prologueStageFact] === act.prologueStageValue
                  ) {
                    cur.setFact(act.prologueSleepFact, true);
                    return;
                  }

                  if (this.bedSleepFading) return;
                  this.bedSleepFading = true;
                  this.cameras.main.fadeOut(400, 20, 14, 13);
                  this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
                    const next = useGameStore.getState();
                    next.setTimeOfDay('golden_hour');
                    audioSystem.playEvent('dawn_chime');
                    next.pushToast(this.tr('toast.hearthRest'), 'affinity');
                    next.travelToMap(act.wakeMapId, act.wakeSpawnId);
                  });
                },
              },
              {
                label: this.tr(act.stayLabelKey),
                tag: 'leave',
                onSelect: () => {
                  useGameStore.getState().closeExamine();
                },
              },
            ]);
          },
        });
      } else if (pr.examineText || pr.examineTextKey) {
        const titleKey = pr.examineTitleKey ?? `prop.${pr.id}.title`;
        const defaultTextKey = pr.examineTextKey ?? `prop.${pr.id}.text`;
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
          label: titleKey,
          actionHint: 'Examine',
          onInteract: () => {
            const st = useGameStore.getState();
            const title = this.tr(titleKey, pr.examineTitle ?? 'Notice');
            if (pr.conditionalExamine && evaluateWhen(pr.conditionalExamine.when, st.getLiveFacts())) {
              const condText = this.tr(pr.conditionalExamine.textKey);
              if (!pr.conditionalExamine.skipEffects) {
                if (pr.onExamineEffects && (!pr.onExamineFlag || !st.flags[pr.onExamineFlag])) {
                  st.applyEffects(pr.onExamineEffects);
                }
                st.showExamine(title, condText, pr.onExamineFlag);
              } else {
                st.showExamine(title, condText);
              }
              return;
            }
            if (pr.onExamineEffects && (!pr.onExamineFlag || !st.flags[pr.onExamineFlag])) {
              st.applyEffects(pr.onExamineEffects);
            }
            st.showExamine(
              title,
              this.tr(defaultTextKey, pr.examineText ?? ''),
              pr.onExamineFlag,
            );
          },
        });
      }
    }
  }

  private flushActionKeys(): void {
    this.keys.space.reset();
    this.keys.e.reset();
    this.keys.enter.reset();
    this.keys.esc.reset();
    this.keys.f.reset();
    this.keys.q.reset();
    this.keys.c.reset();
    this.keys.one.reset();
    this.keys.two.reset();
    this.keys.three.reset();
  }

  private clearTipsySway(): void {
    this.tipsySwayRemainingMs = 0;
    this.tipsySwayPhase = 0;
    this.lastPlayerTileX = -1;
    this.lastPlayerTileY = -1;
    const cam = this.cameras?.main;
    if (cam) {
      cam.setRotation(0);
      cam.setZoom(this.baseCameraZoom);
    }
  }

  private handleTownCombatReaction(kind: 'weapon' | 'rune'): void {
    if (!this.mapDef.isSafeZone || this.townWarningCooldownMs > 0) return;
    const preferId = kind === 'weapon' ? 'npc_bram' : undefined;
    const responder =
      this.npcSystem.findNearestNpc(this.player.x, this.player.y, 155, preferId) ??
      this.npcSystem.findNearestNpc(this.player.x, this.player.y, 240);
    if (!responder) return;

    this.townWarningCooldownMs = 4200;
    this.npcSystem.facePointAndPause(responder, this.player.x, this.player.y, 1450);

    const key =
      kind === 'weapon'
        ? responder.def.id === 'npc_bram'
          ? 'bark.react.steel.bram'
          : Math.random() < 0.65
            ? 'bark.react.steel.0'
            : 'bark.react.steel.1'
        : Math.random() < 0.5
          ? 'bark.react.rune.0'
          : 'bark.react.rune.1';

    this.ambientBarkSystem.triggerReactionBark(responder, key, {
      holdMs: 2600,
      cooldownMs: 3800,
      overrideActive: true,
    });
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
    const sceneLocked = Boolean(store.activeScene?.inputLocked);
    if (
      store.screen === 'playing' &&
      !store.activeDialogue &&
      !sceneLocked &&
      !this.bedSleepFading &&
      !this.isEditableElementFocused()
    ) {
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

    const locked = store.isWorldInputLocked() || this.bedSleepFading;
    if (this.tipsySwayRemainingMs > 0) {
      this.tipsySwayRemainingMs = Math.max(0, this.tipsySwayRemainingMs - delta);
      this.tipsySwayPhase += delta * 0.0026;
      const cam = this.cameras.main;
      if (this.tipsySwayRemainingMs <= 0) {
        this.clearTipsySway();
      } else if (cam && !this.sceneCameraBridge.isCameraOwned()) {
        const easeOut = Math.min(1, this.tipsySwayRemainingMs / 1800);
        cam.setRotation(Math.sin(this.tipsySwayPhase) * 0.015 * easeOut);
        cam.setZoom(this.baseCameraZoom * (1 + Math.sin(this.tipsySwayPhase * 1.35) * 0.012 * easeOut));
      }
    }
    const isDialogueOpen = Boolean(store.activeDialogue);
    if (this.wasDialogueOpen && !isDialogueOpen) {
      this.triggerCooldownMs = Math.max(this.triggerCooldownMs, 1600);
    }
    this.wasDialogueOpen = isDialogueOpen;
    if (this.triggerCooldownMs > 0) {
      this.triggerCooldownMs = Math.max(0, this.triggerCooldownMs - delta);
    }
    if (this.townWarningCooldownMs > 0) {
      this.townWarningCooldownMs = Math.max(0, this.townWarningCooldownMs - delta);
    }
    const pBody = this.player.body as Phaser.Physics.Arcade.Body | null;
    const pVx = pBody?.velocity.x ?? 0;
    const pVy = pBody?.velocity.y ?? 0;
    const effectiveTime = this.resolveEffectiveTimeOfDay(this.mapDef, store.timeOfDay);
    this.lighting.update(time);
    this.ambiance.update(time, delta, this.player.x, this.player.y, effectiveTime);
    this.sceneActorBridge.update(delta);
    this.npcSystem.update(
      time,
      delta,
      this.player.x,
      this.player.y,
      locked,
      pVx,
      pVy,
      (bumpedNpc) => {
        const key = `bark.react.bump.${this.bumpBarkIndex % 4}`;
        this.bumpBarkIndex += 1;
        this.ambientBarkSystem.triggerReactionBark(bumpedNpc, key, {
          holdMs: 2100,
          cooldownMs: 5200,
          overrideActive: true,
        });
      },
    );
    this.ambientBarkSystem.update(
      delta,
      this.player.x,
      this.player.y,
      this.npcSystem.npcs,
      effectiveTime,
      locked || Boolean(store.examineNotice),
    );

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
      this.wasLocked = true;
      this.flushActionKeys();
      this.player.setVelocity(0, 0);
      this.player.play(`${this.playerSheetKey}_idle_${this.facing}`, true);
      this.focusMarker.setVisible(false);
      return;
    }

    // Flush buffered key latches & enforce a crisp 150ms grace window after closing any overlay
    if (this.wasLocked) {
      this.wasLocked = false;
      this.postUnlockInputGraceMs = 150;
      this.lastPlayerTileX = -1;
      this.lastPlayerTileY = -1;
      this.flushActionKeys();
    }
    if (this.postUnlockInputGraceMs > 0) {
      this.postUnlockInputGraceMs = Math.max(0, this.postUnlockInputGraceMs - delta);
      this.flushActionKeys();
    }
    const actionAllowed = this.postUnlockInputGraceMs <= 0;

    const ePressed =
      actionAllowed &&
      (Phaser.Input.Keyboard.JustDown(this.keys.e) ||
        Phaser.Input.Keyboard.JustDown(this.keys.enter));
    const spacePressed = actionAllowed && Phaser.Input.Keyboard.JustDown(this.keys.space);

    // Dismiss examine toast cleanly on E/Space/Enter (and arm brief grace so Space never bleeds into dodge)
    if (store.examineNotice && (ePressed || spacePressed)) {
      store.closeExamine();
      this.postUnlockInputGraceMs = 150;
      this.flushActionKeys();
      return;
    }

    // Real-time Action Combat, Elemental Rune Casts & Minimal Ability Spine Inputs
    if (actionAllowed && Phaser.Input.Keyboard.JustDown(this.keys.f)) {
      if (store.examineNotice) store.closeExamine();
      this.combatSystem.tryPrimaryAttack();
    }
    if (actionAllowed && Phaser.Input.Keyboard.JustDown(this.keys.q)) {
      if (store.examineNotice) store.closeExamine();
      this.combatSystem.tryCastRune();
    }
    if (
      actionAllowed &&
      Phaser.Input.Keyboard.JustDown(this.keys.c) &&
      store.unlockedTechniques.includes('tech_shadow_crouch')
    ) {
      if (store.examineNotice) store.closeExamine();
      store.setCrouching(!store.isCrouching);
    }
    if (actionAllowed && !store.examineNotice) {
      if (Phaser.Input.Keyboard.JustDown(this.keys.one)) {
        this.combatSystem.tryTriggerTechniqueSlot(0);
      } else if (Phaser.Input.Keyboard.JustDown(this.keys.two)) {
        this.combatSystem.tryTriggerTechniqueSlot(1);
      } else if (Phaser.Input.Keyboard.JustDown(this.keys.three)) {
        this.combatSystem.tryTriggerTechniqueSlot(2);
      }
    }

    const crouchingNow = this.stealthOverlay.sync(
      this.player,
      this.lighting,
      this.stealthLanterns,
      time,
      (key, fallback) => this.tr(key, fallback),
    );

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

    // Notify SceneDirector on tile-boundary crossings for playable onTileRect awaits
    if (store.activeScene && !store.activeScene.inputLocked) {
      const pTileX = Math.floor(this.player.x / TILE_SIZE);
      const pTileY = Math.floor(this.player.y / TILE_SIZE);
      if (pTileX !== this.lastPlayerTileX || pTileY !== this.lastPlayerTileY) {
        this.lastPlayerTileX = pTileX;
        this.lastPlayerTileY = pTileY;
        store.notifyPlayerTile(this.mapDef.id, pTileX, pTileY);
        if (useGameStore.getState().isWorldInputLocked()) {
          this.player.setVelocity(0, 0);
          return;
        }
      }
    }

    // Check seamless map portals when walking across a trail boundary
    if (this.portalCooldown <= 0) {
      const ptx = this.player.x / TILE_SIZE;
      const pty = this.player.y / TILE_SIZE;
      const liveFacts = store.getLiveFacts();
      for (const portal of this.mapDef.portals) {
        if (
          ptx >= portal.tileX &&
          ptx <= portal.tileX + portal.tileW &&
          pty >= portal.tileY &&
          pty <= portal.tileY + portal.tileH
        ) {
          if (portal.blockedWhen && evaluateWhen(portal.blockedWhen, liveFacts)) {
            this.portalCooldown = 900;
            this.player.setVelocity(0, 0);
            // Gently nudge player back inside the map boundary so they don't re-trigger immediately
            const nudgeY =
              portal.tileY <= 2 ? 14 : portal.tileY >= this.mapDef.height - 3 ? -14 : 0;
            const nudgeX =
              portal.tileX <= 2 ? 14 : portal.tileX >= this.mapDef.width - 3 ? -14 : 0;
            this.player.setPosition(
              Math.round(this.player.x + nudgeX),
              Math.round(this.player.y + nudgeY),
            );
            audioSystem.playUiBlip();
            store.showExamine(
              this.tr(`map.${this.mapDef.id}.name`, this.mapDef.name),
              this.tr(portal.blockedTextKey ?? 'passage.lockedDefault'),
            );
            return;
          }
          if (portal.targetMapId && portal.targetSpawnId) {
            this.portalCooldown = 1000;
            this.transitionToMap(portal.targetMapId, portal.targetSpawnId);
            return;
          }
        }
      }
    }

    // Check declarative proximity encounter triggers (e.g. roadside toll shakedowns)
    if (
      !locked &&
      !store.examineNotice &&
      this.triggerCooldownMs <= 0 &&
      this.mapDef.triggers?.length
    ) {
      const ptx = this.player.x / TILE_SIZE;
      const pty = this.player.y / TILE_SIZE;
      const liveFacts = store.getLiveFacts();
      for (const trig of this.mapDef.triggers) {
        if (trig.skipWhenCrouched && store.isCrouching) continue;
        if (
          trig.requireLivingHostileFact &&
          !this.combatSystem.hasLivingEnemyWithHostileFact(trig.requireLivingHostileFact)
        ) {
          continue;
        }
        if (
          ptx >= trig.tileX &&
          ptx <= trig.tileX + trig.tileW &&
          pty >= trig.tileY &&
          pty <= trig.tileY + trig.tileH &&
          evaluateWhen(trig.when, liveFacts)
        ) {
          this.triggerCooldownMs = 1600;
          this.player.setVelocity(0, 0);
          store.openDialogue(trig.speakerId);
          return;
        }
      }
    }

    // Find closest interactable in range (tracking moving NPCs live!)
    let closest: InteractableTarget | null = null;
    let bestDist = Infinity;
    for (const target of this.interactables) {
      if (target.getPosition) {
        const pos = target.getPosition();
        target.x = pos.x;
        target.y = pos.y;
      }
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
