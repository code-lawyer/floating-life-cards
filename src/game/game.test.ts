import { describe, expect, it } from 'vitest';
import { simulateStory } from './storySimulation';
import { GROWTH_NODE_COUNT, HAND_SIZE } from './constants';
import {
  canReframeEncounter,
  createGame,
  getActivePassives,
  getGrowthNode,
  getWorldPower,
  previewCardPlay,
  reduceGame,
} from './game';
import { buildChildhoodToIdentity, buildToFirstEncounter } from '../test/storyFixture';

it('18 岁前实际只剩 1 点精力时如实记录保底，成年结果也按上限记账', () => {
  let foundFloor = false;
  let foundCap = false;
  const choices = ['7a', '9-run', '10a', '12a', '13-aff-a', '14a', '15a', '16b', '17a', '18a'];
  simulateStory(10, { tier: 'affluent', growthChoices: { ...choices }, onState(s) {
    if (s.phase === 'growth-result' && s.age === 18) {
      expect(s.resources.energy).toBe(1);
      expect(s.growthResult?.changes.energy).toBe(0);
      foundFloor = true;
    }
  } });
  simulateStory(3, { onState(s) {
    if (s.phase !== 'adult-event' || s.activeAdultEventId !== 'echo-origin-humble') return;
    const capped = reduceGame({ ...s, resources: { ...s.resources, money: 9, bonds: 8 } },
      { type: 'CHOOSE_ADULT_EVENT', choiceId: 'borrow-peer' });
    expect(capped.adultEventResult?.changes).toEqual({ money: 0, bonds: 1 });
    foundCap = true;
  } });
  expect(foundFloor && foundCap).toBe(true);
});

