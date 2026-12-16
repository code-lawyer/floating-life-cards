import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { MARKS } from '../game/content';
import { getAdultEvent, reduceGame } from '../game/game';
import { resultDeltaLabel } from '../game/presentation';
import { AdultEventScreen } from '../screens/AdultEventScreen';
import { EncounterResultScreen } from '../screens/EncounterResultScreen';
import { buildToFirstEncounter } from './storyFixture';

it('结算页保留触发结算的最后一手判词，主动止损不重复上一手', () => {
  let state = buildToFirstEncounter(3);
  for (let turn = 1; state.phase === 'encounter' && turn <= 12; turn++) {
    state = reduceGame(state, {
      type: 'PLAY_CARD', cardId: state.encounter!.hand[0]!, judgeText: '第 ' + turn + ' 手的独立判词。',
    });
  }
  expect(state.phase).toBe('encounter-result');
  const props = { dispatch: vi.fn(), onExitPrototype: vi.fn() };
  const { rerender } = render(<EncounterResultScreen state={state} {...props} />);
  expect(screen.getByText('最后一手').parentElement).toHaveTextContent(state.encounter!.records.at(-1)!.text);
  rerender(<EncounterResultScreen {...props} state={{
    ...state, encounter: { ...state.encounter!, resolution: 'reframed' },
  }} />);
  expect(screen.queryByText('最后一手')).toBeNull();
});

it('已有的互助名单不再预告为新状态，实际结算也只保留一份', () => {
  const state = {
    ...buildToFirstEncounter(3), phase: 'adult-event' as const, activeAdultEventId: 'echo-first-love',
    marks: [MARKS.mutualAid!],
  };
  render(<AdultEventScreen state={state} dispatch={vi.fn()} />);
  expect(screen.getByRole('group', { name: '当前人生状态' })).toHaveTextContent('互助名单');
  expect(screen.getByRole('group', { name: '选择你的回应' })).toContainElement(screen.getByText('已有「互助名单」，不叠加'));
  expect(screen.getByText('已有「互助名单」，不叠加')).toBeVisible();
  expect(screen.queryByText('得「互助名单」')).toBeNull();
  const result = reduceGame(state, { type: 'CHOOSE_ADULT_EVENT', choiceId: 'reconnect' });
  expect(result.phase).toBe('adult-result');
  expect(result.marks).toEqual(state.marks);
});

it('旧存档名义变化为零时不误报资源上限，回望问题与事件年龄一致', () => {
  expect(resultDeltaLabel('energy', 0, 6, false, 1)).toBe('精力 不变');
  const event = getAdultEvent({ ...buildToFirstEncounter(), activeAdultEventId: 'echo-final-reflection' })!;
  expect(event.age).toBe(41);
  expect(event.question).toContain('四十一岁');
  expect(event.choices.find((choice) => choice.id === 'keep-learning')?.verb).toContain('四十一岁');
});
