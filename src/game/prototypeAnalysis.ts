import { createGame, findZeroResource, reduceGame } from './game';
import type { GameAction, GameState, StartingIdentityId } from './types';

type PrototypeDecisionKind = 'play' | 'redraw';

interface PrototypeDecision {
  kind: PrototypeDecisionKind;
  id: string;
  action: GameAction;
  nextState: GameState;
}

export interface PrototypeOpeningOption {
  kind: 'play' | 'redraw';
  id: string;
  label: string;
  outcome: PrototypeOutcomeEnvelope;
}

export interface PrototypeOutcomeEnvelope {
  canWin: boolean;
  canLose: boolean;
  canFailResource: boolean;
  bestProgress: number;
  worstProgress: number;
  shortestWinRounds: number | null;
  winWithRedraw: boolean;
  winWithoutRedraw: boolean;
}

export interface PrototypeDecisionReport {
  identityId: StartingIdentityId;
  openingOptions: PrototypeOpeningOption[];
  statesExplored: number;
  outcome: PrototypeOutcomeEnvelope;
}

function legalDecisions(state: GameState): PrototypeDecision[] {
  if (!state.encounter) return [];
  const candidates: Array<Omit<PrototypeDecision, 'nextState'>> = state.encounter.hand.map((cardId) => ({
    kind: 'play',
    id: cardId,
    action: { type: 'PLAY_CARD', cardId },
  }));
  candidates.push({ kind: 'redraw', id: 'redraw', action: { type: 'REDRAW_HAND' } });
  return candidates
    .map((candidate) => ({ ...candidate, nextState: reduceGame(state, candidate.action) }))
    .filter((decision) => decision.nextState !== state);
}

function analysisStateKey(state: GameState): string {
  const encounter = state.encounter;
  return JSON.stringify({
    phase: state.phase,
    rng: state.rng,
    identityId: state.startingIdentity,
    resources: [state.resources.heart, state.resources.money, state.resources.bonds, state.resources.energy],
    encounter: encounter ? {
      round: encounter.round,
      progress: encounter.progress,
      drawPile: encounter.drawPile,
      hand: encounter.hand,
      discardPile: encounter.discardPile,
      intentId: encounter.currentIntent.id,
      redrawUsed: encounter.redrawUsed,
      resolved: encounter.resolved,
      resolution: encounter.resolution,
    } : null,
  });
}

function terminalOutcome(state: GameState): PrototypeOutcomeEnvelope {
  const encounter = state.encounter!;
  const won = encounter.resolution === 'cleared';
  return {
    canWin: won,
    canLose: !won,
    canFailResource: findZeroResource(state.resources) !== null,
    bestProgress: encounter.progress,
    worstProgress: encounter.progress,
    shortestWinRounds: won ? encounter.records.length : null,
    winWithRedraw: won && encounter.redrawUsed,
    winWithoutRedraw: won && !encounter.redrawUsed,
  };
}

function mergeOutcomes(outcomes: PrototypeOutcomeEnvelope[]): PrototypeOutcomeEnvelope {
  const winningRounds = outcomes
    .map((outcome) => outcome.shortestWinRounds)
    .filter((rounds): rounds is number => rounds !== null);
  return {
    canWin: outcomes.some((outcome) => outcome.canWin),
    canLose: outcomes.some((outcome) => outcome.canLose),
    canFailResource: outcomes.some((outcome) => outcome.canFailResource),
    bestProgress: Math.max(...outcomes.map((outcome) => outcome.bestProgress)),
    worstProgress: Math.min(...outcomes.map((outcome) => outcome.worstProgress)),
    shortestWinRounds: winningRounds.length > 0 ? Math.min(...winningRounds) : null,
    winWithRedraw: outcomes.some((outcome) => outcome.winWithRedraw),
    winWithoutRedraw: outcomes.some((outcome) => outcome.winWithoutRedraw),
  };
}

function createOutcomeExplorer() {
  const cache = new Map<string, PrototypeOutcomeEnvelope>();
  function explore(state: GameState): PrototypeOutcomeEnvelope {
    if (state.phase === 'encounter-result') return terminalOutcome(state);
    const key = analysisStateKey(state);
    const cached = cache.get(key);
    if (cached) return cached;
    const decisions = legalDecisions(state);
    const result = decisions.length > 0
      ? mergeOutcomes(decisions.map((decision) => explore(decision.nextState)))
      : terminalOutcome(state);
    cache.set(key, result);
    return result;
  }
  return { explore, getStatesExplored: () => cache.size };
}

export function analyzePrototypeIdentity(identityId: StartingIdentityId): PrototypeDecisionReport {
  const initial = reduceGame(createGame(), { type: 'START_PROTOTYPE', identityId });
  const explorer = createOutcomeExplorer();
  const openingDecisions = legalDecisions(initial);
  const openingOptions: PrototypeOpeningOption[] = openingDecisions.map((decision) => {
    const card = initial.cards.find((item) => item.id === decision.id);
    return {
      kind: decision.kind,
      id: decision.id,
      label: decision.kind === 'redraw' ? '换一手' : card?.title ?? decision.id,
      outcome: explorer.explore(decision.nextState),
    };
  });
  return {
    identityId,
    openingOptions,
    statesExplored: explorer.getStatesExplored(),
    outcome: mergeOutcomes(openingOptions.map((option) => option.outcome)),
  };
}
