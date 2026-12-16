import { describe, expect, it } from 'vitest';
import { HAND_SIZE } from './constants';
import { createGame, reduceGame } from './game';
import { STARTING_IDENTITIES } from './identities';

describe('v3.0 成年单章原型模式', () => {
  it('三个身份均可以固定种子进入原型牌局并正常打出 3 张手牌直至结案', () => {
    for (const identity of STARTING_IDENTITIES) {
      let state = reduceGame(createGame(), { type: 'START_PROTOTYPE', identityId: identity.id });
      expect(state.mode).toBe('prototype');
      expect(state.phase).toBe('encounter');
      expect(state.encounter!.hand).toHaveLength(HAND_SIZE);
      while (state.phase === 'encounter') {
        state = reduceGame(state, { type: 'PLAY_CARD', cardId: state.encounter!.hand[0]! });
      }
      expect(state.phase).toBe('encounter-result');
      const restarted = reduceGame(state, { type: 'RESTART_PROTOTYPE' });
      expect(restarted.phase).toBe('encounter');
      expect(restarted.encounter!.round).toBe(1);
    }
  });
});
