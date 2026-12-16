import { expect, test } from './fixtures';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

test('手机竖屏下清晰展示顶部场景配图、完成童年并直入 3 张手牌成年牌局', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '登记出生' }).click();
  await page.locator('.origin-tier-cards').getByRole('button', { name: /贫困人家/ }).click();
  await page.getByRole('button', { name: '收下「贫困人家」，开始成长' }).click();

  const imgOk = await page.locator('.scene-art img').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0);
  expect(imgOk).toBe(true);

  for (let i = 0; i < 10; i += 1) {
    await page.locator('.choice-list button.choice').first().click();
    await page.locator('.action-row .primary-button').click();
  }

  await expect(page.getByRole('button', { name: '进入成年牌局' })).toBeVisible();
  await page.getByRole('button', { name: '进入成年牌局' }).click();
  await expect(page.locator('.hand-grid button.life-card')).toHaveCount(3);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow).toBe(false);
});
