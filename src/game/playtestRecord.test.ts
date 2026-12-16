import { describe, expect, it } from 'vitest';
import { createGame, reduceGame } from './game';
import { formatPrototypePlaytestRecord } from './playtestRecord';

describe('原型试玩记录导出', () => {
  it('未结案时返回 null，结案后输出包含四项资源与逐轮事实的 Markdown 记录', () => {
    let state = reduceGame(createGame(), { type: 'START_PROTOTYPE', identityId: 'technical-worker' });
    expect(formatPrototypePlaytestRecord(state)).toBeNull();
    while (state.phase === 'encounter') {
      state = reduceGame(state, { type: 'PLAY_CARD', cardId: state.encounter!.hand[0]! });
    }
    const record = formatPrototypePlaytestRecord(state);
    expect(record).not.toBeNull();
    expect(record).toContain('职校技术员');
    expect(record).toContain('精力');
    expect(record).toContain('逐轮事实');
  });
});
