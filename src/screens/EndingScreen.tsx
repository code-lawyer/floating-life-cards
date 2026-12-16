import { LifeMarkTag } from '../components/LifeMarkTag';
import { LifeThreads } from '../components/LifeThreads';
import { SceneArt } from '../components/SceneArt';
import { getArchetype, getStartingIdentity } from '../game/identities';
import type { GameState } from '../game/types';

export function EndingScreen({ state, onRestart }: { state: GameState; onRestart: () => void }) {
  const ending = state.ending!;
  const identity = getStartingIdentity(state.startingIdentity);
  const archetype = getArchetype(state.archetypeId);
  const cleared = state.chapterOutcomes.filter((item) => item === 'cleared').length;
  const compromised = state.chapterOutcomes.filter((item) => item === 'compromised').length;
  const reframed = state.chapterOutcomes.filter((item) => item === 'reframed').length;
  const exhaustedCount = state.chapterOutcomes.filter((item) => item === 'exhausted').length;

  return (
    <main className="ending-screen">
      <SceneArt id="ending" className="scene-art--ending" />
      <div className="ending-shell">
        <p className="eyebrow">
          人生档案 · 结卷
          {state.origin ? ` · ${state.origin.tierLabel}` : ''}
          {archetype ? ` × ${archetype.title}` : ''}
        </p>
        <div className="ending-mark" aria-hidden="true">完</div>
        <h1>{ending.title}</h1>
        <p className="ending-kicker">{ending.kicker}</p>
        <p className="ending-text">{ending.text}</p>
        <blockquote>{ending.postscript}</blockquote>

        <dl className="ending-stats">
          <div><dt>起手格局</dt><dd className="ending-stats__text">{archetype?.title ?? identity?.title ?? '普通人'}</dd></div>
          <div>
            <dt>{exhaustedCount > 0 ? '越过 / 妥协 / 止损 / 未过' : '越过 / 妥协 / 止损'}</dt>
            <dd>{exhaustedCount > 0 ? `${cleared} / ${compromised} / ${reframed} / ${exhaustedCount}` : `${cleared} / ${compromised} / ${reframed}`}</dd>
          </div>
          <div><dt>记忆牌</dt><dd>{state.cards.length}</dd></div>
          <div><dt>成年事件</dt><dd>{state.adultEventsResolved.length}</dd></div>
        </dl>

        <LifeThreads state={state} />

        {state.marks.length > 0 && (
          <section className="ending-marks">
            <p className="eyebrow">带到最后的人生状态</p>
            <div>{state.marks.map((mark) => <LifeMarkTag mark={mark} verbose key={mark.id} />)}</div>
          </section>
        )}

        {state.journal.length > 0 && (
          <details className="ending-journal">
            <summary>展开完整生平摘录（共 {state.journal.length} 条）</summary>
            <ol>
              {state.journal.map((entry) => (
                <li key={entry.id}>
                  <span>{entry.stamp}</span>
                  <b>{entry.title}</b>
                  <p>{entry.body}</p>
                </li>
              ))}
            </ol>
          </details>
        )}

        <div className="ending-actions">
          <button type="button" className="text-button" onClick={() => window.print()}>打印档案</button>
          <button type="button" className="primary-button" onClick={onRestart}>再活一次</button>
        </div>
      </div>
    </main>
  );
}
