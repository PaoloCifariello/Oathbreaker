import { useMemo, useState } from 'react';
import { CLOAK_RAMPS, OUTFIT_RAMPS } from '@/data/palettes';
import { ITEM_REGISTRY } from '@/data/registries';
import { renderCharacterPreviewDataUrl } from '@/game/art/characterCompositor';
import { useI18n } from '@/i18n/useI18n';
import { useGameStore } from '@/store/gameStore';
import { useAssetsReady } from '@/systems/assets';
import type { CharacterAppearance, Direction, GearSlot, ItemDefinition } from '@/types/game';
import { ItemPixelIcon, SlotPixelIcon } from './PixelIcons';

export interface VisualShopModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  greeting?: string;
  stockIds: string[];
  enableDyeVat?: boolean;
  dyeCost?: number;
  /** Optional curated subset of OUTFIT_RAMPS indices to display in the Dye Vat */
  allowedOutfitDyeIndices?: number[];
  /** Optional curated subset of CLOAK_RAMPS indices to display in the Dye Vat */
  allowedCloakDyeIndices?: number[];
}

type ShopCategory = 'all' | 'weapon' | 'armor' | 'headgear' | 'cloak' | 'consumable';

const DIRS: Direction[] = ['down', 'left', 'up', 'right'];

function isGearSlot(slot: ItemDefinition['slot']): slot is GearSlot {
  return slot === 'weapon' || slot === 'armor' || slot === 'headgear' || slot === 'cloak';
}

function shortBlurb(text: string): string {
  const first = text.split(/(?<=[.!?])\s+/)[0] ?? text;
  const words = first.split(/\s+/);
  if (words.length <= 12) return first;
  return `${words.slice(0, 11).join(' ')}…`;
}

function formatSigned(val: number): string {
  return val > 0 ? `+${val}` : `${val}`;
}

/**
 * Reusable visual try-on shop shell for any town outfitter, armorer, or future DLC merchant.
 * Features live hover/select sprite try-on, Front/Side/Back + Idle/Drawn stance toggle,
 * real pixel item icons, and accurate slot-relative stat deltas.
 */
