import { expect, test } from './fixtures';
import type { GameState } from '../src/game/types';

// 固定上一轮审查的实际点选路线。预期结果独立保存，避免游戏逻辑与断言同时变化。
const journeys = [
  {
    seed: 3, identity: 'elite-graduate', width: 1280, height: 800,
    hands: [[1, 2, 0, 1], [1, 2, 0, 1], [1, 2, 0, 1], [1, 2, 0, 1, 2], [1, 2, 0, 1]],
    events: [[3, 1], [2, 2], [1, 0], [0, 1], [2, 0]],
    outcomes: ['compromised', 'cleared', 'exhausted', 'exhausted', 'cleared'],
    resources: { heart: 9, money: 6, bonds: 6, energy: 5 },
  },
  {
    seed: 1, identity: 'technical-worker', width: 390, height: 844,
    hands: [[0, 0], [1, 0, 0, 0], [0, 2, 1], [1, 0, 0, 0, 0], [1, 1, 1, 1, 1]],
    events: [[2, 2], [0, 0], [0, 0], [3, 2], [2, 0]],
    outcomes: ['cleared', 'exhausted', 'cleared', 'cleared', 'compromised'],
    resources: { heart: 9, money: 4, bonds: 8, energy: 9 },
  },
  {
    seed: 2, identity: 'gig-worker', width: 844, height: 390,
    hands: [[0, 0], [0, 1], [0, 1, 1, 1], [2, 0, 2, 0, 0], [1, 2, 2]],
    events: [[3, 1], [1, 3], [0, 3], [3, 2], [0, 0]],
    outcomes: ['cleared', 'cleared', 'cleared', 'exhausted', 'cleared'],
    resources: { heart: 8, money: 6, bonds: 9, energy: 9 },
  },
];

for (const { seed, identity, width, height, hands, events, outcomes, resources } of journeys) {
  test.describe('五章正式故事 · ' + identity, () => {
    const touch = width < 900;
    test.use({ viewport: { width, height }, hasTouch: touch, isMobile: touch, contextOptions: { reducedMotion: 'reduce' } });
    test('从登记到结卷，刷新后保留全部事件、四条人物线和最终选择', async ({ page }) => {
      test.setTimeout(65_000);
      const external: string[] = [];
      page.on('request', (request) => {
        if (/^https?:/.test(request.url()) && new URL(request.url()).hostname !== '127.0.0.1') external.push(request.url());
      });
      await page.goto('/');
      await page.clock.setFixedTime(new Date(410 * 2 ** 32 + seed));
      const read = () => page.evaluate((): GameState => JSON.parse(localStorage.getItem('floating-life-cards.save.v9')!));
      const move = async (selector: string, index = 0) => {
        const button = page.locator(selector).nth(index);
        if (touch) await button.tap();
        else await button.click();
      };
      const advance = () => move('.action-row .primary-button');
      await move('.title-actions .primary-button');
      await advance();
      for (let i = 0; i < 10; i++) {
        await move('button.choice', (seed + i) % 3);
        await advance();
      }
      await page.locator('.identity-screen').waitFor();
      expect((await read()).startingIdentity).toBe(identity);
      await advance();
      for (const [chapter, cards] of hands.entries()) {
        for (const [round, card] of cards.entries()) {
          await expect(page.locator('.progress-block small')).toContainText('第 ' + (round + 1) + ' /');
          if (round > 0 && touch) {
            const visible = await page.evaluate(() => {
              const world = document.querySelector('.world-card h2')!.getBoundingClientRect();
              return world.top >= document.querySelector('.app-header')!.getBoundingClientRect().bottom - 1 &&
                world.bottom <= innerHeight;
            });
            expect(visible, '第 ' + (chapter + 1) + ' 章第 ' + (round + 1) + ' 轮').toBe(true);
          }
          await move('.hand-option button', card);
        }
        await advance();
        for (const index of events[chapter]!) {
          await move('button.choice', index);
          await advance();
        }
      }
      await page.locator('.ending-screen').waitFor();
      const result = await read();
      expect(result).toMatchObject({ seed, phase: 'ending', chapterOutcomes: outcomes, resources, failedResource: null });
      expect(result.adultEventsResolved).toHaveLength(10);
      expect(result.journal).toHaveLength(32);
      await expect(page.locator('.ending-text')).not.toContainText('主动止损');
      await expect(page.locator('.ending-screen blockquote')).toContainText('箱底的那件旧物');
      await page.reload();
      await page.getByText('继续这一段人生').click();
      await expect(page.locator('.life-thread')).toHaveCount(4);
      await expect(page.locator('.life-thread__unwritten')).toHaveCount(0);
      expect(await read()).toEqual(result);
      expect(external).toEqual([]);
    });
  });
}
