/** 童年节点总数（4 个共通关键节点 + 6 个日常/出身片段）。 */
export const GROWTH_NODE_COUNT = 10;

/** 成年世界牌局总章数。 */
export const CHAPTER_COUNT = 5;

export const ADULT_EVENTS_PER_CHAPTER = 2;

export const MAX_RESOURCE = 9;
export const HAND_SIZE = 3;

/** 资源不足时仍可继续生活；事实记录与回顾使用同一个选择标识和文案。 */
export const CONSTRAINT_FALLBACK = { id: 'constraint-fallback', verb: '先让现实替你决定' } as const;
