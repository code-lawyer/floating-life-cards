import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ApproachMark } from '../components/ApproachMark';
import { HandOption } from '../components/HandOption';
import { SceneArt } from '../components/SceneArt';
import {
  canReframeEncounter,
  getActivePassives,
  getChapter,
  getChaptersForState,
  getRedrawEnergyCost,
  getWorldPower,
  previewCardPlay,
} from '../game/game';
import { requestJudgeNarration } from '../game/judge';
import { MAX_RESOURCE } from '../game/constants';
import { APPROACH_CLASS } from '../game/presentation';
import { getChapterSceneVisual } from '../game/visuals';
import type { Dispatch } from 'react';
import type { GameAction, GameState, LifeCard } from '../game/types';

export function EncounterScreen({ state, dispatch, endpoint }: {
  state: GameState;
  dispatch: Dispatch<GameAction>;
  endpoint: string;
}) {
  const [pendingPlay, setPendingPlay] = useState<{ encounterKey: string; cardId: string } | null>(null);
  const [reframeConfirmKey, setReframeConfirmKey] = useState<string | null>(null);
  const pendingRequest = useRef<AbortController | null>(null);

  const chapter = getChapter(state)!;
  const totalChapters = getChaptersForState(state).length;
  const chapterVisual = getChapterSceneVisual(chapter.artChapterId, chapter.title);
  const encounter = state.encounter!;
  const worldCard = useRef<HTMLElement>(null);
  const previousRound = useRef(encounter.round);
  useLayoutEffect(() => {
    if (encounter.round === previousRound.current) return;
    previousRound.current = encounter.round;
    const card = worldCard.current?.getBoundingClientRect();
    const top = Math.max(0, document.querySelector('.app-header')?.getBoundingClientRect().bottom ?? 0);
    if (card && (card.top < top || card.bottom > window.innerHeight)) {
      window.scrollBy({ top: card.top - top - 10, behavior: 'instant' });
    }
  }, [encounter.round]);
  const encounterKey = `${state.seed}-${encounter.chapterIndex}-${encounter.round}-${encounter.records.length}-${encounter.redrawUsed}`;
  const pendingCard = pendingPlay?.encounterKey === encounterKey ? pendingPlay.cardId : null;
  const reframeConfirm = reframeConfirmKey === encounterKey;

  useEffect(() => () => {
    pendingRequest.current?.abort();
    pendingRequest.current = null;
  }, []);

  const handCards = encounter.hand
    .map((id) => state.cards.find((card) => card.id === id))
    .filter((card): card is LifeCard => Boolean(card));
  const worldPower = getWorldPower(state)!;
  const passives = getActivePassives(state);
  const redrawCost = getRedrawEnergyCost(state);
  const energyFull = state.resources.energy >= MAX_RESOURCE;
  const canRedraw = !encounter.redrawUsed && (redrawCost === 0 || state.resources.energy > redrawCost);
  const lastRecord = encounter.records.at(-1);

  async function play(card: LifeCard) {
    if (pendingCard) return;
    pendingRequest.current?.abort();
    const controller = new AbortController();
    pendingRequest.current = controller;
    setPendingPlay({ encounterKey, cardId: card.id });
    const text = await requestJudgeNarration(endpoint, {
      chapter: chapter.title,
      situation: chapter.premise,
      card: { title: card.title, memory: card.memory, approach: card.approach },
      intent: { title: encounter.currentIntent.title, text: encounter.currentIntent.text, approach: encounter.currentIntent.approach },
    }, controller.signal);
    if (controller.signal.aborted || pendingRequest.current !== controller) return;
    pendingRequest.current = null;
    setPendingPlay(null);
    dispatch({ type: 'PLAY_CARD', cardId: card.id, judgeText: text ?? undefined });
  }

  return (
    <main className="encounter-screen">
      <div className="encounter-shell">
        <header className="encounter-header">
          <SceneArt visual={chapterVisual} className="scene-art--encounter" />
          <div>
            <p className="eyebrow">
              <span>第 {encounter.chapterIndex + 1} / {totalChapters} 章 · {chapter.year} 岁</span>
              {' · '}<span>{chapter.location}</span>
            </p>
            <h1>{chapter.title}</h1>
            <p className="encounter-premise">{chapter.premise}</p>
          </div>
          <div className="progress-block">
            <div className="progress-block__head">
              <span>进度</span>
              <b>{Math.min(encounter.progress, chapter.target)} / {chapter.target}</b>
            </div>
            <div className="progress-track">
              <i style={{ transform: `scaleX(${Math.min(1, encounter.progress / chapter.target)})` }} />
            </div>
            <small>第 {encounter.round} / {chapter.rounds} 轮 · 达 {Math.ceil(chapter.target * 0.6)} 可妥协</small>
          </div>
        </header>

        <section className="table-top">
          <article ref={worldCard} aria-live="polite" className={`world-card world-card--${APPROACH_CLASS[encounter.currentIntent.approach]}`}>
            <div className="world-card__meta">
              <span className="world-card__tag">世界出牌</span>
              <ApproachMark approach={encounter.currentIntent.approach} />
              <strong className="world-card__power">牌力 {worldPower}</strong>
            </div>
            <h2>{encounter.currentIntent.title}</h2>
            <p>{encounter.currentIntent.text}</p>
          </article>

          <aside className="passives-board" aria-label="当前生效被动">
            <p className="eyebrow">当前生效被动</p>
            {passives.length === 0 ? (
              <p className="passives-board__empty">暂无额外修正</p>
            ) : (
              <ul>
                {passives.map((item) => (
                  <li key={`${item.source}-${item.title}-${item.description}`} className={`passive-item passive-item--${item.tone}`}>
                    <span>{item.source}</span>
                    <b>{item.title}</b>
                    <em>{item.description}</em>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </section>

        {lastRecord && (
          <p className="last-round-line" role="status">
            <span>上轮 {lastRecord.playerScore} : {lastRecord.worldScore}</span>
            {lastRecord.text}
          </p>
        )}

        <section className="hand-zone" aria-label="你的手牌">
          <div className="hand-zone__bar">
            <span className="eyebrow">选择一张记忆回应</span>
            <div className="hand-zone__actions">
              <button
                type="button"
                className="text-button"
                disabled={!canRedraw || Boolean(pendingCard)}
                onClick={() => dispatch({ type: 'REDRAW_HAND' })}
              >
                {encounter.redrawUsed
                  ? '本场已换手'
                  : redrawCost === 0
                    ? '换一手（免费）'
                    : state.resources.energy <= redrawCost
                      ? '精力不足换手'
                      : `换一手（精力 −${redrawCost}）`}
              </button>
              {canReframeEncounter(state) && !reframeConfirm && (
                <button
                  type="button"
                  className="text-button"
                  disabled={Boolean(pendingCard)}
                  onClick={() => setReframeConfirmKey(encounterKey)}
                >
                  体面止损（{energyFull ? '精力已达上限' : '精力 +1'}）
                </button>
              )}
            </div>
          </div>

          {reframeConfirm && (
            <div className="reframe-confirm" role="alert">
              <span>{energyFull ? '精力已达上限。' : '可恢复 1 点精力。'}主动退出本场牌局并按「体面止损」结案？</span>
              <div>
                <button type="button" className="text-button" onClick={() => setReframeConfirmKey(null)}>再想想</button>
                <button type="button" className="primary-button" onClick={() => dispatch({ type: 'REFRAME_ENCOUNTER' })}>确认止损</button>
              </div>
            </div>
          )}

          {/* A remaining card can move into a different slot. Retire all previous click targets on a new deal. */}
          <div className="hand-grid" key={encounterKey}>
            {handCards.map((card) => (
              <HandOption
                key={card.id}
                card={card}
                preview={previewCardPlay(state, card)!}
                disabled={Boolean(pendingCard)}
                onPlay={() => void play(card)}
              />
            ))}
          </div>
          {pendingCard && <p className="judge-wait" role="status">正在落笔…</p>}
        </section>
      </div>
    </main>
  );
}
