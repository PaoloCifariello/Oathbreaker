import type { BodyFrame } from '@/types/game';

export type LocaleCode = 'en' | 'it';

/** A localized string can be plain text or a male/female pair for grammatical agreement (e.g. Italian). */
export type LocalizedEntry = string | { m: string; f: string };

export type LocaleDictionary = Record<string, LocalizedEntry>;

export type LocaleSlice = Partial<Record<LocaleCode, LocaleDictionary>>;

export interface TranslateParams {
  bodyFrame?: BodyFrame;
  locale?: LocaleCode;
  [key: string]: string | number | undefined;
}
