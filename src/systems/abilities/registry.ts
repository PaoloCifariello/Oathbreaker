import type { DisciplineTrackDef, EquippedTechniqueSlots, TechniqueDef } from './types';

const trackMap = new Map<string, DisciplineTrackDef>();
const techniqueMap = new Map<string, TechniqueDef>();
const duplicateTechniqueIds: string[] = [];

/**
 * Registers a pluggable discipline track (Shadow/Shinobi, Arcane, Warrior, Ranger, etc.)
 * from a scenario/DLC pack without modifying core engine code.
 */
export function registerDisciplineTrack(packId: string, track: DisciplineTrackDef): void {
  const stamped: DisciplineTrackDef = { ...track, packId };
  trackMap.set(track.id, stamped);

  for (const tech of stamped.techniques) {
    if (techniqueMap.has(tech.id)) {
      duplicateTechniqueIds.push(tech.id);
    }
    techniqueMap.set(tech.id, tech);
  }
}

export function getDisciplineTracks(): DisciplineTrackDef[] {
  return Array.from(trackMap.values());
}

export function getDisciplineTrackById(trackId: string): DisciplineTrackDef | undefined {
  return trackMap.get(trackId);
}

export function getTechniqueById(techniqueId: string): TechniqueDef | undefined {
  return techniqueMap.get(techniqueId);
}

export function getAllTechniques(): TechniqueDef[] {
  return Array.from(techniqueMap.values());
}

export function getDuplicateTechniqueIds(): string[] {
  return [...duplicateTechniqueIds];
}

/**
 * Save-safe normalizer for the 3-slot active technique bar.
 * Preserves slot ordering while filtering out unowned or passive-form entries.
 * Note: Unknown IDs (e.g. from a temporarily disabled pack) are dropped from active slots
 * while remaining safely preserved in `unlockedTechniques`.
 */
export function normalizeEquippedTechniques(
  raw: unknown,
  unlockedIds: readonly string[],
): EquippedTechniqueSlots {
  const unlockedSet = new Set(unlockedIds);
  const out: EquippedTechniqueSlots = [null, null, null];
  if (!Array.isArray(raw)) return out;

  const seen = new Set<string>();
  for (let i = 0; i < 3; i++) {
    const id = raw[i];
    if (typeof id !== 'string' || !unlockedSet.has(id) || seen.has(id)) continue;
    const def = techniqueMap.get(id);
    // Allow preserving an unlocked ID if its track isn't loaded yet, unless known to be passive_form
    if (def && def.kind !== 'active') continue;
    out[i] = id;
    seen.add(id);
  }
  return out;
}
