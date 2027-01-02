import { useEffect, useRef, useState } from 'react';
import { ITEM_REGISTRY, MAP_REGISTRY, QUEST_REGISTRY } from '@/data/registries';
import { gameEvents } from '@/game/events';
import { audioSystem } from '@/game/systems/AudioSystem';
import { useI18n } from '@/i18n/useI18n';
import { useGameStore } from '@/store/gameStore';
import { getTechniqueById } from '@/systems/abilities';
import type { RuneElement } from '@/types/game';
import { StealthEyePixelIcon, TechniquePixelIcon } from './PixelIcons';

const RUNE_GLYPHS: Record<Exclude<RuneElement, 'none'>, string> = {
  fire: '🔥',
  frost: '❄',
  shadow: '✦',
};

export function HudOverlay() {
  const { t, locale, setLocale } = useI18n();
  const playerName = useGameStore((s) => s.playerName);
  const gold = useGameStore((s) => s.gold);
  const hp = useGameStore((s) => s.hp);
  const maxHp = useGameStore((s) => s.maxHp);
  const currentMapId = useGameStore((s) => s.currentMapId);
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const quests = useGameStore((s) => s.quests);
  const trackedQuestId = useGameStore((s) => s.trackedQuestId);
  const nearbyPrompt = useGameStore((s) => s.nearbyPrompt);
  const examineNotice = useGameStore((s) => s.examineNotice);
  const activeDialogue = useGameStore((s) => s.activeDialogue);
  const activeScene = useGameStore((s) => s.activeScene);
  const bossHud = useGameStore((s) => s.bossHud);
  const unlockedRunes = useGameStore((s) => s.unlockedRunes);
  const activeRune = useGameStore((s) => s.activeRune);
  const abilityVfxTier = useGameStore((s) => s.abilityVfxTier);
  const unlockedTechniques = useGameStore((s) => s.unlockedTechniques);
  const equippedTechniques = useGameStore((s) => s.equippedTechniques);
  const isCrouching = useGameStore((s) => s.isCrouching);
  const stealthVisibility = useGameStore((s) => s.stealthVisibility);
  const techniqueCooldowns = useGameStore((s) => s.techniqueCooldowns);
  const runeCooldownMs = useGameStore((s) => s.runeCooldownMs);
  const runeCooldownMaxMs = useGameStore((s) => s.runeCooldownMaxMs);
  const setCrouching = useGameStore((s) => s.setCrouching);
  const inventory = useGameStore((s) => s.inventory);
  const audioMuted = useGameStore((s) => s.audioMuted);
  const audioSettings = useGameStore((s) => s.audioSettings);
  const toasts = useGameStore((s) => s.toasts);
  const toggleModal = useGameStore((s) => s.toggleModal);
  const cycleTimeOfDay = useGameStore((s) => s.cycleTimeOfDay);
  const cycleActiveRune = useGameStore((s) => s.cycleActiveRune);
  const setAbilityVfxTier = useGameStore((s) => s.setAbilityVfxTier);
  const quickHeal = useGameStore((s) => s.quickHeal);
  const toggleAudioMute = useGameStore((s) => s.toggleAudioMute);
  const setAudioSettings = useGameStore((s) => s.setAudioSettings);
  const closeExamine = useGameStore((s) => s.closeExamine);
  const saveToLocal = useGameStore((s) => s.saveToLocal);
  const startDevPlayPrologue = useGameStore((s) => s.startDevPlayPrologue);
  const startDevJumpMidnight = useGameStore((s) => s.startDevJumpMidnight);
  const startDevJumpDawn = useGameStore((s) => s.startDevJumpDawn);
  const startDevPostVault1 = useGameStore((s) => s.startDevPostVault1);
  const startDevShadowCellar = useGameStore((s) => s.startDevShadowCellar);
  const startDevSaltwoodCoast = useGameStore((s) => s.startDevSaltwoodCoast);

  const [trackerTucked, setTrackerTucked] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [devMenuOpen, setDevMenuOpen] = useState(false);
  const [showRuneRoleCue, setShowRuneRoleCue] = useState(false);
  const prevRuneRef = useRef<RuneElement>(activeRune);
  const devMenuRef = useRef<HTMLDivElement | null>(null);
  const isDev = Boolean((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV);

  useEffect(() => {
    if (!devMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (devMenuRef.current && !devMenuRef.current.contains(e.target as Node)) {
        setDevMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        setDevMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown, { capture: true });
    };
  }, [devMenuOpen]);

  useEffect(() => {
    if (prevRuneRef.current !== activeRune && activeRune !== 'none') {
      prevRuneRef.current = activeRune;
      setShowRuneRoleCue(true);
      const timer = window.setTimeout(() => setShowRuneRoleCue(false), 2400);
      return () => window.clearTimeout(timer);
    }
    prevRuneRef.current = activeRune;
  }, [activeRune]);

  const hasShadowCrouch = unlockedTechniques.includes('tech_shadow_crouch');
  const slottedActiveTechniques = equippedTechniques
    .map((id, idx) => ({ id, slotIndex: idx as 0 | 1 | 2, def: id ? getTechniqueById(id) : undefined }))
    .filter((entry): entry is { id: string; slotIndex: 0 | 1 | 2; def: ReturnType<typeof getTechniqueById> } =>
      Boolean(entry.id && unlockedTechniques.includes(entry.id)),
    );
  const hasAnyTechniquePip = hasShadowCrouch || slottedActiveTechniques.length > 0;

  const mapDef = MAP_REGISTRY[currentMapId];
  const mapName = t(`map.${currentMapId}.name`, undefined, mapDef?.name ?? 'Alderbrook');
  const isSafeZone = Boolean(mapDef?.isSafeZone);
  const ambientLabel = mapDef?.isInterior
    ? timeOfDay === 'night'
      ? t('time.night')
      : t('time.interior')
    : mapDef?.lightingPreset === 'coastal_day'
      ? timeOfDay === 'night'
        ? t('time.coastal_night')
        : timeOfDay === 'dusk'
          ? t('time.coastal_dusk')
          : t('time.coastal_day')
      : mapDef?.lightingPreset === 'coastal_night'
        ? t('time.coastal_night')
        : mapDef?.lightingPreset === 'cellar_undercroft'
          ? t('time.cellar_undercroft')
          : mapDef?.lightingPreset === 'night'
            ? t('time.night')
            : mapDef?.lightingPreset === 'dusk'
              ? t('time.vault')
              : t(`time.${timeOfDay}`);
  const keepCanvasFocus = (e: React.MouseEvent<HTMLButtonElement>) => e.preventDefault();

  const trackedState = trackedQuestId ? quests[trackedQuestId] : undefined;
  const trackedDef = trackedQuestId ? QUEST_REGISTRY[trackedQuestId] : undefined;
  const activeStage =
    trackedState && !trackedState.completed
      ? trackedDef?.stages.find((st) => st.id === trackedState.currentStageId)
      : undefined;
  const sceneLocked = Boolean(activeScene?.inputLocked);
  const sceneObjectiveKey = activeScene?.objectiveKey ?? null;
  const hpPct = Math.max(0, Math.min(100, (hp / maxHp) * 100));

  useEffect(() => {
    if (!examineNotice || activeDialogue || sceneLocked) return;
    const choices = examineNotice.choices;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat) return;
      const el = document.activeElement as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) {
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        audioSystem.playUiBlip();
        closeExamine();
        return;
      }
      if (choices?.length) {
        const num = Number(e.key);
        if (num >= 1 && num <= choices.length) {
          e.preventDefault();
          e.stopImmediatePropagation();
          audioSystem.playUiBlip();
          choices[num - 1]?.onSelect();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', onKeyDown, { capture: true });
  }, [examineNotice, activeDialogue, sceneLocked, closeExamine]);

  const healCount = inventory.reduce((sum, inst) => {
    return ITEM_REGISTRY[inst.itemId]?.slot === 'consumable' ? sum + inst.qty : sum;
  }, 0);

  const objectiveText = sceneObjectiveKey
    ? t(sceneObjectiveKey)
    : activeStage
      ? t(`quest.${trackedDef?.id}.stage.${activeStage.id}`, undefined, activeStage.text)
      : '';

  const bannerToasts = toasts.filter((toast) => Boolean(toast.banner));
  const cornerToasts = toasts.filter((toast) => !toast.banner);

  return (
    <>
      <div className="hud-layer">
      {/* Top-Left Compact Pixel-Beveled Location, Health & Tuckable 1-Line Objective */}
      <div className={`hud-top-left ${bossHud ? 'hud-top-left--boss' : ''}`}>
        <div className="location-plaque">
          <div className="location-row">
            <span className="location-name">{mapName}</span>
            <span className="gold-text">{gold}g</span>
          </div>
          <div className="hp-bar-wrap">
            <div className="hp-bar-fill" style={{ width: `${hpPct}%` }} />
            <span className="hp-bar-text">
              {playerName} • {hp}/{maxHp}
            </span>
          </div>
          <div className="location-meta">{ambientLabel}</div>
        </div>

        {(sceneObjectiveKey || activeStage) && !sceneLocked && (
          <div className={`objective-bar ${trackerTucked && !sceneObjectiveKey ? 'tucked' : ''}`}>
            {!sceneObjectiveKey && (
              <button
                type="button"
                className="obj-tuck-btn"
                title={trackerTucked ? t('hud.showObj') : t('hud.hideObj')}
                onMouseDown={keepCanvasFocus}
                onClick={() => setTrackerTucked((v) => !v)}
              >
                {trackerTucked ? '▸' : '▾'}
              </button>
            )}
            {(sceneObjectiveKey || !trackerTucked) && (
              <button
                type="button"
                className="obj-text-btn"
                title={objectiveText}
                onMouseDown={keepCanvasFocus}
                onClick={() => toggleModal('journal')}
              >
                <span className="obj-diamond">◆</span>
                <span className="obj-line">{objectiveText}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Top-Center Boss Health Bar (only during guardian boss encounter) */}
      {bossHud && (
        <div className="boss-hud-plaque">
          <div className="boss-hud-header">
            <span className="boss-hud-name">{bossHud.name}</span>
            <span className="boss-hud-title">{bossHud.title}</span>
          </div>
          <div className="boss-hp-track">
            <div
              className="boss-hp-fill"
              style={{ width: `${Math.max(0, (bossHud.hp / bossHud.maxHp) * 100)}%` }}
            />
            <span className="boss-hp-label">
              {bossHud.hp} / {bossHud.maxHp}
            </span>
          </div>
        </div>
      )}

      {/* Top-Right Viewport-Safe Action Bar + Compact Settings/Save Popover */}
      {!sceneLocked && (
      <div className="hud-top-right">
        <button
          type="button"
          className="hud-btn"
          onMouseEnter={() => audioSystem.playUiHover()}
          onMouseDown={keepCanvasFocus}
          onClick={() => {
            audioSystem.playUiBlip();
            toggleModal('inventory');
          }}
        >
          {t('hud.gear')}
        </button>
        <button
          type="button"
          className="hud-btn"
          onMouseEnter={() => audioSystem.playUiHover()}
          onMouseDown={keepCanvasFocus}
          onClick={() => {
            audioSystem.playUiBlip();
            toggleModal('journal');
          }}
        >
          {t('hud.quests')}
        </button>
        <button
          type="button"
          className="hud-btn"
          title={ambientLabel}
          onMouseEnter={() => audioSystem.playUiHover()}
          onMouseDown={keepCanvasFocus}
          onClick={() => {
            audioSystem.playUiBlip();
            cycleTimeOfDay();
          }}
        >
          [T] {timeOfDay === 'dusk' || timeOfDay === 'night' ? '☾' : '☀'} {t('hud.time')}
        </button>
        <div className="hud-popover-anchor">
          <button
            type="button"
            className={`hud-btn ${settingsOpen ? 'active' : ''}`}
            title={t('common.settings')}
            onMouseEnter={() => audioSystem.playUiHover()}
            onMouseDown={keepCanvasFocus}
            onClick={() => {
              audioSystem.playUiBlip();
              setDevMenuOpen(false);
              setSettingsOpen((v) => !v);
            }}
          >
            ⚙ {t('hud.save')}
          </button>
          {settingsOpen && (
            <div className="hud-settings-popover">
              <button
                type="button"
                className="popover-save-btn"
                onMouseEnter={() => audioSystem.playUiHover()}
                onMouseDown={keepCanvasFocus}
                onClick={() => {
                  audioSystem.playUiBlip();
                  saveToLocal();
                  setSettingsOpen(false);
                }}
              >
                ✦ {t('common.save')}
              </button>
              <div className="popover-row">
                <span className="popover-label">{t('common.language')}</span>
                <div className="lang-toggle-group">
                  <button
                    type="button"
                    className={`lang-btn ${locale === 'en' ? 'active' : ''}`}
                    onMouseDown={keepCanvasFocus}
                    onClick={() => {
                      audioSystem.playUiBlip();
                      setLocale('en');
                    }}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    className={`lang-btn ${locale === 'it' ? 'active' : ''}`}
                    onMouseDown={keepCanvasFocus}
                    onClick={() => {
                      audioSystem.playUiBlip();
                      setLocale('it');
                    }}
                  >
                    IT
                  </button>
                </div>
              </div>
              <div className="popover-row">
                <span className="popover-label">
                  {t('common.audio')} <span className="popover-hotkey">{t('audio.muteHint')}</span>
                </span>
                <button
                  type="button"
                  className={`lang-btn ${!audioMuted ? 'active' : ''}`}
                  onMouseDown={keepCanvasFocus}
                  onClick={() => toggleAudioMute(false)}
                >
                  {audioMuted ? `🔇 ${t('common.muted')}` : `🔊 ${t('common.on')}`}
                </button>
              </div>
              <div className={`popover-slider-group ${audioMuted ? 'is-muted' : ''}`}>
                <label className="popover-slider-row">
                  <span className="popover-slider-label">{t('audio.master')}</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    className="audio-range-slider"
                    value={Math.round(audioSettings.master * 100)}
                    onChange={(e) => setAudioSettings({ master: Number(e.target.value) / 100 })}
                    onPointerUp={(e) => {
                      audioSystem.playUiBlip();
                      e.currentTarget.blur();
                    }}
                  />
                  <span className="popover-slider-pct">{Math.round(audioSettings.master * 100)}%</span>
                </label>
                <label className="popover-slider-row">
                  <span className="popover-slider-label">{t('audio.music')}</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    className="audio-range-slider"
                    value={Math.round(audioSettings.music * 100)}
                    onChange={(e) => setAudioSettings({ music: Number(e.target.value) / 100 })}
                    onPointerUp={(e) => e.currentTarget.blur()}
                  />
                  <span className="popover-slider-pct">{Math.round(audioSettings.music * 100)}%</span>
                </label>
                <label className="popover-slider-row">
                  <span className="popover-slider-label">{t('audio.sfx')}</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    className="audio-range-slider"
                    value={Math.round(audioSettings.sfx * 100)}
                    onChange={(e) => setAudioSettings({ sfx: Number(e.target.value) / 100 })}
                    onPointerUp={(e) => {
                      audioSystem.playUiBlip();
                      e.currentTarget.blur();
                    }}
                  />
                  <span className="popover-slider-pct">{Math.round(audioSettings.sfx * 100)}%</span>
                </label>
                <label className="popover-slider-row">
                  <span className="popover-slider-label">{t('audio.ambience')}</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    className="audio-range-slider"
                    value={Math.round(audioSettings.ambience * 100)}
                    onChange={(e) => setAudioSettings({ ambience: Number(e.target.value) / 100 })}
                    onPointerUp={(e) => e.currentTarget.blur()}
                  />
                  <span className="popover-slider-pct">
                    {Math.round(audioSettings.ambience * 100)}%
                  </span>
                </label>
              </div>
            </div>
          )}
        </div>
        {isDev && (
          <div className="dev-popover-anchor" ref={devMenuRef}>
            <button
              type="button"
              className={`hud-btn btn-dev-toggle ${devMenuOpen ? 'active' : ''}`}
              aria-expanded={devMenuOpen}
              aria-haspopup="menu"
              onMouseEnter={() => audioSystem.playUiHover()}
              onMouseDown={keepCanvasFocus}
              onClick={() => {
                audioSystem.playUiBlip();
                setSettingsOpen(false);
                setDevMenuOpen((v) => !v);
              }}
            >
              DEV ▾
            </button>
            {devMenuOpen && (
              <div className="dev-popover-menu" role="menu">
                <div className="popover-row">
                  <span className="popover-label">{t('combat.vfxTier')}</span>
                  <div className="lang-toggle-group">
                    {([1, 2, 3] as const).map((tier) => (
                      <button
                        key={tier}
                        type="button"
                        className={`lang-btn ${abilityVfxTier === tier ? 'active' : ''}`}
                        onMouseDown={keepCanvasFocus}
                        onClick={() => {
                          audioSystem.playUiBlip();
                          setAbilityVfxTier(tier);
                        }}
                      >
                        T{tier}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  role="menuitem"
                  className="dev-popover-item"
                  onMouseEnter={() => audioSystem.playUiHover()}
                  onMouseDown={keepCanvasFocus}
                  onClick={() => {
                    audioSystem.playUiBlip();
                    setDevMenuOpen(false);
                    startDevPlayPrologue();
                  }}
                >
                  ☾ {t('creator.devPlayPrologue')}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="dev-popover-item"
                  onMouseEnter={() => audioSystem.playUiHover()}
                  onMouseDown={keepCanvasFocus}
                  onClick={() => {
                    audioSystem.playUiBlip();
                    setDevMenuOpen(false);
                    startDevJumpMidnight();
                  }}
                >
                  ✦ {t('creator.devJumpMidnight')}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="dev-popover-item"
                  onMouseEnter={() => audioSystem.playUiHover()}
                  onMouseDown={keepCanvasFocus}
                  onClick={() => {
                    audioSystem.playUiBlip();
                    setDevMenuOpen(false);
                    startDevJumpDawn();
                  }}
                >
                  ☀ {t('creator.devJumpDawn')}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="dev-popover-item"
                  onMouseEnter={() => audioSystem.playUiHover()}
                  onMouseDown={keepCanvasFocus}
                  onClick={() => {
                    audioSystem.playUiBlip();
                    setDevMenuOpen(false);
                    startDevPostVault1();
                  }}
                >
                  ⚡ {t('creator.devPostVault1')}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="dev-popover-item"
                  onMouseEnter={() => audioSystem.playUiHover()}
                  onMouseDown={keepCanvasFocus}
                  onClick={() => {
                    audioSystem.playUiBlip();
                    setDevMenuOpen(false);
                    startDevShadowCellar();
                  }}
                >
                  🌙 {t('creator.devShadowCellar')}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="dev-popover-item"
                  onMouseEnter={() => audioSystem.playUiHover()}
                  onMouseDown={keepCanvasFocus}
                  onClick={() => {
                    audioSystem.playUiBlip();
                    setDevMenuOpen(false);
                    startDevSaltwoodCoast();
                  }}
                >
                  ☀ {t('creator.devSaltwoodCoast')}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      )}

      {/* Hardened Corner Toasts (gold, items, dice, affinity, minor feedback) */}
      {cornerToasts.length > 0 && (
        <div className="toast-stack">
          {cornerToasts.map((toast) => (
            <div key={toast.id} className={`toast-item toast-${toast.tone}`}>
              {toast.text}
            </div>
          ))}
        </div>
      )}

      {/* Atmospheric Examine / World Narration Bar (or Styled Choice Prompt) */}
      {examineNotice && !activeDialogue && !sceneLocked && (
        <div
          className="examine-bar"
          onClick={() => {
            if (!examineNotice.choices?.length) closeExamine();
          }}
        >
          <div className="examine-title">{examineNotice.title}</div>
          {examineNotice.text && <p className="examine-text">{examineNotice.text}</p>}
          {examineNotice.choices?.length ? (
            <div className="dialogue-choices" style={{ marginTop: 10 }}>
              {examineNotice.choices.map((choice, idx) => (
                <button
                  key={`${examineNotice.title}_${idx}`}
                  type="button"
                  className="dialogue-choice-btn"
                  onMouseEnter={() => audioSystem.playUiHover()}
                  onMouseDown={keepCanvasFocus}
                  onClick={(e) => {
                    e.stopPropagation();
                    audioSystem.playUiBlip();
                    choice.onSelect();
                  }}
                >
                  <span className="choice-num">{idx + 1}</span>
                  <span className="choice-text">{choice.label}</span>
                  {choice.tag && (
                    <span className={`choice-tag tag-${choice.tag}`}>
                      {t(`dlg.tag.${choice.tag}`)}
                    </span>
                  )}
                </button>
              ))}
            </div>
          ) : (
            <div className="examine-hint">{t('hud.examineHint')}</div>
          )}
        </div>
      )}

      {/* Bottom Crisp Pixel-Beveled Interaction Badge */}
      {nearbyPrompt && !activeDialogue && !examineNotice && !sceneLocked && (
        <div className="interact-prompt">
          <span className="keycap">E</span>
          <span className="prompt-action">
            {t(`hud.prompt.${nearbyPrompt.actionHint}`, undefined, nearbyPrompt.actionHint)}
          </span>
          <span className="prompt-sep">·</span>
          <span className="prompt-target">{nearbyPrompt.label}</span>
        </div>
      )}

      {/* Bottom-Right Diegetic Action, Technique & Rune Strip (outside dialogue; zero clutter when locked) */}
      {!activeDialogue && !sceneLocked && (!isSafeZone || unlockedRunes.length > 0 || hasAnyTechniquePip) && (
        <div className="action-strip">
          {!isSafeZone && (
            <>
              <span className="action-pill">
                <span className="keycap-sm">F</span> {t('hud.strike')}
              </span>
              <span className="action-pill">
                <span className="keycap-sm">Space</span> {t('hud.roll')}
              </span>
            </>
          )}
          {hasShadowCrouch && (
            <button
              type="button"
              className={`action-pill stealth-eye-pill stealth-${stealthVisibility}`}
              title="[C] Toggle Shadow Crouch"
              onMouseDown={keepCanvasFocus}
              onClick={() => setCrouching(!isCrouching)}
            >
              <span className="keycap-sm">C</span>
              <StealthEyePixelIcon state={stealthVisibility} size={14} />
              <span>{t(`tech.stealth.${stealthVisibility}`)}</span>
            </button>
          )}
          {!isSafeZone &&
            slottedActiveTechniques.map(({ id, slotIndex, def }) => {
              const remMs = techniqueCooldowns[id] ?? 0;
              const maxCd = def?.cooldownMs ?? 6000;
              const cdPct = maxCd > 0 ? Math.min(100, Math.round((remMs / maxCd) * 100)) : 0;
              const label = def ? t(def.nameKey, undefined, id) : id;
              return (
                <button
                  key={`${slotIndex}_${id}`}
                  type="button"
                  className={`action-pill tech-hud-pip ${remMs > 0 ? 'on-cooldown' : ''}`}
                  title={`[${slotIndex + 1}] ${label}`}
                  onMouseDown={keepCanvasFocus}
                  onClick={() => gameEvents.emit('ability:triggerSlot', { slotIndex })}
                >
                  {cdPct > 0 && <span className="tech-cd-fill" style={{ height: `${cdPct}%` }} />}
                  <span className="keycap-sm">{slotIndex + 1}</span>
                  <TechniquePixelIcon iconId={def?.iconId ?? id} size={14} />
                </button>
              );
            })}
          {activeRune !== 'none' && (() => {
            const runeCdPct =
              runeCooldownMaxMs > 0 && runeCooldownMs > 0
                ? Math.min(100, Math.round((runeCooldownMs / runeCooldownMaxMs) * 100))
                : 0;
            const runeRole = t(`hud.runeRole.${activeRune}`);
            return (
              <button
                type="button"
                className={`action-pill rune-pill rune-pill-${activeRune} ${runeCdPct > 0 ? 'on-cooldown' : ''}`}
                title={`${t(`hud.rune.${activeRune}`)} (${runeRole}) · [Q] / Right-Click to cast · [R] or click to cycle`}
                onMouseDown={keepCanvasFocus}
                onClick={() => cycleActiveRune()}
              >
                {runeCdPct > 0 && <span className="tech-cd-fill" style={{ height: `${runeCdPct}%` }} />}
                <span className="keycap-sm">Q</span>
                <span>
                  {RUNE_GLYPHS[activeRune]} {t(`hud.rune.${activeRune}`)}
                </span>
                {showRuneRoleCue && <span className="rune-role-cue">{runeRole}</span>}
                {unlockedRunes.length > 1 && (
                  <span className="rune-cycle-pips">
                    {unlockedRunes.map((el) => (
                      <span
                        key={el}
                        className={`hud-rune-pip hud-rune-pip-${el} ${activeRune === el ? 'active' : ''}`}
                      />
                    ))}
                    <span className="rune-cycle-hint">[R]</span>
                  </span>
                )}
              </button>
            );
          })()}
          {!isSafeZone && healCount > 0 && (
            <button
              type="button"
              className="action-pill heal-pill"
              title="Quick-drink cider or bread ([H])"
              onMouseDown={keepCanvasFocus}
              onClick={() => quickHeal()}
            >
              <span className="keycap-sm">H</span> {t('hud.cider')} ×{healCount}
            </button>
          )}
        </div>
      )}

      {/* Bottom-Left Compact High-Contrast Controls Strip */}
      {!activeDialogue && !sceneLocked && <div className="controls-whisper">{t('hud.controls')}</div>}
    </div>

    {/* Centered Top-of-Viewport Clue & Quest Discovery Banner (outside .hud-layer stacking context) */}
    {bannerToasts.length > 0 && (
      <div className="discovery-banner-stack" aria-live="polite">
        {bannerToasts.map((toast) => (
          <div key={toast.id} className={`discovery-banner discovery-banner-${toast.tone}`}>
            <span className="discovery-banner-icon" aria-hidden="true">
              ✦
            </span>
            <span className="discovery-banner-text">{toast.text}</span>
          </div>
        ))}
      </div>
    )}
    </>
  );
}
