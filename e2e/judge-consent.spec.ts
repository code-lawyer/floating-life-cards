import { expect, test } from './fixtures';
import { buildToFirstEncounter } from '../src/test/storyFixture';

test('旧端点、草稿和点击测试均不授权发送实局，重新载入后保持离线', async ({ page }) => {
  const calls: Array<Record<string, unknown>> = [];
  const address = 'https://judge.example/judge';
  await page.route(address, (route) => {
    calls.push(route.request().postDataJSON());
    return route.fulfill({ json: { text: '测试专用回信。' } });
  });
  await page.goto('/');
  await page.evaluate(({ url, game }) => {
    localStorage.setItem('floating-life-cards.judge-endpoint', url);
    localStorage.setItem('floating-life-cards.save.v9', JSON.stringify(game));
  }, { url: address, game: buildToFirstEncounter(3) });
  const settings = async () => {
    await page.getByRole('button', { name: '设置', exact: true }).click();
    await page.locator('.developer-settings summary').click();
    return page.getByLabel('中转端点 URL');
  };
  await page.reload();
  await page.getByText('继续这一段人生').click();
  const field = await settings();
  await expect(field).toHaveValue('');
  await field.fill(address);
  await page.keyboard.press('Escape');
  await page.locator('.hand-option button').first().click();
  await expect(page.locator('.last-round-line')).toBeVisible();
  expect(calls).toEqual([]);
  await (await settings()).fill(address);
  await page.getByText('测试端点', { exact: true }).click();
  await expect(page.locator('.judge-test')).toHaveText('连接成功。');
  await page.getByRole('button', { name: '关闭设置', exact: true }).click();
  const world = await page.locator('.world-card h2').innerText();
  await page.locator('.hand-option button').first().click();
  await expect(page.locator('.world-card h2')).not.toHaveText(world);
  expect(calls.map((c) => c.chapter)).toEqual(['连接测试']);
  await (await settings()).fill(address);
  await page.getByText('本次启用自定义叙事').click();
  await page.locator('.hand-option button').first().click();
  await expect.poll(() => calls.length).toBe(2);
  expect(Object.keys(calls[1]!).sort()).toEqual(['card', 'chapter', 'instruction', 'intent', 'situation', 'task']);
  await page.reload();
  await page.getByText('继续这一段人生').click();
  await expect(await settings()).toHaveValue('');
});
