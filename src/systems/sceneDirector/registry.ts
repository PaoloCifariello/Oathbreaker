import type { SceneSequenceDef } from './types';

const sequencesById = new Map<string, SceneSequenceDef>();
const duplicateSequenceIds: string[] = [];

/**
 * Registers a declarative SceneDirector sequence from a scenario pack's `index.ts`.
 */
export function registerSceneSequence(def: SceneSequenceDef): void {
  if (sequencesById.has(def.id)) {
    duplicateSequenceIds.push(def.id);
  }
  sequencesById.set(def.id, def);
}

export function getSceneSequence(id: string): SceneSequenceDef | undefined {
  return sequencesById.get(id);
}

export function getAllSceneSequences(): SceneSequenceDef[] {
  return Array.from(sequencesById.values());
}

export function getDuplicateSceneSequenceIds(): string[] {
  return [...duplicateSequenceIds];
}
