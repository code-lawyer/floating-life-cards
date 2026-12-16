import { CardFace } from '../components/CardFace';
import { SceneArt } from '../components/SceneArt';
import { deriveStartingIdentity, getArchetype, getStartingIdentity } from '../game/identities';
import type { Dispatch } from 'react';
import type { GameAction, GameState } from '../game/types';

export function IdentityScreen({ state, dispatch }: { state: GameState; dispatch: Dispatch<GameAction> }) {
  const tier = state.origin?.tier ?? 'moderate';
  const identity = getStartingIdentity(state.startingIdentity)!;
  const archetype = getArchetype(state.archetypeId)!;
  const profile = deriveStartingIdentity({
    tier,
    schoolTrack: state.schoolTrack,
    traits: state.traits,
    storyFlags: state.storyFlags,
  });
  const archetypeCard = state.cards.find((card) => card.originAge === '格局') ?? state.cards.at(-1)!;

  return (
    <main className="stage-screen identity-screen">
      <SceneArt id="deck" />
      <section className="stage-column">
        <p className="eyebrow">18 岁 · {state.origin?.tierLabel ?? '小康家庭'} × {identity.title}</p>
        <h1 className="display-title">{archetype.title}</h1>
        <p className="lead">{archetype.transitionText}</p>

        <div className="passive-summary-list">
          {state.origin && (
            <div className="passive-card">
              <span>出身被动 · {state.origin.passiveTitle}</span>
              <p>{state.origin.passiveText}</p>
            </div>
          )}
          <div className="passive-card">
            <span>格局被动 · {archetype.passiveTitle}</span>
            <p>{archetype.passiveText}</p>
          </div>
        </div>

        <ul className="identity-reasons">
          {profile.reasons.map((reason) => <li key={reason}>{reason}</li>)}
        </ul>

        <div className="acquired-card">
          <p className="eyebrow">格局记忆牌（共 {state.cards.length} 张记入牌库）</p>
          <CardFace card={archetypeCard} compact />
        </div>

        <div className="action-row">
          <button type="button" className="primary-button" onClick={() => dispatch({ type: 'START_ADULT_JOURNEY' })}>
            进入成年牌局
          </button>
        </div>
      </section>
    </main>
  );
}
