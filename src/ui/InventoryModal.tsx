import { useMemo, useState } from 'react';
import { ITEM_REGISTRY as ITEM_BY_ID } from '@/data/registries';
import { renderCharacterPreviewDataUrl } from '@/game/art/characterCompositor';
import { useI18n } from '@/i18n/useI18n';
import { useGameStore } from '@/store/gameStore';
import { getDisciplineTracks, getTechniqueById } from '@/systems/abilities';
import { useAssetsReady } from '@/systems/assets';
import type { GearSlot, InventoryItemInstance, ItemDefinition } from '@/types/game';
import { ItemPixelIcon, RuneSocketPip, SlotPixelIcon, TechniquePixelIcon } from './PixelIcons';

const GEAR_SLOTS: GearSlot[] = ['weapon', 'armor', 'headgear', 'cloak'];

function isGearSlot(slot: ItemDefinition['slot']): slot is GearSlot {
  return slot === 'weapon' || slot === 'armor' || slot === 'headgear' || slot === 'cloak';
}

function getItemAtk(def: ItemDefinition, inst: InventoryItemInstance): number {
  const base = def.attackBonus ?? 0;
  return def.slot === 'weapon' ? base + inst.upgradeLevel * 3 : base;
}

function getItemDef(def: ItemDefinition, inst: InventoryItemInstance): number {
  const base = def.defenseBonus ?? 0;
  return def.slot === 'armor' ? base + inst.upgradeLevel * 2 : base;
}

function formatSigned(val: number): string {
  return val > 0 ? `+${val}` : `${val}`;
}

