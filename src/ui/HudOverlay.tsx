import { useState } from 'react';
import { ITEM_REGISTRY, MAP_REGISTRY, QUEST_REGISTRY } from '@/data/registries';
import { useGameStore } from '@/store/gameStore';
import type { RuneElement } from '@/types/game';

const TIME_LABELS = {
  afternoon: 'Afternoon',
  golden_hour: 'Golden Hour',
  dusk: 'Lantern Dusk',
} as const;

const RUNE_META: Record<Exclude<RuneElement, 'none'>, { label: string; glyph: string }> = {
  fire: { label: 'Fire', glyph: '🔥' },
  frost: { label: 'Frost', glyph: '❄' },
  shadow: { label: 'Shadow', glyph: '✦' },
};

export function HudOverlay() {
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
  const bossHud = useGameStore((s) => s.bossHud);
  const unlockedRunes = useGameStore((s) => s.unlockedRunes);
  const activeRune = useGameStore((s) => s.activeRune);
  const inventory = useGameStore((s) => s.inventory);
  const audioMuted = useGameStore((s) => s.audioMuted);
  const toasts = useGameStore((s) => s.toasts);
  const toggleModal = useGameStore((s) => s.toggleModal);
  const cycleTimeOfDay = useGameStore((s) => s.cycleTimeOfDay);
  const cycleActiveRune = useGameStore((s) => s.cycleActiveRune);
  const quickHeal = useGameStore((s) => s.quickHeal);
  const toggleAudioMute = useGameStore((s) => s.toggleAudioMute);
  const closeExamine = useGameStore((s) => s.closeExamine);
  const saveToLocal = useGameStore((s) => s.saveToLocal);

  const [trackerTucked, setTrackerTucked] = useState(false);

  const mapDef = MAP_REGISTRY[currentMapId];
  const mapName = mapDef?.name ?? 'Alderbrook';
  const isSafeZone = Boolean(mapDef?.isSafeZone);
  const ambientLabel = mapDef?.isInterior
    ? 'Interior Hearth'
    : mapDef?.lightingPreset === 'dusk'
      ? 'Torchlit Vault'
      : TIME_LABELS[timeOfDay];
  const keepCanvasFocus = (e: React.MouseEvent<HTMLButtonElement>) => e.preventDefault();
  const trackedState = trackedQuestId ? quests[trackedQuestId] : undefined;
  const trackedDef = trackedQuestId ? QUEST_REGISTRY[trackedQuestId] : undefined;
  const activeStage =
    trackedState && !trackedState.completed
      ? trackedDef?.stages.find((st) => st.id === trackedState.currentStageId)
      : undefined;
  const hpPct = Math.max(0, Math.min(100, (hp / maxHp) * 100));

  const healCount = inventory.reduce((sum, inst) => {
    return ITEM_REGISTRY[inst.itemId]?.slot === 'consumable' ? sum + inst.qty : sum;
  }, 0);

  return (
    <div className="hud-layer">
      {/* Top-Left Compact Pixel-Beveled Location, Health & Tuckable 1-Line Objective */}
      <div className="hud-top-left">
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

        {activeStage && (
          <div className={`objective-bar ${trackerTucked ? 'tucked' : ''}`}>
            <button
              type="button"
              className="obj-tuck-btn"
              title={trackerTucked ? 'Show objective' : 'Hide objective while roaming'}
              onClick={() => setTrackerTucked((v) => !v)}
            >
              {trackerTucked ? '▸' : '▾'}
            </button>
            {!trackerTucked && (
              <button
                type="button"
                className="obj-text-btn"
                onClick={() => toggleModal('journal')}
              >
                <span className="obj-diamond">◆</span>
                <span className="obj-line">{activeStage.text}</span>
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

      {/* Top-Right Viewport-Safe Action Bar */}
      <div className="hud-top-right">
        <button type="button" className="hud-btn" onMouseDown={keepCanvasFocus} onClick={() => toggleModal('inventory')}>
          [I] Gear
        </button>
        <button type="button" className="hud-btn" onMouseDown={keepCanvasFocus} onClick={() => toggleModal('journal')}>
          [J] Quests
        </button>
        <button
          type="button"
          className="hud-btn"
          title={`Cycle time of day (${TIME_LABELS[timeOfDay]})`}
          onMouseDown={keepCanvasFocus}
          onClick={() => cycleTimeOfDay()}
        >
          [T] {timeOfDay === 'dusk' ? '☾' : '☀'} Time
        </button>
        <button
          type="button"
          className="hud-btn hud-mute-btn"
          title={audioMuted ? 'Unmute sound effects' : 'Mute sound effects'}
          onMouseDown={keepCanvasFocus}
          onClick={() => toggleAudioMute()}
        >
          {audioMuted ? '🔇' : '🔊'}
        </button>
        <button type="button" className="hud-btn" onMouseDown={keepCanvasFocus} onClick={() => saveToLocal()}>
          Save
        </button>
      </div>

      {/* Subtle Corner Toasts */}
      {toasts.length > 0 && (
        <div className="toast-stack">
          {toasts.map((t) => (
            <div key={t.id} className={`toast-item toast-${t.tone}`}>
              {t.text}
            </div>
          ))}
        </div>
      )}

      {/* Atmospheric Examine / World Narration Bar */}
      {examineNotice && !activeDialogue && (
        <div className="examine-bar" onClick={() => closeExamine()}>
          <div className="examine-title">{examineNotice.title}</div>
          <p className="examine-text">{examineNotice.text}</p>
          <div className="examine-hint">[E] / [Space] or walk to close</div>
        </div>
      )}

      {/* Bottom Crisp Pixel-Beveled Interaction Badge */}
      {nearbyPrompt && !activeDialogue && !examineNotice && (
        <div className="interact-prompt">
          <span className="keycap">E</span>
          <span className="prompt-action">{nearbyPrompt.actionHint}</span>
          <span className="prompt-sep">·</span>
          <span className="prompt-target">{nearbyPrompt.label}</span>
        </div>
      )}

      {/* Bottom-Right Diegetic Action & Rune Strip (outside dialogue) */}
      {!activeDialogue && (!isSafeZone || unlockedRunes.length > 0) && (
        <div className="action-strip">
          {!isSafeZone && (
            <>
              <span className="action-pill">
                <span className="keycap-sm">F</span> Strike
              </span>
              <span className="action-pill">
                <span className="keycap-sm">Space</span> Roll
              </span>
            </>
          )}
          {activeRune !== 'none' && (
            <button
              type="button"
              className={`action-pill rune-pill rune-pill-${activeRune}`}
              title="Press [Q] or Right-Click to cast · [R] or click to cycle Rune"
              onMouseDown={keepCanvasFocus}
              onClick={() => cycleActiveRune()}
            >
              <span className="keycap-sm">Q</span>
              <span>
                {RUNE_META[activeRune].glyph} {RUNE_META[activeRune].label}
              </span>
              {unlockedRunes.length > 1 && <span className="rune-cycle-hint">[R]</span>}
            </button>
          )}
          {!isSafeZone && healCount > 0 && (
            <button
              type="button"
              className="action-pill heal-pill"
              title="Quick-drink cider or bread ([H])"
              onMouseDown={keepCanvasFocus}
              onClick={() => quickHeal()}
            >
              <span className="keycap-sm">H</span> Cider ×{healCount}
            </button>
          )}
        </div>
      )}

      {/* Bottom-Left Compact High-Contrast Controls Strip (never crowds right action strip!) */}
      {!activeDialogue && (
        <div className="controls-whisper">
          WASD MOVE · E INTERACT · I GEAR · J QUESTS
        </div>
      )}
    </div>
  );
}
