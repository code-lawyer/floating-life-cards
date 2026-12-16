import { CardFace } from '../components/CardFace';
import { SceneArt } from '../components/SceneArt';
import { FAMILY_TIERS, ORIGIN_CONFIGS, makeOriginCard } from '../game/content';
import { getOriginSceneVisual } from '../game/visuals';
import type { Dispatch } from 'react';
import type { GameAction, GameState } from '../game/types';

export function OriginScreen({ state, dispatch }: { state: GameState; dispatch: Dispatch<GameAction> }) {
  const origin = state.origin!;
  const previewCard = makeOriginCard(origin);

  return (
    <main className="stage-screen origin-screen">
      <SceneArt visual={getOriginSceneVisual(origin.tier)} />
      <section className="stage-column origin-column">
        <p className="eyebrow">00 岁 · 出生登记 · {origin.serial}</p>
        <h1 className="display-title">人生起点：{origin.tierLabel}</h1>
        <p className="lead origin-sentence">{origin.sentence}</p>

        <div className="origin-tier-picker" role="group" aria-label="选择或随机家境出身">
          <div className="origin-tier-cards">
            {FAMILY_TIERS.map((tier) => {
              const cfg = ORIGIN_CONFIGS[tier];
              const active = origin.tier === tier;
              return (
                <button
                  type="button"
                  key={tier}
                  className={`tier-card ${active ? 'tier-card--active' : ''}`}
                  aria-pressed={active}
                  onClick={() => dispatch({ type: 'SELECT_ORIGIN_TIER', tier })}
                >
                  <strong>{cfg.tierLabel}</strong>
                  <span className="tier-card__passive">{cfg.passiveTitle}：{cfg.passiveText}</span>
                  <span className="tier-card__stats">
                    心气 {cfg.initialResources.heart} · 余钱 {cfg.initialResources.money} · 人情 {cfg.initialResources.bonds} · 精力 {cfg.initialResources.energy}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="origin-preview-row">
          <div className="origin-passive-box">
            <span className="eyebrow">出身被动 · {origin.passiveTitle}</span>
            <p>{origin.passiveText}</p>
            <small>旧物：{origin.keepsake}</small>
          </div>
          <div className="origin-card-slot">
            <CardFace card={previewCard} compact />
          </div>
        </div>

        <div className="action-row">
          <button type="button" className="text-button" onClick={() => dispatch({ type: 'REROLL_ORIGIN' })}>随机重抽</button>
          <button type="button" className="primary-button" onClick={() => dispatch({ type: 'ACCEPT_ORIGIN' })}>
            收下「{origin.tierLabel}」，开始成长
          </button>
        </div>
      </section>
    </main>
  );
}
