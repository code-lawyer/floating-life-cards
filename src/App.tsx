import { useEffect, useState } from 'react';
import { desktop } from './desktop';
import { AppHeader } from './components/AppHeader';
import { DialogShell } from './components/DialogShell';
import { GameWiki } from './components/GameWiki';
import { HelpPanel } from './components/HelpPanel';
import { DownloadSave, SaveNotice, StoryBoundary } from './components/SaveNotice';
import { useGameSession } from './useGameSession';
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

function shouldShowPlaytestEntry(): boolean {
  const params = new URLSearchParams(window.location.search);
  return params.get('playtest') === '1' || params.get('mode') === 'prototype';
}

export function App() {
  const session = useGameSession();
  const { state, slot, dispatch, startPrototype, exitPrototype } = session;
  const [wikiOpen, setWikiOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [resetAction, setResetAction] = useState<'replace' | 'clear' | null>(null);
  // 老版本把尚未确认的输入也写入存储，因此绝不从旧设置自动授权。
  const [endpoint, setEndpoint] = useState('');
  const [interrupted, setInterrupted] = useState(false);
  useEffect(() => {
    void desktop?.interrupted().then(setInterrupted).catch(() => {});
  }, []);
  const showPlaytestEntry = shouldShowPlaytestEntry();

  function requestNewLife() {
    if (slot.raw !== null || slot.backup || state.phase !== 'title') setResetAction('replace');
    else session.startNewLife();
  }

  function confirmReset() {
    setInterrupted(false);
    setResetAction(null);
    if (resetAction === 'replace') session.startNewLife();
    else session.reset();
  }

  return (
    <div className="app">
      <a className="skip-link" href="#game-content">跳到游戏内容</a>

      <SaveNotice session={session} />
      {interrupted && state.phase === 'title' && (
        <div className="save-notice" role="status">
          <p>上次游戏意外中断。{slot.game ? '可以继续最近保存的进度。' : '可在“帮助与反馈”中导入备份。'}</p>
          <button type="button" className="text-button" onClick={() => setInterrupted(false)}>知道了</button>
        </div>
      )}
      <StoryBoundary session={session} key={session.sessionId}>
        {state.phase !== 'title' && !session.conflict && (
          <AppHeader
            state={state}
            onReset={() => setResetAction('clear')}
            onWiki={() => setWikiOpen(true)}
            onHelp={() => setHelpOpen(true)}
            endpoint={endpoint}
            setEndpoint={setEndpoint}
          />
        )}

        <div id="game-content" inert={session.conflict}>
          {state.phase === 'title' && (
            <TitleScreen
              hasSave={!!slot.game}
              hasLegacy={slot.legacy !== null && !slot.game}
              showPlaytestEntry={showPlaytestEntry}
              onStart={requestNewLife}
              onContinue={session.resume}
              onWiki={() => setWikiOpen(true)}
              onHelp={() => setHelpOpen(true)}
              onStartPrototype={startPrototype}
            />
          )}
          {state.phase === 'origin' && <OriginScreen state={state} dispatch={dispatch} />}
          {state.phase === 'growth' && <GrowthScreen state={state} dispatch={dispatch} />}
          {state.phase === 'growth-result' && <GrowthResultScreen state={state} dispatch={dispatch} />}
          {state.phase === 'identity' && <IdentityScreen state={state} dispatch={dispatch} />}
          {state.phase === 'encounter' && <EncounterScreen key={endpoint} state={state} dispatch={dispatch} endpoint={endpoint} />}
          {state.phase === 'encounter-result' && (
            <EncounterResultScreen state={state} dispatch={dispatch} onExitPrototype={exitPrototype} />
          )}
          {state.phase === 'adult-event' && <AdultEventScreen state={state} dispatch={dispatch} />}
          {state.phase === 'adult-result' && <AdultResultScreen state={state} dispatch={dispatch} />}
          {state.phase === 'ending' && <EndingScreen state={state} onRestart={requestNewLife} />}
        </div>
      </StoryBoundary>

      {wikiOpen && <GameWiki onClose={() => setWikiOpen(false)} />}
      {helpOpen && <HelpPanel session={session} onClose={() => setHelpOpen(false)} />}

      {resetAction && (
        <DialogShell className="confirm-dialog" labelledBy="reset-confirm-title" onClose={() => setResetAction(null)}>
          <p className="eyebrow">确认操作</p>
          <h2 id="reset-confirm-title">重开一段新的人生？</h2>
          <p>{resetAction === 'replace'
            ? '重新登记出生会替换当前进度。请先保存想留住的记录。'
            : '当前进度与本局备份会被清空，回到标题重新登记出身。'}</p>
          {session.exportRaw && state.mode === 'story' && <DownloadSave raw={session.exportRaw} label="下载当前存档" />}
          <div className="confirm-dialog__actions">
            <button type="button" className="text-button" data-autofocus onClick={() => setResetAction(null)}>继续当前人生</button>
            <button type="button" className="primary-button" onClick={confirmReset}>确认重开</button>
          </div>
        </DialogShell>
      )}
    </div>
  );
}