export function InventoryModal() {
  const { t } = useI18n();
  const assetsReady = useAssetsReady();
  const activeModal = useGameStore((s) => s.activeModal);
  const openModal = useGameStore((s) => s.openModal);
  const tab = useGameStore((s) => s.inventoryTab);
  const setTab = useGameStore((s) => s.setInventoryTab);
  const playerName = useGameStore((s) => s.playerName);
  const appearance = useGameStore((s) => s.appearance);
  const inventory = useGameStore((s) => s.inventory);
  const equipped = useGameStore((s) => s.equipped);
  const gold = useGameStore((s) => s.gold);
  const hp = useGameStore((s) => s.hp);
  const maxHp = useGameStore((s) => s.maxHp);
  const equipItem = useGameStore((s) => s.equipItem);
  const unequipSlot = useGameStore((s) => s.unequipSlot);
  const useConsumable = useGameStore((s) => s.useConsumable);
  const getCombatStats = useGameStore((s) => s.getCombatStats);
  const unlockedTechniques = useGameStore((s) => s.unlockedTechniques);
  const equippedTechniques = useGameStore((s) => s.equippedTechniques);
  const techniqueTiers = useGameStore((s) => s.techniqueTiers);
  const equipTechnique = useGameStore((s) => s.equipTechnique);
  const unequipTechniqueSlot = useGameStore((s) => s.unequipTechniqueSlot);
  const getEffectiveTechniqueTier = useGameStore((s) => s.getEffectiveTechniqueTier);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [slotFilter, setSlotFilter] = useState<GearSlot | null>(null);

  const previewUrl = useMemo(
    () => (assetsReady ? renderCharacterPreviewDataUrl(appearance, 'down', 0, 5) : null),
    [appearance, assetsReady],
  );

  if (activeModal !== 'inventory') return null;

  const stats = getCombatStats();

  const gearCount = inventory.filter((inst) => {
    const def = ITEM_BY_ID[inst.itemId];
    return def ? isGearSlot(def.slot) : false;
  }).length;
  const itemCount = inventory.length - gearCount;

  const visibleItems = inventory.filter((inst) => {
    const def = ITEM_BY_ID[inst.itemId];
    if (!def) return false;
    if (slotFilter) return def.slot === slotFilter;
    if (tab === 'gear') return isGearSlot(def.slot);
    if (tab === 'items') return !isGearSlot(def.slot);
    return true;
  });

  // Group items cleanly by category dividers when viewing Gear or All without a single slot filter
  const groupedSections = (() => {
    if (slotFilter) {
      return [
        {
          key: slotFilter,
          title: t(`gear.group.${slotFilter}`),
          items: visibleItems,
        },
      ];
    }
    if (tab === 'items') {
      return [
        {
          key: 'items',
          title: '',
          items: visibleItems,
        },
      ];
    }
    const sections: Array<{ key: string; title: string; items: InventoryItemInstance[] }> = [];
    for (const slot of GEAR_SLOTS) {
      const bucket = visibleItems.filter((inst) => ITEM_BY_ID[inst.itemId]?.slot === slot);
      if (bucket.length > 0) {
        sections.push({
          key: slot,
          title: t(`gear.group.${slot}`),
          items: bucket,
        });
      }
    }
    if (tab === 'all') {
      const nonGear = visibleItems.filter((inst) => {
        const def = ITEM_BY_ID[inst.itemId];
        return def ? !isGearSlot(def.slot) : false;
      });
      if (nonGear.length > 0) {
        sections.push({
          key: 'items',
          title: t('gear.group.items'),
          items: nonGear,
        });
      }
    }
    return sections;
  })();

  const getCompareDeltas = (
    inst: InventoryItemInstance,
    def: ItemDefinition,
  ): { atkDelta: number; defDelta: number; runeDelta: number; stealthDelta: number } | null => {
    if (!isGearSlot(def.slot)) return null;
    const eqId = equipped[def.slot];
    if (eqId === inst.instanceId) return null;

    const eqInst = eqId ? inventory.find((i) => i.instanceId === eqId) : undefined;
    const eqDef = eqInst ? ITEM_BY_ID[eqInst.itemId] : undefined;

    const curAtk = eqInst && eqDef ? getItemAtk(eqDef, eqInst) : 0;
    const curDef = eqInst && eqDef ? getItemDef(eqDef, eqInst) : 0;
    const curRune = eqDef?.runeBonus ?? 0;
    const curStealth = eqDef?.stealth ?? 0;
    return {
      atkDelta: getItemAtk(def, inst) - curAtk,
      defDelta: getItemDef(def, inst) - curDef,
      runeDelta: (def.runeBonus ?? 0) - curRune,
      stealthDelta: (def.stealth ?? 0) - curStealth,
    };
  };

  const handleLeftSlotClick = (slot: GearSlot) => {
    if (slotFilter === slot) {
      setSlotFilter(null);
      return;
    }
    if (tab === 'items' || tab === 'techniques') {
      setTab('gear');
    }
    setSlotFilter(slot);
  };

  const renderItemCard = (inst: InventoryItemInstance) => {
    const def = ITEM_BY_ID[inst.itemId];
    if (!def) return null;
    const isEquipped = Object.values(equipped).includes(inst.instanceId);
    const gear = isGearSlot(def.slot);
    const isSelected = selectedId === inst.instanceId;
    const showDesc = isSelected || hoveredId === inst.instanceId;
    const deltas = !isEquipped && isSelected ? getCompareDeltas(inst, def) : null;
    const totalAtk = getItemAtk(def, inst);
    const totalDef = getItemDef(def, inst);
    const runeVal = def.runeBonus ?? 0;
    const stealthVal = def.stealth ?? 0;
    const nativeBurst =
      def.slot === 'weapon' && def.nativeBurstKey ? t(def.nativeBurstKey) : null;

    return (
      <article
        key={inst.instanceId}
        className={`item-row item-row-compact ${isEquipped ? 'equipped' : ''} ${
          isSelected ? 'selected' : ''
        }`}
        onMouseEnter={() => setHoveredId(inst.instanceId)}
        onMouseLeave={() => setHoveredId((cur) => (cur === inst.instanceId ? null : cur))}
        onClick={() => setSelectedId(inst.instanceId)}
      >
        <div className="item-icon-badge">
          <ItemPixelIcon
            item={def}
            size={22}
            upgradeLevel={inst.upgradeLevel}
            rune={inst.rune}
          />
        </div>

        <div className="item-main">
          <div className="item-title-line">
            <strong>
              {def.name}
              {inst.upgradeLevel > 0 ? ` +${inst.upgradeLevel}` : ''}
            </strong>
            {inst.qty > 1 && <span className="qty-pill">×{inst.qty}</span>}
            {tab === 'all' && !slotFilter && (
              <span className="item-slot-chip">
                {t(`gear.slot.${def.slot}`, undefined, def.slot)}
              </span>
            )}
          </div>

          <div className="item-meta-line">
            {totalAtk > 0 && <span className="meta-stat">ATK +{totalAtk}</span>}
            {totalDef > 0 && <span className="meta-stat">DEF +{totalDef}</span>}
            {runeVal > 0 && (
              <span className="meta-stat meta-stat-rune">
                {t('stat.rune')} +{runeVal}
              </span>
            )}
            {stealthVal !== 0 && (
              <span
                className={`meta-stat ${
                  stealthVal > 0 ? 'meta-stat-stealth-pos' : 'meta-stat-stealth-neg'
                }`}
              >
                {t('stat.stealth')} {formatSigned(stealthVal)}
              </span>
            )}
            {def.healAmount && (
              <span className="meta-stat">{t('gear.heals', { amount: def.healAmount })}</span>
            )}
            {def.slot === 'weapon' && inst.rune !== 'none' && (
              <span className="meta-rune-inline">
                <RuneSocketPip rune={inst.rune} />
              </span>
            )}
            {def.slot === 'weapon' && def.skillName && (
              <span className="meta-skill">
                {t('gear.skill', { name: def.skillName })}
                {nativeBurst ? ` · ${nativeBurst}` : ''}
              </span>
            )}
            {deltas && (
              <span className="compare-deltas">
                {deltas.atkDelta !== 0 && (
                  <span className={deltas.atkDelta > 0 ? 'delta-up' : 'delta-down'}>
                    {formatSigned(deltas.atkDelta)} ATK
                  </span>
                )}
                {deltas.defDelta !== 0 && (
                  <span className={deltas.defDelta > 0 ? 'delta-up' : 'delta-down'}>
                    {formatSigned(deltas.defDelta)} DEF
                  </span>
                )}
                {deltas.runeDelta !== 0 && (
                  <span className={deltas.runeDelta > 0 ? 'delta-up' : 'delta-down'}>
                    {formatSigned(deltas.runeDelta)} {t('stat.rune')}
                  </span>
                )}
                {deltas.stealthDelta !== 0 && (
                  <span className={deltas.stealthDelta > 0 ? 'delta-up' : 'delta-down'}>
                    {formatSigned(deltas.stealthDelta)} {t('stat.stealth')}
                  </span>
                )}
                {deltas.atkDelta === 0 &&
                  deltas.defDelta === 0 &&
                  deltas.runeDelta === 0 &&
                  deltas.stealthDelta === 0 && (
                    <span className="delta-even">{t('gear.sameStats')}</span>
                  )}
              </span>
            )}
          </div>

          {showDesc && <p className="item-desc item-desc-inline">{def.description}</p>}
        </div>

        <div className="item-actions" onClick={(e) => e.stopPropagation()}>
          {gear &&
            (isEquipped ? (
              <span className="equipped-badge">{t('gear.equipped')}</span>
            ) : (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => equipItem(inst.instanceId)}
              >
                {t('gear.equip')}
              </button>
            ))}
          {def.slot === 'consumable' && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => useConsumable(inst.instanceId)}
            >
              {t('gear.use')}
            </button>
          )}
        </div>
      </article>
    );
  };

  return (
    <div className="modal-backdrop" onClick={() => openModal(null)}>
      <div className="rpg-sheet-modal" onClick={(e) => e.stopPropagation()}>
        <header className="sheet-header">
          <div>
            <h2 className="title-serif">{t('gear.title')}</h2>
            <div className="sheet-stat-strip">
              <span>
                HP {hp}/{maxHp}
              </span>
              <span className="strip-dot">·</span>
              <span>ATK {stats.attack}</span>
              <span className="strip-dot">·</span>
              <span>DEF {stats.defense}</span>
              {stats.runePower > 0 && (
                <>
                  <span className="strip-dot">·</span>
                  <span className="stat-rune-inline">
                    {t('stat.rune')} +{stats.runePower}
                  </span>
                </>
              )}
              {stats.stealth !== 0 && (
                <>
                  <span className="strip-dot">·</span>
                  <span
                    className={
                      stats.stealth > 0 ? 'stat-stealth-pos-inline' : 'stat-stealth-neg-inline'
                    }
                  >
                    {t('stat.stealth')} {formatSigned(stats.stealth)}
                  </span>
                </>
              )}
              <span className="strip-dot">·</span>
              <span className="gold-inline">{gold}g</span>
            </div>
          </div>
          <div className="modal-close-group">
            <span className="close-key-hint">[I / ESC]</span>
            <button type="button" className="btn-tiny" onClick={() => openModal(null)}>
              ✕
            </button>
          </div>
        </header>

        <nav className="sheet-tabs">
          <button
            type="button"
            className={`sheet-tab ${tab === 'all' && !slotFilter ? 'active' : ''}`}
            onClick={() => {
              setSlotFilter(null);
              setTab('all');
            }}
          >
            {t('gear.tab.all')} ({inventory.length})
          </button>
          <button
            type="button"
            className={`sheet-tab ${tab === 'gear' && !slotFilter ? 'active' : ''}`}
            onClick={() => {
              setSlotFilter(null);
              setTab('gear');
            }}
          >
            {t('gear.tab.gear')} ({gearCount})
          </button>
          <button
            type="button"
            className={`sheet-tab ${tab === 'items' && !slotFilter ? 'active' : ''}`}
            onClick={() => {
              setSlotFilter(null);
              setTab('items');
            }}
          >
            {t('gear.tab.items')} ({itemCount})
          </button>
          {(unlockedTechniques.length > 0 || tab === 'techniques') && (
            <button
              type="button"
              className={`sheet-tab ${tab === 'techniques' ? 'active' : ''}`}
              onClick={() => {
                setSlotFilter(null);
                setTab('techniques');
              }}
            >
              {t('gear.tab.techniques')} ({unlockedTechniques.length})
            </button>
          )}
        </nav>

        {tab === 'techniques' ? (
          <div className="gear-layout">
            {/* Left: Hero Pedestal + 3 Equipped Active Technique Slots + Active Passive Forms */}
            <aside className="gear-doll-col">
              <div className="doll-frame">
                <div className="doll-hero-name">{playerName}</div>
                <div className="doll-stage">
                  <div className="doll-pedestal-shadow" />
                  {previewUrl && <img src={previewUrl} alt={playerName} className="doll-sprite" />}
                </div>
              </div>

              <div className="tech-slots-box">
                <div className="field-label">{t('tech.slotsHeading')}</div>
                {([0, 1, 2] as const).map((slotIdx) => {
                  const techId = equippedTechniques[slotIdx];
                  const techDef = techId ? getTechniqueById(techId) : undefined;
                  return (
                    <div key={slotIdx} className="slot-row">
                      <div className="slot-icon-box tech-slot-key">
                        <span className="keycap-sm">{slotIdx + 1}</span>
                      </div>
                      <div className="slot-text-col">
                        <div className="slot-value">
                          {techId ? (
                            <span>
                              {techDef ? t(techDef.nameKey, undefined, techDef.id) : techId}
                            </span>
                          ) : (
                            <span className="muted-slot">{t('tech.emptySlot')}</span>
                          )}
                        </div>
                      </div>
                      {techId && (
                        <button
                          type="button"
                          className="btn-micro"
                          onClick={() => unequipTechniqueSlot(slotIdx)}
                        >
                          {t('tech.clearSlot')}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="tech-forms-box">
                <div className="field-label">{t('tech.formsHeading')}</div>
                {(() => {
                  const unlockedForms = unlockedTechniques
                    .map((id) => ({ id, def: getTechniqueById(id) }))
                    .filter((entry) => entry.def?.kind === 'passive_form');
                  if (unlockedForms.length === 0) {
                    return <p className="muted-slot tech-empty-note">{t('tech.noForms')}</p>;
                  }
                  return unlockedForms.map(({ id, def }) => (
                    <div key={id} className="slot-row">
                      <div className="slot-icon-box">
                        <TechniquePixelIcon iconId={def?.iconId ?? id} size={16} />
                      </div>
                      <div className="slot-text-col">
                        <div className="slot-value">
                          {def ? t(def.nameKey, undefined, def.id) : id}
                        </div>
                      </div>
                    </div>
                  ));
                })()}
              </div>
            </aside>

            {/* Right: Registered Discipline Tracks & Tangible Technique Cards */}
            <section className="satchel-col">
              <div className="satchel-list">
                {getDisciplineTracks().length === 0 ? (
                  <div className="tech-empty-state">
                    <h3 className="title-serif">{t('tech.noTracksTitle')}</h3>
                    <p className="item-desc">{t('tech.noTracksDesc')}</p>
                    {unlockedTechniques.length > 0 && (
                      <div className="tech-debug-fallback">
                        {unlockedTechniques.map((techId) => {
                          const slotIdx = equippedTechniques.indexOf(techId);
                          const tier = techniqueTiers[techId] ?? 1;
                          return (
                            <article key={techId} className="item-row equipped">
                              <div className="item-icon-badge">
                                <TechniquePixelIcon iconId={techId} size={18} />
                              </div>
                              <div className="item-main">
                                <div className="item-title-line">
                                  <strong>{techId}</strong>
                                  <span className="qty-pill">
                                    {t('tech.tierLabel', { tier })}
                                  </span>
                                </div>
                              </div>
                              <div className="item-actions">
                                {slotIdx !== -1 ? (
                                  <span className="equipped-badge">
                                    {t('tech.equippedIn', { slot: slotIdx + 1 })}
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    className="btn-secondary"
                                    onClick={() => equipTechnique(techId)}
                                  >
                                    {t('tech.equipSlot', { slot: 1 })}
                                  </button>
                                )}
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : (
                  getDisciplineTracks().map((track) => (
                    <div key={track.id} className="tech-track-section">
                      <div className="tech-track-header">
                        <span
                          className="tech-track-pip"
                          style={{ background: track.accentHex }}
                        />
                        <div>
                          <strong className="tech-track-title">
                            {t(track.nameKey, undefined, track.id)}
                          </strong>
                          <p className="tech-track-tagline">
                            {t(track.taglineKey, undefined, '')}
                          </p>
                        </div>
                      </div>

                      {track.techniques.map((tech) => {
                        const unlocked = unlockedTechniques.includes(tech.id);
                        const slotIdx = equippedTechniques.indexOf(tech.id);
                        const tier = unlocked ? getEffectiveTechniqueTier(tech.id) : 1;
                        const cdSec =
                          tech.cooldownMs > 0
                            ? (tech.cooldownMs / 1000).toFixed(tech.cooldownMs % 1000 === 0 ? 0 : 1)
                            : null;

                        return (
                          <article
                            key={tech.id}
                            className={`item-row ${unlocked ? '' : 'tech-row-locked'} ${
                              slotIdx !== -1 ? 'equipped' : ''
                            }`}
                          >
                            <div className="item-icon-badge">
                              <TechniquePixelIcon iconId={tech.iconId} size={20} />
                            </div>
                            <div className="item-main">
                              <div className="item-title-line">
                                <strong>{t(tech.nameKey, undefined, tech.id)}</strong>
                                <span className="slot-tag">
                                  {t(`tech.kind.${tech.kind}`)}
                                </span>
                                {unlocked && (
                                  <span className="tech-tier-pips">
                                    {([1, 2, 3] as const).map((lvl) => (
                                      <span
                                        key={lvl}
                                        className={`tech-tier-dot ${lvl <= tier ? 'lit' : ''}`}
                                      />
                                    ))}
                                  </span>
                                )}
                              </div>
                              <p className="item-desc">
                                {unlocked
                                  ? t(tech.shortDescKey, undefined, '')
                                  : t('tech.lockedHint')}
                              </p>
                              <div className="item-meta-line">
                                {cdSec && (
                                  <span className="meta-stat">
                                    {t('tech.cooldown', { sec: cdSec })}
                                  </span>
                                )}
                                {unlocked && (
                                  <span className="meta-skill">
                                    {t(tech.tierNotes[tier - 1]!.summaryKey, undefined, '')}
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="item-actions">
                              {!unlocked ? (
                                <span className="muted-slot">{t('tech.locked')}</span>
                              ) : tech.kind === 'passive_form' ? (
                                <span className="equipped-badge">{t('tech.passiveBadge')}</span>
                              ) : (
                                <div className="tech-slot-btn-row">
                                  {([0, 1, 2] as const).map((sIdx) => {
                                    const activeHere = slotIdx === sIdx;
                                    return (
                                      <button
                                        key={sIdx}
                                        type="button"
                                        className={`btn-micro ${activeHere ? 'tech-slot-btn-active' : ''}`}
                                        onClick={() =>
                                          activeHere
                                            ? unequipTechniqueSlot(sIdx)
                                            : equipTechnique(tech.id, sIdx)
                                        }
                                      >
                                        [{sIdx + 1}]
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        ) : (
          <div className="gear-layout">
            {/* Left: Named Hero Pedestal & 4 Click-to-Filter Equipped Slots */}
            <aside className="gear-doll-col">
              <div className="doll-frame">
                <div className="doll-hero-name">{playerName}</div>
                <div className="doll-stage">
                  <div className="doll-pedestal-shadow" />
                  {previewUrl && <img src={previewUrl} alt={playerName} className="doll-sprite" />}
                </div>
              </div>

              <div className="equipped-slots">
                {GEAR_SLOTS.map((slot) => {
                  const instId = equipped[slot];
                  const inst = instId ? inventory.find((i) => i.instanceId === instId) : undefined;
                  const def = inst ? ITEM_BY_ID[inst.itemId] : undefined;
                  const isFiltered = slotFilter === slot;
                  return (
                    <div
                      key={slot}
                      role="button"
                      tabIndex={0}
                      className={`slot-row slot-row-interactive ${isFiltered ? 'slot-row-active' : ''}`}
                      onClick={() => handleLeftSlotClick(slot)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleLeftSlotClick(slot);
                        }
                      }}
                    >
                      <div className="slot-icon-box">
                        {def && inst ? (
                          <ItemPixelIcon
                            item={def}
                            size={18}
                            upgradeLevel={inst.upgradeLevel}
                            rune={inst.rune}
                          />
                        ) : (
                          <SlotPixelIcon slot={slot} size={16} />
                        )}
                      </div>
                      <div className="slot-text-col">
                        <div className="slot-label">{t(`gear.slot.${slot}`)}</div>
                        <div className="slot-value">
                          {def ? (
                            <span>
                              {def.name}
                              {inst && inst.upgradeLevel > 0 ? ` +${inst.upgradeLevel}` : ''}
                            </span>
                          ) : (
                            <span className="muted-slot">{t('gear.emptySlot')}</span>
                          )}
                        </div>
                      </div>
                      {def && (slot === 'headgear' || slot === 'cloak') && (
                        <button
                          type="button"
                          className="btn-micro"
                          onClick={(e) => {
                            e.stopPropagation();
                            unequipSlot(slot);
                          }}
                        >
                          {t('gear.remove')}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </aside>

            {/* Right: Grouped, Scannable Satchel Cards with 4-Stat Model */}
            <section className="satchel-col">
              <div className="satchel-list">
                {visibleItems.length === 0 ? (
                  <p className="muted-slot tech-empty-note">{t('gear.emptyTab')}</p>
                ) : (
                  groupedSections.map((section) => (
                    <div key={section.key} className="gear-group-block">
                      {section.title && (
                        <div className="gear-group-divider">
                          <span>{section.title}</span>
                          {slotFilter && (
                            <button
                              type="button"
                              className="btn-micro"
                              onClick={() => setSlotFilter(null)}
                            >
                              {t('gear.clearFilter')}
                            </button>
                          )}
                        </div>
                      )}
                      {section.items.map(renderItemCard)}
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
