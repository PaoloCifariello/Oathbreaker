import type { SceneSequenceDef } from '@/systems/sceneDirector';
import type { CharacterAppearance } from '@/types/game';
import { ALDERBROOK_NPCS } from './npcs';

const CLOAKED_RUNNER_APPEARANCE: CharacterAppearance = {
  ancestry: 'human',
  bodyFrame: 'male',
  skinIndex: 1,
  hairStyle: 'tousled',
  hairColorIndex: 2, // Obsidian Black
  eyeColorIndex: 5, // Steel Grey
  outfitColorIndex: 9, // Abyssal Ink
  outfitStyle: 'shinobi_wrap',
  cloakColorIndex: 5, // Abyssal Ink
  cloakStyle: 'cape',
  accessory: 'hood',
  weapon: 'dagger',
  weaponTier: 1,
  weaponRune: 'none',
};

const ROWAN_APPEARANCE: CharacterAppearance =
  ALDERBROOK_NPCS.find((n) => n.id === 'npc_rowan')?.appearance ?? CLOAKED_RUNNER_APPEARANCE;

const MIRELLA_APPEARANCE: CharacterAppearance =
  ALDERBROOK_NPCS.find((n) => n.id === 'npc_mirella')?.appearance ?? CLOAKED_RUNNER_APPEARANCE;

/**
 * Pure declarative Alderbrook Prologue sequence (Beats 1-3 complete):
 * - Beat 1: Dusk Arrival -> Living Copper Kettle -> Paid Bed Sleep
 * - Beat 2: Midnight Break-In -> Empty Tavern -> Tower Drop -> Bridge Chase -> Watchtower Door
 * - Beat 3: Watch-Bell & Dawn Reveal -> Mirella Dawn Whisper -> Open-World Alderbrook
 */
