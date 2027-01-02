import { useEffect, useMemo, useRef, useState } from 'react';
import { MAP_REGISTRY, NPC_REGISTRY, QUEST_REGISTRY } from '@/data/registries';
import { renderCharacterPreviewDataUrl } from '@/game/art/characterCompositor';
import { useI18n } from '@/i18n/useI18n';
import { useGameStore } from '@/store/gameStore';
import { useAssetsReady } from '@/systems/assets';
import { getRulesForSpeaker } from '@/systems/narrative';
import type { NpcDefinition } from '@/types/game';
import { CluePixelIcon } from './PixelIcons';

type Tab = 'quests' | 'clues' | 'people';
type PeopleRoleFilter = 'all' | 'companions' | 'locals';

function shortOneLine(text: string | undefined, fallback: string): string {
  if (!text) return fallback;
  const firstSentence = text.split(/(?<=[.!?])\s+/)[0] ?? text;
  return firstSentence.length > 92 ? `${firstSentence.slice(0, 89).trimEnd()}…` : firstSentence;
}

function shortBio(text: string | undefined, fallback: string): string {
  const raw = text ?? fallback;
  const words = raw.split(/\s+/);
  return words.length <= 20 ? raw : `${words.slice(0, 19).join(' ')}…`;
}

function deriveNpcRegionAndLocation(npc: NpcDefinition): { region: string; location: string } {
  if (npc.region && npc.lastKnownLocation) {
    return { region: npc.region, location: npc.lastKnownLocation };
  }
  for (const map of Object.values(MAP_REGISTRY)) {
    if (map.npcs.some((sp) => sp.npcId === npc.id)) {
      const reg = npc.region ?? map.region.split('—').pop()?.trim() ?? map.name;
      return {
        region: reg,
        location: npc.lastKnownLocation ?? `${reg} · ${map.name}`,
      };
    }
  }
  return {
    region: npc.region ?? 'Alderbrook',
    location: npc.lastKnownLocation ?? 'Alderbrook',
  };
}

function getRoleGlyph(npc: NpcDefinition): { symbol: string; cls: string; label: string } {
  if (npc.isCompanion) return { symbol: '◆', cls: 'role-dot-companion', label: 'Companion' };
  if (npc.role === 'merchant') return { symbol: '●', cls: 'role-dot-merchant', label: 'Vendor' };
  if (npc.isRomanceable || npc.role === 'romance') {
    return { symbol: '♥', cls: 'role-dot-romance', label: 'Bond' };
  }
  return { symbol: '·', cls: 'role-dot-local', label: 'Local' };
}

