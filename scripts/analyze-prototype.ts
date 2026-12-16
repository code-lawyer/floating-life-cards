import { getStartingIdentity } from '../src/game/identities';
import { analyzePrototypeIdentity } from '../src/game/prototypeAnalysis';
import type { StartingIdentityId } from '../src/game/types';

const IDENTITY_IDS: StartingIdentityId[] = ['elite-graduate', 'technical-worker', 'gig-worker'];

function yesNo(value: boolean): string {
  return value ? '是' : '否';
}

const reports = IDENTITY_IDS.map(analyzePrototypeIdentity);
const lines = [
  '# 成人原型决策空间分析',
  '',
  '> 穷举结果只寻找数值死路，不代表真实玩家概率或乐趣。',
  '',
  '| 起手身份 | 状态数 | 推进范围 | 最短胜利 | 可失败 | 可资源归零 | 胜利使用换手 |',
  '| --- | ---: | ---: | ---: | --- | --- | --- |',
];

for (const report of reports) {
  const title = getStartingIdentity(report.identityId)!.title;
  const redrawText = `用 ${yesNo(report.outcome.winWithRedraw)} / 不用 ${yesNo(report.outcome.winWithoutRedraw)}`;
  lines.push(`| ${title} | ${report.statesExplored} | ${report.outcome.worstProgress}–${report.outcome.bestProgress} | ${report.outcome.shortestWinRounds ?? '不可胜'} 轮 | ${yesNo(report.outcome.canLose)} | ${yesNo(report.outcome.canFailResource)} | ${redrawText} |`);
}

console.log(lines.join('\n'));
