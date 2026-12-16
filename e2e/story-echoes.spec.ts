import { expect, test } from './fixtures';

test('v3.0 切换三种出身时页面布局无横向或纵向跳动，且完整串联回响直至结局', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.clock.setFixedTime(new Date(410 * 2 ** 32 + 4));
  await page.getByRole('button', { name: '登记出生' }).click();
  await expect(page.getByRole('heading', { name: /人生起点/ })).toBeVisible();

  // 校验三种出身切换时确认按钮位置与页面宽度不跳动
  const snapshots: Array<{ x: number; y: number; clientW: number }> = [];
  for (const label of ['富贵之家', '小康家庭', '贫困人家']) {
    await page.locator('.origin-tier-cards').getByRole('button', { name: new RegExp(label) }).click();
    await expect(page.getByRole('heading', { name: /人生起点/ })).toContainText(label);
    const box = await page.locator('.action-row .primary-button').boundingBox();
    const clientW = await page.evaluate(() => document.documentElement.clientWidth);
    snapshots.push({ x: Math.round(box!.x), y: Math.round(box!.y), clientW });
  }
  expect(snapshots[0]!.clientW).toBe(snapshots[1]!.clientW);
  expect(snapshots[1]!.clientW).toBe(snapshots[2]!.clientW);
  expect(Math.abs(snapshots[0]!.y - snapshots[1]!.y)).toBeLessThanOrEqual(4);
  expect(Math.abs(snapshots[1]!.y - snapshots[2]!.y)).toBeLessThanOrEqual(4);

  // 选小康家庭走完童年并进入成年
  await page.locator('.origin-tier-cards').getByRole('button', { name: /小康家庭/ }).click();
  await page.getByRole('button', { name: '收下「小康家庭」，开始成长' }).click();

  for (let i = 0; i < 10; i += 1) {
    await page.locator('.choice-list button.choice').first().click();
    await page.locator('.action-row .primary-button').click();
  }
  await page.getByRole('button', { name: '进入成年牌局' }).click();
  await expect(page.locator('.hand-grid button.life-card')).toHaveCount(3);

  // 一路稳健打到结局
  for (let step = 0; step < 90; step += 1) {
    if (await page.locator('.ending-screen').isVisible()) break;
    const handCards = page.locator('.hand-grid button.life-card');
    if (await handCards.count() > 0) {
      // 优先选胜出且不致归零的牌
      const count = await handCards.count();
      let pick = 0;
      for (let idx = 0; idx < count; idx += 1) {
        const text = await page.locator('.hand-option').nth(idx).innerText();
        if (text.includes('胜出') && !text.includes('归零')) { pick = idx; break; }
      }
      const round = await page.locator('.progress-block small').innerText();
      await handCards.nth(pick).click();
      await expect(page.locator('.progress-block small').filter({ hasText: round })).toHaveCount(0);
      continue;
    }
    const choices = page.locator('.choice-list button.choice:not([disabled])');
    if (await choices.count() > 0) {
      await choices.first().click();
      await expect(choices).toHaveCount(0);
      continue;
    }
    const primary = page.locator('.action-row .primary-button');
    if (await primary.isVisible()) {
      const previousScreen = await page.locator('main').getAttribute('class');
      await primary.click();
      await expect(page.locator('main')).not.toHaveClass(previousScreen!);
    }
  }

  await expect(page.locator('.ending-screen')).toBeVisible();
  await expect(page.getByText('有些牌，隔了很多年才读懂')).toBeVisible();
});
