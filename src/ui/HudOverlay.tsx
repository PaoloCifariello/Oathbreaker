import { QUEST_REGISTRY } from '@/data/registries';
import { useGameStore } from '@/store/gameStore';

const TIME_LABELS = {
  afternoon: 'Sunlit Afternoon',
  golden_hour: 'Golden Hour',
  dusk: 'Lantern Dusk',
} as const;

export function HudOverlay() {
  const playerName = useGameStore((s) => s.playerName);
  const gold = useGameStore((s) => s.gold);
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const quests = useGameStore((s) => s.quests);
  const nearbyPrompt = useGameStore((s) => s.nearbyPrompt);
  const examineNotice = useGameStore((s) => s.examineNotice);
  const activeDialogue = useGameStore((s) => s.activeDialogue);
  const toasts = useGameStore((s) => s.toasts);
  const toggleJournal = useGameStore((s) => s.toggleJournal);
  const cycleTimeOfDay = useGameStore((s) => s.cycleTimeOfDay);
  const closeExamine = useGameStore((s) => s.closeExamine);
  const saveToLocal = useGameStore((s) => s.saveToLocal);

  const mainQuestState = quests['mq_ironbound_silence'];
  const mainQuestDef = QUEST_REGISTRY['mq_ironbound_silence'];
  const activeStage = mainQuestDef?.stages.find(
    (st) => st.id === mainQuestState?.currentStageId,
  );

  return (
    <div className="hud-layer">
      {/* Top-Left Location & Objective Plaque */}
      <div className="hud-top-left">
        <div className="location-plaque">
          <div className="location-name">Alderbrook</div>
          <div className="location-meta">
            <span>{TIME_LABELS[timeOfDay]}</span>
            <span>•</span>
            <span>{playerName}</span>
            <span>•</span>
            <span className="gold-text">{gold}g</span>
          </div>
        </div>
        {activeStage && (
          <div className="objective-pill" onClick={() => toggleJournal(true)}>
            <span className="obj-diamond">◆</span>
            <span>{activeStage.text}</span>
          </div>
        )}
      </div>

      {/* Top-Right Quick Controls */}
      <div className="hud-top-right">
        <button type="button" className="hud-btn" onClick={() => toggleJournal(true)}>
          [J] Chronicle
        </button>
        <button type="button" className="hud-btn" onClick={() => cycleTimeOfDay()}>
          [T] {timeOfDay === 'dusk' ? '☾ Dusk' : timeOfDay === 'golden_hour' ? '☀ Golden' : '☀ Day'}
        </button>
        <button type="button" className="hud-btn" onClick={() => saveToLocal()}>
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
          <div className="examine-hint">Press [E] / [Space] or walk away to close</div>
        </div>
      )}

      {/* Bottom Floating Interaction Badge */}
      {nearbyPrompt && !activeDialogue && !examineNotice && (
        <div className="interact-prompt">
          <span className="keycap">E</span>
          <span className="prompt-action">{nearbyPrompt.actionHint}</span>
          <span className="prompt-sep">—</span>
          <span className="prompt-target">{nearbyPrompt.label}</span>
        </div>
      )}

      {/* Bottom-Left Subtle Controls Whisper */}
      {!activeDialogue && (
        <div className="controls-whisper">
          WASD / Arrows: Move • E / Space: Interact • J: Chronicle • T: Time of Day
        </div>
      )}
    </div>
  );
}
