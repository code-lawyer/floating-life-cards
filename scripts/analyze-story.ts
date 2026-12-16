import { simulateStory } from '../src/game/storySimulation';
import type { StorySimulationOptions } from '../src/game/storySimulation';
import { isValidGameState } from '../src/game/saveValidation';

const count = Number(process.argv[2] ?? 600);
if (!Number.isInteger(count) || count < 1 || count > 10000) throw new Error('种子数量必须是 1–10000 的整数');

const scenarios: Array<{ name: string; options: StorySimulationOptions }> = [
  { name: 'v3.0 · 混合策略（全随机出身）', options: { strategy: 'mixed' } },
  { name: 'v3.0 · 稳健克制策略', options: { strategy: 'careful' } },
  { name: 'v3.0 · 盲目轮换出牌', options: { strategy: 'impulsive' } },
  { name: 'v3.0 · 富贵之家', options: { tier: 'affluent', strategy: 'mixed' } },
  { name: 'v3.0 · 小康家庭', options: { tier: 'moderate', strategy: 'mixed' } },
  { name: 'v3.0 · 贫困人家', options: { tier: 'humble', strategy: 'mixed' } },
];

console.log(`# 《浮生牌局 v3.0》完整人生模拟（每组种子 1–${count}）\n`);
console.log('| 方案 | 零心气开局 | 资源归零失败 | 五章完整通关 | 至少触发回响 | 覆盖格局数 |');
console.log('| --- | ---: | ---: | ---: | ---: | ---: |');

for (const scenario of scenarios) {
  let zero = 0;
  let failed = 0;
  let complete = 0;
  let withEcho = 0;
  const archetypes = new Set<string>();

  for (let seed = 1; seed <= count; seed += 1) {
    const result = simulateStory(seed, scenario.options);
    if (!isValidGameState(result.state, 'story')) throw new Error(`${scenario.name} / ${seed} 生成非法终局`);
    if (result.adultStartHeart === 0) zero += 1;
    if (result.state.failedResource !== null) failed += 1;
    if (result.completedAllChapters) complete += 1;
    if (result.echoCount > 0) withEcho += 1;
    if (result.state.archetypeId) archetypes.add(result.state.archetypeId);
  }
  const pct = (n: number) => `${(n * 100 / count).toFixed(1)}%`;
  console.log(`| ${scenario.name} | ${pct(zero)} | ${pct(failed)} | ${pct(complete)} | ${pct(withEcho)} | ${archetypes.size} / ${scenario.options.tier ? 3 : 9} |`);
}
