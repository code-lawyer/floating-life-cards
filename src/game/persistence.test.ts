import { describe, expect, it, vi } from 'vitest';
import { clearSave, loadGame, readStoryFile, readStorySlot, saveGame, withStoryLock } from './persistence';
import { reduceGame } from './game';
import { isValidGameState } from './saveValidation';
import { buildToFirstEncounter } from '../test/storyFixture';
import { simulateStory } from './storySimulation';
import { MARKS } from './content';
import type { GameState, Phase } from './types';

describe('v3.0 本地存档读写与校验', () => {
  it('等待锁超时后进入失败路径，即便原有锁稍后释放也不补写', async () => {
    vi.useFakeTimers();
    const write = vi.fn(() => true);
    const fail = vi.fn();
    let release!: () => void;
    const waiting = vi.spyOn(navigator.locks, 'request').mockImplementation(((_name: string, options: LockOptions, run: () => void) =>
      new Promise<void>((resolve, reject) => {
        options.signal!.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
        release = () => { run(); resolve(); };
      })) as LockManager['request']);
    try {
      withStoryLock(readStorySlot(), write, fail);
      await vi.advanceTimersByTimeAsync(4100);
      expect(fail).toHaveBeenCalledOnce();
      release();
      expect(write).not.toHaveBeenCalled();
    } finally {
      waiting.mockRestore();
      vi.useRealTimers();
    }
  });

  it('本地续玩和文件导入都拒绝与轮次、牌桌、比分或年龄矛盾的进度', async () => {
    const original = buildToFirstEncounter(3);
    const first = original.encounter!;
    const second = reduceGame(original, { type: 'PLAY_CARD', cardId: first.hand[0]! });
    const turn = second.encounter!;
    const cases = [
      { ...original, age: 0 },
      { ...original, encounter: { ...first, hand: first.hand.slice(0, 1), drawPile: first.drawPile.concat(first.hand.slice(1)) } },
      { ...original, encounter: { ...first, progress: 100 } },
      { ...original, encounter: { ...first, currentIntent: { ...first.currentIntent, power: 888 } } },
      { ...original, encounter: { ...first, records: turn.records } },
      { ...second, encounter: { ...turn, records: [] } },
      { ...second, encounter: { ...turn, records: [{ ...turn.records[0], round: 2 }] } },
      { ...second, encounter: { ...turn, records: [{ ...turn.records[0], worldScore: 999 }] } },
    ];
    const read = (game: unknown) => readStoryFile(new File([JSON.stringify(game)], 'story.json'));
    expect(await read(second)).toEqual(second);
    for (const bad of cases) expect(isValidGameState(bad, 'story')).toBe(false);
    expect(await Promise.all(cases.map(read))).toEqual(cases.map(() => null));
  });
  it('旧版存档中已获得的人情债使用当前说明，不在读取时改写原始存档', () => {
    const debt = { ...MARKS.debt!, description: '未来一定能还清' };
    const old = { ...buildToFirstEncounter(3), marks: [debt] };
    localStorage.setItem('floating-life-cards.save.v9', JSON.stringify(old));
    expect(loadGame()?.marks[0]).toEqual(MARKS.debt);
    expect(readStorySlot().raw).toEqual(JSON.stringify(old));
  });

  it('写入冲突、配额不足和坏档恢复都不能破坏较新的有效进度', () => {
    const first = buildToFirstEncounter(1);
    const next = buildToFirstEncounter(2);
    saveGame(first);
    const stale = readStorySlot();
    expect(saveGame(next, stale)).toBe('saved');
    expect(saveGame(first, stale)).toBe('conflict');
    expect(clearSave('story', stale)).toBe('conflict');
    expect(loadGame()).toEqual(next);
    expect(readStorySlot().backup).toEqual(first);
    const current = readStorySlot();
    const set = Storage.prototype.setItem;
    const failure = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key, data) {
      if (key === 'floating-life-cards.save.v9') throw new DOMException('full', 'QuotaExceededError');
      return set.call(this, key, data);
    });
    try {
      expect(saveGame(first, current)).toBe('failed');
      expect(loadGame()).toEqual(next);
    } finally {
      failure.mockRestore();
    }
    localStorage.setItem('floating-life-cards.save.v9', '{broken');
    const corrupted = readStorySlot();
    expect(corrupted.game).toBeNull();
    expect(corrupted.backup).toEqual(next);
    expect(saveGame(corrupted.backup!, corrupted)).toBe('saved');
    expect(loadGame()).toEqual(next);
    expect(clearSave('story', readStorySlot())).toBe('saved');
    expect(readStorySlot().backup).toBeNull();
  });

  it('接受整段人生的每个自动存档，拒绝越界成长、未知场景、缺失格局和错位的活动事件', () => {
    const phases = new Map<Phase, GameState>();
    simulateStory(3, { onState(state) {
      expect(isValidGameState(JSON.parse(JSON.stringify(state)), 'story'), state.phase).toBe(true);
      if (!phases.has(state.phase)) phases.set(state.phase, state);
    } });
    const result = phases.get('growth-result')!;
    const adult = phases.get('adult-event')!;
    const invalid = [
      { ...phases.get('growth'), growthIndex: 10 },
      { ...result, growthResult: { ...result.growthResult, artId: 'missing-asset' } },
      { ...phases.get('identity'), archetypeId: null },
      { ...adult, activeAdultEventId: null },
      { ...adult, activeAdultEventId: adult.adultSchedule[1]!.eventId },
      { ...adult, adultSchedule: [...adult.adultSchedule].reverse() },
      { ...phases.get('adult-result'), adultEventResult: null },
      { ...phases.get('ending'), chapterOutcomes: [] },
    ];
    for (const snapshot of invalid) {
      localStorage.setItem('floating-life-cards.save.v9', JSON.stringify(snapshot));
      expect(loadGame(), snapshot.phase).toBeNull();
    }
  });

  it('可以完整保存并恢复正式故事状态', () => {
    clearSave('story');
    const state = buildToFirstEncounter(123, 'affluent');
    saveGame(state);
    const loaded = loadGame('story');
    expect(loaded).not.toBeNull();
    expect(loaded?.version).toBe(9);
    expect(loaded?.phase).toBe('encounter');
    expect(loaded?.origin?.tier).toBe('affluent');
    clearSave('story');
  });

  it('拒绝非法或旧版本存档，防止脏数据崩溃', () => {
    expect(isValidGameState(null, 'story')).toBe(false);
    expect(isValidGameState({ version: 8, mode: 'story' }, 'story')).toBe(false);
    const corrupted = { ...buildToFirstEncounter(1, 'moderate'), resources: { heart: 99, money: 5, bonds: 5, energy: 5 } };
    expect(isValidGameState(corrupted, 'story')).toBe(false);
  });
});
