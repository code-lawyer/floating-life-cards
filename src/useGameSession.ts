import { useEffect, useRef, useState } from 'react';
import { createGame, reduceGame } from './game/game';
import { clearSave, readStorySlot, saveGame, withStoryLock } from './game/persistence';
import type { GameAction, GameState, StartingIdentityId } from './game/types';

type Change =
  | { kind: 'play' | 'replace' | 'restore'; next: GameState }
  | { kind: 'clear'; next: null };

export function useGameSession() {
  const [slot, setSlot] = useState(readStorySlot);
  const [state, setState] = useState(() => createGame());
  const [failed, setFailed] = useState<Change | null>(null);
  const [unsaved, setUnsaved] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [sessionId, setSessionId] = useState(0);
  const pending = useRef(false);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [unsaved]);

  function show(next: GameState) {
    setState(next);
    if (next.phase !== state.phase || next.growthIndex !== state.growthIndex
      || next.activeAdultEventId !== state.activeAdultEventId || next.seed !== state.seed) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }

  function reload(continueStory: boolean) {
    const latest = readStorySlot();
    setSlot(latest);
    setFailed(null);
    setUnsaved(false);
    setConflict(false);
    setSessionId((id) => id + 1);
    show(continueStory && latest.game ? latest.game : createGame());
  }

  function commit(change: Change) {
    if (pending.current || conflict) return;
    pending.current = true;
    const onFailure = () => {
      pending.current = false;
      if (!alive.current) return;
      setFailed(change);
      // Ordinary moves can continue in memory. A failed replacement must leave
      // the original game and its retry path in place.
      if (change.kind === 'play') {
        setUnsaved(true);
        show(change.next);
      }
    };
    const write = (stale: boolean) => {
      pending.current = false;
      if (!alive.current) return false;
      const result = stale ? 'conflict' : change.kind === 'clear' ? clearSave('story', slot) : saveGame(change.next, slot);
      if (result === 'conflict') {
        setConflict(true);
        return false;
      }
      if (result === 'failed') {
        onFailure();
        return false;
      }
      setFailed(null);
      setUnsaved(false);
      setSlot(readStorySlot());
      if (change.kind === 'restore') setSessionId((id) => id + 1);
      show(change.next ?? createGame());
      return true;
    };
    withStoryLock(slot, write, onFailure);
  }

  function dispatch(action: GameAction) {
    const next = reduceGame(state, action);
    if (next === state) return;
    if (next.mode === 'prototype') {
      saveGame(next);
      show(next);
    } else {
      commit({ kind: 'play', next });
    }
  }

  function startNewLife() {
    const next = reduceGame(createGame(), { type: 'BEGIN' });
    commit({ kind: slot.raw !== null || slot.backup || state.phase !== 'title' ? 'replace' : 'play', next });
  }

  function exitPrototype() {
    clearSave('prototype');
    reload(false);
  }

  return {
    state, slot, sessionId, failed, unsaved, conflict, dispatch, startNewLife, exitPrototype,
    exportRaw: state.mode === 'story' && state.phase !== 'title' ? JSON.stringify(state) : slot.raw,
    importStory: (next: GameState) => commit({ kind: 'restore', next }),
    startPrototype: (identityId: StartingIdentityId) => show(reduceGame(createGame(), { type: 'START_PROTOTYPE', identityId })),
    reset: () => state.mode === 'prototype' ? exitPrototype() : commit({ kind: 'clear', next: null }),
    restore: () => { if (slot.backup) commit({ kind: 'restore', next: slot.backup }); },
    retry: () => { if (failed) commit(failed); },
    saveCurrent: () => { if (unsaved) commit({ kind: 'play', next: state }); },
    resume: () => reload(true),
    returnToTitle: () => reload(false),
  };
}
