import {
  canChooseAdultChoice,
  createGame,
  getAdultChoices,
  getAdultEvent,
  getGrowthNode,
  previewCardPlay,
  reduceGame,
} from './game';
import { getLifeThreads } from './story';
import type { FamilyTier, GameState } from './types';

export interface StorySimulationOptions {
  tier?: FamilyTier;
  strategy?: 'mixed' | 'careful' | 'impulsive';
  growthChoices?: Record<number, string>;
  adultChoices?: Record<string, string>;
  onState?: (state: GameState) => void;
}

export function simulateStory(seed: number, options: StorySimulationOptions = {}) {
  const strategy = options.strategy ?? 'mixed';
  let state = createGame(seed);
  let adultStartHeart = -1;
  const snapshot = () => options.onState?.(state);
  snapshot();

  for (let step = 0; step < 220 && state.phase !== 'ending'; step += 1) {
    switch (state.phase) {
      case 'title':
        state = reduceGame(state, { type: 'BEGIN', tier: options.tier });
        break;
      case 'origin':
        state = reduceGame(state, { type: 'ACCEPT_ORIGIN' });
        break;
      case 'growth': {
        const node = getGrowthNode(state)!;
        const requested = options.growthChoices?.[node.index];
        const choice = requested
          ? node.choices.find((item) => item.id === requested)
          : node.choices[(seed + node.index) % node.choices.length];
        if (!choice) throw new Error(`seed ${seed}: 不存在童年选择 ${requested}`);
        state = reduceGame(state, { type: 'CHOOSE_GROWTH', choiceId: choice.id });
        break;
      }
      case 'growth-result':
        state = reduceGame(state, { type: 'CONTINUE_GROWTH' });
        break;
      case 'identity':
        state = reduceGame(state, { type: 'START_ADULT_JOURNEY' });
        adultStartHeart = state.resources.heart;
        break;
      case 'encounter': {
        const cards = state.encounter!.hand.map((id) => state.cards.find((card) => card.id === id)!);
        let chosen = cards[(seed + state.encounter!.round) % cards.length]!;
        if (strategy === 'careful') {
          chosen = [...cards].sort((a, b) => {
            const pa = previewCardPlay(state, a)!;
            const pb = previewCardPlay(state, b)!;
            const scoreA = pa.progressGain * 3 - pa.willFailResources.length * 20
              + (pa.netChanges.heart ?? 0) * 3 + (pa.netChanges.energy ?? 0) * 2;
            const scoreB = pb.progressGain * 3 - pb.willFailResources.length * 20
              + (pb.netChanges.heart ?? 0) * 3 + (pb.netChanges.energy ?? 0) * 2;
            return scoreB - scoreA;
          })[0]!;
        } else if (strategy === 'mixed' && seed % 2 === 0) {
          chosen = [...cards].sort((a, b) => previewCardPlay(state, b)!.playerScore - previewCardPlay(state, a)!.playerScore)[0]!;
        }
        state = reduceGame(state, { type: 'PLAY_CARD', cardId: chosen.id });
        break;
      }
      case 'encounter-result':
        state = reduceGame(state, { type: 'CONTINUE_ADVENTURE' });
        break;
      case 'adult-event': {
        const event = getAdultEvent(state)!;
        const choices = getAdultChoices(state).filter((choice) => canChooseAdultChoice(state, choice));
        const requested = options.adultChoices?.[event.id];
        const choice = requested
          ? choices.find((item) => item.id === requested)
          : strategy === 'careful'
            ? [...choices].sort((a, b) => {
                const val = (c: typeof a) => (
                  (c.changes.heart ?? 0) + (c.changes.money ?? 0) + (c.changes.bonds ?? 0) + (c.changes.energy ?? 0)
                  - (Object.entries(c.changes).some(([k, v]) => v < 0 && state.resources[k as keyof typeof state.resources] + v <= 0) ? 20 : 0)
                );
                return val(b) - val(a);
              })[0]
            : choices[(seed + state.adultEventsResolved.length) % choices.length];
        if (!choice) throw new Error(`seed ${seed}: 成年事件 ${event.id} 没有可承担的选择`);
        state = reduceGame(state, { type: 'CHOOSE_ADULT_EVENT', choiceId: choice.id });
        break;
      }
      case 'adult-result':
        state = reduceGame(state, { type: 'CONTINUE_ADULT_EVENT' });
        break;
    }
    snapshot();
  }
  if (state.phase !== 'ending') throw new Error(`seed ${seed}: 人生未在220步内结束`);

  const echoCount = getLifeThreads(state).filter((thread) => thread.choice !== null).length;
  return {
    state,
    adultStartHeart,
    endedFirstRound: state.chapterOutcomes.length === 1 && state.encounter?.records.length === 1,
    completedAllChapters: state.chapterOutcomes.length === 5 && state.failedResource === null,
    echoCount,
  };
}
