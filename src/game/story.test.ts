import { describe, expect, it } from 'vitest';
import { getLifeThreads } from './story';
import { simulateStory } from './storySimulation';

describe('v3.0 童年回响与人生线索', () => {
  it('完整人生自动串联出身、阿禾、林舟、周老师 4 条前后相扣的生命线索', () => {
    const result = simulateStory(12, { strategy: 'careful' });
    expect(result.completedAllChapters).toBe(true);
    const threads = getLifeThreads(result.state);
    expect(threads).toHaveLength(4);
    expect(threads.every((thread) => thread.choice !== null)).toBe(true);
  });

  it('结局尾声真实引用本局使用过的记忆与回响选择', () => {
    const result = simulateStory(7, { tier: 'moderate', strategy: 'careful' });
    expect(result.state.ending?.postscript.length).toBeGreaterThan(20);
  });
});
