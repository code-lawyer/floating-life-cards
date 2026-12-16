import { useLayoutEffect, useRef } from 'react';
import { LifeMarkTag } from '../components/LifeMarkTag';
import { LifeThreads } from '../components/LifeThreads';
import { SceneArt } from '../components/SceneArt';
import { getArchetype, getStartingIdentity } from '../game/identities';
import type { GameState } from '../game/types';

export function EndingScreen({ state, onRestart }: { state: GameState; onRestart: () => void }) {
  const journal = useRef<HTMLDetailsElement>(null);
  useLayoutEffect(() => {
    const details = journal.current;
    if (!details) return;
    let original: boolean | undefined;
    const expand = () => {
      original ??= details.open;
      details.open = true;
    };
    const restore = () => {
      if (original !== undefined) details.open = original;
      original = undefined;
    };
    window.addEventListener('beforeprint', expand);
    window.addEventListener('afterprint', restore);
    return () => {
      window.removeEventListener('beforeprint', expand);
      window.removeEventListener('afterprint', restore);
    };
  }, []);
  const ending = state.ending!;
  const identity = getStartingIdentity(state.startingIdentity);
  const archetype = getArchetype(state.archetypeId);
  const cleared = state.chapterOutcomes.filter((item) => item === 'cleared').length;
  const compromised = state.chapterOutcomes.filter((item) => item === 'compromised').length;
  const reframed = state.chapterOutcomes.filter((item) => item === 'reframed').length;
  const exhaustedCount = state.chapterOutcomes.filter((item) => item === 'exhausted').length;

  return (
    <main className="ending-screen">
      <div className="ending-shell">
        <div className="ending-intro">
          <SceneArt id="ending" className="scene-art--ending" />
          <header className="ending-heading">
            <p className="eyebrow">
              <span>人生档案 · 结卷</span>
              {state.origin && <> · <span>{state.origin.tierLabel}</span></>}
              {archetype && <> <span>× {archetype.title}</span></>}
            </p>
            <div className="ending-mark" aria-hidden="true">完</div>
            <h1>{ending.title}</h1>
          </header>
          <p className="ending-kicker">{ending.kicker}</p>
        </div>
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
          <details ref={journal} className="ending-journal">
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
