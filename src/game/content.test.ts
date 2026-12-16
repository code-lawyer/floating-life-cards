import { describe, expect, it } from 'vitest';
import { CHAPTERS_BY_IDENTITY, FAMILY_TIERS, ORIGIN_CONFIGS } from './content';
import { ARCHETYPES, STARTING_IDENTITIES } from './identities';
import { ALL_ADULT_EVENTS, getAllPossibleGrowthNodes } from './story';

describe('v3.0 游戏内容完整性', () => {
  it('完整提供三种出身、三种成年身份与九种起手格局', () => {
    expect(FAMILY_TIERS).toEqual(['affluent', 'moderate', 'humble']);
    expect(STARTING_IDENTITIES).toHaveLength(3);
    expect(Object.keys(ARCHETYPES)).toHaveLength(9);
    for (const tier of FAMILY_TIERS) {
      expect(ORIGIN_CONFIGS[tier].places.length).toBeGreaterThanOrEqual(3);
      expect(ORIGIN_CONFIGS[tier].keepsakes.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('每个身份拥有 5 章定制成年世界牌局且轮次配齐意图', () => {
    for (const identity of STARTING_IDENTITIES) {
      const chapters = CHAPTERS_BY_IDENTITY[identity.id];
      expect(chapters).toHaveLength(5);
      for (const chapter of chapters) {
        expect(chapter.intents.length).toBeGreaterThanOrEqual(chapter.rounds);
        expect(chapter.clearedText.length).toBeGreaterThan(10);
        expect(chapter.compromisedText.length).toBeGreaterThan(10);
        expect(chapter.reframedText.length).toBeGreaterThan(10);
      }
    }
  });

  it('童年节点与成年事件覆盖全部阶段', () => {
    expect(getAllPossibleGrowthNodes().length).toBeGreaterThanOrEqual(12);
    expect(ALL_ADULT_EVENTS.length).toBeGreaterThanOrEqual(17);
  });
});
