import packageInfo from '../../package.json';
import { desktop } from '../desktop';
import { restoreStoryNarrative } from './game';
import { isValidGameState } from './saveValidation';
import type { GameMode, GameState } from './types';

export const STORY_SAVE_KEY = 'floating-life-cards.save.v9';
const BACKUP_KEY = STORY_SAVE_KEY + '.previous';
const LEGACY_KEY = 'floating-life-cards.save.v7';
const PROTOTYPE_SAVE_KEY = 'floating-life-cards.prototype.v9';

export type SaveOutcome = 'saved' | 'failed' | 'conflict';
export interface StorySlot {
  observedAt: number;
  raw: string | null;
  game: GameState | null;
  backup: GameState | null;
  legacy: string | null;
  unavailable: boolean;
}

function instant() {
  return performance.timeOrigin + performance.now();
}

// Local storage can still be stale in a second renderer when a transaction
// finishes. Keep the last writer's instant, never any game data, in IndexedDB.
export function withStoryLock(slot: StorySlot, write: (stale: boolean) => boolean, fail: () => void) {
  try {
    if (navigator.locks) {
      // A suspended tab can hold the lock indefinitely. Never commit a timed-out
      // move later, after the player has continued with the in-memory copy.
      const controller = new AbortController();
      const { signal } = controller;
      const timeout = window.setTimeout(() => controller.abort(), 4000);
      void navigator.locks.request(STORY_SAVE_KEY, { signal }, () => {
        if (!signal.aborted) write(false);
      }).catch(fail).finally(() => window.clearTimeout(timeout));
      return;
    }
    if (!globalThis.indexedDB) {
      // A read followed by a localStorage write alone is not atomic across tabs.
      fail();
      return;
    }
    const open = indexedDB.open(STORY_SAVE_KEY + '.lock', 1);
    let done = false;
    const finish = (callback: () => void) => {
      if (done) return;
      done = true;
      window.clearTimeout(timeout);
      callback();
    };
    const timeout = window.setTimeout(() => finish(fail), 4000);
    open.onupgradeneeded = () => open.result.createObjectStore('writers');
    open.onblocked = open.onerror = () => finish(fail);
    open.onsuccess = () => {
      const db = open.result;
      try {
        if (done) return;
        const transaction = db.transaction('writers', 'readwrite');
        transaction.onabort = () => finish(fail);
        const writers = transaction.objectStore('writers');
        const previous = writers.get('slot');
        previous.onsuccess = () => finish(() => {
          const now = instant();
          const last = previous.result;
          const stale = typeof last === 'number' && last > slot.observedAt && last <= now;
          if (write(stale)) writers.put(now, 'slot');
        });
      } catch {
        finish(fail);
      } finally {
        db.close();
      }
    };
  } catch {
    fail();
  }
}

function parseSave(raw: string | null, mode: GameMode): GameState | null {
  if (!raw) return null;
  try {
    let data: unknown = JSON.parse(raw);
    if (mode === 'prototype') {
      if (!data || typeof data !== 'object' || !('buildVersion' in data)
        || data.buildVersion !== packageInfo.version || !('state' in data)) return null;
      data = data.state;
    }
    if (!isValidGameState(data, mode) || data.phase === 'title') return null;
    return mode === 'story' ? restoreStoryNarrative(data) : data;
  } catch {
    return null;
  }
}

export async function readStoryFile(file: File): Promise<GameState | null> {
  if (file.size > 1_048_576) return null;
  try {
    return parseSave(await file.text(), 'story');
  } catch {
    return null;
  }
}

export function readStorySlot(): StorySlot {
  const observedAt = instant();
  try {
    const raw = localStorage.getItem(STORY_SAVE_KEY);
    return {
      observedAt, raw, game: parseSave(raw, 'story'), backup: parseSave(localStorage.getItem(BACKUP_KEY), 'story'),
      legacy: localStorage.getItem(LEGACY_KEY), unavailable: false,
    };
  } catch {
    return { observedAt, raw: null, game: null, backup: null, legacy: null, unavailable: true };
  }
}

export function loadGame(mode: GameMode = 'story'): GameState | null {
  try {
    return parseSave(localStorage.getItem(mode === 'story' ? STORY_SAVE_KEY : PROTOTYPE_SAVE_KEY), mode);
  } catch {
    return null;
  }
}

// Use the complete value that the player actually opened. Equal seeds, ages and
// round numbers alone cannot distinguish two branches of the same life.
export function saveGame(state: GameState, expected?: StorySlot): SaveOutcome {
  try {
    if (state.mode === 'prototype') {
      localStorage.setItem(PROTOTYPE_SAVE_KEY, JSON.stringify({ buildVersion: packageInfo.version, state }));
      return 'saved';
    }
    const current = localStorage.getItem(STORY_SAVE_KEY);
    if (expected && current !== expected.raw) return 'conflict';
    const raw = JSON.stringify(state);
    if (!parseSave(raw, 'story')) return 'failed';
    if (current === raw) return 'saved';
    // Never delete the current slot before its replacement has been written.
    // A damaged value must not displace a readable recovery point.
    if (current && parseSave(current, 'story')) localStorage.setItem(BACKUP_KEY, current);
    localStorage.setItem(STORY_SAVE_KEY, raw);
    desktop?.flushStorage();
    return 'saved';
  } catch {
    return 'failed';
  }
}

export function clearSave(mode: GameMode = 'story', expected?: StorySlot): SaveOutcome {
  try {
    if (mode === 'story') {
      if (expected && localStorage.getItem(STORY_SAVE_KEY) !== expected.raw) return 'conflict';
      localStorage.removeItem(BACKUP_KEY);
      localStorage.removeItem(STORY_SAVE_KEY);
      desktop?.flushStorage();
    } else {
      localStorage.removeItem(PROTOTYPE_SAVE_KEY);
    }
    return 'saved';
  } catch {
    return 'failed';
  }
}
