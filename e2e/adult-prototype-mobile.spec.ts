import { expect, test } from './fixtures';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

test('390像素手机端无横向溢出、配图清晰可见并能完整打完原型困局', async ({ page }) => {
  await page.goto('/?playtest=1');
  await page.getByRole('button', { name: /灵活就业者/ }).click();

  await expect(page.getByRole('heading', { name: '合同上没有写的事' })).toBeVisible();
  const artLoaded = await page.locator('.scene-art--encounter img').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0);
  expect(artLoaded).toBe(true);

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow).toBe(false);

  for (let i = 0; i < 6; i += 1) {
    const retryBtn = page.getByRole('button', { name: /再试一次/ });
    if (await retryBtn.isVisible()) break;
    await page.locator('.hand-grid button.life-card').first().click();
  }
  await expect(page.getByRole('button', { name: /再试一次/ })).toBeVisible();
});
