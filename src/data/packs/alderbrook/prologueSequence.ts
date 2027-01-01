import type { SceneSequenceDef } from '@/systems/sceneDirector';

/**
 * Pure declarative Alderbrook Prologue sequence (Pass 2A — Beat 1: Dusk Arrival -> Copper Kettle Check-In).
 * Beats 2 (Midnight Pursuit) & 3 (Dawn Aftermath) will extend this sequence in Passes 2B and 2C.
 */
export const ALDERBROOK_PROLOGUE_SEQUENCE: SceneSequenceDef = {
  id: 'seq_alderbrook_prologue',
  packId: 'alderbrook',
  canSkip: true,
  steps: [
    { type: 'lockInput' },
    { type: 'setFact', fact: 'prologue.stage', value: 'dusk_arrival' },
    { type: 'setTimePhase', timeOfDay: 'dusk' },
    { type: 'fade', direction: 'out', durationMs: 40 },
    { type: 'panCamera', target: { tileX: 21, tileY: 6 }, durationMs: 0, snap: true },
    { type: 'fade', direction: 'in', durationMs: 450 },
    { type: 'panCamera', target: 'player', durationMs: 1650 },
    { type: 'caption', textKey: 'prologue.caption.dusk' },
    { type: 'unlockInput' },
    {
      type: 'awaitTrigger',
      onMapId: 'alderbrook_inn_int',
      objectiveKey: 'prologue.obj.dusk',
    },
    { type: 'lockInput' },
    {
      type: 'say',
      speakerId: 'npc_mirella',
      textKey: 'prologue.mirella.checkin_1',
      choices: [
        { labelKey: 'prologue.choice.checkin_pay' },
        { labelKey: 'prologue.choice.checkin_dry' },
      ],
    },
    { type: 'setFact', fact: 'npc.npc_mirella.met', value: true },
    { type: 'setFact', fact: 'npc.npc_mirella.spoken', value: true },
    {
      type: 'say',
      speakerId: 'npc_mirella',
      textKey: 'prologue.mirella.checkin_2',
    },
    { type: 'fade', direction: 'out', durationMs: 420 },
    { type: 'setFact', fact: 'prologue.stage', value: 'complete' },
    { type: 'setTimePhase', timeOfDay: 'golden_hour' },
    { type: 'transitionMap', mapId: 'alderbrook', spawnId: 'from_inn', fadeMs: 0 },
    { type: 'fade', direction: 'in', durationMs: 420 },
    { type: 'unlockInput' },
  ],
  skipResolution: {
    facts: {
      'prologue.stage': 'complete',
      'npc.npc_mirella.met': true,
      'npc.npc_mirella.spoken': true,
    },
    timeOfDay: 'golden_hour',
    mapId: 'alderbrook',
    spawnId: 'from_inn',
  },
};
