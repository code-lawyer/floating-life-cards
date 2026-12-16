import { memoryForEcho } from '../game/story';
import type { GameState, MemoryEcho } from '../game/types';

/** 展示这一生真实留下过的某段旧记忆，连接过去与当下抉择。 */
export function MemoryEchoPanel({ state, echo }: { state: GameState; echo?: MemoryEcho }) {
  if (!echo) return null;
  const memory = memoryForEcho(state, echo);
  if (!memory) return null;
  return (
    <aside className="memory-echo" aria-label="这段经历从哪里来">
      <div className="memory-echo__age">
        <strong>{typeof echo.sourceAge === 'number' ? echo.sourceAge : '00'}</strong>
        <span>{typeof echo.sourceAge === 'number' ? '岁留下的牌' : '出身底牌'}</span>
      </div>
      <div>
        <h2>你还记得「{memory.title}」</h2>
        <p className="memory-echo__memory">{memory.memory}</p>
        <p>{echo.text}</p>
      </div>
    </aside>
  );
}
