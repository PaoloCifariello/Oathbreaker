import { useEffect, useMemo, useState } from 'react';
import { ANCESTRY_BY_ID } from '@/data/ancestries';
import { HERO_CLASS_BY_ID, HERO_CLASSES } from '@/data/classes';
import { ORIGINS } from '@/data/origins';
import {
  CREATOR_HAIR_INDICES,
  CREATOR_OUTFIT_INDICES,
  HAIR_RAMPS,
  OUTFIT_RAMPS,
} from '@/data/palettes';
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
  const heroClass = useGameStore((s) => s.heroClass);
  const playerName = useGameStore((s) => s.playerName);
  const origin = useGameStore((s) => s.origin);
  const setHeroClass = useGameStore((s) => s.setHeroClass);
  const setAppearance = useGameStore((s) => s.setAppearance);
  const setPlayerIdentity = useGameStore((s) => s.setPlayerIdentity);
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

  const currentClass = HERO_CLASS_BY_ID[heroClass];
  const skinRamps = ANCESTRY_BY_ID.human.skinRamps;
  const previewDir = DIRS[previewDirIdx]!;

  const previewSrc = useMemo(
    () => renderCharacterPreviewDataUrl(appearance, previewDir, animFrame, 6),
    [appearance, previewDir, animFrame],
  );

  const randomizeHero = () => {
    const cls = HERO_CLASSES[Math.floor(Math.random() * HERO_CLASSES.length)]!;
    const hairStyle = HAIR_STYLES[Math.floor(Math.random() * HAIR_STYLES.length)]!.id;
    const hairColorIndex =
      CREATOR_HAIR_INDICES[Math.floor(Math.random() * CREATOR_HAIR_INDICES.length)]!;
    setHeroClass(cls.id);
    setAppearance({
      skinIndex: Math.floor(Math.random() * skinRamps.length),
      hairStyle,
      hairColorIndex,
    });
  };

  return (
    <div className="creator-backdrop">
      <div className="creator-shell">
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

        <div className="creator-grid">
          {/* Left Column: Live Animated Hero Turntable & Identity */}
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

            <div className="identity-block">
              <label className="field-label" htmlFor="hero-name">
                Traveler’s Name
              </label>
              <input
                id="hero-name"
                type="text"
                maxLength={20}
                value={playerName}
                onChange={(e) => setPlayerIdentity(e.target.value, origin)}
                className="parchment-input"
                placeholder="Enter your name..."
              />
            </div>

            <div className="perk-card">
              <div className="perk-title">
                {currentClass.name} • <span>{currentClass.perkName}</span>
              </div>
              <p className="perk-desc">{currentClass.perkDescription}</p>
            </div>
          </section>

          {/* Right Column: Focused 4-Class Picker, Curated Looks & Origin */}
          <section className="creator-controls">
            <div className="control-group">
              <div className="field-label">Choose Your Class</div>
              <div className="class-card-grid">
                {HERO_CLASSES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`class-card ${heroClass === c.id ? 'active' : ''}`}
                    onClick={() => setHeroClass(c.id)}
                  >
                    <div className="class-card-top">
                      <span className="class-name">{c.name}</span>
                      <span className="class-sub">{c.subtitle}</span>
                    </div>
                    <p className="class-tagline">{c.tagline}</p>
                  </button>
                ))}
              </div>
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

            <div className="control-row">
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

              <div className="control-group">
                <div className="field-label">Starter Tunic Dye</div>
                <div className="swatch-row">
                  {CREATOR_OUTFIT_INDICES.map((idx) => {
                    const o = OUTFIT_RAMPS[idx]!;
                    return (
                      <button
                        key={o.name}
                        type="button"
                        title={o.name}
                        className={`swatch ${appearance.outfitColorIndex === idx ? 'active' : ''}`}
                        style={{ background: o.base, borderColor: o.outline }}
                        onClick={() => setAppearance({ outfitColorIndex: idx })}
                      />
                    );
                  })}
                </div>
                <div className="dye-hint">
                  More gear, cloaks &amp; dyes can be bought or dyed in towns.
                </div>
              </div>
            </div>

            <div className="origin-block">
              <div className="field-label">Why You Came to Alderbrook</div>
              <div className="origin-list">
                {ORIGINS.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    className={`origin-card ${origin === o.id ? 'active' : ''}`}
                    onClick={() => setPlayerIdentity(playerName, o.id)}
                  >
                    <div className="origin-name">{o.name}</div>
                    <div className="origin-hook">{o.hook}</div>
                  </button>
                ))}
              </div>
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
