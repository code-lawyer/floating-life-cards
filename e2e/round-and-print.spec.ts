import { expect, test } from './fixtures';
import { simulateStory } from '../src/game/storySimulation';

for (const viewport of [{ width: 390, height: 844 }, { width: 844, height: 390 }]) {
  test.describe(`触摸牌桌 ${viewport.width}`, () => {
    test.use({ viewport, hasTouch: true, isMobile: true });

    test('换轮后可直接看到新世界牌，菜单和百科可触控', async ({ page }) => {
      await page.goto('/?playtest=1');
      const entry = page.getByRole('button', { name: /灵活就业者/ });
      await entry.tap();
      const first = await page.locator('.world-card h2').innerText();
      const oldHand = await page.locator('.hand-grid').evaluateHandle((grid) => Array.from(grid.querySelectorAll('button')));
      await page.locator('.hand-grid button.life-card').last().tap();
      await expect(page.locator('.world-card h2')).not.toHaveText(first);
      expect(await oldHand.evaluate((buttons) => buttons.length === 3 && buttons.every((button) => !button.isConnected))).toBe(true);
      await oldHand.dispose();
      await expect.poll(() => page.evaluate(() => {
        const header = document.querySelector('.app-header')!.getBoundingClientRect();
        const world = document.querySelector('.world-card h2')!.getBoundingClientRect();
        return world.top >= header.bottom && world.bottom <= innerHeight;
      }), { timeout: 1500 }).toBe(true);
      const menu = page.getByRole('button', { name: '菜单' });
      expect((await menu.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await menu.tap();
      await page.getByRole('button', { name: /规则百科/ }).tap();
      const minHeight = await page.locator('nav button').evaluateAll((buttons) =>
        Math.min(...buttons.map((b) => b.getBoundingClientRect().height)));
      expect(minHeight).toBeGreaterThanOrEqual(44);
    });
  });
}

test('实际结局与统计一致，直接打印会展开 32 条日记且打印后恢复', async ({ page }) => {
  await page.goto('/');
  await page.evaluate((s) => localStorage.setItem('floating-life-cards.save.v9', JSON.stringify(s)), simulateStory(3).state);
  await page.reload();
  await page.getByText('继续这一段人生').click();
  await expect(page.locator('.ending-stats')).toContainText('2 / 1 / 0 / 2');
  await expect(page.locator('.ending-text')).not.toContainText('主动止损');
  const journal = page.locator('.ending-journal');
  await expect(journal).not.toHaveAttribute('open');
  const recorder = await page.evaluateHandle(() => {
    const events: number[] = [];
    window.addEventListener('beforeprint', () => {
      events.push(document.querySelectorAll('.ending-journal[open] li').length);
    });
    return events;
  });
  await page.pdf({ format: 'A4' });
  expect(await recorder.jsonValue()).toContain(32);
  await expect(journal).not.toHaveAttribute('open');
  await journal.locator('summary').click();
  await page.pdf({ format: 'A4' });
  await expect(journal).toHaveAttribute('open');
});
