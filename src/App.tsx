import { useCallback, useEffect, useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { DialogShell } from './components/DialogShell';
import { GameWiki } from './components/GameWiki';
import { createGame, reduceGame } from './game/game';
import { clearSave, loadGame, saveGame } from './game/persistence';
import { AdultEventScreen } from './screens/AdultEventScreen';
import { AdultResultScreen } from './screens/AdultResultScreen';
import { EncounterResultScreen } from './screens/EncounterResultScreen';
import { EncounterScreen } from './screens/EncounterScreen';
import { EndingScreen } from './screens/EndingScreen';
import { GrowthResultScreen } from './screens/GrowthResultScreen';
import { GrowthScreen } from './screens/GrowthScreen';
import { IdentityScreen } from './screens/IdentityScreen';
import { OriginScreen } from './screens/OriginScreen';
import { TitleScreen } from './screens/TitleScreen';
import type { GameAction, GameState, StartingIdentityId } from './game/types';

function shouldShowPlaytestEntry(): boolean {
  const params = new URLSearchParams(window.location.search);
  return params.get('playtest') === '1' || params.get('mode') === 'prototype';
}

export function App() {
  const [hasSavedStory, setHasSavedStory] = useState<boolean>(() => {
    const story = loadGame('story');
    return Boolean(story && story.phase !== 'title');
  });
  const [state, setState] = useState<GameState>(() => createGame());
  const [wikiOpen, setWikiOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [endpoint, setEndpoint] = useState(() => {
    try {
      return localStorage.getItem('floating-life-cards.judge-endpoint') ?? '';
    } catch {
      return '';
    }
  });
  const showPlaytestEntry = shouldShowPlaytestEntry();

  const dispatch = useCallback((action: GameAction) => {
    setState((prev) => {
      const next = reduceGame(prev, action);
      if (next.phase !== 'title') {
        saveGame(next);
        if (next.mode === 'story') setHasSavedStory(true);
      }
      if (next.phase !== prev.phase || next.growthIndex !== prev.growthIndex || next.activeAdultEventId !== prev.activeAdultEventId) {
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
      return next;
    });
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('floating-life-cards.judge-endpoint', endpoint);
    } catch {
      // 忽略存储限制
    }
  }, [endpoint]);

  function startNewLife() {
    clearSave('story');
    const next = reduceGame(createGame(), { type: 'BEGIN' });
    saveGame(next);
    setHasSavedStory(true);
    setState(next);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function continueSavedLife() {
    const loaded = loadGame('story');
    if (loaded && loaded.phase !== 'title') {
      setState(loaded);
      window.scrollTo({ top: 0, behavior: 'instant' });
    } else {
      startNewLife();
    }
  }

  function confirmReset() {
    setResetConfirmOpen(false);
    clearSave(state.mode);
    if (state.mode === 'story') setHasSavedStory(false);
    setState(createGame());
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function startPrototype(identityId: StartingIdentityId) {
    setState(reduceGame(createGame(), { type: 'START_PROTOTYPE', identityId }));
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function exitPrototype() {
    clearSave('prototype');
    setState(createGame());
  }

  return (
    <div className="app">
      <a className="skip-link" href="#game-content">跳到游戏内容</a>

      {state.phase !== 'title' && (
        <AppHeader
          state={state}
          onReset={() => setResetConfirmOpen(true)}
          onWiki={() => setWikiOpen(true)}
          endpoint={endpoint}
          setEndpoint={setEndpoint}
        />
      )}

      <div id="game-content">
        {state.phase === 'title' && (
          <TitleScreen
            hasSave={hasSavedStory}
            showPlaytestEntry={showPlaytestEntry}
            onStart={startNewLife}
            onContinue={continueSavedLife}
            onWiki={() => setWikiOpen(true)}
            onStartPrototype={startPrototype}
          />
        )}
        {state.phase === 'origin' && <OriginScreen state={state} dispatch={dispatch} />}
        {state.phase === 'growth' && <GrowthScreen state={state} dispatch={dispatch} />}
        {state.phase === 'growth-result' && <GrowthResultScreen state={state} dispatch={dispatch} />}
        {state.phase === 'identity' && <IdentityScreen state={state} dispatch={dispatch} />}
        {state.phase === 'encounter' && <EncounterScreen state={state} dispatch={dispatch} endpoint={endpoint} />}
        {state.phase === 'encounter-result' && (
          <EncounterResultScreen state={state} dispatch={dispatch} onExitPrototype={exitPrototype} />
        )}
        {state.phase === 'adult-event' && <AdultEventScreen state={state} dispatch={dispatch} />}
        {state.phase === 'adult-result' && <AdultResultScreen state={state} dispatch={dispatch} />}
        {state.phase === 'ending' && <EndingScreen state={state} onRestart={startNewLife} />}
      </div>

      {wikiOpen && <GameWiki onClose={() => setWikiOpen(false)} />}

      {resetConfirmOpen && (
        <DialogShell className="confirm-dialog" labelledBy="reset-confirm-title" onClose={() => setResetConfirmOpen(false)}>
          <p className="eyebrow">确认操作</p>
          <h2 id="reset-confirm-title">重开一段新的人生？</h2>
          <p>当前进度会被清空，回到标题重新登记出身。</p>
          <div className="confirm-dialog__actions">
            <button type="button" className="text-button" data-autofocus onClick={() => setResetConfirmOpen(false)}>继续当前人生</button>
            <button type="button" className="primary-button" onClick={confirmReset}>确认重开</button>
          </div>
        </DialogShell>
      )}
    </div>
  );
}
