import { useMemo } from 'react';
import { ITEM_BY_ID } from '@/data/items';
import { renderCharacterPreviewDataUrl } from '@/game/art/characterCompositor';
import { useGameStore } from '@/store/gameStore';
import type { GearSlot } from '@/types/game';

const SLOT_LABELS: Record<GearSlot, string> = {
  weapon: 'Weapon',
  armor: 'Outfit / Armor',
  headgear: 'Headgear',
  cloak: 'Cloak',
};

const RUNE_BADGES = {
  none: null,
  fire: { label: 'Fire Rune', cls: 'rune-fire' },
  frost: { label: 'Frost Rune', cls: 'rune-frost' },
  shadow: { label: 'Shadow Rune', cls: 'rune-shadow' },
} as const;

export function InventoryModal() {
  const activeModal = useGameStore((s) => s.activeModal);
  const openModal = useGameStore((s) => s.openModal);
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

  const previewUrl = useMemo(
    () => renderCharacterPreviewDataUrl(appearance, 'down', 0, 5),
    [appearance],
  );

  if (activeModal !== 'inventory') return null;

  const stats = getCombatStats();

  return (
    <div className="modal-backdrop" onClick={() => openModal(null)}>
      <div className="rpg-sheet-modal" onClick={(e) => e.stopPropagation()}>
        <header className="sheet-header">
          <div>
            <h2 className="title-serif">Gear &amp; Satchel</h2>
            <span className="sheet-sub">
              HP {hp}/{maxHp} • ATK {stats.attack} • DEF {stats.defense} • {gold}g
            </span>
          </div>
          <button type="button" className="btn-tiny" onClick={() => openModal(null)}>
            ✕
          </button>
        </header>

        <div className="gear-layout">
          {/* Left: Live Hero Paper-Doll & Equipped Slots */}
          <aside className="gear-doll-col">
            <div className="doll-frame">
              <img src={previewUrl} alt="Equipped Hero" className="doll-sprite" />
            </div>

            <div className="equipped-slots">
              {(['weapon', 'armor', 'headgear', 'cloak'] as GearSlot[]).map((slot) => {
                const instId = equipped[slot];
                const inst = instId ? inventory.find((i) => i.instanceId === instId) : undefined;
                const def = inst ? ITEM_BY_ID[inst.itemId] : undefined;
                const runeInfo = inst ? RUNE_BADGES[inst.rune] : null;
                return (
                  <div key={slot} className="slot-row">
                    <div>
                      <div className="slot-label">{SLOT_LABELS[slot]}</div>
                      <div className="slot-value">
                        {def ? (
                          <>
                            {def.name}
                            {inst && inst.upgradeLevel > 0 ? ` +${inst.upgradeLevel}` : ''}
                            {runeInfo && (
                              <span className={`rune-chip ${runeInfo.cls}`}>{runeInfo.label}</span>
                            )}
                          </>
                        ) : (
                          <span className="muted-slot">Empty</span>
                        )}
                      </div>
                    </div>
                    {def && (slot === 'headgear' || slot === 'cloak') && (
                      <button
                        type="button"
                        className="btn-micro"
                        onClick={() => unequipSlot(slot)}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </aside>

          {/* Right: Satchel Items */}
          <section className="satchel-col">
            <div className="satchel-list">
              {inventory.map((inst) => {
                const def = ITEM_BY_ID[inst.itemId];
                if (!def) return null;
                const isEquipped = Object.values(equipped).includes(inst.instanceId);
                const isGear =
                  def.slot === 'weapon' ||
                  def.slot === 'armor' ||
                  def.slot === 'headgear' ||
                  def.slot === 'cloak';
                const runeInfo = RUNE_BADGES[inst.rune];

                return (
                  <article
                    key={inst.instanceId}
                    className={`item-row ${isEquipped ? 'equipped' : ''}`}
                  >
                    <div className="item-main">
                      <div className="item-title-line">
                        <span className={`rarity-dot rarity-${def.rarity}`} />
                        <strong>
                          {def.name}
                          {inst.upgradeLevel > 0 ? ` +${inst.upgradeLevel}` : ''}
                        </strong>
                        {inst.qty > 1 && <span className="qty-pill">×{inst.qty}</span>}
                        {runeInfo && (
                          <span className={`rune-chip ${runeInfo.cls}`}>{runeInfo.label}</span>
                        )}
                      </div>
                      <p className="item-desc">{def.description}</p>
                      <div className="item-stats">
                        {def.attackBonus ? (
                          <span>ATK +{def.attackBonus + inst.upgradeLevel * 3}</span>
                        ) : null}
                        {def.defenseBonus ? (
                          <span>
                            DEF +{def.defenseBonus + (def.slot === 'armor' ? inst.upgradeLevel * 2 : 0)}
                          </span>
                        ) : null}
                        {def.skillName && <span>Skill: {def.skillName}</span>}
                      </div>
                    </div>

                    <div className="item-actions">
                      {isGear &&
                        (isEquipped ? (
                          <span className="equipped-badge">Equipped</span>
                        ) : (
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => equipItem(inst.instanceId)}
                          >
                            Equip
                          </button>
                        ))}
                      {def.slot === 'consumable' && (
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => useConsumable(inst.instanceId)}
                        >
                          Use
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