describe('v3.0 核心状态机：牌力克制 + 统一被动 + 四项正向资源归零失败', () => {
  it('支持三种家境自选与随机重抽，起步资源与出身被动实时联动', () => {
    let state = reduceGame(createGame(42), { type: 'BEGIN', tier: 'affluent' });
    expect(state.phase).toBe('origin');
    expect(state.origin?.tier).toBe('affluent');
    expect(state.resources.money).toBe(8);
    expect(state.origin?.passiveTitle).toBe('家境托举');

    state = reduceGame(state, { type: 'SELECT_ORIGIN_TIER', tier: 'humble' });
    expect(state.origin?.tier).toBe('humble');
    expect(state.resources.money).toBe(3);
    expect(state.origin?.passiveTitle).toBe('逆风韧性');

    state = reduceGame(state, { type: 'ACCEPT_ORIGIN' });
    expect(state.phase).toBe('growth');
    expect(state.cards).toHaveLength(1);
    expect(state.cards[0]!.title).toBe('早熟的肩膀');
  });

  it('10 站童年结束后揭晓 3×3 格局，无需繁琐配牌直接进入成年首章并每轮抽 3 张手牌', () => {
    const identityState = buildChildhoodToIdentity(19, 'affluent', { 6: '15a', 9: '18a' });
    expect(identityState.phase).toBe('identity');
    expect(identityState.growthIndex).toBe(GROWTH_NODE_COUNT);
    expect(identityState.startingIdentity).toBe('elite-graduate');
    expect(identityState.archetypeId).toBe('affluent__elite-graduate');
    expect(identityState.cards).toHaveLength(12);

    const encounterState = reduceGame(identityState, { type: 'START_ADULT_JOURNEY' });
    expect(encounterState.phase).toBe('encounter');
    expect(encounterState.encounter?.hand).toHaveLength(HAND_SIZE);
    expect(getActivePassives(encounterState).length).toBeGreaterThanOrEqual(2);
  });

  it('13 岁节点根据三种家境呈现完全不同的独立剧情', () => {
    const titles = (['affluent', 'moderate', 'humble'] as const).map((tier) => {
      let state = reduceGame(createGame(7), { type: 'BEGIN', tier });
      state = reduceGame(state, { type: 'ACCEPT_ORIGIN' });
      for (let i = 0; i < 4; i += 1) {
        const node = getGrowthNode(state)!;
        state = reduceGame(state, { type: 'CHOOSE_GROWTH', choiceId: node.choices[0]!.id });
        state = reduceGame(state, { type: 'CONTINUE_GROWTH' });
      }
      return getGrowthNode(state)!.title;
    });
    expect(titles).toEqual(['餐桌上的“为你好”', '停掉的加班车', '柜台后的账本']);
  });

  it('牌力克制严格遵循 行动＞洞察＞共情＞行动（克制 +2 / 同型 0 / 受制 −1）且叠加统一被动', () => {
    const base = buildToFirstEncounter(12, 'affluent', { 6: '15a', 9: '18a' });
    const intent = { ...base.encounter!.currentIntent, approach: '共情' as const, power: 5 };
    const card = { id: 'test-insight', title: '测试洞察', approach: '洞察' as const, power: 4, originAge: 7 as const, memory: '测试' };
    const state = {
      ...base,
      cards: [...base.cards, card],
      encounter: {
        ...base.encounter!,
        round: 1,
        currentIntent: intent,
        climate: { id: 'ordinary', title: '平常年份', description: '无', tone: 'plain' as const, effect: { kind: 'narrative' as const } },
        hand: [card.id, ...base.encounter!.hand.slice(1)],
      },
    };
    const preview = previewCardPlay(state, card)!;
    expect(preview.relation).toBe('advantage');
    expect(preview.relationBonus).toBe(2);
    // 富贵首轮 +2 + 优等生洞察 +1 = +3
    expect(preview.passiveBonus).toBe(3);
    expect(preview.playerScore).toBe(9);
    expect(getWorldPower(state)).toBe(5);
  });

  it('失手按世界牌做法扣除对应资源（洞察扣余钱、共情扣人情），且末轮妥协扣 1 点精力提前计入归零预警', () => {
    const base = buildToFirstEncounter(15, 'moderate', { 6: '15a', 9: '18a' });
    const weakCard = { id: 'weak-action', title: '弱行动', approach: '行动' as const, power: 1, originAge: 7 as const, memory: '测试' };
    const insightLossState = {
      ...base,
      cards: [...base.cards, weakCard],
      resources: { heart: 6, money: 5, bonds: 5, energy: 6 },
      encounter: {
        ...base.encounter!,
        round: 2,
        currentIntent: { id: 't-ins', title: '洞察题', approach: '洞察' as const, power: 6, text: '测试' },
        climate: { id: 'ordinary', title: '平常年份', description: '无', tone: 'plain' as const, effect: { kind: 'narrative' as const } },
        hand: [weakCard.id, ...base.encounter!.hand.slice(1)],
      },
    };
    const insPreview = previewCardPlay(insightLossState, weakCard)!;
    expect(insPreview.netChanges.money).toBe(-1);
    expect(insPreview.netChanges.energy).toBeUndefined();
    const lastHeart = { ...insightLossState, resources: { ...insightLossState.resources, heart: 1 } };
    const finalPlay = previewCardPlay(lastHeart, weakCard)!;
    expect(finalPlay.netChanges.heart).toBe(-1);
    expect(finalPlay.willFailResources).toContain('heart');
    expect(reduceGame(lastHeart, { type: 'PLAY_CARD', cardId: weakCard.id }).resources.heart).toBe(0);

    const empathyLossState = {
      ...insightLossState,
      encounter: {
        ...insightLossState.encounter,
        currentIntent: { id: 't-emp', title: '共情题', approach: '共情' as const, power: 6, text: '测试' },
      },
    };
    const empPreview = previewCardPlay(empathyLossState, weakCard)!;
    expect(empPreview.netChanges.bonds).toBe(-1);

    // 末轮进度达 60% 妥协线但精力仅剩 1：预览必须预警精力归零，打出后结案为 exhausted + failedResource='energy'
    const winCard = { id: 'mid-empathy', title: '稳妥共情', approach: '共情' as const, power: 4, originAge: 7 as const, memory: '测试' };
    const compromiseState = {
      ...base,
      cards: [...base.cards, winCard],
      resources: { heart: 6, money: 5, bonds: 5, energy: 1 },
      encounter: {
        ...base.encounter!,
        round: 4,
        progress: 3, // 目标 7，赢 1 分推进 +2 -> 5 (>= ceil(7*0.6)=5，且 < 7 -> 妥协扣 1 精力)
        currentIntent: { id: 't-act', title: '行动题', approach: '行动' as const, power: 5, text: '测试' },
        climate: { id: 'ordinary', title: '平常年份', description: '无', tone: 'plain' as const, effect: { kind: 'narrative' as const } },
        hand: [winCard.id, ...base.encounter!.hand.slice(1)],
      },
    };
    const compPreview = previewCardPlay(compromiseState, winCard)!;
    expect(compPreview.netChanges.energy).toBe(-1);
    expect(compPreview.willFailResources).toContain('energy');

    const compResult = reduceGame(compromiseState, { type: 'PLAY_CARD', cardId: winCard.id });
    expect(compResult.resources.energy).toBe(0);
    expect(compResult.failedResource).toBe('energy');
    expect(compResult.encounter?.resolution).toBe('exhausted');
  });

  it('四项资源任意一项归零即立刻失败并进入对应专属结局', () => {
    const base = buildToFirstEncounter(5, 'humble');
    const cardId = base.encounter!.hand[0]!;
    const weakCards = base.cards.map((c) => (c.id === cardId ? { ...c, power: 1, playCost: { money: -1 } } : c));
    const fatalState = {
      ...base,
      cards: weakCards,
      resources: { heart: 6, money: 1, bonds: 5, energy: 6 },
      encounter: {
        ...base.encounter!,
        currentIntent: { ...base.encounter!.currentIntent, power: 5 },
      },
    };
    const res = reduceGame(fatalState, { type: 'PLAY_CARD', cardId });
    expect(res.phase).toBe('encounter-result');
    expect(res.resources.money).toBe(0);
    expect(res.failedResource).toBe('money');
    expect(res.encounter!.resolution).toBe('exhausted');

    const ending = reduceGame(res, { type: 'CONTINUE_ADVENTURE' });
    expect(ending.phase).toBe('ending');
    expect(ending.ending?.title).toBe('入不敷出');
  });

  it('第 2 轮起支持主动「体面止损」，精力 +1 并按 reframed 结案', () => {
    let state = buildToFirstEncounter(9, 'moderate');
    expect(canReframeEncounter(state)).toBe(false);
    state = reduceGame(state, { type: 'PLAY_CARD', cardId: state.encounter!.hand[0]! });
    if (state.phase === 'encounter') {
      expect(canReframeEncounter(state)).toBe(true);
      const energyBefore = state.resources.energy;
      const reframed = reduceGame(state, { type: 'REFRAME_ENCOUNTER' });
      expect(reframed.phase).toBe('encounter-result');
      expect(reframed.encounter?.resolution).toBe('reframed');
      expect(reframed.resources.energy).toBe(Math.min(9, energyBefore + 1));
    }
  });

  it('换一手保留 3 张手牌且总牌数守恒', () => {
    const state = buildToFirstEncounter(3, 'moderate');
    const redrawn = reduceGame(state, { type: 'REDRAW_HAND' });
    expect(redrawn.encounter!.hand).toHaveLength(HAND_SIZE);
    const allIds = [...redrawn.encounter!.hand, ...redrawn.encounter!.drawPile, ...redrawn.encounter!.discardPile];
    expect(new Set(allIds).size).toBe(state.cards.length);
  });
});
