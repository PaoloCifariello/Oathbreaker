import { useCallback, useEffect, useMemo, useState } from 'react';
import { audioSystem } from '@/game/systems/AudioSystem';
import { useI18n } from '@/i18n/useI18n';
import { useGameStore } from '@/store/gameStore';
import { getLoadedAsset } from '@/systems/assets';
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

const DEFAULT_PARCHMENT_URL = '/assets/packs/worldMapSignposts/maps/aurelia_parchment.png';

/** Crisp 10x10 pixel landmark glyphs for World Map pins (zero smooth vector curves) */
function LandmarkPinIcon({ nodeId, locked }: { nodeId: string; locked?: boolean }) {
  if (nodeId.includes('vault') || nodeId.includes('old_mill')) {
    // Vault crimson seal / stone arch glyph
    return (
      <svg className="pin-pixel-svg" viewBox="0 0 10 10" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="2" y="1" width="6" height="8" fill="#5e1b22" />
        <rect x="3" y="2" width="4" height="6" fill="#c9404b" />
        <rect x="4" y="4" width="2" height="4" fill="#261a1e" />
        <rect x="4" y="2" width="2" height="1" fill="#ffd980" />
      </svg>
    );
  }
  if (nodeId.includes('quay')) {
    // Coastal anchor glyph
    return (
      <svg className="pin-pixel-svg" viewBox="0 0 10 10" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="4" y="1" width="2" height="2" fill="#d9e8f5" />
        <rect x="4" y="3" width="2" height="5" fill="#89b4cf" />
        <rect x="2" y="4" width="6" height="1" fill="#d9e8f5" />
        <rect x="2" y="7" width="2" height="1" fill="#d9e8f5" />
        <rect x="6" y="7" width="2" height="1" fill="#d9e8f5" />
        <rect x="3" y="8" width="4" height="1" fill="#89b4cf" />
      </svg>
    );
  }
  if (nodeId.includes('coast') || nodeId.includes('harbor')) {
    // Lighthouse beacon glyph
    return (
      <svg className="pin-pixel-svg" viewBox="0 0 10 10" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="3" y="1" width="4" height="2" fill={locked ? '#8d806d' : '#c9563c'} />
        <rect x="4" y="3" width="2" height="1" fill={locked ? '#c4b8a2' : '#ffe380'} />
        <rect x="3" y="4" width="4" height="4" fill={locked ? '#d4c8b4' : '#f5ebd4'} />
        <rect x="2" y="8" width="6" height="1" fill="#4a3728" />
      </svg>
    );
  }
  // Village hearth diamond glyph (Alderbrook default)
  return (
    <svg className="pin-pixel-svg" viewBox="0 0 10 10" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="4" y="1" width="2" height="1" fill="#ffe699" />
      <rect x="3" y="2" width="4" height="2" fill="#e8a941" />
      <rect x="2" y="4" width="6" height="2" fill="#cf6c36" />
      <rect x="3" y="6" width="4" height="2" fill="#a8432d" />
      <rect x="4" y="8" width="2" height="1" fill="#6b231b" />
    </svg>
  );
}

