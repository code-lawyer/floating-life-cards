import { readFile } from 'node:fs/promises';
import { expect, test } from './fixtures';
import type { Page } from '@playwright/test';

async function enter(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: '登记出生' }).click();
  await page.getByRole('button', { name: /开始成长/ }).click();
  await expect(page.getByRole('heading', { name: '第一张要签字的卷子' })).toBeVisible();
}

test('另一窗口长时间占用存档锁时允许下载和重试，超时动作不会偷偷落盘', async ({ page, context }) => {
  await enter(page);
  const key = 'floating-life-cards.save.v9';
  const before = await page.evaluate((k) => localStorage.getItem(k), key);
  const holder = await context.newPage();
  await holder.goto('/');
  await holder.evaluate((k) => new Promise<void>((resolve) => {
    void navigator.locks.request(k, () => new Promise<void>((release) => {
      window.addEventListener('release-lock', () => release(), { once: true });
      resolve();
    }));
  }), key);
  await page.locator('button.choice').first().click();
  await expect(page.getByRole('alert')).toContainText('保存失败', { timeout: 10_000 });
  await expect(page.getByText('下载本页存档')).toBeVisible();
  await holder.evaluate(() => window.dispatchEvent(new Event('release-lock')));
  await page.evaluate((k) => navigator.locks.request(k, () => {}), key);
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBe(before);
  await page.getByRole('button', { name: '重试保存' }).click();
  await expect(page.getByRole('alert')).toHaveCount(0);
  expect(await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!).phase, key)).toBe('growth-result');
});

test('两个窗口分支冲突时拒绝回退，重新载入能接着玩', async ({ page, context }) => {
  await enter(page);
  const other = await context.newPage();
  await other.goto('/');
  await other.getByRole('button', { name: '继续这一段人生' }).click();
  for (let i = 0; i < 5; i++) {
    await page.locator('button.choice').first().click();
    await page.getByRole('button', { name: '继续成长' }).click();
  }
  await expect(page.getByText('操场最后一圈', { exact: true })).toBeVisible();
  await other.locator('button.choice').last().click();
  await expect(other.getByRole('alert')).toContainText('另一个窗口');
  await expect(other.locator('#game-content')).toHaveAttribute('inert', '');
  await other.getByRole('button', { name: '载入最新进度' }).click();
  await expect(other.getByText('操场最后一圈', { exact: true })).toBeVisible();
  await page.reload();
  await page.getByText('继续这一段人生').click();
  await expect(page.getByText('操场最后一圈', { exact: true })).toBeVisible();

  await Promise.all([page.locator('button.choice').first().click(), other.locator('button.choice').last().click()]);
  await expect.poll(async () => (await page.getByRole('alert').count()) + (await other.getByRole('alert').count())).toBe(1);
  const [stale, winner] = (await page.getByRole('alert').count()) ? [page, other] : [other, page];
  await expect(winner.getByRole('button', { name: '继续成长' })).toBeVisible();
  const heading = await winner.locator('main h1').innerText();
  await stale.getByRole('button', { name: '载入最新进度' }).click();
  await expect(stale.locator('main h1')).toHaveText(heading);
  await other.close();
});

test('缺少 Web Locks 时两个标签仍串行提交，不会同时写入同一旧进度', async ({ context, page }) => {
  await context.addInitScript(() => {
    Object.defineProperty(navigator, 'locks', { value: undefined });
    const transaction = IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction = function (...args) {
      if (args[1] === 'readwrite') document.documentElement.dataset.hasWriteLock = 'yes';
      return transaction.apply(this, args);
    };
  });
  await enter(page);
  const other = await context.newPage();
  await other.goto('/');
  await other.getByText('继续这一段人生').click();
  // Force each renderer to see its own cached copy until the first turn ends.
  // Serializing the callbacks alone does not synchronize those two copies.
  for (const tab of [page, other]) {
    await tab.evaluate(() => {
      const key = 'floating-life-cards.save.v9';
      let cached = localStorage.getItem(key);
      const get = Storage.prototype.getItem;
      const set = Storage.prototype.setItem;
      Storage.prototype.getItem = function (id) { return id === key ? cached : get.call(this, id); };
      Storage.prototype.setItem = function (id, raw) {
        if (id === key) cached = raw;
        set.call(this, id, raw);
      };
    });
  }
  await Promise.all([page.locator('button.choice').first().click(), other.locator('button.choice').last().click()]);
  await expect.poll(async () => (await page.getByRole('alert').count()) + (await other.getByRole('alert').count())).toBe(1);
  for (const tab of [page, other]) {
    await expect(tab.locator('html')).toHaveAttribute('data-has-write-lock', 'yes', { timeout: 2000 });
  }
  await other.close();
});

test('重开前确认，禁写不会清掉旧进度，异常档提供备份恢复', async ({ page }) => {
  await enter(page);
  await page.locator('button.choice').first().click();
  await page.getByRole('button', { name: '继续成长' }).click();
  await expect(page.getByRole('heading', { name: '下午四点半的去处' })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: '重新登记出生' }).click();
  await page.getByText('继续当前人生').click();
  await page.evaluate(() => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k.endsWith('.save.v9')) throw new DOMException('test', 'QuotaExceededError');
      set.call(this, k, v);
    };
  });
  await page.getByRole('button', { name: '重新登记出生' }).click();
  await page.getByText('确认重开').click();
  await expect(page.getByRole('alert')).toContainText('保存失败');
  await page.reload();
  await page.getByRole('button', { name: '继续这一段人生' }).click();
  await expect(page.getByRole('heading', { name: '下午四点半的去处' })).toBeVisible();
  await page.evaluate(() => localStorage.setItem('floating-life-cards.save.v9', '{bad'));
  await page.reload();
  await expect(page.getByRole('button', { name: '继续这一段人生' })).toHaveCount(0);
  await page.getByText('恢复上一份进度').click();
  await expect(page.getByRole('heading', { name: '下午四点半的去处' })).toBeVisible();
});

test('两种跨窗口协调能力均不可用时保留旧档，内存进度可导出', async ({ page }) => {
  await enter(page);
  const key = 'floating-life-cards.save.v9';
  const before = await page.evaluate((id) => {
    Object.defineProperty(navigator, 'locks', { value: undefined });
    Object.defineProperty(window, 'indexedDB', { value: undefined });
    return localStorage.getItem(id);
  }, key);
  await page.locator('button.choice').first().click();
  await expect(page.getByRole('alert')).toContainText('仅在本页', { timeout: 2000 });
  expect(await page.evaluate((id) => localStorage.getItem(id), key)).toEqual(before);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: '下载本页存档' }).click();
  const memory = JSON.parse(await readFile(await (await download).path(), 'utf8'));
  expect(memory.phase).toBe('growth-result');
  expect(memory.seed).toBe(JSON.parse(before!).seed);
});
