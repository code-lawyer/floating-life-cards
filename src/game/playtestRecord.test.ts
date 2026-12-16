import { describe, expect, it } from 'vitest';
import { createGame, reduceGame } from './game';
import { formatPrototypePlaytestRecord } from './playtestRecord';
import { validatePlaytestBatch } from './playtestBatch';

describe('原型试玩记录导出', () => {
  it('主持人可明确分配三个匿名编号，生成的记录能直接交给批次检查', () => {
    const rows = (['elite-graduate', 'technical-worker', 'gig-worker'] as const).map((identityId, index) => {
      let state = reduceGame(createGame(), { type: 'START_PROTOTYPE', identityId });
      while (state.phase === 'encounter') {
        state = reduceGame(state, { type: 'PLAY_CARD', cardId: state.encounter!.hand[0]! });
      }
      expect(formatPrototypePlaytestRecord(state)).not.toContain('P1-0');
      return { fileName: 'test-' + index, markdown: formatPrototypePlaytestRecord(state, 'P1-0' + (index + 1))! };
    });
    expect(validatePlaytestBatch(rows).valid).toBe(true);
  });

  it('灵活就业者导出的被动与实际免费换手一致', () => {
    let state = reduceGame(createGame(), { type: 'START_PROTOTYPE', identityId: 'gig-worker' });
    const before = state.resources.energy;
    state = reduceGame(state, { type: 'REDRAW_HAND' });
    expect(state.resources.energy).toBe(before);
    while (state.phase === 'encounter') {
      state = reduceGame(state, { type: 'PLAY_CARD', cardId: state.encounter!.hand[0]! });
    }
    expect(formatPrototypePlaytestRecord(state)).toContain('「换一手」不再消耗精力');
  });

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
