import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const [, , file, version] = process.argv;
if (!file) throw new Error('需要离线 HTML 路径。');
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ offline: true });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text().slice(0, 180)); });
  page.on('request', (request) => { if (/^https?:/.test(request.url())) errors.push('意外的网络请求'); });
  page.setDefaultTimeout(10_000);
  await page.goto(pathToFileURL(file).href);
  await page.locator('.title-actions').waitFor();
  const art = await page.evaluate(async () => {
    const data = JSON.parse(document.getElementById('embedded-art').textContent);
    return Promise.all(Object.entries(data).map(async ([name, value]) => {
      const img = new Image();
      img.src = value;
      await img.decode();
      return [name, img.naturalWidth, img.naturalHeight];
    }));
  });
  assert.equal(art.length, 36);
  assert.ok(art.every(([, w, h]) => w > 0 && h > 0));
  if (version) {
    await page.getByRole('button', { name: '帮助与反馈' }).click();
    assert.ok((await page.getByLabel('反馈模板').inputValue()).includes('《浮生牌局》' + version));
    await page.keyboard.press('Escape');
  }
  await page.getByRole('button', { name: '登记出生' }).click();
  await page.getByRole('button', { name: /开始成长/ }).click();
  await page.locator('button.choice').first().click();
  await page.getByRole('button', { name: '继续成长' }).waitFor();
  const save = () => page.evaluate(() => localStorage.getItem('floating-life-cards.save.v9'));
  const checkpoint = await save();
  assert.equal(JSON.parse(checkpoint).phase, 'growth-result');
  await page.reload();
  await page.getByRole('button', { name: '继续这一段人生' }).click();
  await page.getByRole('button', { name: '继续成长' }).waitFor();
  assert.equal(await save(), checkpoint);
  assert.deepEqual(errors, []);
  assert.ok(readFileSync(file, 'utf8').includes("script-src 'sha256-"));
  console.log('离线文件通过启动、插画解码、保存与重载检查。');
} finally {
  await browser.close();
}
