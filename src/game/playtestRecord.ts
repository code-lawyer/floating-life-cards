import packageInfo from '../../package.json';
import { getArchetype, getStartingIdentity } from './identities';
import { REQUIRED_RECORD_IDS } from './playtestBatch';
import { RESOLUTION_LABEL } from './presentation';
import { getPrototypeChapter } from './prototype';
import type { GameState } from './types';

const OUTCOME_LABEL = {
  win: '推进',
  draw: '僵持',
  loss: '受挫',
} as const;

export function formatPrototypePlaytestRecord(state: GameState, recordId = ''): string | null {
  if (state.mode !== 'prototype' || state.phase !== 'encounter-result' || !state.encounter?.resolved) return null;
  const identity = getStartingIdentity(state.startingIdentity);
  if (!identity) return null;
  const chapter = getPrototypeChapter(identity.id);
  const rounds = state.encounter.records.map((record) => (
    `| ${record.round} | ${record.intentTitle} | ${record.cardTitle} | ${record.playerScore} : ${record.worldScore} | ${OUTCOME_LABEL[record.outcome]} |`
  ));

  return `# 《浮生牌局》成年困局试玩客观记录

> 由本机结案状态生成，不联网，不包含试玩者姓名、联系方式或访谈回答。

- 构建版本：${packageInfo.version}
- 匿名记录编号（主持人填写）：${REQUIRED_RECORD_IDS.includes(recordId) ? recordId : '待主持人填写'}
- 试玩身份：${identity.title}
- 身份被动：${getArchetype(state.archetypeId)?.passiveText ?? identity.passiveText}
- 原型种子：${state.seed}
- 结果：${state.encounter.resolution ? RESOLUTION_LABEL[state.encounter.resolution] : '未结'}
- 推进：${state.encounter.progress} / ${chapter.target}
- 回合：${state.encounter.records.length} / ${chapter.rounds}
- 终局资源：心气 ${state.resources.heart}、余钱 ${state.resources.money}、人情 ${state.resources.bonds}、精力 ${state.resources.energy}
- 换手：${state.encounter.redrawUsed ? '已使用' : '未使用'}

## 逐轮事实

| 轮次 | 世界意图 | 打出记忆 | 分数 | 结果 |
| ---: | --- | --- | ---: | --- |
${rounds.join('\n')}
`;
}
