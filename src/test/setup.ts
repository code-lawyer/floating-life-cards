/// <reference types="vitest/jsdom" />

import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

// Node 26 exposes its own Web Storage globals. Browser tests must use the
// current jsdom window's storage so availability and isolation match the app.
for (const key of ['localStorage', 'sessionStorage'] as const) {
  Object.defineProperty(globalThis, key, {
    configurable: true,
    writable: true,
    value: jsdom.window[key],
  });
}

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState({}, '', '/');
  vi.unstubAllGlobals();
});

Object.defineProperty(window, 'scrollTo', { value: vi.fn(), writable: true });
Object.defineProperty(window, 'scrollBy', { value: vi.fn(), writable: true });
// jsdom has no lock manager or other tabs. Browser tests exercise real Web
// Locks, the IndexedDB fallback, and the case where both are unavailable.
Object.defineProperty(navigator, 'locks', {
  configurable: true,
  value: { request: async (_name: string, _options: LockOptions, run: () => void) => run() },
});
