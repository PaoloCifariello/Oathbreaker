import type { DialogueRule } from '@/systems/narrative';
import { BRAM_DIALOGUE_RULES } from './bram';
import { CORIN_DIALOGUE_RULES } from './corin';
import { MAREN_DIALOGUE_RULES } from './maren';
import { MIRELLA_DIALOGUE_RULES } from './mirella';
import { ROWAN_DIALOGUE_RULES } from './rowan';
import { SERA_DIALOGUE_RULES } from './sera';
import { TOWN_DIALOGUE_RULES } from './town';

export const ALDERBROOK_DIALOGUE_RULES: DialogueRule[] = [
  ...ROWAN_DIALOGUE_RULES,
  ...SERA_DIALOGUE_RULES,
  ...MAREN_DIALOGUE_RULES,
  ...BRAM_DIALOGUE_RULES,
  ...MIRELLA_DIALOGUE_RULES,
  ...CORIN_DIALOGUE_RULES,
  ...TOWN_DIALOGUE_RULES,
];
