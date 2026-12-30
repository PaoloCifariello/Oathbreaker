import { useEffect, useMemo } from 'react';
import { HERO_CLASS_BY_ID } from '@/data/classes';
import { DIALOGUE_REGISTRY, NPC_REGISTRY } from '@/data/registries';
import { renderCharacterPreviewDataUrl } from '@/game/art/characterCompositor';
import { useGameStore } from '@/store/gameStore';
import type { ChoiceTag } from '@/types/game';

const TAG_LABELS: Record<ChoiceTag, { label: string; cls: string }> = {
  quest: { label: 'Lead', cls: 'tag-quest' },
  insight: { label: 'Insight', cls: 'tag-insight' },
  flirt: { label: 'Charm ♥', cls: 'tag-flirt' },
  blunt: { label: 'Blunt', cls: 'tag-blunt' },
  oath: { label: 'Lore', cls: 'tag-oath' },
  origin: { label: 'Special', cls: 'tag-origin' },
};

export function DialogueOverlay() {
  const activeDialogue = useGameStore((s) => s.activeDialogue);
  const playerName = useGameStore((s) => s.playerName);
  const heroClassId = useGameStore((s) => s.heroClass);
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
        selectChoice(num - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [node, visibleChoices.length, selectChoice, closeDialogue]);

  if (!node) return null;

  const className = HERO_CLASS_BY_ID[heroClassId].name.toLowerCase();
  const formattedText = node.text
    .replaceAll('{playerName}', playerName)
    .replaceAll('{heroClass}', className);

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
            const tagInfo = choice.tag ? TAG_LABELS[choice.tag] : null;
            return (
              <button
                key={idx}
                type="button"
                className="dialogue-choice-btn"
                onClick={() => selectChoice(idx)}
              >
                <span className="choice-num">{idx + 1}</span>
                <span className="choice-text">{choice.text}</span>
                {tagInfo && <span className={`choice-tag ${tagInfo.cls}`}>{tagInfo.label}</span>}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
