import { expect, test } from './fixtures';

test('玩家能以职校技术员完成合同困局并重试', async ({ page }) => {
  await page.goto('/?playtest=1');
  await page.getByRole('button', { name: /职校技术员/ }).click();

  await expect(page.getByRole('heading', { name: '合同上没有写的事' })).toBeVisible();
  await expect(page.locator('.hand-grid button.life-card')).toHaveCount(3);

  for (let i = 0; i < 6; i += 1) {
    const retryBtn = page.getByRole('button', { name: '用职校技术员再试一次' });
    if (await retryBtn.isVisible()) break;
    await page.locator('.hand-grid button.life-card').first().click();
  }

  await expect(page.getByRole('button', { name: '用职校技术员再试一次' })).toBeVisible();
  await page.getByRole('button', { name: '用职校技术员再试一次' }).click();
  await expect(page.getByRole('heading', { name: '合同上没有写的事' })).toBeVisible();
});
