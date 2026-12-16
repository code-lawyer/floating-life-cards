import type { Locator, Page } from '@playwright/test';
import { simulateStory } from '../src/game/storySimulation';
import type { GameState } from '../src/game/types';
import { buildToFirstEncounter } from '../src/test/storyFixture';
import { expect, test } from './fixtures';

const sizes = [
  { width: 320, height: 568 }, { width: 390, height: 844 },
  { width: 844, height: 390 }, { width: 1280, height: 800 },
];

async function resume(page: Page, state: GameState) {
  await page.goto('/');
  await page.evaluate((s) => localStorage.setItem('floating-life-cards.save.v9', JSON.stringify(s)), state);
  await page.reload();
  await page.getByRole('button', { name: '继续这一段人生' }).click();
}

// Sample the rendered backdrop rather than assuming a solid CSS background.
// Hide only the glyphs. This keeps the actual image, gradient and stacking order.
async function checkText(locator: Locator, minimum: number) {
  const background = await locator.screenshot({
    scale: 'css', animations: 'disabled',
    style: '* { -webkit-text-fill-color: transparent !important; text-shadow: none !important; }',
  });
  const contrast = await locator.evaluate(async (node, payload) => {
    const image = new Image();
    image.src = 'data:image/png;base64,' + payload;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(image, 0, 0);
    const data = ctx.getImageData(0, 0, image.width, image.height).data;
    const linear = (n: number) => n <= 10 ? n / 3294.6 : ((n / 255 + 0.055) / 1.055) ** 2.4;
    const luminance = (r: number, g: number, b: number) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
    const [r, g, b] = getComputedStyle(node).color.match(/[\d.]+/g)!.map(Number);
    const ink = luminance(r, g, b);
    let worst = 21;
    for (let i = 0; i < data.length; i += 4) {
      const paper = luminance(data[i], data[i + 1], data[i + 2]);
      worst = Math.min(worst, (Math.max(ink, paper) + 0.05) / (Math.min(ink, paper) + 0.05));
    }
    return worst;
  }, background.toString('base64'));
  expect(contrast).toBeGreaterThanOrEqual(minimum);
}

async function checkLayout(page: Page) {
  const layout = await page.evaluate(async () => {
    const doc = document.documentElement;
    const img = document.querySelector<HTMLImageElement>('.scene-art img')!;
    await img.decode();
    const frame = img.getBoundingClientRect();
    const text = document.querySelector('.stage-column, .encounter-header h1, .ending-heading')!.getBoundingClientRect();
    return {
      overflow: doc.scrollWidth - doc.clientWidth,
      ratioError: Math.abs(frame.height - frame.width * img.naturalHeight / img.naturalWidth),
      clear: frame.right <= text.left + 1 || frame.left >= text.right - 1 || frame.bottom <= text.top + 1,
      width: frame.width,
    };
  });
  // A reserved scrollbar gutter can make scrollWidth smaller than clientWidth.
  expect(layout.overflow).toBeLessThanOrEqual(0);
  expect(layout.ratioError).toBeLessThan(1);
  expect(layout.clear).toBe(true);
  expect(layout.width).toBeGreaterThan(150);
}

test('首页叠图后的玩法介绍、标题和旧档提示都有足够对比度', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('floating-life-cards.save.v7', '{}'));
  await page.reload();
  await page.locator('.title-key-art').evaluate((img: HTMLImageElement) => img.decode());
  for (const size of sizes) {
    await page.setViewportSize(size);
    await checkText(page.locator('.title-stage h1'), 3);
    await checkText(page.locator('.title-screen__thesis'), 4.5);
    await checkText(page.locator('.legacy-note'), 4.5);
  }
});

test('结局印章给家境、身份与称号留出独立空间', async ({ page }) => {
  await resume(page, simulateStory(3).state);
  for (const size of [...sizes, { width: 430, height: 932 }, { width: 568, height: 320 }]) {
    await page.setViewportSize(size);
    await checkLayout(page);
    await expect(page.locator('.ending-heading h1')).toBeInViewport({ ratio: 0.99 });
    const stamp = (await page.locator('.ending-mark').boundingBox())!;
    for (const selector of ['.ending-heading .eyebrow', '.ending-heading h1', '.ending-kicker']) {
      const line = (await page.locator(selector).boundingBox())!;
      expect(line.x + line.width <= stamp.x || line.y >= stamp.y + stamp.height).toBe(true);
    }
  }
});

test('往日回响保留完整三格配图，锁定原因单独可读', async ({ page }) => {
  const events: GameState[] = [];
  simulateStory(1, { onState: s => {
    if (s.phase === 'adult-event' && s.activeAdultEventId === 'echo-first-love') events.push(s);
  } });
  expect(events).toHaveLength(1);
  await resume(page, events[0]);
  const locked = page.locator('button.choice:disabled').filter({ hasText: '16 岁' });
  await expect(locked).toHaveCSS('opacity', '1');
  await expect(page.locator('.scene-art clipPath rect')).toHaveCount(3);
  for (const size of sizes) {
    await page.setViewportSize(size);
    await checkLayout(page);
    await checkText(locked.locator('.requirement'), 4.5);
  }
});

test('牌局换向后完整显示合同和资源名，连续编号留在上轮说明内', async ({ page }) => {
  const game = buildToFirstEncounter(3);
  const text = '订单号' + 'FL202612152056A5'.repeat(4);
  await page.route('https://judge.example/judge', route => route.fulfill({ json: { text } }));
  await resume(page, game);
  await page.getByRole('button', { name: '设置', exact: true }).click();
  await page.locator('.developer-settings summary').click();
  await page.getByLabel('中转端点 URL').fill('https://judge.example/judge');
  await page.getByText('本次启用自定义叙事').click();
  await page.locator('.hand-option button').first().click();
  const last = page.locator('.last-round-line');
  await expect(last).toContainText(text);
  for (const size of sizes) {
    await page.setViewportSize(size);
    await checkLayout(page);
    expect(await last.evaluate(n => n.scrollWidth <= n.clientWidth)).toBe(true);
    expect(await page.locator('.resource dt').evaluateAll(labels => labels.length === 4 && labels.every(label => {
      const range = document.createRange();
      range.selectNodeContents(label);
      return range.getClientRects().length === 1;
    }))).toBe(true);
  }
});

test('大字号下资源与菜单互不挤压，窄屏能读完中转示例', async ({ page }) => {
  await resume(page, simulateStory(3).state);
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  for (const width of [1024, 901, 390, 320]) {
    await page.setViewportSize({ width, height: 660 });
    await expect(page.getByRole('button', { name: '菜单' })).toBeVisible();
    const fits = await page.locator('.app-header, .wordmark, .resource, .ending-mark').evaluateAll(nodes =>
      nodes.every(n => n.scrollWidth <= n.clientWidth + 1 && n.scrollHeight <= n.clientHeight + 1));
    expect(fits).toBe(true);
  }
  await page.getByRole('button', { name: '菜单' }).click();
  await page.getByRole('button', { name: /叙事设置/ }).click();
  await page.locator('.developer-settings summary').click();
  const example = page.locator('#endpoint-example code');
  await expect(example).toHaveText('http://localhost:8787/judge');
  await example.scrollIntoViewIfNeeded();
  await expect(example).toBeInViewport();
  expect(await example.evaluate(n => n.scrollWidth <= n.clientWidth)).toBe(true);
});
