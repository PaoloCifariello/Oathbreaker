import { useEffect, useMemo } from 'react';
import { NPC_REGISTRY } from '@/data/registries';
import { renderCharacterPreviewDataUrl } from '@/game/art/characterCompositor';
import { audioSystem } from '@/game/systems/AudioSystem';
import { useI18n } from '@/i18n/useI18n';
import { useGameStore } from '@/store/gameStore';
import { useAssetsReady } from '@/systems/assets';

/**
 * Thin React overlay for SceneDirector:
 * - Cross-map fade curtain (persists cleanly across WorldScene.scene.restart())
 * - Atmospheric 1-line caption plaque
 * - Speaker / narrator `say` box reusing shared dialogue styling
 * - 1-click styled `Skip Scene` button + `[Esc]` shortcut
 */
export function SceneDirectorOverlay() {
  const { t } = useI18n();
  const assetsReady = useAssetsReady();
  const activeScene = useGameStore((s) => s.activeScene);
  const activeModal = useGameStore((s) => s.activeModal);
  const activeDialogue = useGameStore((s) => s.activeDialogue);
  const examineNotice = useGameStore((s) => s.examineNotice);
  const playerName = useGameStore((s) => s.playerName);
  const advanceSceneStep = useGameStore((s) => s.advanceSceneStep);
  const chooseSceneOption = useGameStore((s) => s.chooseSceneOption);
  const skipActiveScene = useGameStore((s) => s.skipActiveScene);

  const sayNpc = activeScene?.say?.speakerId
    ? NPC_REGISTRY[activeScene.say.speakerId]
    : undefined;

  const portraitUrl = useMemo(() => {
    if (!sayNpc || !assetsReady) return null;
    return renderCharacterPreviewDataUrl(sayNpc.appearance, 'down', 0, 5, {
      sheathed: true,
      assetId: sayNpc.id,
    });
  }, [sayNpc, assetsReady]);

  const inLockedCutsceneBeat = Boolean(
    activeScene && (activeScene.inputLocked || activeScene.captionKey || activeScene.say),
  );

  useEffect(() => {
    if (!activeScene) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat) return;
      const el = document.activeElement as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) {
        return;
      }

      if (
        e.key === 'Escape' &&
        activeScene.canSkip &&
        inLockedCutsceneBeat &&
        !activeModal &&
        !activeDialogue &&
        !examineNotice
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
        audioSystem.playUiBlip();
        skipActiveScene();
        return;
      }

      if (activeScene.captionKey && (e.key === ' ' || e.key === 'Enter' || e.key === 'e' || e.key === 'E')) {
        e.preventDefault();
        e.stopImmediatePropagation();
        audioSystem.playUiBlip();
        advanceSceneStep();
        return;
      }

      if (activeScene.say) {
        const choices = activeScene.say.choices;
        if (choices && choices.length > 0) {
          const num = Number(e.key);
          if (num >= 1 && num <= choices.length) {
            e.preventDefault();
            e.stopImmediatePropagation();
            audioSystem.playUiBlip();
            chooseSceneOption(num - 1);
          }
        } else if (e.key === ' ' || e.key === 'Enter' || e.key === 'e' || e.key === 'E') {
          e.preventDefault();
          e.stopImmediatePropagation();
          audioSystem.playUiBlip();
          advanceSceneStep();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', onKeyDown, { capture: true });
  }, [
    activeScene,
    inLockedCutsceneBeat,
    activeModal,
    activeDialogue,
    examineNotice,
    advanceSceneStep,
    chooseSceneOption,
    skipActiveScene,
  ]);

  if (!activeScene) return null;

  const speakerRole = sayNpc ? t(`npc.${sayNpc.id}.title`, undefined, sayNpc.title) : '';

  return (
    <>
      {/* Persistent cross-map fade curtain */}
      <div
        className="scene-fade-curtain"
        style={{
          opacity: activeScene.fadeAlpha,
          transitionDuration: `${activeScene.fadeDurationMs}ms`,
        }}
      />

      {/* Styled 1-click Skip Scene button (strictly during locked cutscene beats, never during playable roaming) */}
      {activeScene.canSkip && inLockedCutsceneBeat && !activeModal && !activeDialogue && (
        <button
          type="button"
          className="hud-btn scene-skip-btn is-locked"
          onMouseEnter={() => audioSystem.playUiHover()}
          onClick={() => {
            audioSystem.playUiBlip();
            skipActiveScene();
          }}
        >
          [ESC] {t('prologue.skip')} ⏭
        </button>
      )}

      {/* Centered atmospheric caption bar */}
      {activeScene.captionKey && (
        <div
          className="scene-caption-backdrop"
          onClick={() => {
            audioSystem.playUiBlip();
            advanceSceneStep();
          }}
        >
          <div className="scene-caption-card">
            <p className="scene-caption-text">{t(activeScene.captionKey, { playerName })}</p>
            <span className="scene-continue-hint">[SPACE / ENTER] ▸</span>
          </div>
        </div>
      )}

      {/* Scripted speaker / narrator dialogue box */}
      {activeScene.say && (
        <div className="dialogue-backdrop scene-say-backdrop">
          <div className="dialogue-box">
            <div className="dialogue-top">
              {portraitUrl && sayNpc && (
                <div className="dialogue-portrait-frame">
                  <img src={portraitUrl} alt={sayNpc.name} className="dialogue-portrait" />
                </div>
              )}
              <div className="dialogue-content">
                {sayNpc && (
                  <div className="dialogue-header">
                    <span className="dialogue-speaker">{sayNpc.name}</span>
                    {speakerRole && <span className="dialogue-role">{speakerRole}</span>}
                  </div>
                )}
                <p className="dialogue-prose">{t(activeScene.say.textKey, { playerName })}</p>
              </div>
            </div>

            <div className="dialogue-choices">
              {activeScene.say.choices && activeScene.say.choices.length > 0 ? (
                activeScene.say.choices.map((choice, idx) => (
                  <button
                    key={`${activeScene.sequenceId}_${activeScene.stepIndex}_${idx}`}
                    type="button"
                    className="dialogue-choice-btn"
                    onMouseEnter={() => audioSystem.playUiHover()}
                    onClick={() => {
                      audioSystem.playUiBlip();
                      chooseSceneOption(idx);
                    }}
                  >
                    <span className="choice-num">{idx + 1}</span>
                    <span className="choice-text">{t(choice.labelKey, { playerName })}</span>
                  </button>
                ))
              ) : (
                <button
                  type="button"
                  className="dialogue-choice-btn scene-continue-btn"
                  onMouseEnter={() => audioSystem.playUiHover()}
                  onClick={() => {
                    audioSystem.playUiBlip();
                    advanceSceneStep();
                  }}
                >
                  <span className="choice-num">▸</span>
                  <span className="choice-text">[SPACE / ENTER]</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
