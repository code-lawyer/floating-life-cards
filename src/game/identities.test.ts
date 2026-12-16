import { describe, expect, it } from 'vitest';
import { ARCHETYPES, STARTING_IDENTITIES, deriveStartingIdentity } from './identities';
import { FAMILY_TIERS } from './content';

describe('v3.0 三出身 × 三成年身份 = 九种起手格局', () => {
  it('志愿和最终身份不一致时揭示各项加分与同分处理', () => {
    const input = {
      tier: 'affluent', schoolTrack: 'key-high', traits: { insight: 4, nerve: 5, empathy: 0 },
      storyFlags: { 'growth:18': '18b' },
    } as const;
    const outcome = deriveStartingIdentity(input);
    expect(outcome.identityId).toBe('elite-graduate');
    const reason = outcome.reasons.join(' ');
    expect(reason).toContain('实操技能');
    expect(reason).toContain('重点高中 +4');
    expect(reason).toContain('洞察 +4');
    expect(reason).toContain('家境 +1');
    expect(reason).toContain('同分');
    expect(reason).toContain('名校毕业生 9');
    expect(reason).toContain('职校技术员 9');
  });

  it('3×3 矩阵完整定义九种起手格局，且每种格局具备独立被动与格局记忆牌', () => {
    for (const tier of FAMILY_TIERS) {
      for (const identity of STARTING_IDENTITIES) {
        const archetype = ARCHETYPES[`${tier}__${identity.id}`];
        expect(archetype).toBeDefined();
        expect(archetype.passiveTitle.length).toBeGreaterThan(1);
        expect(archetype.passiveText.length).toBeGreaterThan(4);
        expect(archetype.card.title.length).toBeGreaterThan(1);
      }
    }
  });

  it('15 岁中考分流与 18 岁志愿抉择准确推导对应成年起手身份', () => {
    const elite = deriveStartingIdentity({
      tier: 'affluent',
      schoolTrack: 'key-high',
      traits: { insight: 5, nerve: 2, empathy: 3 },
      storyFlags: { 'growth:18': '18a' },
    });
    expect(elite.identityId).toBe('elite-graduate');
    expect(elite.archetypeId).toBe('affluent__elite-graduate');

    const tech = deriveStartingIdentity({
      tier: 'moderate',
      schoolTrack: 'vocational',
      traits: { insight: 2, nerve: 5, empathy: 3 },
      storyFlags: { 'growth:18': '18b' },
    });
    expect(tech.identityId).toBe('technical-worker');
    expect(tech.archetypeId).toBe('moderate__technical-worker');

    const gig = deriveStartingIdentity({
      tier: 'humble',
      schoolTrack: 'regular-high',
      traits: { insight: 2, nerve: 3, empathy: 5 },
      storyFlags: { 'growth:18': '18c' },
    });
    expect(gig.identityId).toBe('gig-worker');
    expect(gig.archetypeId).toBe('humble__gig-worker');
  });
});
