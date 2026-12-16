import { _electron as electron, expect, test } from '@playwright/test';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { buildToFirstEncounter } from '../src/test/storyFixture';

const executablePath = process.env.FLC_TEST_EXE || path.resolve('desktop-release', 'FloatingLifeCards-win32-x64', '浮生牌局.exe');
const launchEnv: Record<string, string> = {};
for (const [key, value] of Object.entries(process.env)) {
  if (key !== 'ELECTRON_RUN_AS_NODE' && value !== undefined) launchEnv[key] = value;
}

test('Windows桌面构建可启动、切换三种家境并进入正式故事', async ({}, testInfo) => {
  const userDataDir = testInfo.outputPath('clean-user-data');
  const application = await electron.launch({
    executablePath,
    args: [`--user-data-dir=${userDataDir}`],
    env: launchEnv,
  });
  const consoleErrors: string[] = [];
  try {
    const window = await application.firstWindow();
    window.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    await expect(window.getByRole('heading', { name: /浮生\s+牌局/ })).toBeVisible();
    const backdrop = window.locator('.title-key-art');
    await expect(backdrop).toBeVisible();
    await expect(backdrop).toHaveAttribute('alt', '');
    await expect(window.getByText('直接进入成年牌局')).toHaveCount(0);

    await window.getByRole('button', { name: '登记出生' }).click();
    await expect(window.getByRole('heading', { name: /人生起点：(富贵之家|小康家庭|贫困人家)/ })).toBeVisible();

    await window.locator('.origin-tier-cards').getByRole('button', { name: /富贵之家/ }).click();
    await expect(window.getByRole('heading', { name: '人生起点：富贵之家' })).toBeVisible();
    await expect.poll(async () => (
      window.locator('.scene-art img').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)
    )).toBe(true);

    await window.getByRole('button', { name: '收下「富贵之家」，开始成长' }).click();
    await expect(window.getByRole('heading', { name: '第一张要签字的卷子' })).toBeVisible();
    await application.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.minimize());
    const second = spawn(executablePath, [`--user-data-dir=${userDataDir}`], {
      env: launchEnv, stdio: 'ignore', windowsHide: true, timeout: 10_000,
    });
    const [code] = await once(second, 'exit');
    expect(code).toBe(0);
    await expect.poll(() => application.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows().map((w) => w.isVisible() && !w.isMinimized()),
    )).toEqual([true]);
    await window.reload();
    await window.getByText('继续这一段人生').click();
    await expect(window.getByRole('heading', { name: '第一张要签字的卷子' })).toBeVisible();
    expect(consoleErrors).toEqual([]);
  } finally {
    await application.close();
  }
});

test('打包版用真实本地中转测试和出牌，兼容 localhost 与 IPv4，退出后不沿用授权', async ({}, testInfo) => {
  const prompts: string[] = [];
  const mock = http.createServer(async (request, response) => {
    let body = '';
    for await (const chunk of request) body += chunk;
    prompts.push(JSON.parse(body).messages[1].content);
    response.writeHead(200, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify({ choices: [{ message: { content: '中转模拟回信。' } }] }));
  });
  mock.listen(0, '127.0.0.1');
  await once(mock, 'listening');
  const child = spawn(process.execPath, ['scripts/judge-server.mjs'], {
    env: {
      ...launchEnv, JUDGE_HOST: '127.0.0.1', JUDGE_PORT: '0', JUDGE_ALLOWED_ORIGINS: '',
      LLM_BASE_URL: 'http://127.0.0.1:' + (mock.address() as AddressInfo).port + '/v1',
      LLM_MODEL: 'local-fixture', LLM_API_KEY: 'local-fixture',
    }, windowsHide: true,
  });
  let application;
  try {
    const [line] = await Promise.race([
      once(child.stdout, 'data'),
      once(child, 'exit').then(() => { throw new Error('测试中转未启动'); }),
    ]);
    const ipUrl = String(line).match(/http:\/\/127\.0\.0\.1:\d+\/judge/)![0];
    application = await electron.launch({
      executablePath, args: ['--user-data-dir=' + testInfo.outputPath('local-judge')], env: launchEnv,
    });
    const page = await application.firstWindow();
    await page.locator('.title-actions').waitFor();
    const state = buildToFirstEncounter(3);
    for (const endpoint of [ipUrl, ipUrl.replace('127.0.0.1', 'localhost')]) {
      await page.evaluate((game) => localStorage.setItem('floating-life-cards.save.v9', JSON.stringify(game)), state);
      await page.reload();
      await page.getByText('继续这一段人生').click();
      await page.getByRole('button', { name: '设置', exact: true }).click();
      await expect(page.getByText('默认 · 离线叙事')).toBeVisible();
      await page.locator('.developer-settings summary').click();
      await page.getByLabel('中转端点 URL').fill(endpoint);
      await page.getByText('测试端点', { exact: true }).click();
      await expect(page.locator('.judge-test')).toHaveText('连接成功。');
      expect(prompts.at(-1)).toContain('连接测试');
      await page.getByText('本次启用自定义叙事').click();
      await page.locator('.hand-option button').first().click();
      await expect(page.locator('.last-round-line')).toContainText('中转模拟回信');
      expect(prompts.at(-1)).toContain(state.encounter!.currentIntent.title);
    }
    expect(prompts).toHaveLength(4);
  } finally {
    child.kill();
    mock.closeAllConnections();
    mock.close();
    await application?.close();
  }
});
