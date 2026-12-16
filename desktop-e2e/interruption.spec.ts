import { _electron as electron, expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { buildChildhoodToIdentity } from '../src/test/storyFixture';
import type { ElectronApplication, TestInfo } from '@playwright/test';

const executablePath = process.env.FLC_TEST_EXE || path.resolve('desktop-release', 'FloatingLifeCards-win32-x64', '浮生牌局.exe');
const key = 'floating-life-cards.save.v9';
const env = Object.fromEntries(Object.entries(process.env)
  .filter(([name, value]) => name !== 'ELECTRON_RUN_AS_NODE' && value !== undefined)) as Record<string, string>;

function isolatedGame(testInfo: TestInfo) {
  const data = testInfo.outputPath('interrupted-user');
  let application: ElectronApplication | undefined;
  async function launch() {
    const app = await electron.launch({ executablePath, args: ['--user-data-dir=' + data], env });
    application = app;
    expect(await app.evaluate(({ app: current }) => current.getPath('userData'))).toBe(data);
    const page = await app.firstWindow();
    await page.locator('.title-actions').waitFor();
    return page;
  }
  async function start() {
    const first = await launch();
    await first.evaluate(([k, raw]) => localStorage.setItem(k, raw), [key, JSON.stringify(buildChildhoodToIdentity(3))]);
    await application!.close();
    const game = await launch();
    await game.getByText('继续这一段人生').click();
    await game.getByText('进入成年牌局').click();
    await game.locator('.hand-grid button').first().click();
    await game.waitForFunction((k) => JSON.parse(localStorage.getItem(k)!).encounter?.round === 2, key);
    return game;
  }
  async function interrupt() {
    // Give Chromium a fraction of a second, well below its normal commit interval.
    await new Promise((resolve) => setTimeout(resolve, 350));
    // Target only the verified game instance, not the shell that may have launched it.
    const mainPid = await application!.evaluate(() => process.pid);
    const exited = application!.waitForEvent('close');
    process.kill(mainPid, 'SIGKILL');
    await exited;
    application = undefined;
    const next = await launch();
    await expect(next.getByText(/上次游戏意外中断/)).toBeVisible();
    return next;
  }
  return { data, start, interrupt, app: () => application!, close: () => application?.close() };
}

test('成年第一局出牌后进程突然中断，重启仍能从下一轮继续', async ({}, testInfo) => {
  const game = isolatedGame(testInfo);
  try {
    const page = await game.start();
    const expected = await page.evaluate((k) => localStorage.getItem(k), key);
    const next = await game.interrupt();
    const raw = await next.evaluate((k) => localStorage.getItem(k), key);
    expect(JSON.parse(raw!).phase).toBe('encounter');
    expect(JSON.parse(raw!).encounter.round).toBe(2);
    expect(raw).toBe(expected);
    await next.getByText('继续这一段人生').click();
    await expect(next.locator('.hand-grid button')).toHaveCount(3);
  } finally {
    await game.close();
  }
});

test('确认重开后进程中断，旧进度和备份都已清除', async ({}, testInfo) => {
  const game = isolatedGame(testInfo);
  try {
    const page = await game.start();
    await page.getByRole('button', { name: '重开', exact: true }).click();
    await page.getByRole('button', { name: '确认重开', exact: true }).click();
    await page.locator('.title-actions').waitFor();
    const next = await game.interrupt();
    await expect(next.getByText('继续这一段人生')).toHaveCount(0);
    expect(await next.evaluate((k) => [localStorage.getItem(k), localStorage.getItem(k + '.previous')], key))
      .toEqual([null, null]);
  } finally {
    await game.close();
  }
});

test('画面进程崩溃后自动回到标题页，仍能继续第一局并留下本地记录', async ({}, testInfo) => {
  const game = isolatedGame(testInfo);
  try {
    const page = await game.start();
    const expected = await page.evaluate((k) => localStorage.getItem(k), key);
    await game.app().evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.webContents.forcefullyCrashRenderer());
    await expect.poll(() => game.app().evaluate(async ({ BrowserWindow }) => {
      const contents = BrowserWindow.getAllWindows()[0]?.webContents;
      if (!contents || contents.isCrashed() || contents.isLoading()) return '';
      return contents.executeJavaScript('document.body?.innerText').catch(() => '');
    })).toContain('上次游戏意外中断');
    const record = JSON.parse(await readFile(path.join(game.data, 'desktop-session.json'), 'utf8'));
    expect(record.lastProblem.kind).toBe('renderer');
    expect(JSON.stringify(record)).not.toContain('encounter');
    await game.app().evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.webContents.executeJavaScript(
      "[...document.querySelectorAll('button')].find(b => b.innerText.includes('继续这一段人生')).click()",
    ));
    await expect.poll(() => game.app().evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.webContents
      .executeJavaScript("document.querySelectorAll('.hand-grid button').length"))).toBe(3);
    expect(await game.app().evaluate(({ BrowserWindow }, k) => BrowserWindow.getAllWindows()[0]!.webContents
      .executeJavaScript('localStorage.getItem(' + JSON.stringify(k) + ')'), key)).toBe(expected);
  } finally {
    await game.close();
  }
});
