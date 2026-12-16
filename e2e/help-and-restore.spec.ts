import { readFile } from 'node:fs/promises';
import { expect, test } from './fixtures';
import { buildToFirstEncounter } from '../src/test/storyFixture';
import pkg from '../package.json' with { type: 'json' };

test('读屏可辨认选择组，弹窗隔离背景并在关闭后归还焦点', async ({ page }) => {
  await page.goto('/');
  const trigger = page.getByRole('button', { name: '帮助与反馈' });
  await trigger.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: '帮助与反馈' });
  const close = dialog.getByRole('button', { name: '关闭帮助' });
  await expect(close).toBeFocused();
  await expect(page.locator('#game-content')).toHaveJSProperty('inert', true);
  await page.locator('.title-actions .primary-button').evaluate((button: HTMLButtonElement) => button.focus());
  await expect(close).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(dialog.locator('summary').last()).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(close).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#game-content')).toHaveJSProperty('inert', false);
  await expect(trigger).toBeFocused();
  await page.getByRole('button', { name: '登记出生' }).click();
  await expect(page.getByRole('group', { name: '选择或随机家境出身' })).toBeVisible();
  await page.getByRole('button', { name: /开始成长/ }).click();
  const group = page.getByRole('group', { name: '选择你的做法' });
  await expect(group.getByRole('button')).toHaveCount(3);
});

test('备份到文件、拒绝坏档、确认导入、兼容旧记录并可安全反馈', async ({ page }) => {
  const old = '{"version":7,"note":"不得出现于反馈"}';
  const save = buildToFirstEncounter(3);
  await page.goto('/');
  await page.evaluate((input) => {
    localStorage.setItem('floating-life-cards.save.v7', input.old);
    localStorage.setItem('floating-life-cards.save.v9', JSON.stringify(input.save));
    localStorage.setItem('floating-life-cards.judge-endpoint', 'https://private.example/judge');
  }, { old, save });
  await page.reload();
  const help = () => page.getByRole('button', { name: '帮助与反馈', exact: true }).click({ timeout: 3000 });
  await help();
  const panel = page.getByRole('dialog');
  await expect(panel).toContainText(pkg.version);
  await expect(panel.getByRole('link')).toHaveAttribute('href', 'https://github.com/code-lawyer/floating-life-cards/issues/new');
  const template = await panel.locator('textarea').inputValue();
  expect(template).toContain(pkg.version);
  expect(template).not.toMatch(/不得出现|private.example|journal|https:|serial/);
  expect(template).not.toContain('开局种子');
  const seed = panel.getByRole('checkbox', { name: /附上开局种子/ });
  await seed.check({ timeout: 3000 });
  await expect(panel.locator('textarea')).toHaveValue(/开局种子\s+3\b/);
  await seed.uncheck();
  await expect(panel.locator('textarea')).toHaveValue(template);
  await panel.getByText('第三方软件声明', { exact: true }).click();
  await expect(panel.locator('pre')).toContainText('Copyright (c) Meta Platforms');
  await panel.getByText('第三方软件声明', { exact: true }).click();
  const download = async (name: string) => {
    const ready = page.waitForEvent('download');
    await panel.getByRole('button', { name }).click();
    return readFile(await (await ready).path(), 'utf8');
  };
  expect(await download('导出旧版 v7 存档')).toBe(old);
  const file = await download('导出当前存档');
  expect(JSON.parse(file)).toEqual(save);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: '重新登记出生' }).click();
  await page.getByRole('button', { name: '确认重开' }).click();
  await expect(page.getByRole('heading', { name: /人生起点/ })).toBeVisible();
  await help();
  const raw = () => page.evaluate(() => localStorage.getItem('floating-life-cards.save.v9'));
  const before = await raw();
  const upload = async (content: string) => panel.locator('input[type=file]').setInputFiles({
    name: 'life.json', mimeType: 'application/json', buffer: Buffer.from(content),
  });
  for (const invalid of ['{', old, ' '.repeat(1_048_577)]) {
    await upload(invalid);
    await expect(panel.getByRole('alert')).toBeVisible();
    await expect(panel.getByText('确认导入并替换进度')).toHaveCount(0);
    expect(await raw()).toBe(before);
  }
  await upload(file);
  const confirm = panel.getByText('确认导入并替换进度');
  await expect(confirm).toBeVisible();
  expect(await raw()).toBe(before);
  await confirm.click();
  await expect(page.locator('.world-card')).toBeVisible();
  expect(JSON.parse((await raw())!)).toEqual(save);
  expect(await page.evaluate(() => localStorage.getItem('floating-life-cards.save.v9.previous'))).toBe(before);
  expect(await page.evaluate(() => localStorage.getItem('floating-life-cards.save.v7'))).toBe(old);
});