export function VisualShopModal({
  open,
  onClose,
  title,
  greeting,
  stockIds,
  enableDyeVat = false,
  dyeCost = 12,
  allowedOutfitDyeIndices,
  allowedCloakDyeIndices,
}: VisualShopModalProps) {
  const { t } = useI18n();
  const assetsReady = useAssetsReady();
  const gold = useGameStore((s) => s.gold);
  const appearance = useGameStore((s) => s.appearance);
  const inventory = useGameStore((s) => s.inventory);
  const equipped = useGameStore((s) => s.equipped);
  const buyItem = useGameStore((s) => s.buyItem);
  const equipItem = useGameStore((s) => s.equipItem);
  const dyeGear = useGameStore((s) => s.dyeGear);

  const [tab, setTab] = useState<'shop' | 'dye'>('shop');
  const [category, setCategory] = useState<ShopCategory>('all');
  const [dirIdx, setDirIdx] = useState(0);
  const [drawnStance, setDrawnStance] = useState(true);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [hoveredItemId, setHoveredItemId] = useState<string | null>(null);
  const [previewDye, setPreviewDye] = useState<{ target: 'tunic' | 'cloak'; idx: number } | null>(
    null,
  );
  const [selectedDye, setSelectedDye] = useState<{ target: 'tunic' | 'cloak'; idx: number } | null>(
    null,
  );

  const stockItems = useMemo(
    () => stockIds.map((id) => ITEM_REGISTRY[id]).filter((d): d is ItemDefinition => Boolean(d)),
    [stockIds],
  );

  const availableCategories = useMemo(() => {
    const order: Array<Exclude<ShopCategory, 'all'>> = [
      'weapon',
      'armor',
      'headgear',
      'cloak',
      'consumable',
    ];
    const present = new Set(stockItems.map((i) => i.slot));
    return ['all', ...order.filter((c) => present.has(c))] as ShopCategory[];
  }, [stockItems]);

  const filteredItems = useMemo(
    () => (category === 'all' ? stockItems : stockItems.filter((i) => i.slot === category)),
    [stockItems, category],
  );

  const activeItemId = hoveredItemId ?? selectedItemId ?? filteredItems[0]?.id ?? null;
  const activeItem = activeItemId ? ITEM_REGISTRY[activeItemId] : undefined;
  const activeDye = previewDye ?? selectedDye;

  // Build live try-on appearance without mutating real player appearance!
  const previewAppearance = useMemo<CharacterAppearance>(() => {
    const next: CharacterAppearance = { ...appearance };
    if (tab === 'shop' && activeItem && isGearSlot(activeItem.slot)) {
      if (activeItem.slot === 'weapon') {
        next.weapon = activeItem.visualWeapon ?? next.weapon;
      } else if (activeItem.slot === 'armor') {
        if (activeItem.visualOutfitColorIndex !== undefined) {
          next.outfitColorIndex = activeItem.visualOutfitColorIndex;
        }
        next.outfitStyle = activeItem.visualOutfitStyle ?? 'tunic';
        next.hasPauldrons = activeItem.visualPauldrons ?? false;
      } else if (activeItem.slot === 'headgear') {
        next.accessory = activeItem.visualAccessory ?? 'none';
      } else if (activeItem.slot === 'cloak') {
        next.cloakColorIndex = activeItem.visualCloakColorIndex ?? 0;
        next.cloakStyle = activeItem.visualCloakStyle ?? 'cape';
      }
    } else if (tab === 'dye' && activeDye) {
      if (activeDye.target === 'tunic') {
        next.outfitColorIndex = activeDye.idx;
      } else if (activeDye.target === 'cloak' && equipped.cloak) {
        next.cloakColorIndex = activeDye.idx;
      }
    }
    return next;
  }, [appearance, tab, activeItem, activeDye, equipped.cloak]);

  const previewDir = DIRS[dirIdx]!;
  const previewUrl = useMemo(
    () =>
      assetsReady
        ? renderCharacterPreviewDataUrl(previewAppearance, previewDir, 0, 5, {
            sheathed: !drawnStance,
            isPlayer: true,
          })
        : null,
    [previewAppearance, previewDir, drawnStance, assetsReady],
  );

  if (!open) return null;

  const getSlotCompare = (item: ItemDefinition) => {
    if (!isGearSlot(item.slot)) return null;
    const eqId = equipped[item.slot];
    const eqInst = eqId ? inventory.find((i) => i.instanceId === eqId) : undefined;
    const eqDef = eqInst ? ITEM_REGISTRY[eqInst.itemId] : undefined;

    const eqAtk =
      (eqDef?.attackBonus ?? 0) + (eqDef?.slot === 'weapon' ? (eqInst?.upgradeLevel ?? 0) * 3 : 0);
    const eqDefVal =
      (eqDef?.defenseBonus ?? 0) + (eqDef?.slot === 'armor' ? (eqInst?.upgradeLevel ?? 0) * 2 : 0);
    const eqRune = eqDef?.runeBonus ?? 0;
    const eqStealth = eqDef?.stealth ?? 0;
    const newAtk = item.attackBonus ?? 0;
    const newDef = item.defenseBonus ?? 0;
    const newRune = item.runeBonus ?? 0;
    const newStealth = item.stealth ?? 0;

    const atkDelta = newAtk - eqAtk;
    const defDelta = newDef - eqDefVal;
    const runeDelta = newRune - eqRune;
    const stealthDelta = newStealth - eqStealth;
    const isEquippedItem = eqInst?.itemId === item.id;
    const ownedInst = inventory.find((i) => i.itemId === item.id);

    // Pick single headline stat delta for compact grid card (4-stat ceiling: ATK / DEF / RUNE / STEALTH)
    let primaryStat: 'ATK' | 'DEF' | 'RUNE' | 'STEALTH' | null = null;
    let primaryDelta = 0;
    let curVal = 0;
    let nextVal = 0;

    if (item.slot === 'weapon') {
      primaryStat = 'ATK';
      primaryDelta = atkDelta;
      curVal = eqAtk;
      nextVal = newAtk;
    } else if (newRune > 0 || eqRune > 0) {
      primaryStat = 'RUNE';
      primaryDelta = runeDelta;
      curVal = eqRune;
      nextVal = newRune;
    } else if (newDef > 0 || eqDefVal > 0) {
      primaryStat = 'DEF';
      primaryDelta = defDelta;
      curVal = eqDefVal;
      nextVal = newDef;
    } else if (newStealth !== 0 || eqStealth !== 0) {
      primaryStat = 'STEALTH';
      primaryDelta = stealthDelta;
      curVal = eqStealth;
      nextVal = newStealth;
    } else if (newAtk > 0 || eqAtk > 0) {
      primaryStat = 'ATK';
      primaryDelta = atkDelta;
      curVal = eqAtk;
      nextVal = newAtk;
    }

    return {
      isEquippedItem,
      ownedInst,
      atkDelta,
      defDelta,
      runeDelta,
      stealthDelta,
      eqAtk,
      eqDefVal,
      eqRune,
      eqStealth,
      newAtk,
      newDef,
      newRune,
      newStealth,
      primaryStat,
      primaryDelta,
      curVal,
      nextVal,
    };
  };

  const activeCompare = activeItem ? getSlotCompare(activeItem) : null;
  const hasPreviewActive =
    (tab === 'shop' && Boolean(hoveredItemId || selectedItemId)) ||
    (tab === 'dye' && Boolean(previewDye || selectedDye));

  const resetPreview = () => {
    setHoveredItemId(null);
    setSelectedItemId(null);
    setPreviewDye(null);
    setSelectedDye(null);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="rpg-sheet-modal" onClick={(e) => e.stopPropagation()}>
        <header className="sheet-header">
          <div>
            <h2 className="title-serif">{title}</h2>
            <div className="sheet-stat-strip">
              <span className="gold-inline">{gold}g</span>
              {greeting && (
                <>
                  <span className="strip-dot">·</span>
                  <span className="shop-header-greeting">{greeting}</span>
                </>
              )}
            </div>
          </div>
          <div className="modal-close-group">
            <span className="close-key-hint">[ESC]</span>
            <button type="button" className="btn-tiny" onClick={onClose}>
              ✕
            </button>
          </div>
        </header>

        <nav className="sheet-tabs">
          <button
            type="button"
            className={`sheet-tab ${tab === 'shop' ? 'active' : ''}`}
            onClick={() => setTab('shop')}
          >
            {t('shop.tab.gear')}
          </button>
          {enableDyeVat && (
            <button
              type="button"
              className={`sheet-tab ${tab === 'dye' ? 'active' : ''}`}
              onClick={() => setTab('dye')}
            >
              {t('shop.tab.dye', { cost: dyeCost })}
            </button>
          )}
        </nav>

        <div className="visual-shop-layout">
          {/* LEFT (~1/3): Interactive Live Try-On Dressing Room */}
          <aside className="shop-dressing-col">
            <div className="doll-frame shop-mirror-frame">
              <div className="mirror-topbar">
                <span className="mirror-badge">
                  {hasPreviewActive ? t('shop.previewing') : t('creator.dir.' + previewDir)}
                </span>
                {hasPreviewActive && (
                  <button type="button" className="btn-micro" onClick={resetPreview}>
                    ↺ {t('shop.resetPreview')}
                  </button>
                )}
              </div>

              <div className="doll-stage">
                <div className="doll-pedestal-shadow" />
                {previewUrl && <img src={previewUrl} alt="Try-on preview" className="doll-sprite" />}
              </div>

              <div className="mirror-controls-row">
                <button
                  type="button"
                  className="btn-tiny"
                  onClick={() => setDirIdx((d) => (d + 3) % 4)}
                  title="Turn left"
                >
                  ◀
                </button>
                <span className="turn-label">{t(`creator.dir.${previewDir}`)}</span>
                <button
                  type="button"
                  className="btn-tiny"
                  onClick={() => setDirIdx((d) => (d + 1) % 4)}
                  title="Turn right"
                >
                  ▶
                </button>
                <button
                  type="button"
                  className={`btn-micro stance-chip ${drawnStance ? 'active' : ''}`}
                  onClick={() => setDrawnStance((v) => !v)}
                >
                  {drawnStance ? t('shop.stance.drawn') : t('shop.stance.idle')}
                </button>
              </div>
            </div>

            {/* Selected Item Detail & Action Footer */}
            {tab === 'shop' && activeItem && (
              <div className="shop-inspector-card">
                <div className="inspector-head">
                  <strong className="inspector-name">{activeItem.name}</strong>
                  <div className="inspector-tags">
                    <span className="slot-tag">
                      {activeItem.slot === 'consumable'
                        ? t('shop.cat.consumable')
                        : t(`gear.slot.${activeItem.slot}`, undefined, activeItem.slot)}
                    </span>
                  </div>
                </div>
                <p className="inspector-line">{shortBlurb(activeItem.description)}</p>

                {activeCompare && (
                  <div className="inspector-stats-block">
                    {activeCompare.primaryStat && (
                      <div className="inspector-compare">
                        <span>
                          {activeCompare.primaryStat === 'STEALTH'
                            ? t('stat.stealth')
                            : activeCompare.primaryStat === 'RUNE'
                              ? t('stat.rune')
                              : activeCompare.primaryStat}{' '}
                          {activeCompare.curVal} → {activeCompare.nextVal}
                        </span>
                        <span
                          className={
                            activeCompare.primaryDelta > 0
                              ? 'delta-up'
                              : activeCompare.primaryDelta < 0
                                ? 'delta-down'
                                : 'delta-even'
                          }
                        >
                          {activeCompare.primaryDelta > 0
                            ? `(+${activeCompare.primaryDelta})`
                            : activeCompare.primaryDelta < 0
                              ? `(${activeCompare.primaryDelta})`
                              : `(${t('shop.sameStats')})`}
                        </span>
                      </div>
                    )}
                    {activeCompare.primaryStat !== 'DEF' &&
                      (activeCompare.newDef > 0 || activeCompare.eqDefVal > 0) && (
                        <div className="inspector-compare">
                          <span>
                            DEF {activeCompare.eqDefVal} → {activeCompare.newDef}
                          </span>
                          <span
                            className={
                              activeCompare.defDelta > 0
                                ? 'delta-up'
                                : activeCompare.defDelta < 0
                                  ? 'delta-down'
                                  : 'delta-even'
                            }
                          >
                            {activeCompare.defDelta !== 0
                              ? `(${formatSigned(activeCompare.defDelta)})`
                              : `(${t('shop.sameStats')})`}
                          </span>
                        </div>
                      )}
                    {activeCompare.primaryStat !== 'STEALTH' &&
                      (activeCompare.newStealth !== 0 || activeCompare.eqStealth !== 0) && (
                        <div className="inspector-compare">
                          <span>
                            {t('stat.stealth')} {formatSigned(activeCompare.eqStealth)} →{' '}
                            {formatSigned(activeCompare.newStealth)}
                          </span>
                          <span
                            className={
                              activeCompare.stealthDelta > 0
                                ? 'delta-up'
                                : activeCompare.stealthDelta < 0
                                  ? 'delta-down'
                                  : 'delta-even'
                            }
                          >
                            {activeCompare.stealthDelta !== 0
                              ? `(${formatSigned(activeCompare.stealthDelta)})`
                              : `(${t('shop.sameStats')})`}
                          </span>
                        </div>
                      )}
                    {activeCompare.primaryStat !== 'RUNE' &&
                      (activeCompare.newRune > 0 || activeCompare.eqRune > 0) && (
                        <div className="inspector-compare">
                          <span>
                            {t('stat.rune')} +{activeCompare.eqRune} → +{activeCompare.newRune}
                          </span>
                          <span
                            className={
                              activeCompare.runeDelta > 0
                                ? 'delta-up'
                                : activeCompare.runeDelta < 0
                                  ? 'delta-down'
                                  : 'delta-even'
                            }
                          >
                            {activeCompare.runeDelta !== 0
                              ? `(${formatSigned(activeCompare.runeDelta)})`
                              : `(${t('shop.sameStats')})`}
                          </span>
                        </div>
                      )}
                  </div>
                )}

                {activeItem.slot === 'weapon' && activeItem.skillName && (
                  <div className="inspector-weapon-skill">
                    {t('gear.skill', { name: activeItem.skillName })}
                    {activeItem.nativeBurstKey ? ` · ${t(activeItem.nativeBurstKey)}` : ''}
                  </div>
                )}

                {activeItem.healAmount && (
                  <div className="inspector-compare">
                    <span className="delta-up">+{activeItem.healAmount} HP</span>
                  </div>
                )}

                <div className="inspector-cta">
                  {activeCompare?.isEquippedItem ? (
                    <span className="equipped-badge full-badge">{t('shop.equipped')}</span>
                  ) : activeCompare?.ownedInst ? (
                    <button
                      type="button"
                      className="btn-primary-embark btn-shop-action"
                      onClick={() => equipItem(activeCompare.ownedInst!.instanceId)}
                    >
                      {t('shop.equip')}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn-primary-embark btn-shop-action"
                      disabled={gold < activeItem.value}
                      onClick={() => buyItem(activeItem.id)}
                    >
                      {t('shop.buy', { cost: activeItem.value })}
                    </button>
                  )}
                </div>
              </div>
            )}

            {tab === 'dye' && activeDye && (
              <div className="shop-inspector-card">
                <div className="inspector-head">
                  <strong className="inspector-name">
                    {(activeDye.target === 'tunic' ? OUTFIT_RAMPS : CLOAK_RAMPS)[activeDye.idx]
                      ?.name ?? ''}
                  </strong>
                  <span className="slot-tag">
                    {activeDye.target === 'tunic' ? t('gear.slot.armor') : t('gear.slot.cloak')}
                  </span>
                </div>
                <div className="inspector-cta">
                  <button
                    type="button"
                    className="btn-primary-embark btn-shop-action"
                    disabled={
                      gold < dyeCost || (activeDye.target === 'cloak' && !equipped.cloak)
                    }
                    onClick={() => dyeGear(activeDye.target, activeDye.idx, dyeCost)}
                  >
                    {t('shop.applyDye', { cost: dyeCost })}
                  </button>
                </div>
              </div>
            )}
          </aside>

          {/* RIGHT (~2/3): Category Pills + Compact 3-4 Column Visual Pixel Grid */}
          <section className="shop-browser-col">
            {tab === 'shop' ? (
              <>
                <div className="shop-category-bar">
                  {availableCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className={`shop-cat-pill ${category === cat ? 'active' : ''}`}
                      onClick={() => {
                        setCategory(cat);
                        setSelectedItemId(null);
                      }}
                    >
                      {cat !== 'all' && cat !== 'consumable' && (
                        <SlotPixelIcon slot={cat} size={13} />
                      )}
                      <span>{t(`shop.cat.${cat}`)}</span>
                    </button>
                  ))}
                </div>

                <div className="shop-item-grid">
                  {filteredItems.map((item) => {
                    const cmp = getSlotCompare(item);
                    const isSelected = activeItem?.id === item.id;
                    const canAfford = gold >= item.value;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`shop-tile ${isSelected ? 'selected' : ''} ${
                          cmp?.isEquippedItem ? 'is-equipped' : ''
                        }`}
                        onMouseEnter={() => setHoveredItemId(item.id)}
                        onMouseLeave={() => setHoveredItemId(null)}
                        onClick={() => setSelectedItemId(item.id)}
                      >
                        <div className="shop-tile-top">
                          <div className="shop-tile-icon">
                            <ItemPixelIcon item={item} size={26} />
                          </div>
                          {cmp?.primaryStat && !cmp.isEquippedItem && (
                            <span
                              className={`tile-delta-pill ${
                                cmp.primaryDelta > 0
                                  ? 'delta-up'
                                  : cmp.primaryDelta < 0
                                    ? 'delta-down'
                                    : 'delta-even'
                              }`}
                            >
                              {cmp.primaryDelta > 0
                                ? `+${cmp.primaryDelta} ${
                                    cmp.primaryStat === 'STEALTH'
                                      ? t('stat.stealth')
                                      : cmp.primaryStat === 'RUNE'
                                        ? t('stat.rune')
                                        : cmp.primaryStat
                                  }`
                                : cmp.primaryDelta < 0
                                  ? `${cmp.primaryDelta} ${
                                      cmp.primaryStat === 'STEALTH'
                                        ? t('stat.stealth')
                                        : cmp.primaryStat === 'RUNE'
                                          ? t('stat.rune')
                                          : cmp.primaryStat
                                    }`
                                  : t('shop.sameStats')}
                            </span>
                          )}
                          {item.healAmount && (
                            <span className="tile-delta-pill delta-up">+{item.healAmount} HP</span>
                          )}
                        </div>

                        <div className="shop-tile-name">{item.name}</div>

                        <div className="shop-tile-foot">
                          {cmp?.isEquippedItem ? (
                            <span className="tile-badge-eq">{t('shop.equipped')}</span>
                          ) : cmp?.ownedInst ? (
                            <span className="tile-badge-owned">{t('shop.owned')}</span>
                          ) : (
                            <span className={`tile-price ${canAfford ? '' : 'unaffordable'}`}>
                              {item.value}g
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="dye-panel">
                <div>
                  <div className="field-label">{t('shop.dyeTunic', { cost: dyeCost })}</div>
                  <div className="dye-swatch-grid">
                    {OUTFIT_RAMPS.map((ramp, idx) => ({ ramp, idx }))
                      .filter(
                        ({ idx }) =>
                          !allowedOutfitDyeIndices || allowedOutfitDyeIndices.includes(idx),
                      )
                      .map(({ ramp, idx }) => {
                        const isCurrent = appearance.outfitColorIndex === idx;
                        const isSel = selectedDye?.target === 'tunic' && selectedDye.idx === idx;
                        return (
                          <button
                            key={ramp.name}
                            type="button"
                            className={`dye-tile ${isSel || isCurrent ? 'active' : ''}`}
                            onMouseEnter={() => setPreviewDye({ target: 'tunic', idx })}
                            onMouseLeave={() => setPreviewDye(null)}
                            onClick={() => setSelectedDye({ target: 'tunic', idx })}
                          >
                            <span
                              className="dye-swatch-block"
                              style={{
                                background: `linear-gradient(135deg, ${ramp.highlight} 0%, ${ramp.base} 55%, ${ramp.shadow} 100%)`,
                                borderColor: ramp.outline,
                              }}
                            />
                            <span className="dye-tile-name">{ramp.name}</span>
                            {isCurrent && (
                              <span className="tile-badge-owned">{t('shop.currentColor')}</span>
                            )}
                          </button>
                        );
                      })}
                  </div>
                </div>

                <div>
                  <div className="field-label">
                    {t('shop.dyeCloak', { cost: dyeCost })}{' '}
                    {!equipped.cloak && <span className="muted-slot">({t('shop.needCloak')})</span>}
                  </div>
                  <div className="dye-swatch-grid">
                    {CLOAK_RAMPS.map((ramp, idx) => ({ ramp, idx }))
                      .filter(
                        ({ idx }) =>
                          !allowedCloakDyeIndices || allowedCloakDyeIndices.includes(idx),
                      )
                      .map(({ ramp, idx }) => {
                        const isCurrent =
                          Boolean(equipped.cloak) && appearance.cloakColorIndex === idx;
                        const isSel = selectedDye?.target === 'cloak' && selectedDye.idx === idx;
                        return (
                          <button
                            key={ramp.name}
                            type="button"
                            className={`dye-tile ${isSel || isCurrent ? 'active' : ''}`}
                            disabled={!equipped.cloak}
                            onMouseEnter={() => setPreviewDye({ target: 'cloak', idx })}
                            onMouseLeave={() => setPreviewDye(null)}
                            onClick={() => setSelectedDye({ target: 'cloak', idx })}
                          >
                            <span
                              className="dye-swatch-block"
                              style={{
                                background: `linear-gradient(135deg, ${ramp.highlight} 0%, ${ramp.base} 55%, ${ramp.shadow} 100%)`,
                                borderColor: ramp.outline,
                              }}
                            />
                            <span className="dye-tile-name">{ramp.name}</span>
                            {isCurrent && (
                              <span className="tile-badge-owned">{t('shop.currentColor')}</span>
                            )}
                          </button>
                        );
                      })}
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
