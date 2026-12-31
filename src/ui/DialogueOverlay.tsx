import { useEffect, useMemo } from 'react';
import { NPC_REGISTRY } from '@/data/registries';
import { renderCharacterPreviewDataUrl } from '@/game/art/characterCompositor';
import { audioSystem } from '@/game/systems/AudioSystem';
import { useI18n } from '@/i18n/useI18n';
import { useGameStore } from '@/store/gameStore';
import { useAssetsReady } from '@/systems/assets';
import { evaluateWhen, getRuleById, type SemanticChoiceTag } from '@/systems/narrative';

const TAG_CLASSES: Record<SemanticChoiceTag, string> = {
  shop: 'tag-shop',
  forge: 'tag-forge',
  lead: 'tag-lead',
  insight: 'tag-insight',
  flirt: 'tag-flirt',
  leave: 'tag-leave',
  action: 'tag-action',
  blunt: 'tag-blunt',
  oath: 'tag-oath',
  origin: 'tag-origin',
};

export function DialogueOverlay() {
  const { t } = useI18n();
  const assetsReady = useAssetsReady();
  const activeDialogue = useGameStore((s) => s.activeDialogue);
  const playerName = useGameStore((s) => s.playerName);
  const getLiveFacts = useGameStore((s) => s.getLiveFacts);
  const selectChoice = useGameStore((s) => s.selectDialogueChoice);
  const closeDialogue = useGameStore((s) => s.closeDialogue);

  const rule = activeDialogue ? getRuleById(activeDialogue.ruleId) : undefined;
  const npc = activeDialogue ? NPC_REGISTRY[activeDialogue.speakerId] : undefined;

  const visibleChoices = useMemo(() => {
    if (!rule) return [];
    const liveFacts = getLiveFacts();
    return rule.choices.filter((c) => evaluateWhen(c.when, liveFacts));
  }, [rule, getLiveFacts]);

  const portraitUrl = useMemo(() => {
    if (!npc || !assetsReady) return null;
    return renderCharacterPreviewDataUrl(npc.appearance, 'down', 0, 5, {
      sheathed: true,
      assetId: npc.id,
    });
  }, [npc, assetsReady]);

  useEffect(() => {
    if (!rule) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeDialogue();
        return;
      }
      const num = Number(e.key);
      if (num >= 1 && num <= visibleChoices.length) {
        e.preventDefault();
        audioSystem.playUiBlip();
        selectChoice(num - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [rule, visibleChoices.length, selectChoice, closeDialogue]);

  if (!rule || !npc) return null;

  const speakerRole = t(`npc.${npc.id}.title`, undefined, npc.title);
  const formattedText = t(rule.textKey, { playerName });

  return (
    <div className="dialogue-backdrop">
      <div className="dialogue-box">
        <div className="dialogue-top">
          {portraitUrl && (
            <div className="dialogue-portrait-frame">
              <img src={portraitUrl} alt={npc.name} className="dialogue-portrait" />
            </div>
          )}
          <div className="dialogue-content">
            <div className="dialogue-header">
              <span className="dialogue-speaker">{npc.name}</span>
              {speakerRole && <span className="dialogue-role">{speakerRole}</span>}
            </div>
            <p className="dialogue-prose">{formattedText}</p>
          </div>
        </div>

        <div className="dialogue-choices">
          {visibleChoices.map((choice, idx) => {
            const tagCls = choice.tag ? TAG_CLASSES[choice.tag] : null;
            return (
              <button
                key={`${rule.id}_${idx}`}
                type="button"
                className="dialogue-choice-btn"
                onMouseEnter={() => audioSystem.playUiHover()}
                onClick={() => {
                  audioSystem.playUiBlip();
                  selectChoice(idx);
                }}
              >
                <span className="choice-num">{idx + 1}</span>
                <span className="choice-text">{t(choice.labelKey, { playerName })}</span>
                {choice.tag && tagCls && (
                  <span className={`choice-tag ${tagCls}`}>{t(`dlg.tag.${choice.tag}`)}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