/** Samples discrete pixel-snapped sepia ink dots along a gentle curved quadratic road between two pins */
function sampleCurvedInkDots(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): Array<{ x: number; y: number }> {
  const mx = (x0 + x1) * 0.5;
  const my = (y0 + y1) * 0.5;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dist = Math.hypot(dx, dy) || 1;
  // Gentle perpendicular bend so trails follow organic valleys/coasts rather than rigid ruler lines
  const bend = Math.min(18, dist * 0.14) * (dy >= 0 ? -1 : 1);
  const cx = mx + (-dy / dist) * bend;
  const cy = my + (dx / dist) * bend;

  const spacing = 6;
  const steps = Math.max(4, Math.floor(dist / spacing));
  const dots: Array<{ x: number; y: number }> = [];
  for (let i = 2; i <= steps - 2; i++) {
    const t = i / steps;
    const inv = 1 - t;
    const px = inv * inv * x0 + 2 * inv * t * cx + t * t * x1;
    const py = inv * inv * y0 + 2 * inv * t * cy + t * t * y1;
    dots.push({ x: Math.round(px), y: Math.round(py) });
  }
  return dots;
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

  const parchmentSrc = useMemo(() => {
    const loaded = getLoadedAsset('aurelia_parchment');
    if (loaded) {
      return `/assets/packs/${loaded.packFolder}/${loaded.manifest.sheet}`;
    }
    return DEFAULT_PARCHMENT_URL;
  }, []);

  const allNodes = useMemo(() => getWorldMapNodes(), []);
  const currentNode = useMemo(() => getWorldMapNodeForMapId(currentMapId) ?? null, [currentMapId]);
  const discoveredSet = useMemo(() => new Set(mapState.discoveredNodes), [mapState.discoveredNodes]);

  const visibleNodes = useMemo(
    () => allNodes.filter((n) => n.lockedStub || discoveredSet.has(n.id)),
    [allNodes, discoveredSet],
  );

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

  // Deduplicated curved sepia ink trails in exact 320x180 pixel space
  const roadTrails: Array<{
    key: string;
    dots: Array<{ x: number; y: number }>;
    locked: boolean;
  }> = [];
  const seenSeg = new Set<string>();
  const visById = new Map(visibleNodes.map((n) => [n.id, n]));
  for (const node of visibleNodes) {
    for (const targetId of node.connectedTo ?? []) {
      const other = visById.get(targetId);
      if (!other) continue;
      const segKey = [node.id, other.id].sort().join('--');
      if (seenSeg.has(segKey)) continue;
      seenSeg.add(segKey);
      roadTrails.push({
        key: segKey,
        dots: sampleCurvedInkDots(
          (node.mapX / 100) * 320,
          (node.mapY / 100) * 180,
          (other.mapX / 100) * 320,
          (other.mapY / 100) * 180,
        ),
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

        {/* Locked 16:9 Pixel-Art Parchment Map Container (320x180 nearest-neighbor PNG) */}
        <div className="world-map-parchment">
          <img
            src={parchmentSrc}
            alt={t('worldMap.title')}
            className="world-map-parchment-img"
            draggable={false}
          />

          {/* Subtle curved pixel-dotted sepia ink trails aligned to 320x180 */}
          <svg
            className="world-map-routes-svg"
            viewBox="0 0 320 180"
            preserveAspectRatio="none"
            shapeRendering="crispEdges"
            aria-hidden="true"
          >
            {roadTrails.map((trail) => (
              <g key={trail.key}>
                {trail.dots.map((dot, idx) => (
                  <rect
                    key={idx}
                    x={dot.x}
                    y={dot.y}
                    width={trail.locked ? 1.5 : 2}
                    height={trail.locked ? 1.5 : 2}
                    fill={trail.locked ? '#877257' : '#4a3222'}
                    opacity={trail.locked ? 0.62 : 0.85}
                  />
                ))}
              </g>
            ))}
          </svg>

          {/* Distinct Pixel Landmark Pins + Offset Parchment Ribbon Labels */}
          {visibleNodes.map((node) => {
            const active = selectedNode?.id === node.id;
            const here = currentNode?.id === node.id;
            const labelAbove = node.id === 'node_old_mill_woods';
            return (
              <button
                key={node.id}
                type="button"
                className={`world-map-pin ${active ? 'selected' : ''} ${here ? 'is-here' : ''} ${node.lockedStub ? 'is-locked' : ''} ${labelAbove ? 'label-above' : ''}`}
                style={{ left: `${node.mapX}%`, top: `${node.mapY}%` }}
                onClick={() => setSelectedNodeId(node.id)}
              >
                <span className="world-map-pin-badge">
                  <LandmarkPinIcon nodeId={node.id} locked={node.lockedStub} />
                </span>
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
                        className="btn-primary-embark btn-world-travel"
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
                  className="btn-primary-embark btn-world-travel"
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
