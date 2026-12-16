import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CHAPTERS_BY_IDENTITY, FAMILY_TIERS } from './content';
import { STARTING_IDENTITIES } from './identities';
import { ALL_ADULT_EVENTS, getAllPossibleGrowthNodes } from './story';
import {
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
