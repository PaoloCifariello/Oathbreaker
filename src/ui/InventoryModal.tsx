import { useMemo, useState } from 'react';
import { ITEM_REGISTRY as ITEM_BY_ID } from '@/data/registries';
import { renderCharacterPreviewDataUrl } from '@/game/art/characterCompositor';
import { useI18n } from '@/i18n/useI18n';
import { useGameStore } from '@/store/gameStore';
import { useAssetsReady } from '@/systems/assets';
import type { GearSlot, InventoryItemInstance, ItemDefinition } from '@/types/game';
import { ItemPixelIcon, RuneSocketPip, SlotPixelIcon } from './PixelIcons';

type BagTab = 'all' | 'gear' | 'items';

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

export function InventoryModal() {
  const { t } = useI18n();
  const assetsReady = useAssetsReady();
  const activeModal = useGameStore((s) => s.activeModal);
  const openModal = useGameStore((s) => s.openModal);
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

  const [tab, setTab] = useState<BagTab>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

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
    if (tab === 'gear') return isGearSlot(def.slot);
    if (tab === 'items') return !isGearSlot(def.slot);
    return true;
  });

  const getCompareDeltas = (
    inst: InventoryItemInstance,
    def: ItemDefinition,
  ): { atkDelta: number; defDelta: number } | null => {
    if (!isGearSlot(def.slot)) return null;
    const eqId = equipped[def.slot];
    if (eqId === inst.instanceId) return null;

    const eqInst = eqId ? inventory.find((i) => i.instanceId === eqId) : undefined;
    const eqDef = eqInst ? ITEM_BY_ID[eqInst.itemId] : undefined;

    const curAtk = eqInst && eqDef ? getItemAtk(eqDef, eqInst) : 0;
    const curDef = eqInst && eqDef ? getItemDef(eqDef, eqInst) : 0;
    return {
      atkDelta: getItemAtk(def, inst) - curAtk,
      defDelta: getItemDef(def, inst) - curDef,
    };
  };

  return (
    <div className="modal-backdrop" onClick={() => openModal(null)}>
      <div className="rpg-sheet-modal" onClick={(e) => e.stopPropagation()}>
        <header className="sheet-header">
          <div>
            <h2 className="title-serif">{t('gear.title')}</h2>
            <div className="sheet-stat-strip">
              <span>HP {hp}/{maxHp}</span>
              <span className="strip-dot">·</span>
              <span>ATK {stats.attack}</span>
              <span className="strip-dot">·</span>
              <span>DEF {stats.defense}</span>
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
            className={`sheet-tab ${tab === 'all' ? 'active' : ''}`}
            onClick={() => setTab('all')}
          >
            {t('gear.tab.all')} ({inventory.length})
          </button>
          <button
            type="button"
            className={`sheet-tab ${tab === 'gear' ? 'active' : ''}`}
            onClick={() => setTab('gear')}
          >
            {t('gear.tab.gear')} ({gearCount})
          </button>
          <button
            type="button"
            className={`sheet-tab ${tab === 'items' ? 'active' : ''}`}
            onClick={() => setTab('items')}
          >
            {t('gear.tab.items')} ({itemCount})
          </button>
        </nav>

        <div className="gear-layout">
          {/* Left: Named Hero Pedestal & 4 Equipped Slots with Pixel Icons */}
          <aside className="gear-doll-col">
            <div className="doll-frame">
              <div className="doll-hero-name">{playerName}</div>
              <div className="doll-stage">
                <div className="doll-pedestal-shadow" />
                {previewUrl && <img src={previewUrl} alt={playerName} className="doll-sprite" />}
              </div>
            </div>

            <div className="equipped-slots">
              {(['weapon', 'armor', 'headgear', 'cloak'] as GearSlot[]).map((slot) => {
                const instId = equipped[slot];
                const inst = instId ? inventory.find((i) => i.instanceId === instId) : undefined;
                const def = inst ? ITEM_BY_ID[inst.itemId] : undefined;
                const supportsRune = slot === 'weapon' || slot === 'armor';
                return (
                  <div key={slot} className="slot-row">
                    <div className="slot-icon-box">
                      <SlotPixelIcon slot={slot} size={16} />
                    </div>
                    <div className="slot-text-col">
                      <div className="slot-label">{t(`gear.slot.${slot}`)}</div>
                      <div className="slot-value">
                        {def ? (
                          <>
                            <span>
                              {def.name}
                              {inst && inst.upgradeLevel > 0 ? ` +${inst.upgradeLevel}` : ''}
                            </span>
                            {supportsRune && inst && <RuneSocketPip rune={inst.rune} />}
                          </>
                        ) : (
                          <span className="muted-slot">{t('gear.emptySlot')}</span>
                        )}
                      </div>
                    </div>
                    {def && (slot === 'headgear' || slot === 'cloak') && (
                      <button
                        type="button"
                        className="btn-micro"
                        onClick={() => unequipSlot(slot)}
                      >
                        {t('gear.remove')}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </aside>

          {/* Right: Filterable Satchel Cards with Rune Pips & Stat Compare Deltas */}
          <section className="satchel-col">
            <div className="satchel-list">
              {visibleItems.map((inst) => {
                const def = ITEM_BY_ID[inst.itemId];
                if (!def) return null;
                const isEquipped = Object.values(equipped).includes(inst.instanceId);
                const gear = isGearSlot(def.slot);
                const supportsRune = def.slot === 'weapon' || def.slot === 'armor';
                const isSelected = selectedId === inst.instanceId;
                const deltas = !isEquipped && isSelected ? getCompareDeltas(inst, def) : null;
                const totalAtk = getItemAtk(def, inst);
                const totalDef = getItemDef(def, inst);

                return (
                  <article
                    key={inst.instanceId}
                    className={`item-row ${isEquipped ? 'equipped' : ''} ${
                      isSelected ? 'selected' : ''
                    }`}
                    onClick={() => setSelectedId(inst.instanceId)}
                  >
                    <div className="item-icon-badge">
                      <ItemPixelIcon item={def} size={20} />
                    </div>

                    <div className="item-main">
                      <div className="item-title-line">
                        <span className={`rarity-dot rarity-${def.rarity}`} />
                        <strong>
                          {def.name}
                          {inst.upgradeLevel > 0 ? ` +${inst.upgradeLevel}` : ''}
                        </strong>
                        {inst.qty > 1 && <span className="qty-pill">×{inst.qty}</span>}
                        {supportsRune && <RuneSocketPip rune={inst.rune} />}
                      </div>

                      <p className="item-desc">{def.description}</p>

                      <div className="item-meta-line">
                        {totalAtk > 0 && <span className="meta-stat">ATK +{totalAtk}</span>}
                        {totalDef > 0 && <span className="meta-stat">DEF +{totalDef}</span>}
                        {def.healAmount && (
                          <span className="meta-stat">
                            {t('gear.heals', { amount: def.healAmount })}
                          </span>
                        )}
                        {def.skillName && (
                          <span className="meta-skill">{t('gear.skill', { name: def.skillName })}</span>
                        )}
                        {deltas && (
                          <span className="compare-deltas">
                            {deltas.atkDelta !== 0 && (
                              <span className={deltas.atkDelta > 0 ? 'delta-up' : 'delta-down'}>
                                {deltas.atkDelta > 0 ? `+${deltas.atkDelta}` : deltas.atkDelta} ATK
                              </span>
                            )}
                            {deltas.defDelta !== 0 && (
                              <span className={deltas.defDelta > 0 ? 'delta-up' : 'delta-down'}>
                                {deltas.defDelta > 0 ? `+${deltas.defDelta}` : deltas.defDelta} DEF
                              </span>
                            )}
                            {deltas.atkDelta === 0 && deltas.defDelta === 0 && (
                              <span className="delta-even">{t('gear.sameStats')}</span>
                            )}
                          </span>
                        )}
                      </div>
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
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
