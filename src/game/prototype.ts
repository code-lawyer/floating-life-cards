import type { Chapter, LifeCard, StartingIdentityId, WorldClimate } from './types';

export const PROTOTYPE_SEED = 20260416;

export const PROTOTYPE_CLIMATE: WorldClimate = {
  id: 'ordinary',
  title: '平常年份',
  description: '没有额外顺风，也没有意外加压。',
  tone: 'plain',
  effect: { kind: 'narrative' },
};

export const PROTOTYPE_CARDS: LifeCard[] = [
  { id: 'proto-1', title: '错题地图', approach: '洞察', power: 4, originAge: 7, memory: '把错误逐行拆清，失败就变成下一步的地图。' },
  { id: 'proto-2', title: '两份底稿', approach: '洞察', power: 5, playCost: { energy: -1 }, originAge: 10, memory: '一份应付标准，一份留给自己。' },
  { id: 'proto-3', title: '模拟卷堆栈', approach: '洞察', power: 4, originAge: 15, memory: '在倒计时里稳住呼吸，把难题拆开。' },
  { id: 'proto-4', title: '不藏的试卷', approach: '行动', power: 4, originAge: 7, memory: '先承担最难熬的十秒，拿回主动权。' },
  { id: 'proto-5', title: '没删的那一行', approach: '行动', power: 5, playCost: { energy: -1 }, originAge: 10, memory: '宁可丢两分，也没擦掉真正想说的话。' },
  { id: 'proto-6', title: '磨亮的底气', approach: '行动', power: 5, originAge: 17, memory: '熬过瓶颈期，把本事磨成抢不走的底牌。' },
  { id: 'proto-7', title: '安静的盾', approach: '共情', power: 4, originAge: 12, memory: '没有追问，也是一种把人接住的方式。' },
  { id: 'proto-8', title: '书页里的纸条', approach: '共情', power: 4, originAge: 16, memory: '懂得克制与分寸，是第一堂成年课。' },
  { id: 'proto-9', title: '餐桌上的灯', approach: '共情', power: 5, originAge: '出身', memory: '那盏准时亮起的灯教会你把日子攒稳。' },
];

const PROTOTYPE_NARRATIVE: Record<StartingIdentityId, Pick<Chapter, 'location' | 'premise' | 'clearedText' | 'compromisedText' | 'reframedText'>> = {
  'elite-graduate': {
    location: '写字楼会议室 · 下午 17:40',
    premise: '一份模糊的入职合同摆在桌上，对方催你下班前签字。',
    clearedText: '你在倒计时前核清了关键条款，拿下了第一份稳妥落脚。',
    compromisedText: '你签了字，留下两条不够体面的口头约定。',
    reframedText: '你合上笔帽，决定不在倒计时里交出签名。',
  },
  'technical-worker': {
    location: '车间外走廊 · 下午 17:40',
    premise: '转正排班把夜班和津贴写得很模糊，班组长催你立刻签字。',
    clearedText: '你把津贴和排班写进补充条款，手艺站稳了第一脚。',
    compromisedText: '你留在了工位上，津贴只谈下一半。',
    reframedText: '你把模糊的纸推了回去，手艺还在身上。',
  },
  'gig-worker': {
    location: '城中村小桌 · 下午 17:40',
    premise: '车队合作协议要在傍晚前确认，扣款细则却含糊不清。',
    clearedText: '你问清每一笔扣款与归属，签下经得起核对的协议。',
    compromisedText: '你先接了单，记下以后绝不口头谈账。',
    reframedText: '倒计时结束时你没有确认，转去问同行另一条路。',
  },
};

export function getPrototypeChapter(identityId: StartingIdentityId): Chapter {
  const copy = PROTOTYPE_NARRATIVE[identityId];
  return {
    id: `proto-${identityId}`,
    index: 0,
    year: 24,
    title: '合同上没有写的事',
    exhaustedText: '时限到了，合同里的疑问仍没能谈清。桌上那支笔，谁都没再去碰。',
    artChapterId: 'contract-terms',
    target: 7,
    rounds: 4,
    intents: [
      { id: 'p-1', title: '模糊条款', approach: '洞察', power: 4, text: '关键津贴藏在附件小字里。' },
      { id: 'p-2', title: '限时催签', approach: '行动', power: 5, text: '“今晚不签，名额明天给下一位。”' },
      { id: 'p-3', title: '口头画饼', approach: '共情', power: 4, text: '“先干着，团队不会亏待自己人。”' },
      { id: 'p-4', title: '硬性压价', approach: '洞察', power: 5, text: '最后一张底牌摆上了桌面。' },
    ],
    ...copy,
  };
}
