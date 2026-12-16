import { useRef, useState } from 'react';
import pkg from '../../package.json';
import { readStoryFile } from '../game/persistence';
import type { GameState } from '../game/types';
import type { useGameSession } from '../useGameSession';
import { DialogShell } from './DialogShell';
import { DownloadSave, position } from './SaveNotice';

declare const FLC_THIRD_PARTY_NOTICES: string;
const displayVersion = import.meta.env.VITE_FLC_PREVIEW_VERSION || pkg.version;
const issueUrl = 'https://github.com/code-lawyer/floating-life-cards/issues/new';

export function HelpPanel({ session, onClose }: {
  session: ReturnType<typeof useGameSession>;
  onClose: () => void;
}) {
  const { state, slot, exportRaw, importStory } = session;
  const [candidate, setCandidate] = useState<GameState | null>(null);
  const [error, setError] = useState('');
  const [copyStatus, setCopyStatus] = useState('');
  const [includeSeed, setIncludeSeed] = useState(false);
  const [legacyStatus, setLegacyStatus] = useState('');
  const request = useRef(0);
  const template = useRef<HTMLTextAreaElement>(null);
  const reportGame = state.phase === 'title' ? slot.game : state;
  const report = [
    '《浮生牌局》' + displayVersion,
    '所在页面  ' + (state.phase === 'title' ? '标题' : position(state) + ' · ' + state.phase),
    ...(reportGame && includeSeed ? ['开局种子  ' + reportGame.seed] : []),
    '设备、系统和浏览器  ',
    '我依次做了  ',
    '我以为会发生  ',
    '实际发生了  ',
    '重开或刷新后是否重现  ',
  ].join('\n');

  async function selectFile(file?: File) {
    const id = ++request.current;
    setError('');
    setCandidate(null);
    if (!file) return;
    const game = await readStoryFile(file);
    if (id !== request.current) return;
    if (!game) setError('无法导入。请选择不超过 1 MB 的完整 v9 故事存档。原进度未改动。');
    else setCandidate(game);
  }

  async function copyReport() {
    try {
      await navigator.clipboard.writeText(report);
      setCopyStatus('已复制，请补充具体步骤后再提交。');
    } catch {
      template.current?.select();
      setCopyStatus('请手动复制上方文字。');
    }
  }

  function forgetOldEndpoint() {
    try {
      localStorage.removeItem('floating-life-cards.judge-endpoint');
      setLegacyStatus('旧版地址已清除。');
    } catch {
      setLegacyStatus('无法访问本地存储，本版不会使用旧地址。');
    }
  }

  return (
    <DialogShell className="settings-panel help-panel" labelledBy="help-title" onClose={onClose}>
      <header className="settings-header">
        <div><p className="eyebrow">浮生牌局 · v{displayVersion}</p><h2 id="help-title">帮助与反馈</h2></div>
        <button type="button" data-autofocus onClick={onClose} aria-label="关闭帮助">关闭</button>
      </header>
      <section>
        <h3>备份与恢复</h3>
        <p>进度保存在当前设备和浏览器中。更换设备、清理数据或退回旧版前，请先导出并保管好文件。只导入自己的存档。</p>
        <div className="action-row">
          {exportRaw !== null && <DownloadSave raw={exportRaw} label="导出当前存档" />}
          {slot.legacy !== null && <DownloadSave raw={slot.legacy} label="导出旧版 v7 存档" />}
        </div>
        {slot.legacy !== null && <p>旧版 v7 仍在本机，需用原版本继续。这里仅接受 v9 故事存档。</p>}
        {state.mode === 'story' && !session.conflict && <>
          <label>选择本地存档
            <input type="file" accept=".json,application/json" onChange={(event) => void selectFile(event.target.files?.[0])} />
          </label>
          {error && <p role="alert">{error}</p>}
          {candidate && <div className="narration-status">
            <p>将载入{position(candidate)}的存档，替换当前进度。请先导出想保留的记录。</p>
            <button type="button" className="primary-button" onClick={() => { importStory(candidate); onClose(); }}>确认导入并替换进度</button>
          </div>}
        </>}
      </section>
      <section>
        <h3>遇到问题</h3>
        <p>复制下面的模板，补充复现步骤。GitHub 反馈公开可见，请勿粘贴存档、姓名、联系方式、端点或密钥。游戏不会自动发送反馈。</p>
        {reportGame && <label>
          <input type="checkbox" checked={includeSeed} onChange={(event) => { setIncludeSeed(event.target.checked); setCopyStatus(''); }} />
          附上开局种子（可选，帮忙重现开局，可能反映开局时间）
        </label>}
        <textarea ref={template} aria-label="反馈模板" rows={includeSeed ? 8 : 7} readOnly value={report} />
        <div className="action-row">
          <button type="button" className="text-button" onClick={() => void copyReport()}>复制反馈模板</button>
          <a href={issueUrl} target="_blank" rel="noopener noreferrer">前往 GitHub 提交反馈 ↗</a>
        </div>
        <p role="status">{copyStatus}</p>
        <p>无法跳转时，请在浏览器打开 {issueUrl}</p>
      </section>
      <details>
        <summary>已知限制与隐私</summary>
        <p>网页首次打开和刷新可能需要网络。浏览器无痕模式、空间不足或系统清理都可能导致进度丢失。出现保存失败时，请先导出，再重试。请避免同时在多个窗口玩同一局。</p>
        <p>本机计算胜负，不上传进度。只有测试或本次启用自定义叙事才会向指定中转发送样例或牌局片段。进入设置即可停用，刷新或重启也会恢复离线。</p>
        <p>本版不读取旧版保存的端点地址。局内重开会清空本版故事与备份，旧版进度和已下载的文件仍然保留。</p>
        <button type="button" className="text-button" onClick={forgetOldEndpoint}>清除旧版叙事地址</button>
        <p role="status">{legacyStatus}</p>
      </details>
      <details>
        <summary>第三方软件声明</summary>
        <pre>{FLC_THIRD_PARTY_NOTICES}</pre>
      </details>
    </DialogShell>
  );
}
