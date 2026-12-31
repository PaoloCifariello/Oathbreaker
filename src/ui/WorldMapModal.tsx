import { useCallback, useEffect, useMemo, useState } from 'react';
import { audioSystem } from '@/game/systems/AudioSystem';
import { useI18n } from '@/i18n/useI18n';
import { useGameStore } from '@/store/gameStore';
import {
  createDefaultWorldMapSaveState,
  getWorldMapNodeForMapId,
  getWorldMapNodes,
  selectMatchingRoadVignette,
  WORLD_MAP_PACK_ID,
  type RoadVignetteChoiceDef,
  type RoadVignetteDef,
  type WorldMapNodeDef,
  type WorldMapPackSaveState,
} from '@/systems/worldMap';

interface PendingRoadTrip {
  dest: WorldMapNodeDef;
  vignette: RoadVignetteDef;
  outcomeText: string | null;
}

export function WorldMapModal() {
  const { t } = useI18n();
  const activeModal = useGameStore((s) => s.activeModal);
  const worldMapMode = useGameStore((s) => s.worldMapMode);
  const openModal = useGameStore((s) => s.openModal);
  const currentMapId = useGameStore((s) => s.currentMapId);
  const gold = useGameStore((s) => s.gold);
  const maxHp = useGameStore((s) => s.maxHp);
  const packs = useGameStore((s) => s.packs);
  const discoverWorldMapNode = useGameStore((s) => s.discoverWorldMapNode);
  const markRoadVignetteSeen = useGameStore((s) => s.markRoadVignetteSeen);
  const applyEffects = useGameStore((s) => s.applyEffects);
  const healPlayer = useGameStore((s) => s.healPlayer);
  const travelToMap = useGameStore((s) => s.travelToMap);

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [pendingTrip, setPendingTrip] = useState<PendingRoadTrip | null>(null);

  const mapState = useMemo<WorldMapPackSaveState>(() => {
    const raw = packs[WORLD_MAP_PACK_ID];
    return { ...createDefaultWorldMapSaveState(), ...(raw ?? {}) } as WorldMapPackSaveState;
  }, [packs]);

  const allNodes = useMemo(() => getWorldMapNodes(), []);
  const currentNode = useMemo(() => getWorldMapNodeForMapId(currentMapId) ?? null, [currentMapId]);
  const discoveredSet = useMemo(() => new Set(mapState.discoveredNodes), [mapState.discoveredNodes]);

  // Pins unlock strictly as discovered, plus visible locked Pass B road stub(s)
  const visibleNodes = useMemo(
    () => allNodes.filter((n) => n.lockedStub || discoveredSet.has(n.id)),
    [allNodes, discoveredSet],
  );

  // Reset transient vignette / pick sensible default pin whenever modal opens
  useEffect(() => {
    if (activeModal !== 'world_map') {
      setPendingTrip(null);
      return;
    }
    const otherDiscovered = visibleNodes.find(
      (n) => !n.lockedStub && n.id !== currentNode?.id,
    );
    setSelectedNodeId(otherDiscovered?.id ?? currentNode?.id ?? visibleNodes[0]?.id ?? null);
  }, [activeModal, currentNode?.id, visibleNodes]);

  const finishTravel = useCallback(
    (dest: WorldMapNodeDef) => {
      if (!dest.targetMapId || !dest.targetSpawnId) {
        setPendingTrip(null);
        openModal(null);
        return;
      }
      setPendingTrip(null);
      openModal(null);
      discoverWorldMapNode(dest.id, false);
      audioSystem.playDoor();
      travelToMap(dest.targetMapId, dest.targetSpawnId);
    },
    [discoverWorldMapNode, openModal, travelToMap],
  );

  const skipPendingVignetteAndTravel = useCallback(() => {
    if (!pendingTrip) return;
    markRoadVignetteSeen(pendingTrip.vignette.id);
    finishTravel(pendingTrip.dest);
  }, [finishTravel, markRoadVignetteSeen, pendingTrip]);

  // Capture-phase Escape handler: when a roadside vignette is active, Esc skips it,
  // records it in seenVignettes, and completes travel cleanly without stranding input.
  useEffect(() => {
    if (activeModal !== 'world_map' || !pendingTrip) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (pendingTrip.outcomeText) {
          finishTravel(pendingTrip.dest);
        } else {
          skipPendingVignetteAndTravel();
        }
      } else if (e.key === 'Enter' && pendingTrip.outcomeText) {
        e.preventDefault();
        e.stopImmediatePropagation();
        finishTravel(pendingTrip.dest);
      }
    };
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', onKeyDown, { capture: true });
  }, [activeModal, finishTravel, pendingTrip, skipPendingVignetteAndTravel]);

  if (activeModal !== 'world_map') return null;

  const selectedNode =
    visibleNodes.find((n) => n.id === selectedNodeId) ?? visibleNodes[0] ?? null;

  const handleStartTravel = (dest: WorldMapNodeDef) => {
    if (worldMapMode !== 'travel' || dest.lockedStub) return;
    if (!dest.targetMapId || !dest.targetSpawnId) return;
    if (currentNode?.id === dest.id) return;

    const vignette = selectMatchingRoadVignette(
      currentNode?.id ?? null,
      dest.id,
      mapState.seenVignettes,
    );
    if (vignette) {
      setPendingTrip({ dest, vignette, outcomeText: null });
      return;
    }
    finishTravel(dest);
  };

  const handleVignetteChoice = (choice: RoadVignetteChoiceDef) => {
    if (!pendingTrip) return;
    if (choice.isSkip) {
      skipPendingVignetteAndTravel();
      return;
    }
    if (choice.goldCost && gold < choice.goldCost) {
      return;
    }

    markRoadVignetteSeen(pendingTrip.vignette.id);
    if (choice.goldCost && choice.goldCost > 0) {
      applyEffects([{ type: 'adjustGold', delta: -choice.goldCost }]);
    }
    if (choice.fullHeal) {
      healPlayer(maxHp);
    }
    if (choice.effects?.length) {
      applyEffects(choice.effects);
    }

    if (choice.resultKey) {
      setPendingTrip({
        ...pendingTrip,
        outcomeText: t(choice.resultKey),
      });
    } else {
      finishTravel(pendingTrip.dest);
    }
  };

  // Deduplicated road segments connecting visible pins
  const roadSegments: Array<{ key: string; from: WorldMapNodeDef; to: WorldMapNodeDef; locked: boolean }> = [];
  const seenSeg = new Set<string>();
  const visById = new Map(visibleNodes.map((n) => [n.id, n]));
  for (const node of visibleNodes) {
    for (const targetId of node.connectedTo ?? []) {
      const other = visById.get(targetId);
      if (!other) continue;
      const segKey = [node.id, other.id].sort().join('--');
      if (seenSeg.has(segKey)) continue;
      seenSeg.add(segKey);
      roadSegments.push({
        key: segKey,
        from: node,
        to: other,
        locked: Boolean(node.lockedStub || other.lockedStub),
      });
    }
  }

  const isHere = Boolean(selectedNode && currentNode && selectedNode.id === currentNode.id);
  const canTravelSelected =
    worldMapMode === 'travel' &&
    Boolean(selectedNode) &&
    !selectedNode?.lockedStub &&
    !isHere;

  return (
    <div
      className="modal-backdrop"
      onClick={() => {
        if (pendingTrip) {
          if (pendingTrip.outcomeText) finishTravel(pendingTrip.dest);
          else skipPendingVignetteAndTravel();
        } else {
          openModal(null);
        }
      }}
    >
      <div className="world-map-modal" onClick={(e) => e.stopPropagation()}>
        <header className="world-map-header">
          <div>
            <h2 className="title-serif">{t('worldMap.title')}</h2>
            <p className="world-map-subtitle">
              {worldMapMode === 'travel'
                ? t('worldMap.travelSubtitle')
                : t('worldMap.viewOnlyHint')}
            </p>
          </div>
          <div className="modal-close-group">
            {worldMapMode === 'view' && (
              <button
                type="button"
                className="btn-tiny"
                onClick={() => openModal('journal')}
              >
                {t('worldMap.backToJournal')}
              </button>
            )}
            <span className="close-key-hint">[ESC]</span>
            <button
              type="button"
              className="btn-tiny"
              onClick={() => {
                if (pendingTrip) {
                  if (pendingTrip.outcomeText) finishTravel(pendingTrip.dest);
                  else skipPendingVignetteAndTravel();
                } else {
                  openModal(null);
                }
              }}
            >
              ✕
            </button>
          </div>
        </header>

        {/* Pixel Parchment Map Canvas */}
        <div className="world-map-parchment">
          <svg
            className="world-map-svg"
            viewBox="0 0 100 62"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {/* Subtle valley highlands & eastern sea silhouette (crisp stepped polygons) */}
            <polygon
              points="0,0 74,0 72,14 68,26 64,38 69,48 66,62 0,62"
              fill="#e4d1ad"
            />
            <polygon
              points="74,0 100,0 100,62 66,62 69,48 64,38 68,26 72,14"
              fill="#bfd5d6"
            />
            <polyline
              points="74,0 72,14 68,26 64,38 69,48 66,62"
              fill="none"
              stroke="#7a6852"
              strokeWidth="0.6"
              strokeDasharray="1.8 1.2"
            />
            {/* Inked ridge accents north of Alderbrook */}
            <polyline points="20,10 24,6 28,10" fill="none" stroke="#9e8768" strokeWidth="0.55" />
            <polyline points="35,9 39,5 43,9" fill="none" stroke="#9e8768" strokeWidth="0.55" />
            <polyline points="11,45 15,41 19,45" fill="none" stroke="#9e8768" strokeWidth="0.55" />

            {/* Connected road trails */}
            {roadSegments.map((seg) => (
              <line
                key={seg.key}
                x1={seg.from.mapX}
                y1={seg.from.mapY * 0.62}
                x2={seg.to.mapX}
                y2={seg.to.mapY * 0.62}
                stroke={seg.locked ? '#9a8970' : '#573d2c'}
                strokeWidth={seg.locked ? '0.6' : '0.85'}
                strokeDasharray={seg.locked ? '1.4 1.6' : '2.2 1.2'}
              />
            ))}
          </svg>

          <div className="world-map-compass" aria-hidden="true">
            <span>N</span>
            <span className="compass-cross">+</span>
          </div>

          {/* Route Pins */}
          {visibleNodes.map((node) => {
            const active = selectedNode?.id === node.id;
            const here = currentNode?.id === node.id;
            return (
              <button
                key={node.id}
                type="button"
                className={`world-map-pin ${active ? 'selected' : ''} ${here ? 'is-here' : ''} ${node.lockedStub ? 'is-locked' : ''}`}
                style={{ left: `${node.mapX}%`, top: `${node.mapY}%` }}
                onClick={() => setSelectedNodeId(node.id)}
              >
                <span className="world-map-pin-dot" />
                <span className="world-map-pin-label">
                  {t(node.nameKey)}
                  {here && <em className="pin-here-tag">{t('worldMap.here')}</em>}
                </span>
              </button>
            );
          })}

          {/* Optional Roadside Vignette Card Overlay (on inter-region fast travel) */}
          {pendingTrip && (
            <div className="road-vignette-backdrop">
              <div className="road-vignette-card">
                <span className="road-vignette-kicker">{t('worldMap.vignetteKicker')}</span>
                <h3 className="title-serif">{t(pendingTrip.vignette.titleKey)}</h3>

                {pendingTrip.outcomeText ? (
                  <>
                    <p className="road-vignette-body">{pendingTrip.outcomeText}</p>
                    <div className="road-vignette-choices">
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => finishTravel(pendingTrip.dest)}
                      >
                        {t('worldMap.continueJourney', { dest: t(pendingTrip.dest.nameKey) })}
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="road-vignette-body">{t(pendingTrip.vignette.bodyKey)}</p>
                    <div className="road-vignette-choices">
                      {pendingTrip.vignette.choices.map((ch) => {
                        const cost = ch.goldCost ?? 0;
                        const cannotAfford = cost > 0 && gold < cost;
                        return (
                          <button
                            key={ch.id}
                            type="button"
                            disabled={cannotAfford}
                            className={
                              ch.isSkip
                                ? 'road-choice-btn road-choice-skip'
                                : 'road-choice-btn'
                            }
                            onClick={() => handleVignetteChoice(ch)}
                          >
                            <span>{t(ch.labelKey)}</span>
                            {cost > 0 && (
                              <span
                                className={`road-choice-cost ${cannotAfford ? 'unaffordable' : ''}`}
                              >
                                {cannotAfford
                                  ? t('worldMap.needGold', { cost })
                                  : `${cost}g`}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                    <p className="road-vignette-esc-hint">{t('worldMap.vignetteSkipHint')}</p>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Detail Plaque */}
        {selectedNode && (
          <footer className="world-map-footer">
            <div className="world-map-detail">
              <div className="world-map-detail-top">
                <strong className="title-serif">{t(selectedNode.nameKey)}</strong>
                <span className="world-map-region-pill">{t(selectedNode.regionKey)}</span>
              </div>
              <p className="world-map-desc">
                {selectedNode.lockedStub && selectedNode.lockedHintKey
                  ? t(selectedNode.lockedHintKey)
                  : t(selectedNode.subtitleKey)}
              </p>
            </div>
            <div className="world-map-actions">
              {selectedNode.lockedStub ? (
                <span className="world-map-status-pill locked">{t('worldMap.roadAhead')}</span>
              ) : isHere ? (
                <span className="world-map-status-pill here">{t('worldMap.currentStop')}</span>
              ) : worldMapMode === 'view' ? (
                <span className="world-map-status-pill view">{t('worldMap.signpostRequired')}</span>
              ) : (
                <button
                  type="button"
                  className="btn-primary"
                  disabled={!canTravelSelected}
                  onClick={() => handleStartTravel(selectedNode)}
                >
                  {t('worldMap.travelBtn')}
                </button>
              )}
            </div>
          </footer>
        )}
      </div>
    </div>
  );
}