export function JournalModal() {
  const { t, tp } = useI18n();
  const assetsReady = useAssetsReady();
  const activeModal = useGameStore((s) => s.activeModal);
  const openModal = useGameStore((s) => s.openModal);
  const openWorldMap = useGameStore((s) => s.openWorldMap);
  const quests = useGameStore((s) => s.quests);
  const trackedQuestId = useGameStore((s) => s.trackedQuestId);
  const toggleTrackQuest = useGameStore((s) => s.toggleTrackQuest);
  const clues = useGameStore((s) => s.clues);
  const affinities = useGameStore((s) => s.affinities);
  const flags = useGameStore((s) => s.flags);
  const facts = useGameStore((s) => s.facts);
  const ruleLastPlayedTurn = useGameStore((s) => s.ruleLastPlayedTurn);
  const pinnedNpcs = useGameStore((s) => s.pinnedNpcs);
  const togglePinNpc = useGameStore((s) => s.togglePinNpc);

  const [tab, setTab] = useState<Tab>('quests');
  const [roleFilter, setRoleFilter] = useState<PeopleRoleFilter>('all');
  const [regionFilter, setRegionFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNpcId, setSelectedNpcId] = useState<string | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);

  // Pre-build portrait & region index for every NPC in NPC_REGISTRY (scales effortlessly to 50+ NPCs!)
  const allPeople = useMemo(() => {
    return Object.values(NPC_REGISTRY).map((npc) => {
      const { region, location } = deriveNpcRegionAndLocation(npc);
      return {
        npc,
        region,
        location,
        thumbUrl: assetsReady
          ? renderCharacterPreviewDataUrl(npc.appearance, 'down', 0, 3, {
              sheathed: true,
              assetId: npc.id,
            })
          : null,
        detailUrl: assetsReady
          ? renderCharacterPreviewDataUrl(npc.appearance, 'down', 0, 5, {
              sheathed: true,
              assetId: npc.id,
            })
          : null,
      };
    });
  }, [assetsReady]);

  const metPeople = useMemo(() => {
    return allPeople.filter(({ npc }) => {
      const short = npc.id.replace(/^npc_/, '');
      if (facts[`npc.${npc.id}.met`] === true) return true;
      if (facts[`npc.${npc.id}.spoken`] === true) return true;
      if (flags[`met_${short}`]) return true;
      if ((affinities[npc.id] ?? 0) > 0) return true;
      return getRulesForSpeaker(npc.id).some(
        (rule) => facts[`seen.${rule.id}`] === true || Boolean(ruleLastPlayedTurn[rule.id]),
      );
    });
  }, [allPeople, facts, flags, affinities, ruleLastPlayedTurn]);

  const availableRegions = useMemo(() => {
    const regions = new Set<string>();
    for (const p of metPeople) regions.add(p.region);
    return Array.from(regions).sort();
  }, [metPeople]);

  const filteredPeople = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return metPeople
      .filter(({ npc, region, location }) => {
        if (roleFilter === 'companions' && !npc.isCompanion) return false;
        if (roleFilter === 'locals' && npc.isCompanion) return false;
        if (regionFilter !== 'all' && region !== regionFilter) return false;
        if (q) {
          const hay = `${npc.name} ${npc.title} ${region} ${location}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aPin = pinnedNpcs.includes(a.npc.id) ? 1 : 0;
        const bPin = pinnedNpcs.includes(b.npc.id) ? 1 : 0;
        if (aPin !== bPin) return bPin - aPin;
        const aComp = a.npc.isCompanion ? 1 : 0;
        const bComp = b.npc.isCompanion ? 1 : 0;
        if (aComp !== bComp) return bComp - aComp;
        return a.npc.name.localeCompare(b.npc.name);
      });
  }, [metPeople, roleFilter, regionFilter, searchQuery, pinnedNpcs]);

  const activePerson =
    filteredPeople.find((p) => p.npc.id === selectedNpcId) ?? filteredPeople[0] ?? null;

  // Arrow-key navigation across the visual portrait grid (skipped while typing in search box!)
  useEffect(() => {
    if (activeModal !== 'journal' || tab !== 'people' || filteredPeople.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const el = document.activeElement as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT')) {
        return;
      }
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
      e.preventDefault();
      const idx = filteredPeople.findIndex((p) => p.npc.id === activePerson?.npc.id);
      const cur = idx >= 0 ? idx : 0;
      const cols = gridRef.current
        ? Math.max(1, Math.floor(gridRef.current.clientWidth / 120))
        : 3;
      let next = cur;
      if (e.key === 'ArrowRight') next = Math.min(filteredPeople.length - 1, cur + 1);
      else if (e.key === 'ArrowLeft') next = Math.max(0, cur - 1);
      else if (e.key === 'ArrowDown') next = Math.min(filteredPeople.length - 1, cur + cols);
      else if (e.key === 'ArrowUp') next = Math.max(0, cur - cols);
      const target = filteredPeople[next];
      if (target) setSelectedNpcId(target.npc.id);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeModal, tab, filteredPeople, activePerson]);

  if (activeModal !== 'journal') return null;

  const questEntries = Object.values(quests);

  const getStatusTags = (npc: NpcDefinition): string[] => {
    const tags: string[] = [t('people.status.met')];
    if (npc.isCompanion) tags.push(t('people.status.companion'));
    else if (npc.role === 'merchant') tags.push(t('people.status.vendor'));
    else if (npc.id === 'npc_mirella') tags.push(t('people.status.innkeeper'));
    if (
      (npc.id === 'npc_rowan' && flags['tower_unbarred']) ||
      (npc.id === 'npc_sera' && flags['sera_hill_tip']) ||
      (npc.id === 'npc_maren' && flags['maren_rewarded'])
    ) {
      tags.push(t('people.status.vaultLead'));
    }
    return tags.slice(0, 3);
  };

  return (
    <div className="modal-backdrop" onClick={() => openModal(null)}>
      <div className="rpg-sheet-modal" onClick={(e) => e.stopPropagation()}>
        <header className="sheet-header">
          <div>
            <h2 className="title-serif">{t('journal.title')}</h2>
            <div className="sheet-stat-strip">
              <span>{tp('journal.quest', questEntries.length)}</span>
              <span className="strip-dot">·</span>
              <span>{tp('journal.clue', clues.length)}</span>
              <span className="strip-dot">·</span>
              <span>{tp('journal.person', metPeople.length)}</span>
            </div>
          </div>
          <div className="modal-close-group">
            <button
              type="button"
              className="btn-tiny journal-map-btn"
              onClick={() => openWorldMap('view')}
            >
              {t('journal.worldMapBtn')}
            </button>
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
            {t('journal.tab.quests')} ({questEntries.length})
          </button>
          <button
            type="button"
            className={`sheet-tab ${tab === 'clues' ? 'active' : ''}`}
            onClick={() => setTab('clues')}
          >
            {t('journal.tab.clues')} ({clues.length})
          </button>
          <button
            type="button"
            className={`sheet-tab ${tab === 'people' ? 'active' : ''}`}
            onClick={() => setTab('people')}
          >
            {t('journal.tab.people')} ({metPeople.length})
          </button>
        </nav>

        <div className={`journal-body ${tab === 'people' ? 'journal-body-people' : ''}`}>
          {tab === 'quests' && (
            <div className="journal-list">
              {questEntries.map((qState) => {
                const def = QUEST_REGISTRY[qState.questId];
                if (!def) return null;
                const isTracked = !qState.completed && trackedQuestId === def.id;
                const titleKey =
                  (!qState.completed && def.stageTitles?.[qState.currentStageId]) ||
                  `quest.${def.id}.title`;
                const summaryKey =
                  (!qState.completed && def.stageSummaries?.[qState.currentStageId]) ||
                  `quest.${def.id}.summary`;
                return (
                  <article key={def.id} className="journal-card">
                    <div className="journal-card-head">
                      <span className={`quest-badge badge-${def.category}`}>
                        {t(`quest.cat.${def.category}`, undefined, def.category)}
                      </span>
                      <h3>{t(titleKey, undefined, def.title)}</h3>
                      {qState.completed ? (
                        <span className="completed-pill">{t('journal.completed')}</span>
                      ) : (
                        <button
                          type="button"
                          className={`track-toggle-btn ${isTracked ? 'tracking' : ''}`}
                          onClick={() => toggleTrackQuest(def.id)}
                        >
                          {isTracked ? t('journal.tracking') : t('journal.track')}
                        </button>
                      )}
                    </div>
                    <p className="journal-summary">
                      {t(summaryKey, undefined, def.summary)}
                    </p>
                    <ul className="stage-list">
                      {def.stages.map((st) => {
                        const isDone =
                          qState.completed || qState.completedStageIds.includes(st.id);
                        const isCurrent = !qState.completed && qState.currentStageId === st.id;
                        if (!isDone && !isCurrent) return null;
                        return (
                          <li key={st.id} className={`stage-item ${isDone ? 'done' : 'current'}`}>
                            <span>{isDone ? '✓' : '◆'}</span>
                            <span>{t(`quest.${def.id}.stage.${st.id}`, undefined, st.text)}</span>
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
                <p className="empty-note">{t('journal.noClues')}</p>
              ) : (
                clues.map((c) => {
                  const title = t(`clue.${c.id}.title`, undefined, c.title);
                  const line = shortOneLine(t(`clue.${c.id}.text`, undefined, c.text), c.discoveredAt);
                  return (
                    <article key={c.id} className="compact-clue-card">
                      <div className="item-icon-badge">
                        <CluePixelIcon size={18} clueId={c.id} />
                      </div>
                      <div className="compact-card-text">
                        <div className="compact-card-title">{title}</div>
                        <div className="compact-card-line">{line}</div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          )}

          {tab === 'people' && (
            metPeople.length === 0 ? (
              <div className="compact-card-list">
                <p className="empty-note">{t('people.empty')}</p>
              </div>
            ) : (
            <div className="people-directory">
              {/* Compact Filter Bar: Role Pills + Region Dropdown + Focus-Safe Search */}
              <div className="people-filter-bar">
                <div className="people-filter-pills">
                  {(['all', 'companions', 'locals'] as PeopleRoleFilter[]).map((rf) => (
                    <button
                      key={rf}
                      type="button"
                      className={`shop-cat-pill ${roleFilter === rf ? 'active' : ''}`}
                      onClick={() => setRoleFilter(rf)}
                    >
                      {t(`people.filter.${rf}`)}
                    </button>
                  ))}
                </div>

                <div className="people-filter-right">
                  <select
                    aria-label="Region"
                    className="people-region-select"
                    value={regionFilter}
                    onChange={(e) => setRegionFilter(e.target.value)}
                  >
                    <option value="all">{t('people.regionAll')}</option>
                    {availableRegions.map((reg) => (
                      <option key={reg} value={reg}>
                        {reg}
                      </option>
                    ))}
                  </select>

                  <input
                    type="search"
                    className="people-search-input"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        e.stopPropagation();
                        if (searchQuery) {
                          setSearchQuery('');
                        } else {
                          e.currentTarget.blur();
                        }
                      }
                    }}
                    placeholder={t('people.searchPlaceholder')}
                  />
                </div>
              </div>

              {/* Split Layout: Left (~2/3) Visual Portrait Grid + Right (~1/3) Slim Detail Card */}
              <div className="people-split">
                <div className="people-grid-pane" ref={gridRef}>
                  {filteredPeople.length === 0 ? (
                    <p className="empty-note">{t('people.noMatch')}</p>
                  ) : (
                    <div className="people-portrait-grid">
                      {filteredPeople.map(({ npc, region, thumbUrl }) => {
                        const isSelected = activePerson?.npc.id === npc.id;
                        const isPinned = pinnedNpcs.includes(npc.id);
                        const score = Math.min(5, Math.max(0, affinities[npc.id] ?? 0));
                        const roleGlyph = getRoleGlyph(npc);
                        return (
                          <div
                            key={npc.id}
                            role="button"
                            tabIndex={0}
                            className={`person-tile ${isSelected ? 'selected' : ''}`}
                            onClick={() => setSelectedNpcId(npc.id)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setSelectedNpcId(npc.id);
                              }
                            }}
                          >
                            <button
                              type="button"
                              className={`pin-star-btn ${isPinned ? 'pinned' : ''}`}
                              title={isPinned ? t('people.unpin') : t('people.pin')}
                              onClick={(e) => {
                                e.stopPropagation();
                                togglePinNpc(npc.id);
                              }}
                            >
                              {isPinned ? '★' : '☆'}
                            </button>

                            <span
                              className={`role-micro-dot ${roleGlyph.cls}`}
                              title={roleGlyph.label}
                            >
                              {roleGlyph.symbol}
                            </span>

                            <div className="person-thumb-frame">
                              {thumbUrl && <img src={thumbUrl} alt={npc.name} draggable={false} />}
                            </div>

                            <div className="person-tile-name">{npc.name.split(' ')[0]}</div>

                            <div className="person-tile-meta">
                              <span className="region-micro-tag">{region}</span>
                              {score > 0 && (
                                <span className="mini-hearts" title={`Bond ${score}/5`}>
                                  ♥{score}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Right Slim Detail Card (~1/3 width) */}
                <aside className="people-detail-pane">
                  {activePerson ? (
                    (() => {
                      const { npc, location, detailUrl } = activePerson;
                      const isPinned = pinnedNpcs.includes(npc.id);
                      const score = Math.min(5, Math.max(0, affinities[npc.id] ?? 0));
                      const showBondRow = score > 0 || npc.isCompanion || npc.isRomanceable;
                      const bondTierKey =
                        score >= 3
                          ? 'people.bondSlot.close'
                          : score >= 1
                            ? 'people.bondSlot.warm'
                            : 'people.bondSlot.unbonded';
                      const statusTags = getStatusTags(npc);

                      return (
                        <div className="person-detail-card">
                          <div className="detail-portrait-stage">
                            <div className="doll-pedestal-shadow detail-pedestal" />
                            {detailUrl && <img src={detailUrl} alt={npc.name} className="detail-sprite" />}
                            <button
                              type="button"
                              className={`pin-star-btn detail-pin-btn ${isPinned ? 'pinned' : ''}`}
                              title={isPinned ? t('people.unpin') : t('people.pin')}
                              onClick={() => togglePinNpc(npc.id)}
                            >
                              {isPinned ? '★' : '☆'}
                            </button>
                          </div>

                          <div className="detail-identity">
                            <h3>{npc.name}</h3>
                            <div className="detail-role">
                              {t(`npc.${npc.id}.title`, undefined, npc.title)}
                            </div>
                          </div>

                          <div className="detail-location-row">
                            <span className="detail-loc-label">{t('people.lastSeen')}:</span>
                            <span className="detail-loc-val">
                              {t(`npc.${npc.id}.loc`, undefined, location)}
                            </span>
                          </div>

                          {showBondRow && (
                            <div className="detail-bond-slot">
                              <span className="detail-bond-hearts">
                                {'♥'.repeat(score)}
                                {'♡'.repeat(Math.max(0, 5 - score))}
                              </span>
                              <span className="bond-status-pill">{t(bondTierKey)}</span>
                            </div>
                          )}

                          <p className="detail-bio">
                            {shortBio(t(`npc.${npc.id}.bio`, undefined, npc.bio), npc.title)}
                          </p>

                          <div className="detail-tag-row">
                            {statusTags.map((tag) => (
                              <span key={tag} className="detail-status-tag">
                                {tag}
                              </span>
                            ))}
                          </div>
                        </div>
                      );
                    })()
                  ) : (
                    <p className="empty-note">{t('people.noMatch')}</p>
                  )}
                </aside>
              </div>
            </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
