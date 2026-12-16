import { describe, expect, it } from 'vitest';
import { validateContent } from './contentValidation';

describe('v3.0 内容自洽性校验', () => {
  it('全部内容、视觉映射、负面状态消除时序与终局事件均 0 错误 0 警告', () => {
    const result = validateContent();
    expect(result.errors).toEqual([]);
    expect(result.warnings).toEqual([]);
    expect(result.valid).toBe(true);
  });
});
