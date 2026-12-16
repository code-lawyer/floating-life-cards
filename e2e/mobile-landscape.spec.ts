import { expect, test } from './fixtures';

test.use({ viewport: { width: 844, height: 390 }, hasTouch: true });

test('窄屏横屏保持可读画面、无横向溢出与可点击主要操作', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: '登记出生' })).toBeVisible();
  const box = await page.getByRole('button', { name: '登记出生' }).boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(44);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow).toBe(false);
});
