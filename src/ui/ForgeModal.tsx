import { useMemo, useState } from 'react';
import { STEEL_RAMPS } from '@/data/palettes';
import { ITEM_REGISTRY as ITEM_BY_ID } from '@/data/registries';
import { renderCharacterPreviewDataUrl } from '@/game/art/characterCompositor';
import { useI18n } from '@/i18n/useI18n';
import { useGameStore } from '@/store/gameStore';
import { useAssetsReady } from '@/systems/assets';

const RUNE_ITEMS = ['rune_fire', 'rune_frost', 'rune_shadow'] as const;

export function ForgeModal() {
  const { t } = useI18n();
  const assetsReady = useAssetsReady();
  const activeModal = useGameStore((s) => s.activeModal);
  const openModal = useGameStore((s) => s.openModal);
  const gold = useGameStore((s) => s.gold);
  const appearance = useGameStore((s) => s.appearance);
  const inventory = useGameStore((s) => s.inventory);
  const equipped = useGameStore((s) => s.equipped);
  const countItem = useGameStore((s) => s.countItem);
  const hasDiscount = useGameStore((s) => Boolean(s.flags['bram_discount']));
  const upgradeEquipment = useGameStore((s) => s.upgradeEquipment);
  const socketRune = useGameStore((s) => s.socketRune);
  const buyItem = useGameStore((s) => s.buyItem);

  const [tab, setTab] = useState<'upgrade' | 'runes'>('upgrade');
  const [selectedWeaponId, setSelectedWeaponId] = useState<string | null>(null);

  const previewUrl = useMemo(
    () => (assetsReady ? renderCharacterPreviewDataUrl(appearance, 'down', 0, 5) : null),
    [appearance, assetsReady],
  );

  if (activeModal !== 'forge') return null;

  const shardCount = countItem('mat_runeshard');
  const upgradables = inventory.filter((inst) => {
    const def = ITEM_BY_ID[inst.itemId];
    return def && (def.slot === 'weapon' || def.slot === 'armor');
  });
  const weapons = inventory.filter((inst) => ITEM_BY_ID[inst.itemId]?.slot === 'weapon');
  const activeWeaponId = selectedWeaponId ?? equipped.weapon ?? weapons[0]?.instanceId ?? null;
  const activeWeapon = weapons.find((w) => w.instanceId === activeWeaponId);
  const activeWeaponDef = activeWeapon ? ITEM_BY_ID[activeWeapon.itemId] : undefined;

  return (
    <div className="modal-backdrop" onClick={() => openModal(null)}>
      <div className="rpg-sheet-modal" onClick={(e) => e.stopPropagation()}>
        <header className="sheet-header">
          <div>
            <h2 className="title-serif">{t('forge.title')}</h2>
            <div className="sheet-stat-strip">
              <span className="gold-inline">{gold}g</span>
              <span className="strip-dot">·</span>
              <span>{t('forge.shards', { count: shardCount })}</span>
              {hasDiscount && (
                <>
                  <span className="strip-dot">·</span>
                  <span className="meta-stat">{t('forge.discount')}</span>
                </>
              )}
            </div>
          </div>
          <div className="modal-close-group">
            <span className="close-key-hint">[ESC]</span>
            <button type="button" className="btn-tiny" onClick={() => openModal(null)}>
              ✕
            </button>
          </div>
        </header>

        <nav className="sheet-tabs">
          <button
            type="button"
            className={`sheet-tab ${tab === 'upgrade' ? 'active' : ''}`}
            onClick={() => setTab('upgrade')}
          >
            {t('forge.tab.upgrade')}
          </button>
          <button
            type="button"
            className={`sheet-tab ${tab === 'runes' ? 'active' : ''}`}
            onClick={() => setTab('runes')}
          >
            {t('forge.tab.runes')}
          </button>
        </nav>

        <div className="gear-layout">
          <aside className="gear-doll-col">
            <div className="doll-frame">
              {previewUrl && (
                <img src={previewUrl} alt={t('forge.previewAlt')} className="doll-sprite" />
              )}
            </div>
            <p className="merchant-quote">{t('forge.quote')}</p>
          </aside>

          <section className="satchel-col">
            {tab === 'upgrade' ? (
              <div className="satchel-list">
                {upgradables.map((inst) => {
                  const def = ITEM_BY_ID[inst.itemId]!;
                  const itemName = t(`item.${def.id}.name`, undefined, def.name);
                  const isMax = inst.upgradeLevel >= 5;
                  const nextLevel = inst.upgradeLevel + 1;
                  const baseGold = 20 + nextLevel * 15;
                  const goldCost = hasDiscount ? Math.round(baseGold * 0.8) : baseGold;
                  const shardCost = nextLevel <= 2 ? 1 : 2;
                  const canAfford = !isMax && gold >= goldCost && shardCount >= shardCost;
                  const curTierFallback = STEEL_RAMPS[inst.upgradeLevel]?.name ?? 'Iron';
                  const nextTierFallback = STEEL_RAMPS[nextLevel]?.name ?? 'Mythic Oath';
                  const curTierName = t(`forge.tier.${inst.upgradeLevel}`, undefined, curTierFallback);
                  const nextTierName = t(`forge.tier.${nextLevel}`, undefined, nextTierFallback);

                  return (
                    <article key={inst.instanceId} className="item-row">
                      <div className="item-main">
                        <div className="item-title-line">
                          <span className={`rarity-dot rarity-${def.rarity}`} />
                          <strong>
                            {itemName}
                            {inst.upgradeLevel > 0 ? ` +${inst.upgradeLevel}` : ''}
                          </strong>
                          <span className="slot-tag">{curTierName}</span>
                        </div>
                        <p className="item-desc">
                          {isMax
                            ? t('forge.maxedDesc')
                            : t('forge.nextTier', {
                                tier: nextTierName,
                                level: nextLevel,
                                bonus:
                                  def.slot === 'weapon'
                                    ? t('forge.bonusAtk')
                                    : t('forge.bonusDef'),
                              })}
                        </p>
                        {!isMax && (
                          <div className="item-stats">
                            <span>{t('forge.cost', { gold: goldCost })}</span>
                            <span>
                              {t('forge.shardReq', { have: shardCount, need: shardCost })}
                            </span>
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        className="btn-secondary"
                        disabled={!canAfford}
                        onClick={() => upgradeEquipment(inst.instanceId)}
                      >
                        {isMax ? t('forge.maxed') : t('forge.btnForge', { level: nextLevel })}
                      </button>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="dye-panel">
                <div className="control-group">
                  <div className="field-label">{t('forge.selectWeapon')}</div>
                  <div className="pill-grid">
                    {weapons.map((w) => {
                      const def = ITEM_BY_ID[w.itemId]!;
                      const itemName = t(`item.${def.id}.name`, undefined, def.name);
                      return (
                        <button
                          key={w.instanceId}
                          type="button"
                          className={`pill-btn ${activeWeaponId === w.instanceId ? 'active' : ''}`}
                          onClick={() => setSelectedWeaponId(w.instanceId)}
                        >
                          {itemName}
                          {w.upgradeLevel > 0 ? ` +${w.upgradeLevel}` : ''}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {activeWeapon && activeWeaponDef && (
                  <div className="satchel-list">
                    {RUNE_ITEMS.map((runeId) => {
                      const rDef = ITEM_BY_ID[runeId]!;
                      const runeName = t(`item.${rDef.id}.name`, undefined, rDef.name);
                      const runeDesc = t(`item.${rDef.id}.desc`, undefined, rDef.description);
                      const owned = countItem(runeId);
                      const isSocketed = activeWeapon.rune === rDef.runeElement;
                      return (
                        <article key={runeId} className="item-row">
                          <div className="item-main">
                            <div className="item-title-line">
                              <span className={`rune-chip rune-${rDef.runeElement}`}>
                                {runeName}
                              </span>
                              {owned > 0 && (
                                <span className="qty-pill">{t('forge.owned', { count: owned })}</span>
                              )}
                              {isSocketed && <span className="equipped-badge">{t('forge.active')}</span>}
                            </div>
                            <p className="item-desc">{runeDesc}</p>
                          </div>

                          <div className="item-actions">
                            {owned > 0 ? (
                              <button
                                type="button"
                                className="btn-secondary"
                                disabled={isSocketed || gold < 15}
                                onClick={() => socketRune(activeWeapon.instanceId, runeId)}
                              >
                                {isSocketed ? t('forge.bound') : t('forge.bindCost')}
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="btn-secondary"
                                disabled={gold < rDef.value}
                                onClick={() => buyItem(runeId)}
                              >
                                {t('forge.buyCost', { cost: rDef.value })}
                              </button>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
