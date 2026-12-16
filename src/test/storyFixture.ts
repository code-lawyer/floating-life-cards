import { createGame, getGrowthNode, reduceGame } from '../game/game';
import type { FamilyTier, GameState } from '../game/types';

export function buildChildhoodToIdentity(
  seed = 1,
  tier: FamilyTier = 'moderate',
  growthChoices: Record<number, string> = {},
): GameState {
  let state = reduceGame(createGame(seed), { type: 'BEGIN', tier });
  state = reduceGame(state, { type: 'ACCEPT_ORIGIN' });
  while (state.phase === 'growth' || state.phase === 'growth-result') {
    if (state.phase === 'growth') {
      const node = getGrowthNode(state)!;
      const requested = growthChoices[node.index];
      const choice = requested ? node.choices.find((item) => item.id === requested) : node.choices[0];
      state = reduceGame(state, { type: 'CHOOSE_GROWTH', choiceId: choice!.id });
    } else {
      state = reduceGame(state, { type: 'CONTINUE_GROWTH' });
    }
  }
  return state;
}

export function buildToFirstEncounter(
  seed = 1,
  tier: FamilyTier = 'moderate',
  growthChoices: Record<number, string> = {},
): GameState {
  const identityState = buildChildhoodToIdentity(seed, tier, growthChoices);
  return reduceGame(identityState, { type: 'START_ADULT_JOURNEY' });
}
