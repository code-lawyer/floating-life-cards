import { describe, expect, it } from 'vitest';
import { isValidGameState } from './saveValidation';
import { simulateStory } from './storySimulation';

describe('v3.0 多局平衡性与可达性护栏', () => {
  it('300 个确定性人生全部生成合法终局、覆盖全部 9 种 3×3 格局且保持高回响触发', () => {
    const archetypes = new Set<string>();
    let echoRuns = 0;
    for (let seed = 1; seed <= 300; seed += 1) {
      const result = simulateStory(seed, { strategy: 'careful' });
      expect(isValidGameState(result.state, 'story')).toBe(true);
      expect(result.adultStartHeart).toBeGreaterThan(0);
      if (result.state.archetypeId) archetypes.add(result.state.archetypeId);
      if (result.echoCount > 0) echoRuns += 1;
    }
    expect(archetypes.size).toBe(9);
    expect(echoRuns).toBeGreaterThanOrEqual(290);
  });

  it('稳健克制策略显著优于盲目轮换出牌，体现真实策略区分度', () => {
    let carefulComplete = 0;
    let impulsiveComplete = 0;
    for (let seed = 1; seed <= 100; seed += 1) {
      if (simulateStory(seed, { strategy: 'careful' }).completedAllChapters) carefulComplete += 1;
      if (simulateStory(seed, { strategy: 'impulsive' }).completedAllChapters) impulsiveComplete += 1;
    }
    expect(carefulComplete).toBeGreaterThanOrEqual(90);
    expect(carefulComplete).toBeGreaterThan(impulsiveComplete + 30);
  });
});
