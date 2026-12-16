import { ApproachMark } from './ApproachMark';
import { APPROACH_CLASS, resourceDeltaLabel, resourceDeltaTone } from '../game/presentation';
import type { LifeCard, ResourceKey } from '../game/types';

/** 极简记忆牌面：做法 + 年龄 + 牌名 + 一句记忆 + 唯一数字（牌力）+ 可选代价。 */
export function CardFace({
  card,
  onClick,
  disabled = false,
  compact = false,
  actionPrefix,
  describedBy,
}: {
  card: LifeCard;
  onClick?: () => void;
  disabled?: boolean;
  compact?: boolean;
  actionPrefix?: string;
  describedBy?: string;
}) {
  const Tag = onClick ? 'button' : 'article';
  const ageText = typeof card.originAge === 'number'
    ? `${card.originAge} 岁`
    : card.originAge === '出身'
      ? '出身牌'
      : card.originAge === '格局'
        ? '格局牌'
        : card.originAge;
  const costEntries = card.playCost
    ? (Object.entries(card.playCost) as Array<[ResourceKey, number]>).filter(([, value]) => value !== 0)
    : [];

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      disabled={onClick ? disabled : undefined}
      onClick={onClick}
      aria-describedby={onClick ? describedBy : undefined}
      className={`life-card life-card--${APPROACH_CLASS[card.approach]} ${compact ? 'life-card--compact' : ''}`}
    >
      {onClick && actionPrefix && <span className="visually-hidden">{actionPrefix}</span>}
      <div className="life-card__top">
        <ApproachMark approach={card.approach} />
        <span className="life-card__age">{ageText}</span>
      </div>
      <h3>{card.title}</h3>
      <p className="life-card__memory">{card.memory}</p>
      <div className="life-card__foot">
        <strong className="life-card__power">牌力 {card.power}</strong>
        {costEntries.length > 0 && (
          <span className="life-card__cost">
            {costEntries.map(([key, value]) => (
              <em key={key} className={`delta--${resourceDeltaTone(key, value)}`}>{resourceDeltaLabel(key, value)}</em>
            ))}
          </span>
        )}
      </div>
    </Tag>
  );
}
