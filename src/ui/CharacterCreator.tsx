import { useEffect, useMemo, useRef, useState } from 'react';
import { ANCESTRY_BY_ID } from '@/data/ancestries';
import {
  CREATOR_EYE_INDICES,
  CREATOR_HAIR_INDICES,
  CREATOR_SKIN_INDICES,
  CREATOR_TUNIC_INDICES,
  EYE_COLORS,
  HAIR_RAMPS,
  OUTFIT_RAMPS,
} from '@/data/palettes';
import {
  renderCharacterPreviewDataUrl,
  renderHairThumbnailDataUrl,
} from '@/game/art/characterCompositor';
import { useI18n } from '@/i18n/useI18n';
import { useGameStore } from '@/store/gameStore';
import { useAssetsReady } from '@/systems/assets';
import type { BodyFrame, Direction, HairStyleId } from '@/types/game';

const HAIR_STYLES: HairStyleId[] = ['ponytail', 'spiky', 'long', 'topknot', 'tousled'];

const DIRS: Direction[] = ['down', 'left', 'up', 'right'];

export function CharacterCreator() {
  const { t, locale, setLocale } = useI18n();
  const assetsReady = useAssetsReady();
  const appearance = useGameStore((s) => s.appearance);
  const playerName = useGameStore((s) => s.playerName);
  const bodyFrame = useGameStore((s) => s.bodyFrame);
  const setAppearance = useGameStore((s) => s.setAppearance);
  const setPlayerName = useGameStore((s) => s.setPlayerName);
  const setBodyFrame = useGameStore((s) => s.setBodyFrame);
  const setStarterTunicColor = useGameStore((s) => s.setStarterTunicColor);
  const beginAdventure = useGameStore((s) => s.beginAdventure);
  const startDevPlayPrologue = useGameStore((s) => s.startDevPlayPrologue);
  const startDevJumpMidnight = useGameStore((s) => s.startDevJumpMidnight);
  const startDevJumpDawn = useGameStore((s) => s.startDevJumpDawn);
  const startDevPostVault1 = useGameStore((s) => s.startDevPostVault1);
  const startDevShadowCellar = useGameStore((s) => s.startDevShadowCellar);
  const startDevSaltwoodCoast = useGameStore((s) => s.startDevSaltwoodCoast);
  const loadFromLocal = useGameStore((s) => s.loadFromLocal);
  const hasSave = useGameStore((s) => s.hasLocalSave());
  const isDev = Boolean((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV);

  const [previewDirIdx, setPreviewDirIdx] = useState(0);
  const [sheathedPreview, setSheathedPreview] = useState(true);
  const [animFrame, setAnimFrame] = useState(0);
  const [devMenuOpen, setDevMenuOpen] = useState(false);
  const devMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!devMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (devMenuRef.current && !devMenuRef.current.contains(e.target as Node)) {
        setDevMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setDevMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [devMenuOpen]);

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

  // Honest, unobstructed fitted starter tunic & basic blade (no masks, helmets, cloaks, or free gear!)
  const creatorPreviewAppearance = useMemo(
    () => ({
      ...appearance,
      bodyFrame,
      outfitStyle: 'tunic' as const,
      cloakColorIndex: -1,
      accessory: 'none' as const,
      weapon: 'sword' as const,
      hasPauldrons: false,
    }),
    [appearance, bodyFrame],
  );

  const previewSrc = useMemo(
    () =>
      assetsReady
        ? renderCharacterPreviewDataUrl(creatorPreviewAppearance, previewDir, animFrame, 6, {
            sheathed: sheathedPreview,
            isPlayer: true,
          })
        : null,
    [creatorPreviewAppearance, previewDir, animFrame, sheathedPreview, assetsReady],
  );

  // Live visual pixel-head thumbnails for all 5 bold hair silhouettes (updates with hair/skin/eye color & frame!)
  const hairThumbnails = useMemo(
    () =>
      HAIR_STYLES.map((style) => ({
        style,
        src: assetsReady
          ? renderHairThumbnailDataUrl(
              {
                ...creatorPreviewAppearance,
                hairStyle: style,
              },
              2,
            )
          : null,
      })),
    [
      creatorPreviewAppearance.bodyFrame,
      creatorPreviewAppearance.skinIndex,
      creatorPreviewAppearance.hairColorIndex,
      creatorPreviewAppearance.eyeColorIndex,
      creatorPreviewAppearance.outfitColorIndex,
      assetsReady,
    ],
  );

  const randomizeHero = () => {
    const hairStyle = HAIR_STYLES[Math.floor(Math.random() * HAIR_STYLES.length)]!;
    const skinIndex =
      CREATOR_SKIN_INDICES[Math.floor(Math.random() * CREATOR_SKIN_INDICES.length)]!;
    const hairColorIndex =
      CREATOR_HAIR_INDICES[Math.floor(Math.random() * CREATOR_HAIR_INDICES.length)]!;
    const eyeColorIndex =
      CREATOR_EYE_INDICES[Math.floor(Math.random() * CREATOR_EYE_INDICES.length)]!;
    const tunicColorIndex =
      CREATOR_TUNIC_INDICES[Math.floor(Math.random() * CREATOR_TUNIC_INDICES.length)]!;
    const frame: BodyFrame = Math.random() < 0.5 ? 'male' : 'female';
    setBodyFrame(frame);
    setStarterTunicColor(tunicColorIndex);
    setAppearance({
      skinIndex,
      hairStyle,
      hairColorIndex,
      eyeColorIndex,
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
            <button type="button" className="btn-secondary" onClick={randomizeHero}>
              {t('creator.randomize')}
            </button>
            {isDev && (
              <div className="dev-popover-anchor" ref={devMenuRef}>
                <button
                  type="button"
                  className={`btn-dev-toggle ${devMenuOpen ? 'active' : ''}`}
                  aria-expanded={devMenuOpen}
                  aria-haspopup="menu"
                  onClick={() => setDevMenuOpen((v) => !v)}
                >
                  DEV ▾
                </button>
                {devMenuOpen && (
                  <div className="dev-popover-menu" role="menu">
                    <button
                      type="button"
                      role="menuitem"
                      className="dev-popover-item"
                      onClick={() => {
                        setDevMenuOpen(false);
                        startDevPlayPrologue();
                      }}
                    >
                      ☾ {t('creator.devPlayPrologue')}
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      className="dev-popover-item"
                      onClick={() => {
                        setDevMenuOpen(false);
                        startDevJumpMidnight();
                      }}
                    >
                      ✦ {t('creator.devJumpMidnight')}
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      className="dev-popover-item"
                      onClick={() => {
                        setDevMenuOpen(false);
                        startDevJumpDawn();
                      }}
                    >
                      ☀ {t('creator.devJumpDawn')}
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      className="dev-popover-item"
                      onClick={() => {
                        setDevMenuOpen(false);
                        startDevPostVault1();
                      }}
                    >
                      ⚡ {t('creator.devPostVault1')}
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      className="dev-popover-item"
                      onClick={() => {
                        setDevMenuOpen(false);
                        startDevShadowCellar();
                      }}
                    >
                      🌙 {t('creator.devShadowCellar')}
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      className="dev-popover-item"
                      onClick={() => {
                        setDevMenuOpen(false);
                        startDevSaltwoodCoast();
                      }}
                    >
                      ☀ {t('creator.devSaltwoodCoast')}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        <div className="creator-grid creator-grid-overhaul">
          {/* Left: Live Turnable Preview with Front/Side/Back + Town/Armed Toggle */}
          <section className="creator-stage">
            <div className="stage-pedestal">
              <div className="stage-glow" />
              {previewSrc && (
                <img
                  src={previewSrc}
                  alt={playerName}
                  className="hero-preview-sprite"
                  draggable={false}
                />
              )}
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

          {/* Right: Clean Single-Row Identity Controls (Zero Orphan Wrapping!) */}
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

            {/* 5 Visual Pixel-Head Hair Preview Thumbnails (Single Horizontal Row!) */}
            <div className="control-group">
              <div className="field-label">{t('creator.hairStyle')}</div>
              <div className="hair-thumb-strip">
                {hairThumbnails.map(({ style, src }) => {
                  const label = t(`creator.hair.${style}`);
                  return (
                    <button
                      key={style}
                      type="button"
                      title={label}
                      aria-label={label}
                      className={`hair-thumb-btn ${appearance.hairStyle === style ? 'active' : ''}`}
                      onClick={() => setAppearance({ hairStyle: style })}
                    >
                      {src && <img src={src} alt={label} className="hair-thumb-img" draggable={false} />}
                      <span className="hair-thumb-label">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4 Clean Single-Row Swatch Pickers (4 Skin / 5 Eye / 6 Hair / 4 Starter Tunic) */}
            <div className="creator-swatch-grid">
              <div className="control-group">
                <div className="field-label">{t('creator.skin')}</div>
                <div className="swatch-row swatch-row-single">
                  {CREATOR_SKIN_INDICES.map((idx) => {
                    const r = skinRamps[idx]!;
                    const label = t(`color.skin.${idx}`, undefined, r.name);
                    return (
                      <button
                        key={idx}
                        type="button"
                        title={label}
                        aria-label={label}
                        className={`swatch swatch-sm ${appearance.skinIndex === idx ? 'active' : ''}`}
                        style={{ background: r.base, borderColor: r.outline }}
                        onClick={() => setAppearance({ skinIndex: idx })}
                      />
                    );
                  })}
                </div>
              </div>

              <div className="control-group">
                <div className="field-label">{t('creator.eyeColor')}</div>
                <div className="swatch-row swatch-row-single">
                  {CREATOR_EYE_INDICES.map((idx) => {
                    const e = EYE_COLORS[idx]!;
                    const label = t(`color.eye.${e.id}`, undefined, e.name);
                    return (
                      <button
                        key={e.id}
                        type="button"
                        title={label}
                        aria-label={label}
                        className={`swatch swatch-sm ${appearance.eyeColorIndex === idx ? 'active' : ''}`}
                        style={{
                          background: `linear-gradient(135deg, ${e.iris} 0%, ${e.color} 72%)`,
                          borderColor: '#1e1416',
                        }}
                        onClick={() => setAppearance({ eyeColorIndex: idx })}
                      />
                    );
                  })}
                </div>
              </div>

              <div className="control-group">
                <div className="field-label">{t('creator.hairColor')}</div>
                <div className="swatch-row swatch-row-single">
                  {CREATOR_HAIR_INDICES.map((idx) => {
                    const h = HAIR_RAMPS[idx]!;
                    const label = t(`color.hair.${idx}`, undefined, h.name);
                    return (
                      <button
                        key={idx}
                        type="button"
                        title={label}
                        aria-label={label}
                        className={`swatch swatch-sm ${appearance.hairColorIndex === idx ? 'active' : ''}`}
                        style={{
                          background: `linear-gradient(135deg, ${h.highlight} 0%, ${h.base} 68%)`,
                          borderColor: h.outline,
                        }}
                        onClick={() => setAppearance({ hairColorIndex: idx })}
                      />
                    );
                  })}
                </div>
              </div>

              <div className="control-group">
                <div className="field-label">{t('creator.tunicColor')}</div>
                <div className="swatch-row swatch-row-single">
                  {CREATOR_TUNIC_INDICES.map((idx) => {
                    const o = OUTFIT_RAMPS[idx]!;
                    const label = t(`color.tunic.${idx}`, undefined, o.name);
                    return (
                      <button
                        key={idx}
                        type="button"
                        title={label}
                        aria-label={label}
                        className={`swatch swatch-sm ${appearance.outfitColorIndex === idx ? 'active' : ''}`}
                        style={{
                          background: `linear-gradient(135deg, ${o.highlight} 0%, ${o.base} 68%)`,
                          borderColor: o.outline,
                        }}
                        onClick={() => setStarterTunicColor(idx)}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="perk-card">
              <p className="perk-desc">{t('creator.perk')}</p>
            </div>

            <div className="creator-footer">
              {hasSave && (
                <button
                  type="button"
                  className="btn-secondary btn-footer-continue"
                  onClick={() => loadFromLocal()}
                >
                  {t('creator.continue')}
                </button>
              )}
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