export const ALDERBROOK_PROLOGUE_SEQUENCE: SceneSequenceDef = {
  id: 'seq_alderbrook_prologue',
  packId: 'alderbrook',
  canSkip: true,
  steps: [
    // Beat 1: Dusk Arrival -> Living Copper Kettle -> Paid Bed Sleep
    { type: 'lockInput' },
    { type: 'setFact', fact: 'prologue.stage', value: 'dusk_arrival' },
    { type: 'setFact', fact: 'prologue.slept_dusk', value: false },
    { type: 'setFact', fact: 'flag.inn_room_paid', value: false },
    { type: 'setTimePhase', timeOfDay: 'dusk' },
    { type: 'fade', direction: 'out', durationMs: 40 },
    { type: 'panCamera', target: { tileX: 21, tileY: 6 }, durationMs: 0, snap: true },
    { type: 'fade', direction: 'in', durationMs: 450 },
    { type: 'panCamera', target: 'player', durationMs: 1650 },
    { type: 'caption', textKey: 'prologue.caption.dusk' },
    { type: 'unlockInput' },
    {
      type: 'awaitTrigger',
      onFact: { fact: 'flag.inn_room_paid', value: true },
      objectiveKey: 'prologue.obj.dusk',
    },
    {
      type: 'awaitTrigger',
      onFact: { fact: 'prologue.slept_dusk', value: true },
      objectiveKey: 'prologue.obj.dusk_sleep',
    },

    // Beat 2: Midnight Break-In -> Empty Tavern -> Tower Drop -> Bridge Chase
    { type: 'lockInput' },
    { type: 'fade', direction: 'out', durationMs: 460 },
    { type: 'setFact', fact: 'prologue.stage', value: 'night_pursuit' },
    { type: 'advanceQuest', questId: 'mq_ironbound_silence', stageId: 'night_pursuit' },
    { type: 'setTimePhase', timeOfDay: 'night' },
    { type: 'transitionMap', mapId: 'alderbrook_inn_upstairs_int', spawnId: 'amber_bed', fadeMs: 0 },
    { type: 'playFx', fx: 'window_shatter' },
    { type: 'caption', textKey: 'prologue.caption.night' },
    { type: 'fade', direction: 'in', durationMs: 420 },
    { type: 'unlockInput' },

    // Playable Beat 2A: Walk through dark, empty Copper Kettle out into moonlit Alderbrook
    {
      type: 'awaitTrigger',
      onMapId: 'alderbrook',
      objectiveKey: 'prologue.obj.night_step_out',
    },

    // Tower Drop Witness (short locked beat, ~2.5s)
    { type: 'lockInput' },
    { type: 'panCamera', target: { tileX: 21, tileY: 8 }, durationMs: 650 },
    { type: 'playFx', fx: 'window_shatter', tileX: 21, tileY: 6 },
    {
      type: 'spawnActor',
      actorId: 'cloaked_runner',
      appearance: CLOAKED_RUNNER_APPEARANCE,
      tileX: 21,
      tileY: 10,
      facing: 'left',
      mapId: 'alderbrook',
    },
    {
      type: 'moveActor',
      actorId: 'cloaked_runner',
      waypoints: [
        { tileX: 21, tileY: 14 },
        { tileX: 27, tileY: 14 },
      ],
      speedPx: 145,
      endFacing: 'left',
      awaitArrival: false,
    },
    { type: 'panCamera', target: 'player', durationMs: 550 },
    { type: 'unlockInput' },

    // Playable Beat 2B: Sprint across moonlit cobbles to the brook bridge
    {
      type: 'awaitTrigger',
      onTileRect: { mapId: 'alderbrook', x: 22, y: 12, w: 5, h: 5 },
      objectiveKey: 'prologue.obj.night_chase',
    },

    // Bridge Confrontation, Smoke-Bomb Escape & Frantic Rowan Arrival (locked beat)
    { type: 'lockInput' },
    { type: 'say', textKey: 'prologue.runner.bridge' },
    { type: 'playFx', fx: 'smoke_bomb', tileX: 27, tileY: 14 },
    { type: 'despawnActor', actorId: 'cloaked_runner' },
    {
      type: 'spawnActor',
      actorId: 'rowan_midnight',
      appearance: ROWAN_APPEARANCE,
      tileX: 21,
      tileY: 10,
      facing: 'down',
      mapId: 'alderbrook',
      assetId: 'npc_rowan',
    },
    {
      type: 'moveActor',
      actorId: 'rowan_midnight',
      waypoints: [
        { tileX: 21, tileY: 14 },
        { tileX: 23, tileY: 14 },
      ],
      speedPx: 115,
      endFacing: 'right',
      awaitArrival: true,
    },
    { type: 'say', speakerId: 'npc_rowan', textKey: 'prologue.rowan.midnight' },
    { type: 'setFact', fact: 'npc.npc_rowan.met', value: true },
    { type: 'setFact', fact: 'npc.npc_rowan.spoken', value: true },
    {
      type: 'moveActor',
      actorId: 'rowan_midnight',
      waypoints: [
        { tileX: 21, tileY: 14 },
        { tileX: 21, tileY: 10 },
      ],
      speedPx: 120,
      endFacing: 'up',
      awaitArrival: false,
    },
    { type: 'unlockInput' },

    // Playable Beat 2C: Follow Rowan ~4s back to Haldor's bolted watchtower steps
    {
      type: 'awaitTrigger',
      onTileRect: { mapId: 'alderbrook', x: 19, y: 9, w: 5, h: 3 },
      objectiveKey: 'prologue.obj.night_tower',
    },

    // Watchtower Bolted Door -> Watch-Bell & Dawn Reveal (Beat 3)
    { type: 'lockInput' },
    { type: 'say', speakerId: 'npc_rowan', textKey: 'prologue.rowan.tower_bolted' },
    { type: 'despawnActor', actorId: 'rowan_midnight' },
    { type: 'fade', direction: 'out', durationMs: 500 },

    // Beat 3: Watch-Bell & Dawn Aftermath outside The Copper Kettle
    { type: 'setFact', fact: 'prologue.stage', value: 'dawn_wakeup' },
    { type: 'playFx', fx: 'bell_toll' },
    { type: 'caption', textKey: 'prologue.caption.dawn' },
    { type: 'setTimePhase', timeOfDay: 'golden_hour' },
    { type: 'advanceQuest', questId: 'mq_ironbound_silence', stageId: 'gather_threads' },
    { type: 'transitionMap', mapId: 'alderbrook', spawnId: 'from_inn', fadeMs: 0 },
    {
      type: 'spawnActor',
      actorId: 'mirella_dawn',
      appearance: MIRELLA_APPEARANCE,
      tileX: 10,
      tileY: 10,
      facing: 'left',
      mapId: 'alderbrook',
      assetId: 'npc_mirella',
    },
    { type: 'fade', direction: 'in', durationMs: 500 },
    { type: 'say', speakerId: 'npc_mirella', textKey: 'prologue.mirella.dawn' },
    { type: 'despawnActor', actorId: 'mirella_dawn' },
    { type: 'setFact', fact: 'prologue.stage', value: 'complete' },
    { type: 'unlockInput' },
  ],
  skipResolution: {
    facts: {
      'prologue.stage': 'complete',
      'prologue.slept_dusk': true,
      'flag.inn_room_paid': false,
      'npc.npc_mirella.met': true,
      'npc.npc_mirella.spoken': true,
      'npc.npc_rowan.met': true,
      'npc.npc_rowan.spoken': true,
    },
    quests: [{ questId: 'mq_ironbound_silence', stageId: 'gather_threads' }],
    timeOfDay: 'golden_hour',
    mapId: 'alderbrook',
    spawnId: 'from_inn',
  },
};
