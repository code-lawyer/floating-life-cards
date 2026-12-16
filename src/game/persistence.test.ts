import { describe, expect, it } from 'vitest';
import { clearSave, loadGame, saveGame } from './persistence';
import { isValidGameState } from './saveValidation';
import { buildToFirstEncounter } from '../test/storyFixture';

describe('v3.0 本地存档读写与校验', () => {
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
