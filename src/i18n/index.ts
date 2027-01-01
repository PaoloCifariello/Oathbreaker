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

const warnedMissingKeys = new Set<string>();

function isDevRuntime(): boolean {
  try {
    return Boolean((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV);
  } catch {
    return false;
  }
}

function warnMissingKey(key: string, locale: LocaleCode, fellBackToEn: boolean): void {
  if (!isDevRuntime()) return;
  const tag = `${locale}:${key}`;
  if (warnedMissingKeys.has(tag)) return;
  warnedMissingKeys.add(tag);
  if (fellBackToEn) {
    console.warn(`[i18n] Missing "${locale}" translation for key "${key}" — falling back to EN.`);
  } else {
    console.warn(`[i18n] Missing translation key "${key}" in both "${locale}" and "en".`);
  }
}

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

/**
 * Strict lookup for a specific locale without EN fallback (used by build-time validator).
 */
export function hasTranslationKey(key: string, locale: LocaleCode): boolean {
  for (const slice of Object.values(slices)) {
    const dict = slice[locale];
    if (dict && key in dict) return true;
  }
  return false;
}

/**
 * Returns every registered key across all slices for a given locale (used by validator).
 */
export function getAllLocaleKeys(locale: LocaleCode): Set<string> {
  const keys = new Set<string>();
  for (const slice of Object.values(slices)) {
    const dict = slice[locale];
    if (!dict) continue;
    for (const k of Object.keys(dict)) keys.add(k);
  }
  return keys;
}

/**
 * Returns every registered [key, entry] pair across all slices for a given locale (used by validator).
 */
export function getAllLocaleEntries(locale: LocaleCode): Array<[string, LocalizedEntry]> {
  const out: Array<[string, LocalizedEntry]> = [];
  for (const slice of Object.values(slices)) {
    const dict = slice[locale];
    if (!dict) continue;
    for (const pair of Object.entries(dict)) out.push(pair);
  }
  return out;
}

function lookupEntry(
  key: string,
  locale: LocaleCode,
): { entry: LocalizedEntry; fellBackToEn: boolean } | undefined {
  for (const slice of Object.values(slices)) {
    const dict = slice[locale];
    if (dict && key in dict) {
      return { entry: dict[key]!, fellBackToEn: false };
    }
  }
  if (locale !== 'en') {
    for (const slice of Object.values(slices)) {
      const enDict = slice.en;
      if (enDict && key in enDict) {
        return { entry: enDict[key]!, fellBackToEn: true };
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
 * Core translation lookup with safe EN fallback, dev warning on misses,
 * gender agreement, and variable interpolation.
 */
export function translate(
  key: string,
  locale: LocaleCode,
  bodyFrame: BodyFrame,
  params?: TranslateParams,
  fallback?: string,
): string {
  const found = lookupEntry(key, locale);
  if (!found) {
    warnMissingKey(key, locale, false);
    if (fallback !== undefined) {
      return fallback ? formatLocalizedString(fallback, bodyFrame, params) : '';
    }
    return key;
  }
  if (found.fellBackToEn) {
    warnMissingKey(key, locale, true);
  }
  return formatLocalizedString(found.entry, bodyFrame, params);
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
