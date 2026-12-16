import { CardFace } from './CardFace';
import { RESOURCE_META, resourceDeltaLabel, resourceDeltaTone } from '../game/presentation';
import type { CombatPreview, LifeCard, ResourceKey } from '../game/types';

/** 一张可出的手牌：干净牌面 + 克制与最终得分预览 + 归零警报（无折叠垃圾）。 */
export function HandOption({
  card,
  preview,
  disabled,
  onPlay,
}: {
  card: LifeCard;
  preview: CombatPreview;
  disabled: boolean;
  onPlay: () => void;
}) {
  const { relation, relationBonus, passiveBonus, playerScore, worldScore, progressGain, netChanges, willFailResources } = preview;
  const outcomeClass = playerScore > worldScore ? 'win' : playerScore === worldScore ? 'draw' : 'loss';
  const prediction = outcomeClass === 'win'
    ? `胜出 · 推进 +${progressGain}`
    : outcomeClass === 'draw'
      ? `平局 · 推进 +${progressGain}`
      : '失手';
  const relationText = relation === 'advantage'
    ? `克制 +${relationBonus}`
    : relation === 'disadvantage'
      ? `受制 ${relationBonus}`
      : '同型';
  const passiveText = passiveBonus !== 0 ? ` · 被动 ${passiveBonus > 0 ? `+${passiveBonus}` : passiveBonus}` : '';
  const changeEntries = (Object.entries(netChanges) as Array<[ResourceKey, number]>).filter(([, val]) => val !== 0);
  const previewId = `play-preview-${card.id}`;

  return (
    <div className={`hand-option hand-option--${outcomeClass}`}>
      <CardFace
        card={card}
        compact
        actionPrefix="打出"
        describedBy={previewId}
        disabled={disabled}
        onClick={onPlay}
      />
      <div id={previewId} className={`score-preview score-preview--${outcomeClass}`}>
        <div className="score-preview__relation">
          <span className={`relation-text relation-text--${relation}`}>{relationText}{passiveText}</span>
          <em>{prediction}</em>
        </div>
        <div className="score-preview__main">
          <span>最终</span>
          <b>{playerScore}</b>
          <i>对</i>
          <b>{worldScore}</b>
        </div>
        {(changeEntries.length > 0 || willFailResources.length > 0) && (
          <div className="score-preview__deltas">
            {changeEntries.map(([key, value]) => (
              <span key={key} className={`delta--${resourceDeltaTone(key, value)}`}>{resourceDeltaLabel(key, value)}</span>
            ))}
            {willFailResources.map((key) => (
              <span key={`fail-${key}`} className="fail-warning">将致{RESOURCE_META[key].label}归零</span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
