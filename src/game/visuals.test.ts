import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CHAPTERS_BY_IDENTITY, FAMILY_TIERS } from './content';
import { STARTING_IDENTITIES } from './identities';
import { ALL_ADULT_EVENTS, getAllPossibleGrowthNodes } from './story';
import {
  ART_WIDTH,
  getAdultEventSceneVisual,
  getChapterResultSceneVisual,
  getChapterSceneVisual,
  getGrowthSceneVisual,
  getOriginSceneVisual,
  getSceneVisual,
} from './visuals';

function expectArtFileExists(src: string) {
  expect(src).toMatch(/^\.\/art\/.+\.webp$/);
  const abs = resolve(process.cwd(), 'public', src.replace(/^\.\//, ''));
  expect(existsSync(abs), `缺少美术文件: ${abs}`).toBe(true);
}

describe('v3.0 剧情视觉映射', () => {
  it('同一张三联画在出身、成长和回响中使用相同分界，单幅原画不加分隔', () => {
    const origin = getOriginSceneVisual('humble');
    const growth = getGrowthSceneVisual('growth-15', 15, '成长');
    const echo = getAdultEventSceneVisual('growth-15', 26, '回响');
    expect(growth.panelCuts).toBeDefined();
    for (const visual of [origin, echo]) {
      expect(visual.src).toBe(growth.src);
      expect(visual.panelCuts).toEqual(growth.panelCuts);
    }
    expect(getOriginSceneVisual('affluent').panelCuts).toBeUndefined();
    expect(getSceneVisual('contract-table').panelCuts).toBeUndefined();

    const art = new Map([
      ...getAllPossibleGrowthNodes().map(node => getGrowthSceneVisual(node.artId, node.age, node.title)),
      ...ALL_ADULT_EVENTS.map(event => getAdultEventSceneVisual(event.artId, event.age, event.title)),
    ].filter(visual => visual.panelCuts).map(visual => [visual.src, visual.panelCuts!]));
    expect(art.size).toBe(21);
    for (const [name, [left, right]] of art) {
      expect(Math.min(left, right - left, ART_WIDTH - right), name).toBeGreaterThan(ART_WIDTH / 4);
    }
  });

  it('每张场景和图标都可追溯到原稿，新增与替换必须更新来源清单', () => {
    const manifest: { asset: string; sha256: string; source: string; sourceSHA256: string }[] =
      JSON.parse(readFileSync('licenses/artwork.json', 'utf8'));
    const files = readdirSync('public/art').map((name) => 'public/art/' + name);
    files.push('assets/app-icon-source.png', 'public/app-icon.webp', 'assets/app-icon.ico');
    expect(manifest.map((entry) => entry.asset).sort()).toEqual(files.sort());
    for (const entry of manifest) {
      expect(entry.source).toMatch(/\.(png|jpg)$/);
      expect(entry.sourceSHA256).toMatch(/^[a-f0-9]{64}$/);
      expect(createHash('sha256').update(readFileSync(entry.asset)).digest('hex'), entry.asset).toEqual(entry.sha256);
    }
  });

  it('所有静态场景、三种家境出身、成长节点、身份章节和成年事件都有有效且存在于磁盘的视觉配置', () => {
    for (const id of ['origin', 'contract-table', 'deck', 'ending'] as const) {
      expectArtFileExists(getSceneVisual(id).src);
    }
    for (const tier of FAMILY_TIERS) {
      expectArtFileExists(getOriginSceneVisual(tier).src);
    }
    for (const node of getAllPossibleGrowthNodes()) {
      expectArtFileExists(getGrowthSceneVisual(node.artId, node.age, node.title).src);
    }
    for (const identity of STARTING_IDENTITIES) {
      for (const chapter of CHAPTERS_BY_IDENTITY[identity.id]) {
        expectArtFileExists(getChapterSceneVisual(chapter.artChapterId, chapter.title).src);
        expect(getChapterResultSceneVisual(chapter.artChapterId, chapter.title).tone).toBe('aftermath');
      }
    }
    for (const event of ALL_ADULT_EVENTS) {
      expectArtFileExists(getAdultEventSceneVisual(event.artId, event.age, event.title).src);
    }
  });
});
