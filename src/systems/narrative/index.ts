import type { LocaleCode } from '@/i18n';
import type { AbilityVfxTier, BodyFrame } from '@/types/game';
import { evaluateWhen } from './engine';
import { getAllRegisteredRules, getRulesForSpeaker } from './registry';
import type { FactBlackboard, FactValue, LastDialogueMatch } from './types';

export * from './blackboard';
export * from './engine';
export * from './registry';
export * from './types';

export interface AbilityDebugSnapshot {
  unlocked: string[];
  equipped: Array<string | null>;
  tiers: Record<string, AbilityVfxTier>;
}

export interface NarrativeDebugBridge {
  getFacts: () => FactBlackboard;
  getLastMatch: () => LastDialogueMatch | null;
  setFact: (fact: string, value: FactValue) => void;
  setBodyFrame: (frame: BodyFrame) => void;
  setLocale: (locale: LocaleCode) => void;
  openDialogue: (speakerId: string) => void;
  toggleDebugShopAll?: () => boolean;
  unlockAllGear?: () => number;
  jumpPostVault1?: () => void;
  jumpShadowCellar?: () => void;
  jumpSaltwoodCoast?: () => void;
  unlockTechnique?: (techniqueId: string, autoEquip?: boolean) => boolean;
  lockTechnique?: (techniqueId: string) => boolean;
  toggleTechnique?: (techniqueId: string) => boolean;
  unlockTrack?: (trackId: string) => string[];
  setTechniqueTier?: (techniqueId: string, tier: AbilityVfxTier) => void;
  getAbilities?: () => AbilityDebugSnapshot;
  discoverAllMapNodes?: () => string[];
  resetRoadVignettes?: () => void;
}

export interface OathDebugApi {
  getFacts: () => FactBlackboard;
  getLastMatch: () => LastDialogueMatch | null;
  setFact: (fact: string, value: FactValue) => FactBlackboard;
  setBodyFrame: (frame: BodyFrame) => void;
  setLocale: (locale: LocaleCode) => void;
  openDialogue: (speakerId: string) => void;
  toggleDebugShopAll: () => boolean;
  unlockAllGear: () => number;
  jumpPostVault1: () => void;
  jumpShadowCellar: () => void;
  jumpSaltwoodCoast: () => void;
  unlockTechnique: (techniqueId: string, autoEquip?: boolean) => boolean;
  lockTechnique: (techniqueId: string) => boolean;
  toggleTechnique: (techniqueId: string) => boolean;
  unlockTrack: (trackId: string) => string[];
  setTechniqueTier: (techniqueId: string, tier: AbilityVfxTier) => void;
  getAbilities: () => AbilityDebugSnapshot;
  discoverAllMapNodes: () => string[];
  resetRoadVignettes: () => void;
  inspectSpeaker: (speakerId: string) => Array<{
    id: string;
    priority: number;
    packId?: string;
    once?: boolean;
    seen: boolean;
    matches: boolean;
  }>;
  listAllRules: () => number;
}

/**
 * Installs `window.__OATH_DEBUG__` for painless playtesting of Fact Blackboard state,
 * rule winning IDs, Male/Female agreement, EN/IT switching, full wardrobe preview,
 * discipline techniques, and dev session jumps.
 */
export function installNarrativeDebugHelper(bridge: NarrativeDebugBridge): void {
  if (typeof window === 'undefined') return;
  const api: OathDebugApi = {
    getFacts: () => bridge.getFacts(),
    getLastMatch: () => bridge.getLastMatch(),
    setFact: (fact, value) => {
      bridge.setFact(fact, value);
      return bridge.getFacts();
    },
    setBodyFrame: (frame) => bridge.setBodyFrame(frame),
    setLocale: (locale) => bridge.setLocale(locale),
    openDialogue: (speakerId) => bridge.openDialogue(speakerId),
    toggleDebugShopAll: () => bridge.toggleDebugShopAll?.() ?? false,
    unlockAllGear: () => bridge.unlockAllGear?.() ?? 0,
    jumpPostVault1: () => bridge.jumpPostVault1?.(),
    jumpShadowCellar: () => bridge.jumpShadowCellar?.(),
    jumpSaltwoodCoast: () => bridge.jumpSaltwoodCoast?.(),
    unlockTechnique: (techniqueId, autoEquip = true) =>
      bridge.unlockTechnique?.(techniqueId, autoEquip) ?? false,
    lockTechnique: (techniqueId) => bridge.lockTechnique?.(techniqueId) ?? false,
    toggleTechnique: (techniqueId) => bridge.toggleTechnique?.(techniqueId) ?? false,
    unlockTrack: (trackId) => bridge.unlockTrack?.(trackId) ?? [],
    setTechniqueTier: (techniqueId, tier) => bridge.setTechniqueTier?.(techniqueId, tier),
    getAbilities: () =>
      bridge.getAbilities?.() ?? { unlocked: [], equipped: [null, null, null], tiers: {} },
    discoverAllMapNodes: () => bridge.discoverAllMapNodes?.() ?? [],
    resetRoadVignettes: () => bridge.resetRoadVignettes?.(),
    inspectSpeaker: (speakerId) => {
      const facts = bridge.getFacts();
      return getRulesForSpeaker(speakerId)
        .filter((r) => !r.isFollowupNode)
        .sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id))
        .map((r) => ({
          id: r.id,
          priority: r.priority,
          packId: r.packId,
          once: r.once,
          seen: facts[`seen.${r.id}`] === true,
          matches: evaluateWhen(r.when, facts),
        }));
    },
    listAllRules: () => getAllRegisteredRules().length,
  };

  (window as unknown as Record<string, unknown>).__OATH_DEBUG__ = api;
}
