import { Component } from 'react';
import type { ReactNode } from 'react';
import type { GameState } from '../game/types';
import type { useGameSession } from '../useGameSession';

type Session = ReturnType<typeof useGameSession>;

export function position(game: GameState) {
  if (game.phase === 'origin') return '登记出生';
  if (game.phase === 'ending') return '人生档案';
  return game.encounter && game.phase === 'encounter'
    ? `第 ${game.encounter.chapterIndex + 1} 章 · 第 ${game.encounter.round} 轮`
    : `${game.age} 岁 · ${game.journal.length} 条记录`;
}

export function DownloadSave({ raw, label }: { raw: string; label: string }) {
  function download() {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
    link.download = `浮生牌局-本地存档-${Date.now()}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return <button type="button" className="text-button" onClick={download}>{label}</button>;
}

export function SaveNotice({ session }: { session: Session }) {
  const { state, slot, failed, unsaved, conflict, resume, retry, restore } = session;
  if (state.mode !== 'story') return null;
  if (conflict) {
    return (
      <div role="alert" className="save-notice">
        <p>另一个窗口已更改这段人生。本页已暂停，载入最新进度后可继续。{unsaved && '本页有未保存的进度，请先下载。'}</p>
        {state.phase !== 'title' && <DownloadSave raw={JSON.stringify(state)} label="下载本页存档" />}
        <button type="button" className="text-button" onClick={resume}>载入最新进度</button>
      </div>
    );
  }
  if (failed) {
    return (
      <div role="alert" className="save-notice">
        <p>
          {failed.kind === 'clear' ? '清除失败，已保留原进度。' : '保存失败，请检查浏览器支持、存储权限和可用空间。'}
          {slot.game && ` 上次保存于${position(slot.game)}。`}
          {unsaved && '新进度仅在本页，关闭后会丢失。'}
        </p>
        {unsaved && <DownloadSave raw={JSON.stringify(state)} label="下载本页存档" />}
        {unsaved && failed.kind !== 'play' && <button type="button" className="text-button" onClick={session.saveCurrent}>保存本页进度</button>}
        <button type="button" className="text-button" onClick={retry}>
          {failed.kind === 'clear' ? '重试清除' : failed.kind === 'restore' ? '重试恢复并替换' : '重试保存'}
        </button>
      </div>
    );
  }
  if (state.phase !== 'title') return null;
  if (slot.unavailable) return <p role="alert" className="save-notice">暂时无法读取本地存档，请检查存储权限。现在游玩可能无法保存。</p>;
  if (!slot.game && (slot.raw !== null || slot.backup)) {
    return (
      <div role="alert" className="save-notice">
        <p>当前存档无法读取。{slot.backup ? `可恢复至${position(slot.backup)}。` : '可下载原始记录后重新登记出生。'}</p>
        {slot.raw !== null && <DownloadSave raw={slot.raw} label="下载原始存档" />}
        {slot.backup && <button className="text-button" type="button" onClick={restore}>恢复上一份进度</button>}
      </div>
    );
  }
  return null;
}

export class StoryBoundary extends Component<{ children: ReactNode; session: Session }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }

  render() {
    if (!this.state.failed) return this.props.children;
    const { slot, returnToTitle, restore } = this.props.session;
    return (
      <main className="save-recovery">
        <h1>这一页暂时打不开</h1>
        <p>存档仍保留在本机。可以先下载记录，再尝试恢复或返回标题。</p>
        <div className="action-row">
          {slot.raw !== null && <DownloadSave raw={slot.raw} label="下载原始存档" />}
          {slot.backup && (
            <button type="button" className="secondary-button" onClick={restore}>恢复上一份进度</button>
          )}
          <button type="button" className="primary-button" onClick={returnToTitle}>返回标题</button>
        </div>
      </main>
    );
  }
}
