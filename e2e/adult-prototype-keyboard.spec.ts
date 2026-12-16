import { expect, test } from './fixtures';

test('玩家只用键盘就能进入原型牌局并打出第一张记忆牌', async ({ page }) => {
  await page.goto('/?playtest=1');
  const startBtn = page.getByRole('button', { name: /名校毕业生/ });
  await startBtn.focus();
  await page.keyboard.press('Enter');

  await expect(page.getByRole('heading', { name: '合同上没有写的事' })).toBeVisible();
  const firstCard = page.locator('.hand-grid button.life-card').first();
  await firstCard.focus();
  await page.keyboard.press('Enter');

  await expect(page.locator('.last-round-line')).toBeVisible();
});
