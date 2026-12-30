import { useEffect, useMemo, useState } from 'react';
import { ANCESTRY_BY_ID } from '@/data/ancestries';
import { CREATOR_HAIR_INDICES, HAIR_RAMPS } from '@/data/palettes';
import { renderCharacterPreviewDataUrl } from '@/game/art/characterCompositor';
import { useGameStore } from '@/store/gameStore';
import type { Direction, HairStyleId } from '@/types/game';

const HAIR_STYLES: Array<{ id: HairStyleId; label: string }> = [
  { id: 'tousled', label: 'Tousled' },
  { id: 'long', label: 'Flowing' },
  { id: 'braided', label: 'Braided' },
  { id: 'spiky', label: 'Spiky' },
  { id: 'ponytail', label: 'Ponytail' },
];

const DIRS: Direction[] = ['down', 'left', 'up', 'right'];

export function CharacterCreator() {
  const appearance = useGameStore((s) => s.appearance);
  const playerName = useGameStore((s) => s.playerName);
  const setAppearance = useGameStore((s) => s.setAppearance);
  const setPlayerName = useGameStore((s) => s.setPlayerName);
  const beginAdventure = useGameStore((s) => s.beginAdventure);
  const loadFromLocal = useGameStore((s) => s.loadFromLocal);
  const hasSave = useGameStore((s) => s.hasLocalSave());

  const [previewDirIdx, setPreviewDirIdx] = useState(0);
  const [animFrame, setAnimFrame] = useState(0);

  useEffect(() => {
    const seq = [0, 1, 0, 3];
    let i = 0;
    const id = window.setInterval(() => {
      i = (i + 1) % seq.length;
      setAnimFrame(seq[i]!);
    }, 240);
    return () => window.clearInterval(id);
  }, []);

  const skinRamps = ANCESTRY_BY_ID.human.skinRamps;
  const previewDir = DIRS[previewDirIdx]!;

  const previewSrc = useMemo(
    () => renderCharacterPreviewDataUrl(appearance, previewDir, animFrame, 6),
    [appearance, previewDir, animFrame],
  );

  const randomizeHero = () => {
    const hairStyle = HAIR_STYLES[Math.floor(Math.random() * HAIR_STYLES.length)]!.id;
    const hairColorIndex =
      CREATOR_HAIR_INDICES[Math.floor(Math.random() * CREATOR_HAIR_INDICES.length)]!;
    setAppearance({
      skinIndex: Math.floor(Math.random() * skinRamps.length),
      hairStyle,
      hairColorIndex,
    });
  };

  return (
    <div className="creator-backdrop">
      <div className="creator-shell creator-shell-compact">
        <header className="creator-header">
          <div>
            <span className="eyebrow">Aurelia • Forty Years After the Five Oaths</span>
            <h1 className="title-serif">Oath &amp; Vault</h1>
          </div>
          <div className="creator-header-actions">
            {hasSave && (
              <button className="btn-secondary" onClick={() => loadFromLocal()}>
                Continue Chronicle
              </button>
            )}
            <button className="btn-secondary" onClick={randomizeHero}>
              ✦ Randomize
            </button>
          </div>
        </header>

        <div className="creator-grid creator-grid-compact">
          {/* Left: Animated Chibi Preview */}
          <section className="creator-stage">
            <div className="stage-pedestal">
              <div className="stage-glow" />
              <img
                src={previewSrc}
                alt="Hero preview"
                className="hero-preview-sprite"
                draggable={false}
              />
              <div className="turn-controls">
                <button
                  type="button"
                  className="btn-tiny"
                  onClick={() => setPreviewDirIdx((d) => (d + 3) % 4)}
                  title="Turn left"
                >
                  ◀
                </button>
                <span className="turn-label">{previewDir.toUpperCase()}</span>
                <button
                  type="button"
                  className="btn-tiny"
                  onClick={() => setPreviewDirIdx((d) => (d + 1) % 4)}
                  title="Turn right"
                >
                  ▶
                </button>
              </div>
            </div>
          </section>

          {/* Right: Clean Name & Look Customization */}
          <section className="creator-controls">
            <div className="control-group">
              <label className="field-label" htmlFor="hero-name">
                Traveler’s Name
              </label>
              <input
                id="hero-name"
                type="text"
                maxLength={20}
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                className="parchment-input"
                placeholder="Enter your name..."
              />
            </div>

            <div className="control-row">
              <div className="control-group">
                <div className="field-label">Skin Tone</div>
                <div className="swatch-row">
                  {skinRamps.map((r, i) => (
                    <button
                      key={r.name}
                      type="button"
                      title={r.name}
                      className={`swatch ${appearance.skinIndex === i ? 'active' : ''}`}
                      style={{ background: r.base, borderColor: r.outline }}
                      onClick={() => setAppearance({ skinIndex: i })}
                    />
                  ))}
                </div>
              </div>

              <div className="control-group">
                <div className="field-label">Hair Color</div>
                <div className="swatch-row">
                  {CREATOR_HAIR_INDICES.map((idx) => {
                    const h = HAIR_RAMPS[idx]!;
                    return (
                      <button
                        key={h.name}
                        type="button"
                        title={h.name}
                        className={`swatch ${appearance.hairColorIndex === idx ? 'active' : ''}`}
                        style={{ background: h.base, borderColor: h.outline }}
                        onClick={() => setAppearance({ hairColorIndex: idx })}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="control-group">
              <div className="field-label">Hair Style</div>
              <div className="pill-grid">
                {HAIR_STYLES.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    className={`pill-btn ${appearance.hairStyle === h.id ? 'active' : ''}`}
                    onClick={() => setAppearance({ hairStyle: h.id })}
                  >
                    {h.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="perk-card">
              <p className="perk-desc">
                No locked classes—shape your fighting style and look organically through the
                weapons, outfits, gear dyes, and elemental runes you discover, buy, and forge across
                Aurelia.
              </p>
            </div>

            <div className="creator-footer">
              <button
                type="button"
                className="btn-primary-embark"
                onClick={() => beginAdventure()}
              >
                Enter Alderbrook →
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
