import { describe, expectTypeOf, it } from 'vitest';
import type { GameState, LifeCard, PassiveEffect, Resources } from './types';

describe('v3.0 核心类型契约', () => {
  it('四项正向资源与精简卡牌结构类型一致', () => {
    expectTypeOf<keyof Resources>().toEqualTypeOf<'heart' | 'money' | 'bonds' | 'energy'>();
    expectTypeOf<LifeCard['power']>().toEqualTypeOf<number>();
    expectTypeOf<PassiveEffect['kind']>().toEqualTypeOf<'first-round' | 'approach' | 'world' | 'low-resource' | 'recovery' | 'free-redraw' | 'narrative'>();
    expectTypeOf<GameState['version']>().toEqualTypeOf<9>();
  });
});
