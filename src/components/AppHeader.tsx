import { useCallback, useEffect, useRef, useState } from 'react';
import { DialogShell } from './DialogShell';
import { ResourceStrip } from './ResourceStrip';
import { requestJudgeNarration, validJudgeEndpoint } from '../game/judge';
import type { GameState } from '../game/types';

export function AppHeader({ state, onReset, onWiki, onHelp, endpoint, setEndpoint }: {
  state: GameState;
  onReset: () => void;
  onWiki: () => void;
  onHelp: () => void;
  endpoint: string;
  setEndpoint: (value: string) => void;
}) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [developerOpen, setDeveloperOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const valid = validJudgeEndpoint(draft);
  const [testState, setTestState] = useState<'idle' | 'testing' | 'success' | 'failure'>('idle');
  const testRequest = useRef<AbortController | null>(null);
  const cancelTest = useCallback(() => {
    testRequest.current?.abort();
    testRequest.current = null;
    setTestState('idle');
  }, []);
  useEffect(() => () => testRequest.current?.abort(), []);
  const closeSettings = useCallback(() => {
    cancelTest();
    setDraft('');
    setSettingsOpen(false);
    setDeveloperOpen(false);
  }, [cancelTest]);

  function openSettings() {
    setDraft(endpoint);
    setSettingsOpen(true);
  }

  function enableJudge(address: string) {
    setEndpoint(address);
    closeSettings();
  }

  async function testJudge() {
    if (!valid) return;
    testRequest.current?.abort();
    const controller = new AbortController();
    testRequest.current = controller;
    setTestState('testing');
    const text = await requestJudgeNarration(draft, {
      chapter: '连接测试', situation: '玩家第一次接通叙事裁判。',
      card: { title: '餐桌上的灯', memory: '那盏准时亮起的灯教会你把日子攒稳。', approach: '共情' },
      intent: { title: '未知的明天', text: '世界没有提前给出答案。', approach: '行动' },
    }, controller.signal);
    if (controller.signal.aborted || testRequest.current !== controller) return;
    testRequest.current = null;
    setTestState(text ? 'success' : 'failure');
  }

  const serialLabel = state.origin
    ? `${state.origin.tierLabel}`
    : state.mode === 'prototype'
      ? '试玩原型'
      : '未登记';

  return (
    <>
      <header className="app-header">
        <div className="wordmark">浮生牌局 <span>{serialLabel}</span></div>
        <ResourceStrip state={state} />
        <div className="header-actions">
          <button type="button" onClick={onWiki}>规则百科</button>
          <button type="button" onClick={onHelp}>帮助与反馈</button>
          <button type="button" aria-expanded={settingsOpen} onClick={openSettings}>设置</button>
          <button type="button" onClick={onReset}>重开</button>
        </div>
        <button type="button" className="mobile-menu-button" aria-expanded={mobileMenuOpen} aria-controls="mobile-game-menu" onClick={() => setMobileMenuOpen(true)}>菜单</button>
      </header>

      {mobileMenuOpen && (
        <DialogShell className="mobile-menu" labelledBy="mobile-menu-title" onClose={() => setMobileMenuOpen(false)}>
          <header>
            <div><p className="eyebrow">菜单</p><h2 id="mobile-menu-title">浮生牌局</h2></div>
            <button type="button" className="mobile-menu__close" data-autofocus onClick={() => setMobileMenuOpen(false)} aria-label="关闭菜单">关闭</button>
          </header>
          <div className="mobile-menu__actions" id="mobile-game-menu">
            <button type="button" onClick={() => { setMobileMenuOpen(false); onWiki(); }}><b>规则百科</b><span>牌力克制、被动效果、四项资源与图鉴</span></button>
            <button type="button" onClick={() => { setMobileMenuOpen(false); onHelp(); }}><b>帮助与反馈</b><span>备份与恢复、反馈问题和查看版本</span></button>
            <button type="button" onClick={() => { setMobileMenuOpen(false); openSettings(); }}><b>叙事设置</b><span>{endpoint ? '已启用自定义叙事' : '离线叙事'}</span></button>
            <button type="button" className="mobile-menu__danger" onClick={() => { setMobileMenuOpen(false); onReset(); }}><b>重开人生</b><span>清除当前进度重新开始</span></button>
          </div>
        </DialogShell>
      )}

      {settingsOpen && (
        <DialogShell className="settings-panel" labelledBy="settings-title" onClose={closeSettings}>
          <header className="settings-header"><div><p className="eyebrow">设置</p><h2 id="settings-title">叙事方式</h2></div><button type="button" data-autofocus onClick={closeSettings} aria-label="关闭设置">关闭</button></header>
          <section className="narration-status" aria-live="polite">
            <span>{endpoint ? '自定义叙事已启用' : '默认 · 离线叙事'}</span>
            <b>{endpoint ? '每次出牌会尝试请求自定义裁判' : '无需联网，也不会上传游戏内容'}</b>
            <p>内置文案已覆盖全部牌局。LLM 只是可选文字润色，不影响胜负。</p>
            {endpoint && <>
              <p>当前地址为 {endpoint}</p>
              <button type="button" className="text-button" onClick={() => enableJudge('')}>停用并清除地址</button>
            </>}
          </section>
          <details className="developer-settings" open={developerOpen} onToggle={(event) => setDeveloperOpen(event.currentTarget.open)}>
            <summary><span>开发者接入：</span><span>连接 LLM 叙事裁判</span></summary>
            <div className="developer-settings__body">
              <label>
                <span>中转端点 URL</span>
                <input type="url" aria-describedby="endpoint-example" autoComplete="off" spellCheck={false} value={draft} onChange={(event) => { cancelTest(); setDraft(event.target.value); }} />
              </label>
              <p id="endpoint-example">本机示例 <code>http://localhost:8787/judge</code></p>
              <p>请使用 HTTPS 或本机 HTTP 地址，不要填写密钥、账号、查询参数或片段。测试只发送固定样例，可能产生模型费用。</p>
              <p>启用后，每次出牌会发送章节、局面、记忆牌和世界牌给该端点。关闭设置会丢弃未启用的修改，刷新或重启游戏后恢复离线。</p>
              <div className="judge-test-row">
                <button type="button" className="text-button" disabled={!valid || testState === 'testing'} onClick={() => void testJudge()}>{testState === 'testing' ? '测试中…' : '测试端点'}</button>
                <span className={`judge-test judge-test--${testState}`} aria-live="polite">
                  {testState === 'success' ? '连接成功。' : testState === 'failure' ? '未收到有效文字。' : valid ? '尚未测试。' : draft ? '请检查地址。' : '未填写端点。'}
                </span>
              </div>
              <button type="button" className="primary-button" disabled={!valid || testState === 'testing' || draft.trim() === endpoint} onClick={() => enableJudge(draft.trim())}>本次启用自定义叙事</button>
            </div>
          </details>
          <button type="button" className="text-button settings-done" onClick={closeSettings}>关闭设置并放弃未启用的修改</button>
        </DialogShell>
      )}
    </>
  );
}
