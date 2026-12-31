import type { AbilityVfxTier, WeaponAnimStyle } from '@/types/game';

export type DisciplineTrackId =
  | 'shadow_shinobi'
  | 'arcane_rune'
  | 'warrior_hunter'
  | 'ranger_bow'
  | (string & {});

export type TechniqueKind = 'active' | 'passive_form';

export type StealthVisibilityState = 'standing' | 'shadow' | 'lit' | 'spotted';

export interface TechniqueTierNote {
  tier: AbilityVfxTier;
  /** Short 1-line i18n key describing the tangible tier upgrade */
  summaryKey: string;
}

export interface TechniqueDef {
  id: string;
  trackId: DisciplineTrackId;
  /** 'passive_form' is always active once unlocked; 'active' equips into slots 1..3 */
  kind: TechniqueKind;
  nameKey: string;
  shortDescKey: string;
  /** Crisp pixel icon identifier rendered by TechniquePixelIcon */
  iconId: string;
  /** Fact Blackboard key indicating the story/mentor beat that unlocks this move */
  unlockFact: string;
  /** Cooldown in milliseconds (0 for passive forms) */
  cooldownMs: number;
  /** Optional weapon animation styles that gain crisp bonus feel/synergy (never hard-locked) */
  synergyAnimStyles?: WeaponAnimStyle[];
  /** If true, activating this move from crouch does not break stealth */
  allowInStealth?: boolean;
  tierNotes: [TechniqueTierNote, TechniqueTierNote, TechniqueTierNote];
}

export interface DisciplineTrackDef {
  id: DisciplineTrackId;
  packId: string;
  mentorNpcId: string;
  nameKey: string;
  taglineKey: string;
  /** Stepped pixel badge accent hex (e.g. '#8e5ce6' for Shadow) */
  accentHex: string;
  /** Strictly 3-4 tangible moves/forms per track; zero '+2% stat' filler */
  techniques: TechniqueDef[];
}

export const MAX_EQUIPPED_TECHNIQUES = 3;
export type EquippedTechniqueSlots = [string | null, string | null, string | null];
