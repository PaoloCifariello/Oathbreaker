import type { BodyFrame } from '@/types/game';
import { CORE_EN } from './locales/core.en';
import { CORE_IT } from './locales/core.it';
import type { LocaleCode, LocaleDictionary, LocaleSlice, LocalizedEntry, TranslateParams } from './types';

export type { LocaleCode, LocaleDictionary, LocaleSlice, LocalizedEntry, TranslateParams };

const LOCALE_STORAGE_KEY = 'oath_and_vault_locale_v1';

const slices: Record<string, LocaleSlice> = {
  core: {
    en: CORE_EN,
    it: CORE_IT,
  },
};

/**
 * Registry hook for pluggable DLC packs to register their own EN/IT (or future language)
 * string slices without touching core locale files.
 */
export function registerLocaleSlice(packId: string, slice: LocaleSlice): void {
  slices[packId] = slice;
}

export function getSavedLocale(): LocaleCode {
  if (typeof window === 'undefined') return 'en';
  const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
  return stored === 'it' ? 'it' : 'en';
}

export function persistLocale(locale: LocaleCode): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
}

function lookupEntry(key: string, locale: LocaleCode): LocalizedEntry | undefined {
  for (const slice of Object.values(slices)) {
    const dict = slice[locale];
    if (dict && key in dict) {
      return dict[key];
    }
  }
  if (locale !== 'en') {
    for (const slice of Object.values(slices)) {
      const enDict = slice.en;
      if (enDict && key in enDict) {
        return enDict[key];
      }
    }
  }
  return undefined;
}

/**
 * Resolves `{male|female}` inline gender inflections AND `{var}` interpolation.
 */
export function formatLocalizedString(
  raw: LocalizedEntry,
  bodyFrame: BodyFrame,
  params?: TranslateParams,
): string {
  let str = typeof raw === 'string' ? raw : bodyFrame === 'female' ? raw.f : raw.m;

  // Support inline `{maleText|femaleText}` inflection tokens
  str = str.replace(/\{([^{}|]+)\|([^{}|]+)\}/g, (_m, malePart: string, femalePart: string) =>
    bodyFrame === 'female' ? femalePart : malePart,
  );

  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (k === 'bodyFrame' || k === 'locale' || v === undefined) continue;
      str = str.replaceAll(`{${k}}`, String(v));
    }
  }

  return str;
}

/**
 * Core translation lookup with safe EN fallback + gender agreement + variable interpolation.
 */
export function translate(
  key: string,
  locale: LocaleCode,
  bodyFrame: BodyFrame,
  params?: TranslateParams,
  fallback?: string,
): string {
  const entry = lookupEntry(key, locale);
  if (entry === undefined) {
    return fallback ? formatLocalizedString(fallback, bodyFrame, params) : key;
  }
  return formatLocalizedString(entry, bodyFrame, params);
}

/**
 * Singular/plural helper: looks up `${baseKey}.one` when count === 1 else `${baseKey}.other`.
 */
export function translatePlural(
  baseKey: string,
  count: number,
  locale: LocaleCode,
  bodyFrame: BodyFrame,
  params?: TranslateParams,
): string {
  const key = count === 1 ? `${baseKey}.one` : `${baseKey}.other`;
  return translate(key, locale, bodyFrame, { ...params, count });
}

/**
 * Resolves dialogue node text via optional i18n key (`dlg.<npc>.<node>`) with safe fallback to raw script text.
 */
export function resolveDialogueText(
  scriptId: string,
  nodeId: string,
  fallbackText: string,
  locale: LocaleCode,
  bodyFrame: BodyFrame,
  params?: TranslateParams,
): string {
  const shortScript = scriptId.replace(/^dlg_/, '');
  const key = `dlg.${shortScript}.${nodeId}`;
  const entry = lookupEntry(key, locale);
  if (entry !== undefined) {
    return formatLocalizedString(entry, bodyFrame, params);
  }
  return formatLocalizedString(fallbackText, bodyFrame, params);
}
