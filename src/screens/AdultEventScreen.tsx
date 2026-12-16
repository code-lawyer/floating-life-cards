import { LifeMarkTag } from '../components/LifeMarkTag';
import { MemoryEchoPanel } from '../components/MemoryEchoPanel';
import { SceneArt } from '../components/SceneArt';
import { effectiveChanges, getAdultChoiceBlockReason, getAdultChoices, getAdultEvent, previewMarks } from '../game/game';
import { RESOURCE_KEYS, RESOURCE_META, resourceDeltaLabel, resourceDeltaTone } from '../game/presentation';
import { getAdultEventSceneVisual } from '../game/visuals';
import type { Dispatch } from 'react';
import type { GameAction, GameState, ResourceKey } from '../game/types';

export function AdultEventScreen({ state, dispatch }: { state: GameState; dispatch: Dispatch<GameAction> }) {
  const event = getAdultEvent(state)!;
  const visual = getAdultEventSceneVisual(event.artId, event.age, event.title);
  const choices = getAdultChoices(state);

  return (
    <main className="stage-screen adult-event-screen">
      <SceneArt visual={visual} />
      <section className="stage-column">
        <p className="eyebrow">{event.age} 岁 · {event.isEcho ? '往日回响' : event.category}</p>
        <h1 className="display-title">{event.title}</h1>
        <p className="story-text">{event.text}</p>
        <p className="story-question">{event.question}</p>
        <MemoryEchoPanel state={state} echo={event.echo} />

        {state.marks.length > 0 && (
          <div className="marks-row" role="group" aria-label="当前人生状态">
            {state.marks.map((mark) => <LifeMarkTag mark={mark} key={mark.id} />)}
          </div>
        )}

        <div className="choice-list" role="group" aria-label="选择你的回应">
          {choices.map((choice) => {
            const blockReason = getAdultChoiceBlockReason(state, choice);
            const { gainedMark, removedMark } = previewMarks(state, choice);
            const changes = blockReason ? choice.changes : effectiveChanges(state.resources, choice.changes);
            const deltas = Object.entries(changes) as Array<[ResourceKey, number]>;
            const zeroRisks = RESOURCE_KEYS.filter((key) => {
              const delta = choice.changes[key] ?? 0;
              return delta < 0 && state.resources[key] + delta <= 0;
            });
            return (
              <button
                type="button"
                key={choice.id}
                className={`choice adult-choice ${choice.flagRequirement ? 'adult-choice--echo' : ''}`}
                disabled={Boolean(blockReason)}
                onClick={() => dispatch({ type: 'CHOOSE_ADULT_EVENT', choiceId: choice.id })}
              >
                <span className="choice__copy">
                  <b>{choice.verb}</b>
                  <small>{choice.detail}</small>
                  {choice.mark?.tone === 'bad' && <small>{choice.mark.description}</small>}
                </span>
                <span className="choice__tags">
                  {deltas.map(([key, value]) => (
                    <span key={key} className={`delta-pill delta--${resourceDeltaTone(key, value)}`}>
                      {resourceDeltaLabel(key, value)}
                    </span>
                  ))}
                  {choice.mark && <span className="mark-gain">
                    {gainedMark ? `得「${gainedMark.title}」` : `已有「${choice.mark.title}」，不叠加`}
                  </span>}
                  {removedMark && (
                    <span className="delta-pill delta--positive">卸下「{removedMark.title}」</span>
                  )}
                  {!blockReason && zeroRisks.map((key) => (
                    <span key={`risk-${key}`} className="fail-warning">将致{RESOURCE_META[key].label}归零</span>
                  ))}
                  {blockReason && <span className="requirement">未解锁 · {blockReason}</span>}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
}
