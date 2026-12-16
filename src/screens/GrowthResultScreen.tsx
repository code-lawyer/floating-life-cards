import { CardFace } from '../components/CardFace';
import { SceneArt } from '../components/SceneArt';
import { GROWTH_NODE_COUNT } from '../game/constants';
import { SCHOOL_TRACK_LABEL, resultDeltaLabel, resourceDeltaTone } from '../game/presentation';
import { getGrowthSceneVisual } from '../game/visuals';
import type { Dispatch } from 'react';
import type { GameAction, GameState, ResourceKey } from '../game/types';

export function GrowthResultScreen({ state, dispatch }: { state: GameState; dispatch: Dispatch<GameAction> }) {
  const result = state.growthResult!;
  const visual = getGrowthSceneVisual(result.artId, result.age, result.nodeTitle);
  const deltaEntries = Object.entries(result.changes) as Array<[ResourceKey, number]>;
  const isFinalNode = result.nodeIndex >= GROWTH_NODE_COUNT - 1;

  return (
    <main className="stage-screen result-screen">
      <SceneArt visual={visual} />
      <section className="stage-column">
        <p className="eyebrow">{result.age} 岁 · 成长记录</p>
        <h1 className="display-title">{result.choice}</h1>
        <p className="lead">{result.text}</p>

        {(deltaEntries.length > 0 || result.trackEffect) && (
          <div className="delta-row">
            {result.trackEffect && <span className="track-pill">去向：{SCHOOL_TRACK_LABEL[result.trackEffect]}</span>}
            {deltaEntries.map(([key, value]) => (
              <span className={`delta-pill delta--${resourceDeltaTone(key, value)}`} key={key}>
                {resultDeltaLabel(key, value, state.resources[key], !!result.changesApplied, 1)}
              </span>
            ))}
          </div>
        )}

        <div className="acquired-card">
          <p className="eyebrow">收入记忆牌</p>
          <CardFace card={result.card} compact />
        </div>

        <div className="action-row">
          <button type="button" className="primary-button" onClick={() => dispatch({ type: 'CONTINUE_GROWTH' })}>
            {isFinalNode ? '十八岁：揭晓成年起手格局' : '继续成长'}
          </button>
        </div>
      </section>
    </main>
  );
}
