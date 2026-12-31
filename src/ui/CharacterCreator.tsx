import { useEffect, useMemo, useState } from 'react';
import { ANCESTRY_BY_ID } from '@/data/ancestries';
import { CREATOR_HAIR_INDICES, HAIR_RAMPS } from '@/data/palettes';
import { renderCharacterPreviewDataUrl } from '@/game/art/characterCompositor';
import { useI18n } from '@/i18n/useI18n';
import { useGameStore } from '@/store/gameStore';
import type { BodyFrame, Direction, EyeStyle, HairStyleId, StyleTag } from '@/types/game';

const HAIR_STYLES: HairStyleId[] = [
  'tousled',
  'topknot',
  'ponytail',
  'long',
  'braided',
  'wild',
  'buzzed',
];

const STARTER_PRESETS: StyleTag[] = ['wanderer', 'shinobi', 'warrior', 'spellsword'];
const EYE_STYLES: EyeStyle[] = ['calm', 'sharp', 'hunter'];
const DIRS: Direction[] = ['down', 'left', 'up', 'right'];

export function CharacterCreator() {
  const { t, locale, setLocale } = useI18n();
  const appearance = useGameStore((s) => s.appearance);
  const playerName = useGameStore((s) => s.playerName);
  const bodyFrame = useGameStore((s) => s.bodyFrame);
  const starterPreset = useGameStore((s) => s.starterPreset);
  const setAppearance = useGameStore((s) => s.setAppearance);
  const setPlayerName = useGameStore((s) => s.setPlayerName);
  const setBodyFrame = useGameStore((s) => s.setBodyFrame);
  const applyStarterPreset = useGameStore((s) => s.applyStarterPreset);
  const beginAdventure = useGameStore((s) => s.beginAdventure);
  const loadFromLocal = useGameStore((s) => s.loadFromLocal);
  const hasSave = useGameStore((s) => s.hasLocalSave());

  const [previewDirIdx, setPreviewDirIdx] = useState(0);
  const [sheathedPreview, setSheathedPreview] = useState(false);
  const [animFrame, setAnimFrame] = useState(0);

  useEffect(() => {
    const seq = [0, 1, 0, 3];
    let i = 0;
    const id = window.setInterval(() => {
      i = (i + 1) % seq.length;
      setAnimFrame(seq[i]!);
    }, 260);
    return () => window.clearInterval(id);
  }, []);

  const skinRamps = ANCESTRY_BY_ID.human.skinRamps;
  const previewDir = DIRS[previewDirIdx]!;

  const previewSrc = useMemo(
    () =>
      renderCharacterPreviewDataUrl(appearance, previewDir, animFrame, 6, {
        sheathed: sheathedPreview,
        isPlayer: true,
      }),
    [appearance, previewDir, animFrame, sheathedPreview],
  );

  const randomizeHero = () => {
    const hairStyle = HAIR_STYLES[Math.floor(Math.random() * HAIR_STYLES.length)]!;
    const hairColorIndex =
      CREATOR_HAIR_INDICES[Math.floor(Math.random() * CREATOR_HAIR_INDICES.length)]!;
    const preset = STARTER_PRESETS[Math.floor(Math.random() * STARTER_PRESETS.length)]!;
    const frame: BodyFrame = Math.random() < 0.5 ? 'male' : 'female';
    setBodyFrame(frame);
    applyStarterPreset(preset);
    setAppearance({
      skinIndex: Math.floor(Math.random() * skinRamps.length),
      hairStyle,
      hairColorIndex,
      faceScar: Math.random() < 0.25,
    });
  };

  return (
    <div className="creator-backdrop">
      <div className="creator-shell creator-shell-overhaul">
        <header className="creator-header">
          <div>
            <span className="eyebrow">{t('creator.eyebrow')}</span>
            <h1 className="title-serif">{t('creator.title')}</h1>
          </div>
          <div className="creator-header-actions">
            <div className="lang-toggle-group" role="group" aria-label={t('common.language')}>
              <button
                type="button"
                className={`lang-btn ${locale === 'en' ? 'active' : ''}`}
                onClick={() => setLocale('en')}
              >
                EN
              </button>
              <button
                type="button"
                className={`lang-btn ${locale === 'it' ? 'active' : ''}`}
                onClick={() => setLocale('it')}
              >
                IT
              </button>
            </div>
            {hasSave && (
              <button type="button" className="btn-secondary" onClick={() => loadFromLocal()}>
                {t('creator.continue')}
              </button>
            )}
            <button type="button" className="btn-secondary" onClick={randomizeHero}>
              {t('creator.randomize')}
            </button>
          </div>
        </header>

        <div className="creator-grid creator-grid-overhaul">
          {/* Left: Large Live Turnable Preview with Town (Sheathed) / Armed (Drawn) Toggle */}
          <section className="creator-stage">
            <div className="stage-pedestal">
              <div className="stage-glow" />
              <img
                src={previewSrc}
                alt={playerName}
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
                <span className="turn-label">{t(`creator.dir.${previewDir}`)}</span>
                <button
                  type="button"
                  className="btn-tiny"
                  onClick={() => setPreviewDirIdx((d) => (d + 1) % 4)}
                  title="Turn right"
                >
                  ▶
                </button>
              </div>
              <div className="stance-toggle-row">
                <button
                  type="button"
                  className={`pill-btn pill-xs ${sheathedPreview ? 'active' : ''}`}
                  onClick={() => setSheathedPreview(true)}
                >
                  {t('creator.stance.town')}
                </button>
                <button
                  type="button"
                  className={`pill-btn pill-xs ${!sheathedPreview ? 'active' : ''}`}
                  onClick={() => setSheathedPreview(false)}
                >
                  {t('creator.stance.armed')}
                </button>
              </div>
            </div>
          </section>

          {/* Right: Compact Classless Silhouette & Presentation Controls */}
          <section className="creator-controls">
            <div className="creator-top-row">
              <div className="control-group creator-name-col">
                <label className="field-label" htmlFor="hero-name">
                  {t('creator.nameLabel')}
                </label>
                <input
                  id="hero-name"
                  type="text"
                  maxLength={20}
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  className="parchment-input"
                  placeholder={t('creator.namePlaceholder')}
                />
              </div>

              <div className="control-group">
                <div className="field-label">{t('creator.presentation')}</div>
                <div className="pill-grid pill-grid-2">
                  <button
                    type="button"
                    className={`pill-btn ${bodyFrame === 'male' ? 'active' : ''}`}
                    onClick={() => setBodyFrame('male')}
                  >
                    ♂ {t('creator.male')}
                  </button>
                  <button
                    type="button"
                    className={`pill-btn ${bodyFrame === 'female' ? 'active' : ''}`}
                    onClick={() => setBodyFrame('female')}
                  >
                    ♀ {t('creator.female')}
                  </button>
                </div>
              </div>
            </div>

            <div className="control-group">
              <div className="field-label">{t('creator.starterLook')}</div>
              <div className="pill-grid pill-grid-4">
                {STARTER_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={`pill-btn ${starterPreset === preset ? 'active' : ''}`}
                    onClick={() => applyStarterPreset(preset)}
                  >
                    {t(`creator.preset.${preset}`)}
                  </button>
                ))}
              </div>
            </div>

            <div className="control-row">
              <div className="control-group">
                <div className="field-label">{t('creator.skin')}</div>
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
                <div className="field-label">{t('creator.hairColor')}</div>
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
              <div className="field-label">{t('creator.hairStyle')}</div>
              <div className="pill-grid">
                {HAIR_STYLES.map((style) => (
                  <button
                    key={style}
                    type="button"
                    className={`pill-btn ${appearance.hairStyle === style ? 'active' : ''}`}
                    onClick={() => setAppearance({ hairStyle: style })}
                  >
                    {t(`creator.hair.${style}`)}
                  </button>
                ))}
              </div>
            </div>

            <div className="control-group">
              <div className="field-label">{t('creator.eyes')}</div>
              <div className="pill-grid">
                {EYE_STYLES.map((eye) => (
                  <button
                    key={eye}
                    type="button"
                    className={`pill-btn ${(appearance.eyeStyle ?? 'calm') === eye ? 'active' : ''}`}
                    onClick={() => setAppearance({ eyeStyle: eye })}
                  >
                    {t(`creator.eye.${eye}`)}
                  </button>
                ))}
                <button
                  type="button"
                  className={`pill-btn ${appearance.faceScar ? 'active' : ''}`}
                  onClick={() => setAppearance({ faceScar: !appearance.faceScar })}
                >
                  {appearance.faceScar ? '✓ ' : ''}
                  {t('creator.scar')}
                </button>
              </div>
            </div>

            <div className="perk-card">
              <p className="perk-desc">{t('creator.perk')}</p>
            </div>

            <div className="creator-footer">
              <button
                type="button"
                className="btn-primary-embark"
                onClick={() => beginAdventure()}
              >
                {t('creator.embark')}
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
