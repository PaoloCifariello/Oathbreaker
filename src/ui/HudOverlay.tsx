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
  const nearbyPrompt = useGameStore((s) => s.nearbyPrompt);
  const examineNotice = useGameStore((s) => s.examineNotice);
  const activeDialogue = useGameStore((s) => s.activeDialogue);
  const combat = useGameStore((s) => s.combat);
  const toasts = useGameStore((s) => s.toasts);
  const toggleModal = useGameStore((s) => s.toggleModal);
  const cycleTimeOfDay = useGameStore((s) => s.cycleTimeOfDay);
  const closeExamine = useGameStore((s) => s.closeExamine);
  const saveToLocal = useGameStore((s) => s.saveToLocal);

  const mapName = MAP_REGISTRY[currentMapId]?.name ?? 'Alderbrook';
  const mainQuestState = quests['mq_ironbound_silence'];
  const mainQuestDef = QUEST_REGISTRY['mq_ironbound_silence'];
  const activeStage = mainQuestDef?.stages.find(
    (st) => st.id === mainQuestState?.currentStageId,
  );
  const hpPct = Math.max(0, Math.min(100, (hp / maxHp) * 100));

  return (
    <div className="hud-layer">
      {/* Top-Left Compact Location & Health Plaque */}
      <div className="hud-top-left">
        <div className="location-plaque">
          <div className="location-row">
            <span className="location-name">{mapName}</span>
            <span className="gold-text">{gold}g</span>
          </div>
          <div className="hp-bar-wrap">
            <div className="hp-bar-fill" style={{ width: `${hpPct}%` }} />
            <span className="hp-bar-text">
              {playerName} • HP {hp}/{maxHp}
            </span>
          </div>
          <div className="location-meta">{TIME_LABELS[timeOfDay]}</div>
        </div>
        {activeStage && !combat && (
          <div className="objective-pill" onClick={() => toggleModal('journal')}>
            <span className="obj-diamond">◆</span>
            <span>{activeStage.text}</span>
          </div>
        )}
      </div>

      {/* Top-Right Quick Controls */}
      {!combat && (
        <div className="hud-top-right">
          <button type="button" className="hud-btn" onClick={() => toggleModal('inventory')}>
            [I] Gear
          </button>
          <button type="button" className="hud-btn" onClick={() => toggleModal('journal')}>
            [J] Quests
          </button>
          <button type="button" className="hud-btn" onClick={() => cycleTimeOfDay()}>
            [T] {timeOfDay === 'dusk' ? '☾ Dusk' : timeOfDay === 'golden_hour' ? '☀ Gold' : '☀ Day'}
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
          <div className="examine-hint">Press [E] / [Space] or walk away to close</div>
        </div>
      )}

      {/* Bottom Floating Interaction Badge */}
      {nearbyPrompt && !activeDialogue && !examineNotice && !combat && (
        <div className="interact-prompt">
          <span className="keycap">E</span>
          <span className="prompt-action">{nearbyPrompt.actionHint}</span>
          <span className="prompt-sep">—</span>
          <span className="prompt-target">{nearbyPrompt.label}</span>
        </div>
      )}

      {/* Bottom-Left Subtle Controls Whisper */}
      {!activeDialogue && !combat && (
        <div className="controls-whisper">
          WASD: Move • E: Interact • I: Gear • J: Quests • T: Time
        </div>
      )}
    </div>
  );
}
