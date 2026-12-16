import type {
  Archetype,
  ArchetypeId,
  FamilyTier,
  LifeCard,
  SchoolTrack,
  StartingIdentity,
  StartingIdentityId,
  Traits,
} from './types';

export const STARTING_IDENTITIES: StartingIdentity[] = [
  {
    id: 'elite-graduate',
    title: '名校毕业生',
    description: '带着体面学历踏入职场，起点高，却也更早直面绩效与期待。',
    passiveTitle: '规则直觉',
    passiveText: '打出「洞察」牌时，牌力 +1。',
    passive: { kind: 'approach', approach: '洞察', amount: 1 },
  },
  {
    id: 'technical-worker',
    title: '职校技术员',
    description: '握着一门实操手艺提早进入社会，踏实可靠，直面工位与转型。',
    passiveTitle: '实干底气',
    passiveText: '打出「行动」牌时，牌力 +1。',
    passive: { kind: 'approach', approach: '行动', amount: 1 },
  },
  {
    id: 'gig-worker',
    title: '灵活就业者',
    description: '不进固定轨道，靠双脚、人情与应变在城市里直接谋生。',
    passiveTitle: '临场周旋',
    passiveText: '打出「共情」牌时，牌力 +1。',
    passive: { kind: 'approach', approach: '共情', amount: 1 },
  },
];

export const ARCHETYPES: Record<ArchetypeId, Archetype> = {
  'affluent__elite-graduate': {
    id: 'affluent__elite-graduate',
    tier: 'affluent',
    identityId: 'elite-graduate',
    title: '被托举的优等生',
    tagline: '顺风的履历背后，是不能走偏的家族期待。',
    transitionText: '家境替你省去了很多弯路，你也拿到了亮眼学历。只是往后每一步，都要证明这不只是被铺好的路。',
    passiveTitle: '优等生定力',
    passiveText: '打出「洞察」牌时，牌力 +1。',
    passive: { kind: 'approach', approach: '洞察', amount: 1 },
    card: {
      title: '亮眼的履历',
      approach: '洞察',
      power: 5,
      memory: '那张学校抬头的纸敲开了很多门，也把容错率悄悄调低了。',
    },
  },
  'affluent__technical-worker': {
    id: 'affluent__technical-worker',
    tier: 'affluent',
    identityId: 'technical-worker',
    title: '不走寻常路的手艺人',
    tagline: '推开家族预设的轨道，去攥紧一门真手艺。',
    transitionText: '家里不理解你为何绕开体面路径走进车间，但你第一次在亲手修好的机器前感到踏实。',
    passiveTitle: '沉心实作',
    passiveText: '打出「行动」牌时，牌力 +1。',
    passive: { kind: 'approach', approach: '行动', amount: 1 },
    card: {
      title: '自己的工具箱',
      approach: '行动',
      power: 5,
      memory: '推开别人画好的线，亲手把零件严丝合缝拧紧。',
    },
  },
  'affluent__gig-worker': {
    id: 'affluent__gig-worker',
    tier: 'affluent',
    identityId: 'gig-worker',
    title: '出走舒适圈的闯荡者',
    tagline: '有退路在身后，却偏要亲手试一试风雨。',
    transitionText: '你暂时离开家里的安排，租下小间去摸真实城市的脉搏。自由很贵，但你想自己付账。',
    passiveTitle: '轻装换手',
    passiveText: '每场「换一手」不再消耗精力。',
    passive: { kind: 'free-redraw' },
    card: {
      title: '单程车票',
      approach: '共情',
      power: 5,
      memory: '退路还在原地，但你决定先靠自己走出第一程。',
    },
  },
  'moderate__elite-graduate': {
    id: 'moderate__elite-graduate',
    tier: 'moderate',
    identityId: 'elite-graduate',
    title: '靠自己考出来的年轻人',
    tagline: '背着全家温和的期盼，走进更高也更挤的赛场。',
    transitionText: '你靠一张张考卷跨进大城市写字楼。身后没有显赫人脉，只有餐桌上永远温着的汤。',
    passiveTitle: '条分缕析',
    passiveText: '打出「洞察」牌时，牌力 +1。',
    passive: { kind: 'approach', approach: '洞察', amount: 1 },
    card: {
      title: '一摞准考证',
      approach: '洞察',
      power: 5,
      memory: '你习惯了在别人没注意的细节里，自己找一条路。',
    },
  },
  'moderate__technical-worker': {
    id: 'moderate__technical-worker',
    tier: 'moderate',
    identityId: 'technical-worker',
    title: '握紧一门手艺的人',
    tagline: '不追虚浮光环，把日子落在一道道工序上。',
    transitionText: '家人商量后认可了“有真本事饿不着”。你在实训室与工位间磨出老茧，也懂得了交付的分量。',
    passiveTitle: '稳当工序',
    passiveText: '打出「行动」牌时，牌力 +1。',
    passive: { kind: 'approach', approach: '行动', amount: 1 },
    card: {
      title: '稳当的工序',
      approach: '行动',
      power: 5,
      memory: '急着赶工容易返工；按步子来，反而最先收工。',
    },
  },
  'moderate__gig-worker': {
    id: 'moderate__gig-worker',
    tier: 'moderate',
    identityId: 'gig-worker',
    title: '不想被锁死的自由职业者',
    tagline: '离开熟悉的小城秩序，去摸索属于自己的节奏。',
    transitionText: '你不愿立刻走进一眼望到头的日子，决定先靠灵活接单试出自己的边界。',
    passiveTitle: '灵活变阵',
    passiveText: '每场「换一手」不再消耗精力。',
    passive: { kind: 'free-redraw' },
    card: {
      title: '城市折叠地图',
      approach: '共情',
      power: 5,
      memory: '只要知道哪几条路能走通，就没有真正困住你的地方。',
    },
  },
  'humble__elite-graduate': {
    id: 'humble__elite-graduate',
    tier: 'humble',
    identityId: 'elite-graduate',
    title: '逆流上岸的寒门学子',
    tagline: '借一根窄木桥走到大城市，比谁都懂跌倒的成本。',
    transitionText: '你用十几年苦读换来一张入场券。走进明亮大楼那刻你知道：手里每一分底气都是熬出来的。',
    passiveTitle: '背水洞察',
    passiveText: '打出「洞察」牌时，牌力 +1。',
    passive: { kind: 'approach', approach: '洞察', amount: 1 },
    card: {
      title: '借来的参考书',
      approach: '洞察',
      power: 5,
      memory: '页边写满密密麻麻的批注，那是你靠自己撬开的门缝。',
    },
  },
  'humble__technical-worker': {
    id: 'humble__technical-worker',
    tier: 'humble',
    identityId: 'technical-worker',
    title: '早早顶门立户的匠人',
    tagline: '不等天晴，先靠一双能干活的手把家撑住。',
    transitionText: '你没有把时间耗在漫长等待里，早早学成手艺进了车间。早一步独立，就早一步替家里分忧。',
    passiveTitle: '硬手底气',
    passiveText: '打出「行动」牌时，牌力 +1。',
    passive: { kind: 'approach', approach: '行动', amount: 1 },
    card: {
      title: '磨亮的扳手',
      approach: '行动',
      power: 5,
      memory: '世上很多话会变，但手上练出来的真本事不会骗人。',
    },
  },
  'humble__gig-worker': {
    id: 'humble__gig-worker',
    tier: 'humble',
    identityId: 'gig-worker',
    title: '在城市里奔跑的人',
    tagline: '没有缓冲期，却在风雨里攒出最硬的骨头。',
    transitionText: '你直接钻进城市的车流与订单里。风吹日晒磨出了韧性，你也早早明白：保住精力和心气，才有明天。',
    passiveTitle: '人情活路',
    passiveText: '打出「共情」牌时，牌力 +1。',
    passive: { kind: 'approach', approach: '共情', amount: 1 },
    card: {
      title: '雨衣里的余温',
      approach: '共情',
      power: 5,
      memory: '再难熬的雨夜也会过去，只要轮子还在转、人没先泄气。',
    },
  },
};

