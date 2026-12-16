import { ApproachMark } from '../components/ApproachMark';
import { MemoryEchoPanel } from '../components/MemoryEchoPanel';
import { SceneArt } from '../components/SceneArt';
import { GROWTH_NODE_COUNT } from '../game/constants';
import { effectiveChanges, getGrowthNode } from '../game/game';
import { resourceDeltaLabel, resourceDeltaTone } from '../game/presentation';
import { getGrowthSceneVisual } from '../game/visuals';
import type { Dispatch } from 'react';
import type { GameAction, GameState, ResourceKey } from '../game/types';

export function GrowthScreen({ state, dispatch }: { state: GameState; dispatch: Dispatch<GameAction> }) {
  const node = getGrowthNode(state)!;
  const visual = getGrowthSceneVisual(node.artId, node.age, node.title);

  return (
    <main className="stage-screen growth-screen">
      <SceneArt visual={visual} />
      <section className="stage-column">
        <p className="eyebrow">{node.age} 岁 · {node.stage} · 第 {node.index + 1} / {GROWTH_NODE_COUNT} 站</p>
        <h1 className="display-title">{node.title}</h1>
        <p className="story-text">{node.text}</p>
        <p className="story-question">{node.question}</p>
        <MemoryEchoPanel state={state} echo={node.echo} />

        <div className="choice-list" role="group" aria-label="选择你的做法">
          {node.choices.map((choice) => {
            const deltas = Object.entries(effectiveChanges(state.resources, choice.changes, 1)) as Array<[ResourceKey, number]>;
            return (
              <button
                type="button"
                className="choice"
                key={choice.id}
                onClick={() => dispatch({ type: 'CHOOSE_GROWTH', choiceId: choice.id })}
              >
                <span className="choice__copy">
                  <b>{choice.verb}</b>
                  <small>{choice.detail}</small>
                </span>
                <span className="choice__tags">
                  <ApproachMark approach={choice.approach} />
                  {deltas.map(([key, value]) => (
                    <span className={`delta-pill delta--${resourceDeltaTone(key, value)}`} key={key}>
                      {resourceDeltaLabel(key, value, state.resources[key])}
                    </span>
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
}
