import { describe, expect, it } from 'vitest';
import { ALL_ADULT_EVENTS, getLifeThreads, personalPostscript } from './story';
import { simulateStory } from './storySimulation';
import { reduceGame } from './game';
import { loadGame } from './persistence';
import type { GameState } from './types';

describe('v3.0 童年回响与人生线索', () => {
  it('种子 3 从未止损，结局与未过章节不能说成主动离开，旧档打开后也按事实回顾', () => {
    const { state } = simulateStory(3);
    expect(state.chapterOutcomes).toEqual(['compromised', 'cleared', 'exhausted', 'exhausted', 'cleared']);
    expect(state.ending?.text).not.toContain('主动止损');
    const missed = state.journal.filter((item) => item.title.includes('未能越过'));
    expect(missed).toHaveLength(2);
    expect(missed[0]!.body).not.toContain('申请调离');
    expect(missed[1]!.body).not.toContain('主动签下离职协议');

    const stale = structuredClone(state);
    stale.ending!.text = '按外界计分法，你主动止损换轨过几次。';
    stale.journal.find((item) => item.title.includes('未能越过'))!.body = '你交接完模块申请调离内耗小组，丢掉一次筹码，夺回了自己的时间。';
    localStorage.setItem('floating-life-cards.save.v9', JSON.stringify(stale));
    expect(loadGame()).toEqual(state);
  });

  it.each([1, 2])('有 %i 次主动止损时，如实回顾具体次数', (count) => {
    const events: GameState[] = [];
    simulateStory(3, { onState: (s) => { if (s.phase === 'adult-result') events.push(s); } });
    const beforeEnding = events.at(-1)!;
    const outcomes = [...beforeEnding.chapterOutcomes];
    outcomes.fill('reframed', 2, 2 + count);
    const end = reduceGame({ ...beforeEnding, chapterOutcomes: outcomes }, { type: 'CONTINUE_ADULT_EVENT' });
    expect(end.ending?.text).toContain(`主动止损 ${count} 次`);
  });

  it('完整人生自动串联出身、阿禾、林舟、周老师 4 条前后相扣的生命线索', () => {
    const result = simulateStory(12, { strategy: 'careful' });
    expect(result.completedAllChapters).toBe(true);
    const threads = getLifeThreads(result.state);
    expect(threads).toHaveLength(4);
    expect(threads.every((thread) => thread.choice !== null)).toBe(true);
  });

  it('结局尾声真实引用已选的 41 岁回望，未走到这一页时不提前写入', () => {
    const { state } = simulateStory(3);
    const reflection = ALL_ADULT_EVENTS.find((event) => event.id === 'echo-final-reflection')!;
    const choice = reflection.choices.find((item) => item.id === state.storyFlags['adult:' + reflection.id])!;
    expect(state.ending?.postscript).toContain(choice.verb);
    expect(personalPostscript({ ...state, adultEventsResolved: state.adultEventsResolved.filter((id) => id !== reflection.id) }))
      .not.toContain(reflection.title);
  });
});
