import { useMemo, useState } from 'react';
import { NPC_REGISTRY, QUEST_REGISTRY } from '@/data/registries';
import { renderCharacterPreviewDataUrl } from '@/game/art/characterCompositor';
import { useGameStore } from '@/store/gameStore';

type Tab = 'quests' | 'clues' | 'bonds';

export function JournalModal() {
  const activeModal = useGameStore((s) => s.activeModal);
  const openModal = useGameStore((s) => s.openModal);
  const quests = useGameStore((s) => s.quests);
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
        })),
    [],
  );

  if (activeModal !== 'journal') return null;

  const questEntries = Object.values(quests);

  return (
    <div className="modal-backdrop" onClick={() => openModal(null)}>
      <div className="rpg-sheet-modal" onClick={(e) => e.stopPropagation()}>
        <header className="sheet-header">
          <div>
            <h2 className="title-serif">Journal &amp; Leads</h2>
            <span className="sheet-sub">
              {questEntries.length} Quests • {clues.length} Clues Recorded
            </span>
          </div>
          <button type="button" className="btn-tiny" onClick={() => openModal(null)}>
            ✕
          </button>
        </header>

        <nav className="sheet-tabs">
          <button
            type="button"
            className={`sheet-tab ${tab === 'quests' ? 'active' : ''}`}
            onClick={() => setTab('quests')}
          >
            Quests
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
            People
          </button>
        </nav>

        <div className="journal-body">
          {tab === 'quests' && (
            <div className="journal-list">
              {questEntries.map((qState) => {
                const def = QUEST_REGISTRY[qState.questId];
                if (!def) return null;
                return (
                  <article key={def.id} className="journal-card">
                    <div className="journal-card-head">
                      <span className={`quest-badge badge-${def.category}`}>{def.category}</span>
                      <h3>{def.title}</h3>
                      {qState.completed && <span className="completed-pill">Completed</span>}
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
            <div className="journal-list">
              {clues.length === 0 ? (
                <p className="empty-note">
                  No clues recorded yet. Speak with Sera, Rowan, Maren, Mirella, and Pip—and
                  inspect Alderbrook’s landmarks closely.
                </p>
              ) : (
                clues.map((c) => (
                  <article key={c.id} className="journal-card">
                    <div className="journal-card-head">
                      <span className="quest-badge badge-clue">Clue</span>
                      <h3>{c.title}</h3>
                    </div>
                    <p className="journal-summary">{c.text}</p>
                  </article>
                ))
              )}
            </div>
          )}

          {tab === 'bonds' && (
            <div className="bonds-grid">
              {notableNpcs.map(({ npc, portrait }) => {
                const score = affinities[npc.id] ?? 0;
                const hearts = Math.min(5, Math.max(0, score));
                return (
                  <article key={npc.id} className="bond-card">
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
                      <div className="bond-title">
                        {npc.title} {npc.isCompanion ? '• Recurring Companion' : '• Town Local'}
                      </div>
                      <p className="bond-bio">{npc.bio}</p>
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
