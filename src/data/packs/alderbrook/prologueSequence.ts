import type { SceneSequenceDef } from '@/systems/sceneDirector';

/**
 * Pure declarative Alderbrook Prologue sequence (Pass 2A.5 — Beat 1: Dusk Arrival -> Living Copper Kettle -> Paid Bed Sleep).
 * Beats 2 (Midnight Pursuit) & 3 (Dawn Aftermath) will extend this sequence in Passes 2B and 2C.
 */
export const ALDERBROOK_PROLOGUE_SEQUENCE: SceneSequenceDef = {
  id: 'seq_alderbrook_prologue',
  packId: 'alderbrook',
  canSkip: true,
  steps: [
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
    { type: 'lockInput' },
    { type: 'fade', direction: 'out', durationMs: 460 },
    { type: 'setFact', fact: 'prologue.stage', value: 'complete' },
    { type: 'setTimePhase', timeOfDay: 'golden_hour' },
    { type: 'transitionMap', mapId: 'alderbrook_inn_int', spawnId: 'amber_bed', fadeMs: 0 },
    { type: 'fade', direction: 'in', durationMs: 460 },
    { type: 'unlockInput' },
  ],
  skipResolution: {
    facts: {
      'prologue.stage': 'complete',
      'prologue.slept_dusk': true,
      'flag.inn_room_paid': false,
      'npc.npc_mirella.met': true,
      'npc.npc_mirella.spoken': true,
    },
    timeOfDay: 'golden_hour',
    mapId: 'alderbrook',
    spawnId: 'from_inn',
  },
};
