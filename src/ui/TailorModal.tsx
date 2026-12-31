import { useMemo, useState } from 'react';
import { TAILOR_SHOP_STOCK } from '@/data/items';
import { ITEM_REGISTRY as ITEM_BY_ID } from '@/data/registries';
import { CLOAK_RAMPS, OUTFIT_RAMPS } from '@/data/palettes';
import { renderCharacterPreviewDataUrl } from '@/game/art/characterCompositor';
import { useGameStore } from '@/store/gameStore';

const DYE_COST = 12;

export function TailorModal() {
  const activeModal = useGameStore((s) => s.activeModal);
  const openModal = useGameStore((s) => s.openModal);
  const gold = useGameStore((s) => s.gold);
  const appearance = useGameStore((s) => s.appearance);
  const equipped = useGameStore((s) => s.equipped);
  const buyItem = useGameStore((s) => s.buyItem);
  const dyeGear = useGameStore((s) => s.dyeGear);

  const [tab, setTab] = useState<'shop' | 'dye'>('shop');

  const previewUrl = useMemo(
    () => renderCharacterPreviewDataUrl(appearance, 'down', 0, 5),
    [appearance],
  );

  if (activeModal !== 'tailor') return null;

  return (
    <div className="modal-backdrop" onClick={() => openModal(null)}>
      <div className="rpg-sheet-modal" onClick={(e) => e.stopPropagation()}>
        <header className="sheet-header">
          <div>
            <h2 className="title-serif">Corin’s Outfitter &amp; Dye Vat</h2>
            <div className="sheet-stat-strip">
              <span className="gold-inline">{gold}g</span>
              <span className="strip-dot">·</span>
              <span>New gear &amp; dyes update your sprite live</span>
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
            className={`sheet-tab ${tab === 'shop' ? 'active' : ''}`}
            onClick={() => setTab('shop')}
          >
            Outfits, Hats &amp; Weapons
          </button>
          <button
            type="button"
            className={`sheet-tab ${tab === 'dye' ? 'active' : ''}`}
            onClick={() => setTab('dye')}
          >
            Dye Equipped Gear ({DYE_COST}g)
          </button>
        </nav>

        <div className="gear-layout">
          <aside className="gear-doll-col">
            <div className="doll-frame">
              <img src={previewUrl} alt="Preview" className="doll-sprite" />
            </div>
            <p className="merchant-quote">
              “A good cloak keeps out the hill wind—and a fresh dye vat makes half the bandits
              wonder which noble house you serve.”
            </p>
          </aside>

          <section className="satchel-col">
            {tab === 'shop' ? (
              <div className="satchel-list">
                {TAILOR_SHOP_STOCK.map((itemId) => {
                  const def = ITEM_BY_ID[itemId];
                  if (!def) return null;
                  const canAfford = gold >= def.value;
                  return (
                    <article key={def.id} className="item-row">
                      <div className="item-main">
                        <div className="item-title-line">
                          <span className={`rarity-dot rarity-${def.rarity}`} />
                          <strong>{def.name}</strong>
                          <span className="slot-tag">{def.slot}</span>
                        </div>
                        <p className="item-desc">{def.description}</p>
                        <div className="item-stats">
                          {def.attackBonus ? <span>ATK +{def.attackBonus}</span> : null}
                          {def.defenseBonus ? <span>DEF +{def.defenseBonus}</span> : null}
                          {def.healAmount ? <span>Restores {def.healAmount} HP</span> : null}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn-secondary"
                        disabled={!canAfford}
                        onClick={() => buyItem(def.id)}
                      >
                        Buy {def.value}g
                      </button>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="dye-panel">
                <div className="dye-section">
                  <div className="field-label">Dye Equipped Tunic / Armor ({DYE_COST}g)</div>
                  <div className="dye-card-grid">
                    {OUTFIT_RAMPS.map((ramp, idx) => (
                      <button
                        key={ramp.name}
                        type="button"
                        className={`dye-choice ${appearance.outfitColorIndex === idx ? 'active' : ''}`}
                        onClick={() => dyeGear('tunic', idx, DYE_COST)}
                      >
                        <span
                          className="dye-dot"
                          style={{ background: ramp.base, borderColor: ramp.outline }}
                        />
                        <span>{ramp.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="dye-section">
                  <div className="field-label">
                    Dye Equipped Cloak ({DYE_COST}g){' '}
                    {!equipped.cloak && <span className="muted-slot">(Equip a cloak first)</span>}
                  </div>
                  <div className="dye-card-grid">
                    {CLOAK_RAMPS.map((ramp, idx) => (
                      <button
                        key={ramp.name}
                        type="button"
                        disabled={!equipped.cloak}
                        className={`dye-choice ${appearance.cloakColorIndex === idx ? 'active' : ''}`}
                        onClick={() => dyeGear('cloak', idx, DYE_COST)}
                      >
                        <span
                          className="dye-dot"
                          style={{ background: ramp.base, borderColor: ramp.outline }}
                        />
                        <span>{ramp.name}</span>
                      </button>
                    ))}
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
