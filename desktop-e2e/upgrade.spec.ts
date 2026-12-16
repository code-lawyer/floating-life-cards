import { _electron as electron, expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import pkg from '../package.json' with { type: 'json' };
import type { ElectronApplication } from '@playwright/test';

const first = process.env.FLC_TEST_V7_EXE;
const previous = process.env.FLC_TEST_V9_EXE;

test('在同一隔离目录检测旧版 v7、继续 3.0.0 的 v9 并重启恢复', async ({}, testInfo) => {
  test.skip(!first || !previous, '需要已核对摘要的 1.7.2 和 3.0.0 解包程序');
  test.setTimeout(80_000);
  const candidate = process.env.FLC_TEST_EXE || path.resolve('desktop-release', 'FloatingLifeCards-win32-x64', '浮生牌局.exe');
  const profile = testInfo.outputPath('upgrade');
  const env = Object.fromEntries(Object.entries(process.env)
    .filter(([key, value]) => key !== 'ELECTRON_RUN_AS_NODE' && value !== undefined)) as Record<string, string>;
  const v7 = 'floating-life-cards.save.v7';
  const v9 = 'floating-life-cards.save.v9';
  let application: ElectronApplication | undefined;
  async function launch(executablePath: string, expected: string) {
    const app = await electron.launch({ executablePath, args: ['--user-data-dir=' + profile], env });
    application = app;
    const meta = await app.evaluate(({ app: current }) => [current.getPath('userData'), current.getVersion()]);
    expect(meta).toEqual([profile, expected]);
    const page = await app.firstWindow();
    await page.locator('main').waitFor();
    return page;
  }
  try {
    const old = await launch(first!, '1.7.2');
    await old.getByRole('button', { name: '登记出生' }).click();
    await old.waitForFunction((key) => JSON.parse(localStorage.getItem(key) || '{}').phase === 'origin', v7);
    const legacy = await old.evaluate((key) => localStorage.getItem(key), v7);
    await application!.close();

    const current = await launch(candidate, pkg.version);
    await expect(current.getByText(/检测到旧版进度/)).toBeVisible();
    await current.getByText('帮助与反馈', { exact: true }).click();
    const backup = testInfo.outputPath('legacy-v7.json');
    await application!.evaluate(({ session }, file) => {
      session.defaultSession.once('will-download', (_event, item) => item.setSavePath(file));
    }, backup);
    await current.getByText('导出旧版 v7 存档').click();
    await expect.poll(() => readFile(backup, 'utf8').catch(() => null)).toBe(legacy);
    await application!.close();

    const prior = await launch(previous!, '3.0.0');
    await prior.getByRole('button', { name: '登记出生' }).click();
    await prior.getByRole('button', { name: /开始成长/ }).click();
    for (let step = 0; step < 5; step++) {
      await prior.locator('button.choice').first().click();
      await prior.getByText('继续成长', { exact: true }).click();
    }
    await expect(prior.getByText('操场最后一圈', { exact: true })).toBeVisible();
    const before = await prior.evaluate((key) => localStorage.getItem(key), v9);
    await application!.close();

    const next = await launch(candidate, pkg.version);
    await next.getByText('继续这一段人生').click();
    await expect(next.getByText('操场最后一圈', { exact: true })).toBeVisible();
    expect(await next.evaluate((key) => localStorage.getItem(key), v9)).toBe(before);
    await next.locator('button.choice').first().click();
    await next.getByText('继续成长', { exact: true }).click();
    await next.waitForFunction((key) => JSON.parse(localStorage.getItem(key) || '{}').age === 15, v9);
    const advanced = await next.evaluate((key) => localStorage.getItem(key), v9);
    expect(advanced).not.toBe(before);
    await application!.close();

    const restarted = await launch(candidate, pkg.version);
    await restarted.getByText('继续这一段人生').click();
    await expect(restarted.locator('button.choice').first()).toBeVisible();
    expect(await restarted.evaluate((key) => localStorage.getItem(key), v9)).toBe(advanced);
    expect(await restarted.evaluate((key) => localStorage.getItem(key), v7)).toBe(legacy);
  } finally {
    await application?.close();
  }
});
