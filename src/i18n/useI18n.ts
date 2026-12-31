import { useCallback } from 'react';
import { useGameStore } from '@/store/gameStore';
import {
  resolveDialogueText,
  translate,
  translatePlural,
  type LocaleCode,
  type TranslateParams,
} from './index';

export function useI18n() {
  const locale = useGameStore((s) => s.locale);
  const bodyFrame = useGameStore((s) => s.bodyFrame);
  const setLocale = useGameStore((s) => s.setLocale);

  const t = useCallback(
    (key: string, params?: TranslateParams, fallback?: string) =>
      translate(key, params?.locale ?? locale, params?.bodyFrame ?? bodyFrame, params, fallback),
    [locale, bodyFrame],
  );

  const tp = useCallback(
    (baseKey: string, count: number, params?: TranslateParams) =>
      translatePlural(baseKey, count, params?.locale ?? locale, params?.bodyFrame ?? bodyFrame, params),
    [locale, bodyFrame],
  );

  const tDialogue = useCallback(
    (scriptId: string, nodeId: string, fallbackText: string, params?: TranslateParams) =>
      resolveDialogueText(scriptId, nodeId, fallbackText, locale, bodyFrame, params),
    [locale, bodyFrame],
  );

  return {
    locale,
    bodyFrame,
    setLocale: setLocale as (loc: LocaleCode) => void,
    t,
    tp,
    tDialogue,
  };
}
