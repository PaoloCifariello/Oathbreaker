import { useEffect, useMemo } from 'react';
import { DIALOGUE_REGISTRY, NPC_REGISTRY } from '@/data/registries';
import { renderCharacterPreviewDataUrl } from '@/game/art/characterCompositor';
import { audioSystem } from '@/game/systems/AudioSystem';
import { useI18n } from '@/i18n/useI18n';
import { useGameStore } from '@/store/gameStore';
import type { ChoiceTag } from '@/types/game';

const TAG_CLASSES: Record<ChoiceTag, string> = {
  quest: 'tag-quest',
  insight: 'tag-insight',
  flirt: 'tag-flirt',
  blunt: 'tag-blunt',
  oath: 'tag-oath',
  origin: 'tag-origin',
};

export function DialogueOverlay() {
  const { t, tDialogue } = useI18n();
  const activeDialogue = useGameStore((s) => s.activeDialogue);
  const playerName = useGameStore((s) => s.playerName);
  const evaluateCondition = useGameStore((s) => s.evaluateCondition);
  const selectChoice = useGameStore((s) => s.selectDialogueChoice);
  const closeDialogue = useGameStore((s) => s.closeDialogue);

  const script = activeDialogue ? DIALOGUE_REGISTRY[activeDialogue.scriptId] : undefined;
  const node = script && activeDialogue ? script.nodes[activeDialogue.nodeId] : undefined;
  const npc = node?.speakerNpcId ? NPC_REGISTRY[node.speakerNpcId] : undefined;

  const visibleChoices = useMemo(
    () => (node ? node.choices.filter((c) => evaluateCondition(c.condition)) : []),
    [node, evaluateCondition],
  );

  const portraitUrl = useMemo(() => {
    if (!npc) return null;
    return renderCharacterPreviewDataUrl(npc.appearance, 'down', 0, 5);
  }, [npc]);

  useEffect(() => {
    if (!node) return;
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
  }, [node, visibleChoices.length, selectChoice, closeDialogue]);

  if (!node || !script) return null;

  const formattedText = tDialogue(script.id, node.id, node.text, { playerName });

  return (
    <div className="dialogue-backdrop">
      <div className="dialogue-box">
        <div className="dialogue-top">
          {portraitUrl && (
            <div className="dialogue-portrait-frame">
              <img src={portraitUrl} alt={node.speakerName} className="dialogue-portrait" />
            </div>
          )}
          <div className="dialogue-content">
            <div className="dialogue-header">
              <span className="dialogue-speaker">{node.speakerName}</span>
              {node.speakerTitle && <span className="dialogue-role">{node.speakerTitle}</span>}
            </div>
            <p className="dialogue-prose">{formattedText}</p>
          </div>
        </div>

        <div className="dialogue-choices">
          {visibleChoices.map((choice, idx) => {
            const tagCls = choice.tag ? TAG_CLASSES[choice.tag] : null;
            return (
              <button
                key={idx}
                type="button"
                className="dialogue-choice-btn"
                onClick={() => {
                  audioSystem.playUiBlip();
                  selectChoice(idx);
                }}
              >
                <span className="choice-num">{idx + 1}</span>
                <span className="choice-text">
                  {tDialogue(script.id, `${node.id}.c${idx}`, choice.text, { playerName })}
                </span>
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
