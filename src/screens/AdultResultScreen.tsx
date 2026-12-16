import { LifeMarkTag } from '../components/LifeMarkTag';
import { SceneArt } from '../components/SceneArt';
import { getAdultEvent } from '../game/game';
import { RESOURCE_META, resultDeltaLabel, resourceDeltaTone } from '../game/presentation';
import { getAdultEventSceneVisual } from '../game/visuals';
import type { Dispatch } from 'react';
import type { GameAction, GameState, ResourceKey } from '../game/types';

export function AdultResultScreen({ state, dispatch }: { state: GameState; dispatch: Dispatch<GameAction> }) {
  const event = getAdultEvent(state)!;
  const result = state.adultEventResult!;
  const visual = getAdultEventSceneVisual(event.artId, event.age, event.title);
  const deltaEntries = Object.entries(result.changes) as Array<[ResourceKey, number]>;

  return (
    <main className="stage-screen result-screen">
      <SceneArt visual={visual} />
      <section className="stage-column">
        <p className="eyebrow">{event.age} 岁 · {event.title}</p>
        <h1 className="display-title">{result.choice}</h1>
        <p className="lead">{result.outcome}</p>

        {(deltaEntries.length > 0 || result.removedMarkTitle || result.failedResource) && (
          <div className="delta-row">
            {deltaEntries.map(([key, value]) => (
              <span key={key} className={`delta-pill delta--${resourceDeltaTone(key, value)}`}>
                {resultDeltaLabel(key, value, state.resources[key], !!result.changesApplied, 0)}
              </span>
            ))}
            {result.removedMarkTitle && (
              <span className="delta-pill delta--positive">已卸下「{result.removedMarkTitle}」</span>
            )}
            {result.failedResource && (
              <span className="fail-warning">{RESOURCE_META[result.failedResource].label}归零</span>
            )}
          </div>
        )}

        {result.mark && (
          <div className="acquired-mark">
            <p className="eyebrow">获得人生状态</p>
            <LifeMarkTag mark={result.mark} verbose />
          </div>
        )}

        <div className="action-row">
          <button type="button" className="primary-button" onClick={() => dispatch({ type: 'CONTINUE_ADULT_EVENT' })}>
            {result.failedResource ? '翻到人生档案末页' : '继续往下生活'}
          </button>
        </div>
      </section>
    </main>
  );
}