export function getStartingIdentity(id: StartingIdentityId | null): StartingIdentity | null {
  return id ? STARTING_IDENTITIES.find((item) => item.id === id) ?? null : null;
}

export function getArchetype(id: ArchetypeId | null): Archetype | null {
  return id ? ARCHETYPES[id] ?? null : null;
}

export function makeArchetypeCard(archetype: Archetype): LifeCard {
  return {
    ...archetype.card,
    id: `archetype-${archetype.id}`,
    originAge: '格局',
  };
}

export interface IdentityDerivation {
  identityId: StartingIdentityId;
  archetypeId: ArchetypeId;
  reasons: string[];
}

export function deriveStartingIdentity(input: {
  tier: FamilyTier;
  schoolTrack: SchoolTrack | null;
  traits: Traits;
  storyFlags: Record<string, string>;
}): IdentityDerivation {
  const scores: Record<StartingIdentityId, number> = {
    'elite-graduate': 0,
    'technical-worker': 0,
    'gig-worker': 0,
  };

  if (input.schoolTrack === 'key-high') scores['elite-graduate'] += 4;
  if (input.schoolTrack === 'vocational') scores['technical-worker'] += 4;
  if (input.schoolTrack === 'regular-high') {
    scores['gig-worker'] += 2;
    scores['elite-graduate'] += 1;
    scores['technical-worker'] += 1;
  }

  const finalFlag = input.storyFlags['growth:18'];
  if (finalFlag === '18a') scores['elite-graduate'] += 4;
  if (finalFlag === '18b') scores['technical-worker'] += 4;
  if (finalFlag === '18c') scores['gig-worker'] += 4;

  scores['elite-graduate'] += input.traits.insight;
  scores['technical-worker'] += input.traits.nerve;
  scores['gig-worker'] += input.traits.empathy;

  if (input.tier === 'affluent') scores['elite-graduate'] += 1;
  if (input.tier === 'humble') scores['gig-worker'] += 1;

  const order: StartingIdentityId[] = ['elite-graduate', 'technical-worker', 'gig-worker'];
  const identityId = order.sort((a, b) => scores[b] - scores[a])[0]!;
  const archetypeId: ArchetypeId = `${input.tier}__${identityId}`;

  const trackLabel = input.schoolTrack === 'key-high'
    ? '重点高中'
    : input.schoolTrack === 'vocational'
      ? '职校技校'
      : '普通高中';
  const reasons = [
    `15 岁走向「${trackLabel}」，18 岁志愿抉择定下了成年入口`,
    `童年处事倾向（洞察 ${input.traits.insight} / 行动 ${input.traits.nerve} / 共情 ${input.traits.empathy}）汇成了这份格局`,
  ];

  return { identityId, archetypeId, reasons };
}
