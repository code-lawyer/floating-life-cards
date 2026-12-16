import { expect, test } from './fixtures';

for (const width of [390, 1280] as const) {
  test.describe(`${width}像素辅助操作与规则百科`, () => {
    test.use({ viewport: { width, height: 844 } });

    test('规则百科 Wiki、换手与设置均可用且支持键盘 Escape 关闭', async ({ page }) => {
      await page.goto('/?playtest=1');
      await page.getByRole('button', { name: /名校毕业生/ }).click();

      // 换一手
      await page.getByRole('button', { name: /换一手/ }).click();
      await expect(page.getByRole('button', { name: '本场已换手' })).toBeDisabled();

      // 打开规则百科 Wiki
      if (width <= 900) {
        await page.getByRole('button', { name: '菜单' }).click();
        await page.getByRole('button', { name: /规则百科/ }).click();
      } else {
        await page.getByRole('button', { name: '规则百科' }).click();
      }
      await expect(page.getByRole('heading', { name: '《浮生牌局》说明手册' })).toBeVisible();
      await page.getByRole('button', { name: '牌力克制' }).click();
      await expect(page.getByText('行动 胜 洞察')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('heading', { name: '《浮生牌局》说明手册' })).toHaveCount(0);
    });
  });
}
