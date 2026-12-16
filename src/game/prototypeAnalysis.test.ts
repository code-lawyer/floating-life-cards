import { describe, expect, it } from 'vitest';
import { STARTING_IDENTITIES } from './identities';
import { analyzePrototypeIdentity } from './prototypeAnalysis';

describe('v3.0 成年原型决策空间分析', () => {
  it('三个身份的固定开局均存在可胜路线，且换手非强制唯一解法', () => {
    for (const identity of STARTING_IDENTITIES) {
      const report = analyzePrototypeIdentity(identity.id);
      expect(report.openingOptions.length).toBeGreaterThanOrEqual(3);
      expect(report.outcome.canWin).toBe(true);
      expect(report.outcome.winWithoutRedraw).toBe(true);
    }
  });
});
