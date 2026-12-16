import { MAX_RESOURCE } from './constants';
import type { Approach, EncounterResolution, FamilyTier, ResourceKey, SchoolTrack } from './types';

export const RESOURCE_KEYS: readonly ResourceKey[] = ['heart', 'money', 'bonds', 'energy'];

export const RESOURCE_META: Record<ResourceKey, { label: string; hint: string; failTitle: string }> = {
  heart: { label: '心气', hint: '心态与意志，归零即心气耗尽', failTitle: '心气耗尽' },
  money: { label: '余钱', hint: '生活与周转底气，归零即入不敷出', failTitle: '入不敷出' },
  bonds: { label: '人情', hint: '家人与社会支持，归零即孤立无援', failTitle: '孤立无援' },
  energy: { label: '精力', hint: '体力与从容余量，归零即精力透支', failTitle: '精力透支' },
};

export const APPROACH_CLASS: Record<Approach, string> = {
  洞察: 'insight',
  行动: 'action',
  共情: 'empathy',
};

export const APPROACH_BEATS: Record<Approach, Approach> = {
  行动: '洞察',
  洞察: '共情',
  共情: '行动',
};

export const APPROACH_NOTE: Record<Approach, string> = {
  洞察: '看清规则与缝隙 · 克制「共情」',
  行动: '先迈步打破僵局 · 克制「洞察」',
  共情: '稳住关系与退路 · 克制「行动」',
};

export const FAMILY_TIER_LABEL: Record<FamilyTier, string> = {
  affluent: '富贵之家',
  moderate: '小康家庭',
  humble: '贫困人家',
};

export const SCHOOL_TRACK_LABEL: Record<SchoolTrack, string> = {
  'key-high': '重点高中',
  'regular-high': '普通高中',
  vocational: '职校技校',
};

export const RESOLUTION_LABEL: Record<EncounterResolution, string> = {
  cleared: '越过局面',
  compromised: '带代价妥协',
  reframed: '体面止损',
  exhausted: '未能越过',
};

export function resourceDeltaTone(_key: ResourceKey, value: number): 'positive' | 'negative' {
  return value >= 0 ? 'positive' : 'negative';
}

export function resourceDeltaLabel(key: ResourceKey, value: number, current?: number): string {
  if (value === 0) return `${RESOURCE_META[key].label} ${current === 1 ? '保底 1' : '已达上限'}`;
  const sign = value > 0 ? '+' : '−';
  return `${RESOURCE_META[key].label} ${sign}${Math.abs(value)}`;
}

// A v3.0.0 snapshot at a boundary cannot tell us its exact pre-choice balance.
export function resultDeltaLabel(key: ResourceKey, delta: number, current: number, applied: boolean, floor: 0 | 1): string {
  if (!applied) {
    if (delta === 0) return RESOURCE_META[key].label + ' 不变';
    if (delta > 0 && current === MAX_RESOURCE) return resourceDeltaLabel(key, 0, current);
    if (delta < 0 && current === floor) return floor ? resourceDeltaLabel(key, 0, current) : RESOURCE_META[key].label + ' 归零';
  }
  return resourceDeltaLabel(key, delta, current);
}
