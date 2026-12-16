import packageInfo from '../../package.json';
import { isValidGameState } from './saveValidation';
import type { GameMode, GameState } from './types';

const STORY_SAVE_KEY = 'floating-life-cards.save.v9';
const PROTOTYPE_SAVE_KEY = 'floating-life-cards.prototype.v9';

export function saveGame(state: GameState): void {
  try {
    if (state.mode === 'prototype') {
      localStorage.setItem(PROTOTYPE_SAVE_KEY, JSON.stringify({ buildVersion: packageInfo.version, state }));
    } else {
      localStorage.setItem(STORY_SAVE_KEY, JSON.stringify(state));
    }
  } catch {
    // 存储受限时游戏仍可完整离线运行。
  }
}

export function loadGame(mode: GameMode = 'story'): GameState | null {
  try {
    const key = mode === 'prototype' ? PROTOTYPE_SAVE_KEY : STORY_SAVE_KEY;
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (mode === 'prototype') {
      if (!parsed || typeof parsed !== 'object') return null;
      const envelope = parsed as Record<string, unknown>;
      if (envelope.buildVersion !== packageInfo.version) return null;
      return isValidGameState(envelope.state, mode) ? envelope.state : null;
    }
    return isValidGameState(parsed, mode) ? parsed : null;
  } catch {
    return null;
  }
}

export function clearSave(mode: GameMode = 'story'): void {
  try {
    localStorage.removeItem(mode === 'prototype' ? PROTOTYPE_SAVE_KEY : STORY_SAVE_KEY);
  } catch {
    // 存储受限时无需额外操作。
  }
}
