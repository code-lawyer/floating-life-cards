import { expect, test } from './fixtures';

test('正式故事从出生到成年首章，刷新后可从标题继续同一场牌局', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '登记出生' }).click();
  await page.locator('.origin-tier-cards').getByRole('button', { name: /小康家庭/ }).click();
  await page.getByRole('button', { name: '收下「小康家庭」，开始成长' }).click();

  for (let i = 0; i < 10; i += 1) {
    await page.locator('.choice-list button.choice').first().click();
    await page.locator('.action-row .primary-button').click();
  }
  await page.getByRole('button', { name: '进入成年牌局' }).click();
  await expect(page.locator('.hand-grid button.life-card')).toHaveCount(3);

  // 打出第 1 轮后刷新页面，通过「继续这一段人生」无缝恢复
  await page.locator('.hand-grid button.life-card').first().click();
  await expect(page.locator('.progress-block small')).toContainText('第 2 /');
  const roundLineBefore = await page.locator('.progress-block small').innerText();

  await page.reload();
  await expect(page.getByRole('button', { name: '继续这一段人生' })).toBeVisible();
  await page.getByRole('button', { name: '继续这一段人生' }).click();
  await expect(page.locator('.progress-block small')).toHaveText(roundLineBefore);
});
