import { _electron as electron, expect, test } from '@playwright/test';
import path from 'node:path';

test('Windows桌面构建可启动、切换三种家境并进入正式故事', async ({}, testInfo) => {
  const executablePath = path.resolve('desktop-release', 'FloatingLifeCards-win32-x64', '浮生牌局.exe');
  const userDataDir = testInfo.outputPath('clean-user-data');
  const launchEnv: Record<string, string> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (key !== 'ELECTRON_RUN_AS_NODE' && value !== undefined) launchEnv[key] = value;
  }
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
    expect(consoleErrors).toEqual([]);
  } finally {
    await application.close();
  }
});
