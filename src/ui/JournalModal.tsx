import { useMemo, useState } from 'react';
import { NPC_REGISTRY, QUEST_REGISTRY } from '@/data/registries';
import { renderCharacterPreviewDataUrl } from '@/game/art/characterCompositor';
import { useGameStore } from '@/store/gameStore';
import { CluePixelIcon } from './PixelIcons';

type Tab = 'quests' | 'clues' | 'bonds';

function shortOneLine(text: string | undefined, fallback: string): string {
  if (!text) return fallback;
  const firstSentence = text.split(/(?<=[.!?])\s+/)[0] ?? text;
  return firstSentence.length > 92 ? `${firstSentence.slice(0, 89).trimEnd()}…` : firstSentence;
}

export function JournalModal() {
  const activeModal = useGameStore((s) => s.activeModal);
  const openModal = useGameStore((s) => s.openModal);
  const quests = useGameStore((s) => s.quests);
  const trackedQuestId = useGameStore((s) => s.trackedQuestId);
  const toggleTrackQuest = useGameStore((s) => s.toggleTrackQuest);
  const clues = useGameStore((s) => s.clues);
  const affinities = useGameStore((s) => s.affinities);

  const [tab, setTab] = useState<Tab>('quests');

  const notableNpcs = useMemo(
    () =>
      Object.values(NPC_REGISTRY)
        .filter((n) => n.isCompanion || n.isRomanceable)
        .map((n) => ({
          npc: n,
          portrait: renderCharacterPreviewDataUrl(n.appearance, 'down', 0, 4),
          oneLiner: shortOneLine(n.bio, n.title),
        })),
    [],
  );

  if (activeModal !== 'journal') return null;

  const questEntries = Object.values(quests);
  const questCountLabel = `${questEntries.length} ${questEntries.length === 1 ? 'Quest' : 'Quests'}`;
  const clueCountLabel = `${clues.length} ${clues.length === 1 ? 'Clue' : 'Clues'}`;

  return (
    <div className="modal-backdrop" onClick={() => openModal(null)}>
      <div className="rpg-sheet-modal" onClick={(e) => e.stopPropagation()}>
        <header className="sheet-header">
          <div>
            <h2 className="title-serif">Journal &amp; Leads</h2>
            <div className="sheet-stat-strip">
              <span>{questCountLabel}</span>
              <span className="strip-dot">·</span>
              <span>{clueCountLabel}</span>
              <span className="strip-dot">·</span>
              <span>{notableNpcs.length} People</span>
            </div>
          </div>
          <div className="modal-close-group">
            <span className="close-key-hint">[J / ESC]</span>
            <button type="button" className="btn-tiny" onClick={() => openModal(null)}>
              ✕
            </button>
          </div>
        </header>

        <nav className="sheet-tabs">
          <button
            type="button"
            className={`sheet-tab ${tab === 'quests' ? 'active' : ''}`}
            onClick={() => setTab('quests')}
          >
            Quests ({questEntries.length})
          </button>
          <button
            type="button"
            className={`sheet-tab ${tab === 'clues' ? 'active' : ''}`}
            onClick={() => setTab('clues')}
          >
            Clues ({clues.length})
          </button>
          <button
            type="button"
            className={`sheet-tab ${tab === 'bonds' ? 'active' : ''}`}
            onClick={() => setTab('bonds')}
          >
            People ({notableNpcs.length})
          </button>
        </nav>

        <div className="journal-body">
          {tab === 'quests' && (
            <div className="journal-list">
              {questEntries.map((qState) => {
                const def = QUEST_REGISTRY[qState.questId];
                if (!def) return null;
                const isTracked = !qState.completed && trackedQuestId === def.id;
                return (
                  <article key={def.id} className="journal-card">
                    <div className="journal-card-head">
                      <span className={`quest-badge badge-${def.category}`}>{def.category}</span>
                      <h3>{def.title}</h3>
                      {qState.completed ? (
                        <span className="completed-pill">Completed</span>
                      ) : (
                        <button
                          type="button"
                          className={`track-toggle-btn ${isTracked ? 'tracking' : ''}`}
                          onClick={() => toggleTrackQuest(def.id)}
                          title={
                            isTracked
                              ? 'Unpin to hide the top-left HUD tracker while roaming freely'
                              : 'Pin this lead to the top-left HUD'
                          }
                        >
                          {isTracked ? '◆ Tracking · Unpin' : '◇ Track'}
                        </button>
                      )}
                    </div>
                    <p className="journal-summary">{def.summary}</p>
                    <ul className="stage-list">
                      {def.stages.map((st) => {
                        const isDone =
                          qState.completed || qState.completedStageIds.includes(st.id);
                        const isCurrent = !qState.completed && qState.currentStageId === st.id;
                        if (!isDone && !isCurrent) return null;
                        return (
                          <li
                            key={st.id}
                            className={`stage-item ${isDone ? 'done' : 'current'}`}
                          >
                            <span>{isDone ? '✓' : '◆'}</span>
                            <span>{st.text}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </article>
                );
              })}
            </div>
          )}

          {tab === 'clues' && (
            <div className="compact-card-list">
              {clues.length === 0 ? (
                <p className="empty-note">
                  No clues recorded yet. Inspect Alderbrook’s landmarks or speak with locals.
                </p>
              ) : (
                clues.map((c) => (
                  <article key={c.id} className="compact-clue-card">
                    <div className="item-icon-badge">
                      <CluePixelIcon size={18} />
                    </div>
                    <div className="compact-card-text">
                      <div className="compact-card-title">{c.title}</div>
                      <div className="compact-card-line">{shortOneLine(c.text, c.discoveredAt)}</div>
                    </div>
                  </article>
                ))
              )}
            </div>
          )}

          {tab === 'bonds' && (
            <div className="bonds-grid">
              {notableNpcs.map(({ npc, portrait, oneLiner }) => {
                const score = affinities[npc.id] ?? 0;
                const hearts = Math.min(5, Math.max(0, score));
                return (
                  <article key={npc.id} className="bond-card compact-bond-card">
                    <div className="bond-portrait">
                      <img src={portrait} alt={npc.name} />
                    </div>
                    <div className="bond-info">
                      <div className="bond-name-row">
                        <h4>{npc.name}</h4>
                        <span className="bond-hearts">
                          {'♥'.repeat(hearts)}
                          {'♡'.repeat(5 - hearts)}
                        </span>
                      </div>
                      <div className="bond-role-line">{npc.title}</div>
                      <p className="bond-one-line">{oneLiner}</p>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
