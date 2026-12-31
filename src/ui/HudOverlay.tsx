import { useState } from 'react';
import { MAP_REGISTRY, QUEST_REGISTRY } from '@/data/registries';
import { useGameStore } from '@/store/gameStore';

const TIME_LABELS = {
  afternoon: 'Afternoon',
  golden_hour: 'Golden Hour',
  dusk: 'Lantern Dusk',
} as const;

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
  const combat = useGameStore((s) => s.combat);
  const toasts = useGameStore((s) => s.toasts);
  const toggleModal = useGameStore((s) => s.toggleModal);
  const cycleTimeOfDay = useGameStore((s) => s.cycleTimeOfDay);
  const closeExamine = useGameStore((s) => s.closeExamine);
  const saveToLocal = useGameStore((s) => s.saveToLocal);

  const [trackerTucked, setTrackerTucked] = useState(false);

  const mapName = MAP_REGISTRY[currentMapId]?.name ?? 'Alderbrook';
  const trackedState = trackedQuestId ? quests[trackedQuestId] : undefined;
  const trackedDef = trackedQuestId ? QUEST_REGISTRY[trackedQuestId] : undefined;
  const activeStage =
    trackedState && !trackedState.completed
      ? trackedDef?.stages.find((st) => st.id === trackedState.currentStageId)
      : undefined;
  const hpPct = Math.max(0, Math.min(100, (hp / maxHp) * 100));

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
          <div className="location-meta">{TIME_LABELS[timeOfDay]}</div>
        </div>

        {activeStage && !combat && (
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

      {/* Top-Right Viewport-Safe Action Bar (wraps cleanly on narrow panes — never clips!) */}
      {!combat && (
        <div className="hud-top-right">
          <button type="button" className="hud-btn" onClick={() => toggleModal('inventory')}>
            [I] Gear
          </button>
          <button type="button" className="hud-btn" onClick={() => toggleModal('journal')}>
            [J] Quests
          </button>
          <button
            type="button"
            className="hud-btn"
            title={`Cycle time of day (${TIME_LABELS[timeOfDay]})`}
            onClick={() => cycleTimeOfDay()}
          >
            [T] {timeOfDay === 'dusk' ? '☾' : '☀'} Time
          </button>
          <button type="button" className="hud-btn" onClick={() => saveToLocal()}>
            Save
          </button>
        </div>
      )}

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
      {nearbyPrompt && !activeDialogue && !examineNotice && !combat && (
        <div className="interact-prompt">
          <span className="keycap">E</span>
          <span className="prompt-action">{nearbyPrompt.actionHint}</span>
          <span className="prompt-sep">·</span>
          <span className="prompt-target">{nearbyPrompt.label}</span>
        </div>
      )}

      {/* Bottom-Left Compact High-Contrast Controls Strip */}
      {!activeDialogue && !combat && (
        <div className="controls-whisper">
          WASD MOVE · E INTERACT · I GEAR · J QUESTS · T TIME
        </div>
      )}
    </div>
  );
}
