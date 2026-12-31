import type { MapDefinition } from '@/types/game';
import { ALDERBROOK_MAP } from './alderbrook';
import { ALDERBROOK_HILLS_MAP } from './alderbrookHills';
import { ALDERBROOK_INTERIORS } from './alderbrookInteriors';

export const ALDERBROOK_MAPS: MapDefinition[] = [
  ALDERBROOK_MAP,
  ALDERBROOK_HILLS_MAP,
  ...ALDERBROOK_INTERIORS,
];
