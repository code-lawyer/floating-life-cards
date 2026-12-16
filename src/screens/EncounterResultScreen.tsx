import { useState } from 'react';
import { SceneArt } from '../components/SceneArt';
import { chapterNarrative, findZeroResource, getChapter, getChapterRecovery, getChaptersForState } from '../game/game';
import { getStartingIdentity } from '../game/identities';
import { formatPrototypePlaytestRecord } from '../game/playtestRecord';
import { REQUIRED_RECORD_IDS } from '../game/playtestBatch';
import { RESOLUTION_LABEL, RESOURCE_META } from '../game/presentation';
import { getChapterResultSceneVisual } from '../game/visuals';
import type { Dispatch } from 'react';
import type { GameAction, GameState } from '../game/types';

export function EncounterResultScreen({ state, dispatch, onExitPrototype }: {
  state: GameState;
  dispatch: Dispatch<GameAction>;
  onExitPrototype: () => void;
}) {
  const [recordCopyStatus, setRecordCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const chapter = getChapter(state)!;
  const chapters = getChaptersForState(state);
  const chapterVisual = getChapterResultSceneVisual(chapter.artChapterId, chapter.title);
  const encounter = state.encounter!;
  const identity = getStartingIdentity(state.startingIdentity);
  const [recordId, setRecordId] = useState('');
  const playtestRecord = formatPrototypePlaytestRecord(state, recordId);
  const failed = state.failedResource ?? findZeroResource(state.resources);
  const resolution = encounter.resolution ?? 'exhausted';
  const recovery = getChapterRecovery(state);
  const hasPendingLife = state.adultSchedule.some(
    (slot) => slot.afterChapter === encounter.chapterIndex && !state.adultEventsResolved.includes(slot.eventId),
  );
  const finalChapter = encounter.chapterIndex >= chapters.length - 1;
  const resolutionLabel = failed ? RESOURCE_META[failed].failTitle : RESOLUTION_LABEL[resolution];

  const headline = failed
    ? `${RESOURCE_META[failed].label}归零，这一程被迫停下`
    : resolution === 'cleared'
      ? '这一次，世界让了一步'
      : resolution === 'compromised'
        ? '带着妥协，把日子接住了'
        : resolution === 'reframed'
          ? '主动体面止损，换了一条路'
          : '没能按原路走通，先退一步';

  const narrative = chapterNarrative(chapter, resolution, failed);
  const lastRound = resolution !== 'reframed' ? encounter.records.at(-1) : null;

  async function copyPlaytestRecord() {
    if (!playtestRecord || !navigator.clipboard) {
      setRecordCopyStatus('failed');
      return;
    }
    try {
      await navigator.clipboard.writeText(playtestRecord);
      setRecordCopyStatus('copied');
    } catch {
      setRecordCopyStatus('failed');
    }
  }

  return (
    <main className="stage-screen encounter-result">
      <SceneArt visual={chapterVisual} />
      <section className="stage-column">
        <p className="eyebrow">{chapter.year} 岁 · {resolutionLabel} · 进度 {encounter.progress} / {chapter.target}</p>
        <h1 className="display-title">{headline}</h1>
        <p className="lead">{narrative}</p>
        {lastRound && (
          <p className="last-round-line"><span>最后一手</span>{lastRound.text}</p>
        )}

        <div className="round-ledger">
          {encounter.records.map((record) => (
            <div key={record.id}>
              <span>第 {record.round} 轮</span>
              <b>{record.cardTitle}</b>
              <span>对 {record.intentTitle}</span>
              <strong>{record.playerScore} : {record.worldScore}</strong>
              <em>{record.outcome === 'win' ? `+${record.progressGain}` : record.outcome === 'draw' ? '平' : '负'}</em>
            </div>
          ))}
        </div>

        {state.mode === 'prototype' && identity ? (
          <div className="action-row">
            <button type="button" className="primary-button" onClick={() => dispatch({ type: 'RESTART_PROTOTYPE' })}>
              用{identity.title}再试一次
            </button>
            <label>主持人编号
              <select value={recordId} onChange={(event) => { setRecordId(event.target.value); setRecordCopyStatus('idle'); }}>
                <option value="">稍后填写</option>
                {REQUIRED_RECORD_IDS.map((id) => <option key={id}>{id}</option>)}
              </select>
            </label>
            <button type="button" className="text-button" onClick={() => void copyPlaytestRecord()}>
              {recordCopyStatus === 'copied' ? '已复制记录' : '复制试玩记录'}
            </button>
            {recordCopyStatus === 'failed' && <textarea readOnly aria-label="请手动复制试玩记录" value={playtestRecord ?? ''} />}
            <button type="button" className="text-button" onClick={onExitPrototype}>返回标题</button>
          </div>
        ) : (
          <>
            {!finalChapter && !failed && (
              <p className="recovery-note">
                本阶段生活抉择结束后将自动休整进入下一章（当前预计恢复：心气 +{recovery.heart}、精力 +{recovery.energy}）。
              </p>
            )}
            <div className="action-row">
              <button type="button" className="primary-button" onClick={() => dispatch({ type: 'CONTINUE_ADVENTURE' })}>
                {failed ? '翻到人生档案末页' : hasPendingLife ? '离开牌桌，进入生活事件' : '翻到人生档案末页'}
              </button>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
