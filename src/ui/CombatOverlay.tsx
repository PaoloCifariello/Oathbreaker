import { useEffect } from 'react';
import { ITEM_BY_ID } from '@/data/items';
import { gameEvents } from '@/game/events';
import { useGameStore } from '@/store/gameStore';

export function CombatOverlay() {
  const combat = useGameStore((s) => s.combat);
  const inventory = useGameStore((s) => s.inventory);
  const getCombatStats = useGameStore((s) => s.getCombatStats);

  const firstHeal = inventory.find((inst) => ITEM_BY_ID[inst.itemId]?.slot === 'consumable');

  useEffect(() => {
    if (!combat) return;
    const onKey = (e: KeyboardEvent) => {
      if (combat.phase === 'player_timing' || combat.phase === 'enemy_windup') {
        if (e.code === 'Space' || e.key === 'e' || e.key === 'E' || e.key === 'Enter') {
          e.preventDefault();
          gameEvents.emit('combat:timingTap', undefined);
        }
        return;
      }

      if (combat.phase === 'player_menu') {
        if (e.key === '1') {
          gameEvents.emit('combat:playerAction', { kind: 'attack' });
        } else if (e.key === '2') {
          gameEvents.emit('combat:playerAction', { kind: 'skill' });
        } else if (e.key === '3' && firstHeal) {
          gameEvents.emit('combat:playerAction', {
            kind: 'item',
            itemInstanceId: firstHeal.instanceId,
          });
        } else if (e.key === '4') {
          gameEvents.emit('combat:playerAction', { kind: 'guard' });
        } else if (e.key === 'Escape') {
          gameEvents.emit('combat:playerAction', { kind: 'flee' });
        }
      }
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [combat, firstHeal]);

  if (!combat) return null;

  const stats = getCombatStats();
  const enemyPct = Math.max(0, Math.min(100, (combat.enemyHp / combat.enemyMaxHp) * 100));
  const isTiming = combat.phase === 'player_timing' || combat.phase === 'enemy_windup';
  const isParry = combat.timingKind === 'parry';

  return (
    <div className="combat-hud">
      {/* Top Center Enemy Plaque */}
      <div className="enemy-plaque">
        <div className="enemy-name-row">
          <span className="enemy-name">{combat.enemyName}</span>
          <div className="enemy-statuses">
            {combat.enemyBurnTurns > 0 && <span className="rune-chip rune-fire">Burn</span>}
            {combat.enemyChilledTurns > 0 && <span className="rune-chip rune-frost">Chilled</span>}
          </div>
        </div>
        <div className="enemy-hp-track">
          <div className="enemy-hp-fill" style={{ width: `${enemyPct}%` }} />
          <span className="enemy-hp-label">
            HP {combat.enemyHp} / {combat.enemyMaxHp}
          </span>
        </div>
      </div>

      {/* Bottom Compact Chrono Trigger-style Action Bar & Timing Gauge */}
      <div className="combat-bottom">
        {isTiming && (
          <button
            type="button"
            className={`timing-bar-box ${isParry ? 'timing-parry' : 'timing-crit'}`}
            onClick={() => gameEvents.emit('combat:timingTap', undefined)}
          >
            <div className="timing-title">
              {isParry ? 'TAP [SPACE] OR CLICK TO PARRY!' : 'TAP [SPACE] OR CLICK FOR TIMED CRIT!'}
            </div>
            <div className="timing-track">
              <div className="timing-sweetspot" />
              <div
                className="timing-cursor"
                style={{ left: `${Math.min(100, combat.timingProgress * 100)}%` }}
              />
            </div>
          </button>
        )}

        <div className="combat-log-strip">{combat.log}</div>

        {combat.phase === 'player_menu' && (
          <div className="combat-actions">
            <button
              type="button"
              className="combat-btn combat-btn-primary"
              onClick={() => gameEvents.emit('combat:playerAction', { kind: 'attack' })}
            >
              <span className="c-key">1</span>
              <span className="c-label">Attack</span>
              <span className="c-sub">{stats.weaponName}</span>
            </button>

            <button
              type="button"
              className="combat-btn"
              onClick={() => gameEvents.emit('combat:playerAction', { kind: 'skill' })}
            >
              <span className="c-key">2</span>
              <span className="c-label">{stats.skillName}</span>
              <span className="c-sub">Heavy Strike</span>
            </button>

            <button
              type="button"
              className="combat-btn"
              disabled={!firstHeal}
              onClick={() =>
                firstHeal &&
                gameEvents.emit('combat:playerAction', {
                  kind: 'item',
                  itemInstanceId: firstHeal.instanceId,
                })
              }
            >
              <span className="c-key">3</span>
              <span className="c-label">
                {firstHeal ? ITEM_BY_ID[firstHeal.itemId]?.name ?? 'Item' : 'No Cider'}
              </span>
              <span className="c-sub">{firstHeal ? `×${firstHeal.qty} Heal` : 'Empty'}</span>
            </button>

            <button
              type="button"
              className="combat-btn"
              onClick={() => gameEvents.emit('combat:playerAction', { kind: 'guard' })}
            >
              <span className="c-key">4</span>
              <span className="c-label">Guard</span>
              <span className="c-sub">Halve DMG</span>
            </button>

            <button
              type="button"
              className="combat-btn combat-btn-flee"
              onClick={() => gameEvents.emit('combat:playerAction', { kind: 'flee' })}
            >
              <span className="c-key">ESC</span>
              <span className="c-label">Flee</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
