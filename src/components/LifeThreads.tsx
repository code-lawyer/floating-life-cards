import { getLifeThreads } from '../game/story';
import type { GameState } from '../game/types';

export function LifeThreads({ state }: { state: GameState }) {
  const threads = getLifeThreads(state);
  if (!threads.length) return null;
  return (
    <section className="life-threads" aria-labelledby="life-threads-title">
      <h2 id="life-threads-title">有些牌，隔了很多年才读懂</h2>
      <p className="life-threads__intro">从零岁家门到同窗、初恋与师长，这些事在同一份人生里前后相扣。</p>
      {threads.map((thread) => (
        <article className="life-thread" key={thread.id}>
          <h3>{thread.title}</h3>
          <ol className="life-thread__path">
            <li>
              <span>{typeof thread.origin.originAge === 'number' ? `${thread.origin.originAge} 岁` : `${thread.origin.originAge}起点`}</span>
              <strong>{thread.origin.title}</strong>
              <p>{thread.origin.memory}</p>
            </li>
            {thread.choice ? (
              <li>
                <span>{thread.adultEvent.age} 岁 · {thread.adultEvent.title}</span>
                <strong>{thread.choice}</strong>
                <p>{thread.outcome}</p>
              </li>
            ) : (
              <li className="life-thread__unwritten">
                <span>尚未走到那一页</span>
                <strong>故事还留着空白</strong>
                <p>这段经历还没等到成年的重逢。没有走到那里，不等于它不曾塑造你。</p>
              </li>
            )}
          </ol>
        </article>
      ))}
    </section>
  );
}
