import { FAMILY_TIER_LABEL } from './presentation';
import type {
  AdultEvent,
  AdultEventChoice,
  AdultMark,
  Chapter,
  FamilyTier,
  LifeCard,
  Origin,
  PassiveEffect,
  Resources,
  StartingIdentityId,
  WorldClimate,
} from './types';

interface TierOriginConfig {
  tier: FamilyTier;
  tierLabel: string;
  summary: string;
  passiveTitle: string;
  passiveText: string;
  passive: PassiveEffect;
  initialResources: Resources;
  places: string[];
  households: string[];
  textures: string[];
  keepsakes: string[];
  originCard: Omit<LifeCard, 'id' | 'originAge'>;
}

export const FAMILY_TIERS: FamilyTier[] = ['affluent', 'moderate', 'humble'];

export const ORIGIN_CONFIGS: Record<FamilyTier, TierOriginConfig> = {
  affluent: {
    tier: 'affluent',
    tierLabel: FAMILY_TIER_LABEL.affluent,
    summary: '起步余钱充裕，但家族期待与体面要求如影随形。',
    passiveTitle: '家境托举',
    passiveText: '每场牌局第 1 轮，牌力 +2。',
    passive: { kind: 'first-round', amount: 2 },
    initialResources: { heart: 6, money: 8, bonds: 4, energy: 6 },
    places: ['省会老牌学区旁的院落', '沿海新城高层公寓', '市中心带书房的住宅区'],
    households: ['经营实业的家境', '深耕体制与专业的家庭', '讲究体面的大家族'],
    textures: [
      '从不为账单发愁，但餐桌总带着隐形考核',
      '长辈替你铺好台阶，也默认你一直往上走',
      '往来从未断过，你从小便懂客套背后的分量',
    ],
    keepsakes: ['旧机械表', '写着家训的笔记本', '真皮笔袋'],
    originCard: {
      title: '体面的家门',
      approach: '洞察',
      power: 5,
      memory: '优渥让你早早看懂规则，也让你怕辜负身后的目光。',
    },
  },
  moderate: {
    tier: 'moderate',
    tierLabel: FAMILY_TIER_LABEL.moderate,
    summary: '拥有温和托举与均衡余量，核心在求稳与突围间取舍。',
    passiveTitle: '稳健家风',
    passiveText: '每章休整额外恢复 1 点精力。',
    passive: { kind: 'recovery', resource: 'energy', amount: 1 },
    initialResources: { heart: 7, money: 6, bonds: 5, energy: 6 },
    places: ['总在修路的省会老小区', '沿海城市普通的旧街', '工厂换班声里的小城住宅楼'],
    households: ['双职工家庭', '守着一间老店的家庭', '三代同住的工薪家庭'],
    textures: [
      '钱要计划着花，但书和学费从没缺过',
      '大人不善言辞，冰箱总贴着叮嘱吃饭的便条',
      '偶尔争吵，第二天热早餐仍会准时放上桌',
    ],
    keepsakes: ['掉漆铁皮文具盒', '家庭通讯录', '折叠公交图'],
    originCard: {
      title: '餐桌上的灯',
      approach: '共情',
      power: 5,
      memory: '没有显赫加成，但那盏准时亮起的灯教会你把日子攒稳。',
    },
  },
  humble: {
    tier: 'humble',
    tierLabel: FAMILY_TIER_LABEL.humble,
    summary: '起步余钱紧张、容错率低，但逆风抗压的底子更早成形。',
    passiveTitle: '逆风韧性',
    passiveText: '任意资源 ≤ 3 时，所有出牌牌力 +1。',
    passive: { kind: 'low-resource', resource: 'any', max: 3, amount: 1 },
    initialResources: { heart: 6, money: 3, bonds: 5, energy: 7 },
    places: ['县城车站旁的老院', '城中村早起亮灯的巷口', '乡镇公路边的平房'],
    households: ['靠零工与摆摊帮衬的家庭', '常年外出务工的家庭', '精打细算互相扛事的家庭'],
    textures: [
      '大人从不诉苦，但你很小就听懂了电费单的声音',
      '没有门路，遇事只能靠双脚多跑、靠自己多学',
      '东西坏了第一反应不是换新，而是修好再用一年',
    ],
    keepsakes: ['旧收音机', '木柄螺丝刀', '补过胶的旧跑鞋'],
    originCard: {
      title: '早熟的肩膀',
      approach: '行动',
      power: 5,
      memory: '你比同龄人更早接过生活分量，逆风时更不容易先松手。',
    },
  },
};

export function makeOrigin(
  tier: FamilyTier,
  serial: string,
  place: string,
  household: string,
  texture: string,
  keepsake: string,
): Origin {
  const cfg = ORIGIN_CONFIGS[tier];
  return {
    tier,
    tierLabel: cfg.tierLabel,
    serial,
    place,
    household,
    texture,
    keepsake,
    summary: cfg.summary,
    passiveTitle: cfg.passiveTitle,
    passiveText: cfg.passiveText,
    passive: cfg.passive,
    initialResources: { ...cfg.initialResources },
    sentence: `你出生在${place}，一个${household}。${texture}。`,
  };
}

export function makeOriginCard(origin: Origin): LifeCard {
  const cfg = ORIGIN_CONFIGS[origin.tier];
  return {
    ...cfg.originCard,
    id: `origin-${origin.tier}`,
    originAge: '出身',
  };
}

export const WORLD_CLIMATES: WorldClimate[] = [
  { id: 'ordinary', title: '平常年份', description: '没有额外顺风，也没有意外加压。', tone: 'plain', effect: { kind: 'narrative' } },
  { id: 'window', title: '机会窗口', description: '「行动」牌牌力 +1。', tone: 'good', effect: { kind: 'approach', approach: '行动', amount: 1 } },
  { id: 'fog', title: '信息迷雾', description: '「洞察」牌牌力 +1。', tone: 'good', effect: { kind: 'approach', approach: '洞察', amount: 1 } },
  { id: 'network', title: '熟人社会', description: '「共情」牌牌力 +1。', tone: 'good', effect: { kind: 'approach', approach: '共情', amount: 1 } },
  { id: 'tightening', title: '行业收紧', description: '世界牌力 +1。', tone: 'bad', effect: { kind: 'world', amount: 1 } },
  { id: 'breathing', title: '短暂回暖', description: '世界牌力 −1。', tone: 'good', effect: { kind: 'world', amount: -1 } },
];

export const MARKS: Record<string, AdultMark> = {
  savings: { id: 'savings', title: '留有余粮', description: '每场第 1 轮，牌力 +1。', tone: 'good', effect: { kind: 'first-round', amount: 1 } },
  debt: { id: 'debt', title: '人情债', description: '世界牌力 +1。只有遇到还债事件才有机会卸下，这一生未必会遇到。', tone: 'bad', effect: { kind: 'world', amount: 1 } },
  bodyWarning: { id: 'body-warning', title: '身体警告', description: '章节休整少恢复 1 点精力；可通过休整卸下。', tone: 'bad', effect: { kind: 'recovery', resource: 'energy', amount: -1 } },
  burnout: { id: 'burnout', title: '透支惯性', description: '世界牌力 +1；可通过重建边界卸下。', tone: 'bad', effect: { kind: 'world', amount: 1 } },
  nightSchool: { id: 'night-school', title: '夜校积累', description: '「洞察」牌牌力 +1。', tone: 'good', effect: { kind: 'approach', approach: '洞察', amount: 1 } },
  mutualAid: { id: 'mutual-aid', title: '互助名单', description: '「共情」牌牌力 +1。', tone: 'good', effect: { kind: 'approach', approach: '共情', amount: 1 } },
  portableHome: { id: 'portable-home', title: '安稳落脚', description: '「换一手」不再消耗精力。', tone: 'good', effect: { kind: 'free-redraw' } },
  sidePath: { id: 'side-path', title: '第二条路', description: '「行动」牌牌力 +1。', tone: 'good', effect: { kind: 'approach', approach: '行动', amount: 1 } },
  sabbatical: { id: 'sabbatical', title: '主动停顿', description: '章节休整额外恢复 1 点心气。', tone: 'good', effect: { kind: 'recovery', resource: 'heart', amount: 1 } },
  founder: { id: 'founder', title: '共同签名', description: '「行动」牌牌力 +1。', tone: 'good', effect: { kind: 'approach', approach: '行动', amount: 1 } },
  hometownKey: { id: 'hometown-key', title: '家门钥匙', description: '「共情」牌牌力 +1。', tone: 'good', effect: { kind: 'approach', approach: '共情', amount: 1 } },
  mentor: { id: 'mentor', title: '给后来人留灯', description: '把走过的弯路交给了下一个出发的人。', tone: 'good', effect: { kind: 'narrative' } },
  studentAgain: { id: 'student-again', title: '重新做学生', description: '到了中年，依然允许自己从头显得笨拙。', tone: 'good', effect: { kind: 'narrative' } },
  caregiver: { id: 'caregiver', title: '接住日常的人', description: '在细碎照护里重新丈量了责任的分量。', tone: 'plain', effect: { kind: 'narrative' } },
};

/** 五场成年世界牌局 × 三种起手身份（简洁有力，适配「牌力克制 + 被动」数值体系）。 */
export const CHAPTERS_BY_IDENTITY: Record<StartingIdentityId, Chapter[]> = {
  'elite-graduate': [
    {
      id: 'eg-first-job', index: 0, year: 19, title: '试用期的隐形考题', location: '写字楼 18 层 · 晚 20:15',
      artChapterId: 'first-job', target: 7, rounds: 4,
      premise: '主管递来一份模糊需求，转正答辩就在月底，漂亮履历已经不能替你交卷。',
      intents: [
        { id: 'eg1-1', title: '资历门槛', approach: '洞察', power: 4, text: '只写了结果要求，没给可用资源。' },
        { id: 'eg1-2', title: '临场加码', approach: '行动', power: 5, text: '下班前临时多出一版汇报。' },
        { id: 'eg1-3', title: '团队冷眼', approach: '共情', power: 4, text: '老同事客气，却不愿交出底表。' },
        { id: 'eg1-4', title: '体面压价', approach: '洞察', power: 5, text: '“前两年看平台，别太计较薪水。”' },
      ],
      clearedText: '你把模糊需求拆成可验收清单，稳稳拿到转正签字。',
      compromisedText: '你保住了转正，却默默吞下不合理的加班与薪资折价。',
      exhaustedText: '试用期的最后一天下班时，那份需求还在改。主管只说再等等，转正栏里依旧空着。',
      reframedText: '你没有继续在无限加码里消耗自己，主动约谈换岗离场。',
    },
    {
      id: 'eg-city', index: 1, year: 23, title: '地铁三站外的房租', location: '合租客厅 · 凌晨 00:40',
      artChapterId: 'city', target: 8, rounds: 4,
      premise: '续租涨价两成，室友要回老家。明早九点前，必须决定留、谈还是搬。',
      intents: [
        { id: 'eg2-1', title: '模糊条款', approach: '洞察', power: 5, text: '违约金藏在第八页小字里。' },
        { id: 'eg2-2', title: '限时催签', approach: '行动', power: 5, text: '中介发来“明天还有两拨人看房”。' },
        { id: 'eg2-3', title: '室友撤退', approach: '共情', power: 5, text: '客厅堆起半人高的打包纸箱。' },
        { id: 'eg2-4', title: '通勤透支', approach: '行动', power: 5, text: '便宜的房子，单程要坐七十五分钟地铁。' },
      ],
      clearedText: '天亮前你谈下写清涨幅上限的补充协议，第一次听见门锁真正属于自己。',
      compromisedText: '你多付一笔押金换来过渡期，城市没更温柔，但没把你赶下桌。',
      exhaustedText: '房东收起合同，涨幅那一栏还是原来的数。你在末班车上又翻起了租房信息。',
      reframedText: '你退掉高价单间搬去远郊，体面少了些，账面却重新喘过气。',
    },
    {
      id: 'eg-trust', index: 2, year: 27, title: '项目署名权', location: '开放工位 · 周五傍晚',
      artChapterId: 'trust', target: 8, rounds: 4,
      premise: '你熬了三个月的核心方案临近上线，搭档却在高层群里把你的模块写成“协助”。',
      intents: [
        { id: 'eg3-1', title: '记录断层', approach: '洞察', power: 5, text: '早期关键改动大多留在口头会议里。' },
        { id: 'eg3-2', title: '上线倒计时', approach: '行动', power: 6, text: '客户盯着周一发布，系统还剩隐患。' },
        { id: 'eg3-3', title: '昔日情分', approach: '共情', power: 6, text: '搭档私聊说“这次晋升就差一步”。' },
        { id: 'eg3-4', title: '向上汇报', approach: '洞察', power: 6, text: '沉默会被当成默认，掀桌也有代价。' },
      ],
      clearedText: '你凭交付记录和上线担当拿回署名，给合作定下白纸黑字的分工。',
      compromisedText: '项目顺利上线，你分到次要署名，从此养成关键节点必留痕的习惯。',
      exhaustedText: '上线名单贴出来，你在那一列小字里找了两遍，还是没找到自己的名字。',
      reframedText: '你交接完模块申请调离内耗小组，丢掉一次筹码，夺回了自己的时间。',
    },
    {
      id: 'eg-turning', index: 3, year: 32, title: '无窗会议室的名单', location: 'B 区会议室 · 下午 15:00',
      artChapterId: 'turning', target: 9, rounds: 5,
      premise: '行业增速骤降，裁撤与转岗传闻四起，旧经验正在迅速贬值。',
      intents: [
        { id: 'eg4-1', title: '旧路径依赖', approach: '洞察', power: 6, text: '旧方案仍沿用三年前的增长假设。' },
        { id: 'eg4-2', title: '裁撤传闻', approach: '共情', power: 6, text: '茶水间的每次停顿都像在打听风声。' },
        { id: 'eg4-3', title: '新工具陡坡', approach: '行动', power: 6, text: '新业务线要求两周拿出实操样机。' },
        { id: 'eg4-4', title: '熬夜硬扛', approach: '行动', power: 7, text: '连续两周凌晨打车回家，体检单还没拆。' },
        { id: 'eg4-5', title: '空白新岗', approach: '洞察', power: 7, text: '没人愿意接手没有先例的新业务。' },
      ],
      clearedText: '调整落地时，你凭跨界实操站上新业务关键位。',
      compromisedText: '你保住工位但薪资冻涨，彻底明白公司不是终生安全屋。',
      exhaustedText: '会议散了，新岗位的名单还摊在桌上。上面没有你的名字，工位上的纸箱也还没拆。',
      reframedText: '你谈妥补偿主动签下离职协议，背上反而轻了一大块。',
    },
    {
      id: 'eg-proposal', index: 4, year: 37, title: '你要怎样生活', location: '家中餐桌 · 周日傍晚',
      artChapterId: 'proposal', target: 10, rounds: 5,
      premise: '一边是高薪却常年出差的高管邀约，一边是能顾及身体与家人的稳定当下。',
      intents: [
        { id: 'eg5-1', title: '他人的标尺', approach: '洞察', power: 6, text: '饭局总有人说“这年纪该再冲一把”。' },
        { id: 'eg5-2', title: '安全幻觉', approach: '行动', power: 7, text: '看似安稳的原地，其实也在缩水。' },
        { id: 'eg5-3', title: '牵挂的重量', approach: '共情', power: 7, text: '无论选哪边，都会让某个人落空。' },
        { id: 'eg5-4', title: '精力边界', approach: '行动', power: 7, text: '每个野心都要先问过自己的身体。' },
        { id: 'eg5-5', title: '亲手落笔', approach: '洞察', power: 7, text: '世界退到门外，等你写下自己的定义。' },
      ],
      clearedText: '你签下的不是别人眼里“最值钱”的答案，而是算清代价后愿亲手负责的生活。',
      compromisedText: '你接下折中过渡方案，允许人生边走边修，不再执着一锤定音。',
      exhaustedText: '桌上的饭菜凉了。那几个关于以后怎么过的问题，直到收碗时也没能谈拢。',
      reframedText: '你婉拒了按别人计分法进行的竞逐，把重心转回真正想守住的日子。',
    },
  ],

  'technical-worker': [
    {
      id: 'tw-first-job', index: 0, year: 19, title: '车间第一份合同', location: '实训车间办公室 · 下午 16:30',
      artChapterId: 'first-job', target: 7, rounds: 4,
      premise: '转正前递来津贴模糊的排班协议，还分给你一台总出故障的老机台。',
      intents: [
        { id: 'tw1-1', title: '老机台毛病', approach: '洞察', power: 4, text: '机器不听漂亮话，只认找到毛病的手。' },
        { id: 'tw1-2', title: '加班口头话', approach: '行动', power: 5, text: '没落到纸上的承诺最容易被风吹散。' },
        { id: 'tw1-3', title: '师徒分寸', approach: '共情', power: 4, text: '老师傅站在一旁看你拆件，一言不发。' },
        { id: 'tw1-4', title: '连轴夜班', approach: '行动', power: 5, text: '交班表密不透风，体力是第一道底线。' },
      ],
      clearedText: '你查清虚接故障，把夜班津贴写进书面排班表，赢得了老师傅的点头。',
      compromisedText: '你靠手艺留下，津贴只争到一半，懂得了技术之外还得学会谈条件。',
      exhaustedText: '交班铃响过，排班表上还是没有那笔津贴。你把自己的工时又核了一遍。',
      reframedText: '你拒签漏洞排班表，拿着实操记录去了更守规矩的维修站。',
    },
    {
      id: 'tw-city', index: 1, year: 23, title: '搬出宿舍之后', location: '工业区老楼 · 晚 22:10',
      artChapterId: 'city', target: 8, rounds: 4,
      premise: '宿舍改建得外出租房，房东加收水电差价，工友正拉你合租破院子。',
      intents: [
        { id: 'tw2-1', title: '水电糊涂账', approach: '洞察', power: 5, text: '电表线缠在一起，收费全凭口报。' },
        { id: 'tw2-2', title: '漏水老屋', approach: '行动', power: 5, text: '墙角发潮，水龙头整夜滴答响。' },
        { id: 'tw2-3', title: '工友磨合', approach: '共情', power: 5, text: '白班和夜班的作息迎面撞在一起。' },
        { id: 'tw2-4', title: '押一付三', approach: '行动', power: 5, text: '一次性掏空大半积蓄，账上只剩薄薄一截。' },
      ],
      clearedText: '你重算电表、修好水管、排清作息表，工装挂上门后终于觉得扎下根。',
      compromisedText: '你住进更远的隔断间，每天多骑二十分钟车，但没欠一分外债。',
      exhaustedText: '宿舍钥匙交了，新住处还没定。装工具的箱子只能先搁在朋友门口。',
      reframedText: '你转而租下城郊带小车棚的农房，远了些，却多出一张能摆工具的桌子。',
    },
    {
      id: 'tw-trust', index: 2, year: 27, title: '合伙接下的大单', location: '修配间 · 周四深夜',
      artChapterId: 'trust', target: 8, rounds: 4,
      premise: '设备改造单周五验收，合伙人却垫资买了次品配件，电话也打不通。',
      intents: [
        { id: 'tw3-1', title: '次品隐患', approach: '洞察', power: 5, text: '接口差半毫米，糊弄过去砸的是招牌。' },
        { id: 'tw3-2', title: '验收死线', approach: '行动', power: 6, text: '只剩十四个小时，重装一整套得通宵。' },
        { id: 'tw3-3', title: '熟人面子', approach: '共情', power: 6, text: '合伙人妻子发消息求你先别捅破。' },
        { id: 'tw3-4', title: '垫款风险', approach: '洞察', power: 6, text: '自掏换正品，可能把这单利润全贴进去。' },
      ],
      clearedText: '你通宵换掉次品准时验收，钱赚得少了，甲方却把你存进了常用联系人。',
      compromisedText: '你争取到三天延期换件勉强过关，学会再熟的人也要当面核清材料与账。',
      exhaustedText: '验收单留在桌角，那几件返工的活拖过了交付日。答应好的尾款暂时没能到账。',
      reframedText: '你如实说明问题退回定金终止合作，赔了工时，守住了干净口碑。',
    },
    {
      id: 'tw-turning', index: 3, year: 32, title: '新机器进厂那天', location: '产线改造区 · 早 07:50',
      artChapterId: 'turning', target: 9, rounds: 5,
      premise: '整排数控自动化进厂，老班组缩编一半，全英文报错面板摆在眼前。',
      intents: [
        { id: 'tw4-1', title: '英文报错码', approach: '洞察', power: 6, text: '厚控制手册没人愿翻第一页。' },
        { id: 'tw4-2', title: '老工友焦虑', approach: '共情', power: 6, text: '老师傅第一次问起“我是不是没用了”。' },
        { id: 'tw4-3', title: '调试实操', approach: '行动', power: 6, text: '厂家工程师只待三天，演完一遍就走。' },
        { id: 'tw4-4', title: '白班夜学', approach: '行动', power: 7, text: '白天盯产线，晚上啃图纸到半夜。' },
        { id: 'tw4-5', title: '资格门槛', approach: '洞察', power: 7, text: '新技师岗要求考证，同场答辩。' },
      ],
      clearedText: '你啃下新系统排查，手感加上新知识，成了改造班组的主力。',
      compromisedText: '你转进售后巡检队，收入稳住了，只是常背着工具箱四处奔波。',
      exhaustedText: '新产线亮起绿灯，你的名字还留在旧班组。上回练到一半的那道工序，第二天得接着练。',
      reframedText: '你拿安置费离开大厂去接小厂散单，离开流水线，手艺反而活了。',
    },
    {
      id: 'tw-proposal', index: 4, year: 37, title: '带徒，还是另起炉灶', location: '维修铺门口 · 周日傍晚',
      artChapterId: 'proposal', target: 10, rounds: 5,
      premise: '老东家邀你坐班当主管，几个老客户愿凑起独立工作室，风险自担。',
      intents: [
        { id: 'tw5-1', title: '安稳的秤砣', approach: '洞察', power: 6, text: '固定发薪诱人，却要交出往后十年的作息。' },
        { id: 'tw5-2', title: '自己当老板', approach: '行动', power: 7, text: '自由的反面是再没人替你兜底。' },
        { id: 'tw5-3', title: '家人的顾虑', approach: '共情', power: 7, text: '在乎你的人最怕看你重头来过。' },
        { id: 'tw5-4', title: '劳损的腰背', approach: '行动', power: 7, text: '阴雨天膝盖和手腕先提醒了你年纪。' },
        { id: 'tw5-5', title: '手艺的分量', approach: '洞察', power: 7, text: '你决定往后十年要把手艺用在谁的桌上。' },
      ],
      clearedText: '你盘清积蓄、体力与口碑，落定了往后十年稳当体面的去处。',
      compromisedText: '你留住稳定底薪，周末兼顾带徒接小单，步子慢却每步踏实。',
      exhaustedText: '店门落锁，账本上仍有两列算不拢的数。收徒的事和新铺面的事都还没有着落。',
      reframedText: '你先给自己放半个月假修养腰背，终于明白人不能永远满负荷运转。',
    },
  ],

  'gig-worker': [
    {
      id: 'gw-first-job', index: 0, year: 19, title: '算法与首月单', location: '商圈充电棚 · 午高峰 12:20',
      artChapterId: 'first-job', target: 7, rounds: 4,
      premise: '跑单第一个月平台就改了奖励与扣款规则，午高峰暴雨突至，催单不断。',
      intents: [
        { id: 'gw1-1', title: '隐藏扣款', approach: '洞察', power: 4, text: '奖励细则叠在三级折叠菜单里。' },
        { id: 'gw1-2', title: '暴雨爬楼', approach: '行动', power: 5, text: '老小区没电梯，手里挂着三单热汤。' },
        { id: 'gw1-3', title: '差评威胁', approach: '共情', power: 4, text: '商家出餐慢，顾客在电话里发火。' },
        { id: 'gw1-4', title: '抢时闯灯', approach: '行动', power: 5, text: '倒计时剩两分钟，路口红灯刚亮。' },
      ],
      clearedText: '你摸清出餐节奏与近路，保住好评也没闯过一次红灯，挣下第一笔稳钱。',
      compromisedText: '吃过一次超时扣款与白眼，留下的钱不多，却换来一张城市活地图。',
      exhaustedText: '月底的对账单跳了出来。离奖励线还差几单，充电棚外的雨已经停了。',
      reframedText: '暴雨最急时你关掉强派单，宁可少赚一天钱也不拿命赌倒计时。',
    },
    {
      id: 'gw-city', index: 1, year: 23, title: '雨夜里的落脚处', location: '城中村楼梯间 · 晚 23:15',
      artChapterId: 'city', target: 8, rounds: 4,
      premise: '常住片区整顿，充电位取消、房租上调。搬远空驶太久，留下钱包吃紧。',
      intents: [
        { id: 'gw2-1', title: '接单半径', approach: '洞察', power: 5, text: '房租便宜的片区离商圈多出六公里。' },
        { id: 'gw2-2', title: '车况隐患', approach: '行动', power: 5, text: '电池衰减厉害，刹车片雨天打滑。' },
        { id: 'gw2-3', title: '同行拼租', approach: '共情', power: 5, text: '两个跑夜班的同行问要不要合租一楼院子。' },
        { id: 'gw2-4', title: '突发急支', approach: '行动', power: 5, text: '搬家费、押金和换电池挤在同一个礼拜。' },
      ],
      clearedText: '你算清半径、修整电车，与靠谱同行合租下带院一楼，有了安稳充电角。',
      compromisedText: '咬牙多付房租留在商圈边缘，钱包瘦一圈，换回每天的睡眠。',
      exhaustedText: '又一间房没谈下来。车筐里那张记满门牌号的纸被雨水泡得发皱。',
      reframedText: '你换去订单更稳的副中心片区重新熟悉街巷，没固定工位就能随时换阵地。',
    },
    {
      id: 'gw-trust', index: 2, year: 27, title: '车队搭伙的账', location: '宵夜摊折叠桌 · 凌晨 01:10',
      artChapterId: 'trust', target: 8, rounds: 4,
      premise: '几人搭伙承包生鲜配送单，月底结算时搭档说货款被拖，账目却对不上。',
      intents: [
        { id: 'gw3-1', title: '对不上的单', approach: '洞察', power: 5, text: '转账记录里缺了整整六天回执。' },
        { id: 'gw3-2', title: '明日早配', approach: '行动', power: 6, text: '清晨五点冷库还要出货，断供就丢客户。' },
        { id: 'gw3-3', title: '兄弟情面', approach: '共情', power: 6, text: '搭档红着眼说家里急用钱挪了几天。' },
        { id: 'gw3-4', title: '当面立约', approach: '行动', power: 6, text: '其余同行看着你表态，散不散伙就在今晚。' },
      ],
      clearedText: '你顶住早配稳住客户，当面立下公开结算与分期字据，小车队真正成形。',
      compromisedText: '自掏周转垫付同行工钱体面散伙，钱亏了些，口碑留了下来。',
      exhaustedText: '几个搭伙的人把单子一张张摊开，算到摊主收桌，也没对出一个大家都点头的数。',
      reframedText: '你结清自己经手的单子退回单干，宁可规模小也不替糊涂账担惊受怕。',
    },
    {
      id: 'gw-turning', index: 3, year: 32, title: '单价下行的冬天', location: '换电站屋檐下 · 寒风 18:40',
      artChapterId: 'turning', target: 9, rounds: 5,
      premise: '涌入平台的人越来越多，基础单价连降，跑满十小时收入少了近三成。',
      intents: [
        { id: 'gw4-1', title: '单价滑坡', approach: '洞察', power: 6, text: '新算法把高价长单拆成低价拼单。' },
        { id: 'gw4-2', title: '同行内卷', approach: '共情', power: 6, text: '以前互相让电桩的人，抢单时眼神都绷着。' },
        { id: 'gw4-3', title: '另学一技', approach: '行动', power: 6, text: '熟客问你会不会做家电清洗或货运装卸。' },
        { id: 'gw4-4', title: '寒风透支', approach: '行动', power: 7, text: '连跑十二小时，手握车把都在发抖。' },
        { id: 'gw4-5', title: '跳出单一平台', approach: '洞察', power: 7, text: '自己找老客，头两个月可能没单。' },
      ],
      clearedText: '你凭老客口碑与新服务跳出低价拼单，建起稳定的私域固定客源。',
      compromisedText: '精挑高峰跑单、余下时间打零工补缺口，保住了身体与基本盈余。',
      exhaustedText: '那份盼着能续上的订单到底没来。天冷下来，账上的空缺留到了下个月。',
      reframedText: '停跑一周把老客整理成册，转做线下小生意，不再跟算法比谁更耐熬。',
    },
    {
      id: 'gw-proposal', index: 4, year: 37, title: '自由的账单', location: '晚风阳台 · 周日傍晚',
      artChapterId: 'proposal', target: 10, rounds: 5,
      premise: '站点邀你签全职站长合同，有社保却早六晚十；另一边是经营多年的弹性营生。',
      intents: [
        { id: 'gw5-1', title: '保障的重量', approach: '洞察', power: 6, text: '医保、养老和底薪在三十七岁格外具体。' },
        { id: 'gw5-2', title: '自由的标价', approach: '行动', power: 7, text: '习惯自己支配时间，打卡坐班像换一层皮。' },
        { id: 'gw5-3', title: '家人的期盼', approach: '共情', power: 7, text: '在乎你的人只希望你别再风里来雨里去。' },
        { id: 'gw5-4', title: '精力上限', approach: '行动', power: 7, text: '再跑十年高强度外勤已不现实。' },
        { id: 'gw5-5', title: '自己定题', approach: '洞察', power: 7, text: '由你决定往后自由与安稳的比例。' },
      ],
      clearedText: '你把多年门道与保障算进同一本账，签下体面又留有呼吸空间的新生活。',
      compromisedText: '接下半固定管理合作，交出部分自由换来保障，睡得反而更沉。',
      exhaustedText: '夜风吹得账单翻了个面。算上保险和房租，想给自己空出的那几天暂时还挪不出来。',
      reframedText: '盘下社区一角的小驿站，不大富大贵，但每天都能准时关灯回家吃饭。',
    },
  ],
};

function adultChoice(
  id: string,
  verb: string,
  detail: string,
  changes: AdultEventChoice['changes'],
  outcome: string,
  extras: Partial<Omit<AdultEventChoice, 'id' | 'verb' | 'detail' | 'changes' | 'outcome'>> = {},
): AdultEventChoice {
  return { id, verb, detail, changes, outcome, ...extras };
}

/** 公共成年生活事件池（精简文案 + 清晰四项正向资源取舍 + Buff/Debuff 互动）。 */
export const BASE_ADULT_EVENTS: AdultEvent[] = [
  {
    id: 'first-salary', afterChapter: 0, age: 20, category: '钱与自由', title: '第一笔完整收入',
    artId: 'first-salary',
    text: '第一笔真正属于自己的收入到账，余额第一次像一张小小的选票。',
    question: '这笔钱先投给哪一种生活？',
    choices: [
      adultChoice('save', '先存三个月余量', '给自己垫一层底。', { money: 2, bonds: -1 }, '推掉几场聚餐把钱存下，余额没变成炫耀，却让后来的坏消息没那么刺耳。', { mark: MARKS.savings, trait: 'insight' }),
      adultChoice('home', '替家里分担一笔花销', '让家里轻松一点。', { money: -1, bonds: 2 }, '家里嘴上说乱花钱，语气却明显松快了。', { trait: 'empathy' }),
      adultChoice('live', '买下向往已久的演出票', '成年不该只剩账单。', { money: -1, heart: 2, energy: 1 }, '散场走回住处，第一次觉得花掉的钱也能留下力量。', { trait: 'nerve' }),
    ],
  },
  {
    id: 'night-class', afterChapter: 0, age: 21, category: '进修与时间', title: '周二晚上的教室',
    artId: 'night-class',
    text: '一门下班后的实操夜校开放报名，学费不便宜，每周还要占掉两个晚上。',
    question: '谋生以后，还肯把时间交给慢慢见效的积累吗？',
    choices: [
      adultChoice('enrol', '报名坚持上完', '先让本事长在自己身上。', { money: -1, energy: -1 }, '你学到的不只是一门课，还有不被惯性吞掉的节奏。', { mark: MARKS.nightSchool, trait: 'insight' }),
      adultChoice('audit', '去旁听两节', '先试水温，不立刻填满日程。', { heart: 1, energy: 1 }, '没急着花大钱承诺一年，只踏实过好了几个晚上。', { trait: 'insight' }),
      adultChoice('overtime', '多接加班攒钱', '眼前的余钱更踏实。', { money: 2, energy: -1, bonds: -1 }, '拿到了加班费，推掉了几场老友饭局，也记住了那扇暂时没推开的门。', { trait: 'nerve' }),
    ],
  },
  {
    id: 'checkup', afterChapter: 1, age: 24, category: '身体', title: '体检单上的箭头',
    artId: 'checkup',
    text: '几项指标旁多了向上的箭头。医生说不算重病，但“以后注意”意味着从今天开始。',
    question: '你会怎样对待这张提醒？',
    choices: [
      adultChoice('change', '改掉熬夜、规律作息', '从连续睡够七小时开始。', { heart: 1, energy: 2, money: -1 }, '最初几周什么也没发生，后来才明白没有恶化就是回报。', { removeMark: 'body-warning', trait: 'insight' }),
      adultChoice('ignore', '先把单子收进抽屉', '眼下正是拼劲头的时候。', { money: 2, energy: -1, bonds: -1 }, '那张纸安静躺着，你连续爽约了几次聚会，疲惫却总在深夜冒出来。', { mark: MARKS.bodyWarning, trait: 'nerve' }),
      adultChoice('company', '约朋友每周一起跑步', '把自律变成互相提醒。', { bonds: 1, energy: 2, money: -1 }, '跑得很慢、聊天比里程多，好在下周还愿意见面。', { mark: MARKS.mutualAid, removeMark: 'body-warning', trait: 'empathy' }),
    ],
  },
  {
    id: 'lease-renewal', afterChapter: 1, age: 24, category: '居所', title: '又一次打包纸箱',
    artId: 'lease-renewal',
    text: '住了两年的屋子要收回，三十天后必须搬离。纸箱又被拖了出来。',
    question: '家是固定地址，还是可以带走的秩序？',
    choices: [
      adultChoice('closer', '多花点钱租近一点', '用余钱换回睡眠与从容。', { money: -2, heart: 1, energy: 2 }, '新屋更小，但你第一次在天黑前回到家。', { requirement: { resource: 'money', min: 3, text: '需要至少 3 点余钱（避免归零）' }, mark: MARKS.portableHome, trait: 'insight' }),
      adultChoice('share', '找靠谱的人合租分摊', '成本和孤独都分出去一半。', { money: 1, bonds: 1 }, '玄关多了几双鞋，也多了下雨天帮收衣服的人。', { mark: MARKS.mutualAid, trait: 'empathy' }),
      adultChoice('farther', '搬去更远、房租更低的地方', '先守住账户余额。', { money: 2, energy: -1, bonds: -1 }, '每天的城市被拉长了，和城里的朋友渐渐只剩节日群发问候。', { trait: 'nerve' }),
    ],
  },
  {
    id: 'empty-week', afterChapter: 2, age: 28, category: '停顿', title: '突然空出来的一周',
    artId: 'empty-week',
    text: '项目意外空档，你得到七天无人催促的空白，身体先在周六睡到了下午。',
    question: '允许自己停下来，需要多大的底气？',
    choices: [
      adultChoice('rest', '彻底休整七天', '把睡觉和好好吃饭当正事。', { heart: 2, energy: 2 }, '第三天你停止为休息内疚，第七天紧绷终于松回原位。', { mark: MARKS.sabbatical, removeMark: 'body-warning', trait: 'empathy' }),
      adultChoice('repay-debt', '上门帮旧友还清人情', '把心里挂着的旧账结清。', { money: -1, bonds: 2, energy: 1 }, '你们在街口吃了碗面，背上那块石头终于落了地。', { removeMark: 'debt', trait: 'empathy' }),
      adultChoice('project', '埋头打磨自己的小作品', '替自己攒一条退路。', { heart: 1, bonds: -1 }, '关掉消息埋头七天，它没立刻变现，却证明离开现有饭碗你也能做成事。', { mark: MARKS.sidePath, trait: 'nerve' }),
    ],
  },
  {
    id: 'parent-call', afterChapter: 2, age: 28, category: '家庭', title: '电话里说“没什么”',
    artId: 'parent-call',
    text: '家里人说只是例行检查让你别请假，话筒边却传来医院叫号声。',
    question: '牵挂与生计撞在同一天，你怎么选？',
    choices: [
      adultChoice('return', '买最近一班车票回去', '先出现在走廊里再说。', { money: -1, bonds: 2, energy: -1 }, '检查虚惊一场。你在陪护椅睡了一夜，没后悔回来。', { mark: MARKS.hometownKey, trait: 'empathy' }),
      adultChoice('arrange', '远程托人挂号理清病历', '隔着距离把环节安排妥帖。', { money: -1, bonds: 1 }, '你隔几百公里盯完报告，学会独自消化担心。', { trait: 'insight' }),
      adultChoice('believe', '先守住眼前的活计', '准时交完手里的事。', { money: 2, bonds: -2, energy: -1 }, '活干完了，之后几次通话你们默契地没再提那天。', { trait: 'nerve', mark: MARKS.burnout }),
    ],
  },
  {
    id: 'friend-startup', afterChapter: 3, age: 34, category: '风险与边界', title: '老朋友的合伙邀约',
    artId: 'friend-startup',
    text: '信任的同行摊开一份还不完美的计划，邀你搭伙单干。',
    question: '三十多岁，愿拿多少确定性换共同签名？',
    choices: [
      adultChoice('join', '投入积蓄正式入伙', '真刀真枪干一场。', { money: -2, bonds: 1, energy: -1 }, '你们在折叠桌上签了字，没有欢呼，只有干脆的开始。', { requirement: { resource: 'money', min: 3, text: '需要至少 3 点余钱（避免归零）' }, mark: MARKS.founder, trait: 'nerve' }),
      adultChoice('parttime', '先用周末试跑三个月', '给野心一个受控试验期。', { energy: -1, heart: 1 }, '周末消失了，但你看清了这件事值不值得押注。', { mark: MARKS.sidePath, trait: 'insight' }),
      adultChoice('decline-help', '不入股，帮他算清风险', '顺手理顺自己的工作边界。', { bonds: 1, energy: 2 }, '你指出三个硬伤，边界反而保住了长久友谊。', { removeMark: 'burnout', trait: 'empathy' }),
    ],
  },
  {
    id: 'hometown-flat', afterChapter: 3, age: 35, category: '故乡与旧账', title: '老房子的抽屉',
    artId: 'hometown-flat',
    text: '家里商量处置住了很多年的旧屋，每个抽屉里都躺着你小时候的物件。',
    question: '记忆需要固定地址，还是轻装带在身上？',
    choices: [
      adultChoice('sell', '卖掉旧屋结清旧账', '不再拖住全家现金流。', { money: 2, bonds: -1, energy: 1 }, '交钥匙前拍下每个角落，后来常翻看的只有旧饭桌。', { removeMark: 'debt', trait: 'insight' }),
      adultChoice('keep', '出钱一起修缮保留', '留一个随时能回去的坐标。', { money: -2, bonds: 2, heart: 1 }, '漏水修好了，墙依然旧，你知道买下的不是升值。', { requirement: { resource: 'money', min: 3, text: '需要至少 3 点余钱（避免归零）' }, mark: MARKS.hometownKey, trait: 'empathy' }),
      adultChoice('archive', '挑一箱重要旧物轻装带走', '把家缩到随时能搬动的重量。', { money: 1, heart: 1, energy: 1 }, '装进箱子的东西比想象少，那件最早的旧物又跟你上路。', { mark: MARKS.portableHome, removeMark: 'body-warning', trait: 'nerve' }),
    ],
  },
  {
    id: 'study-again', afterChapter: 4, age: 40, category: '重新开始', title: '比同学大很多的课堂',
    artId: 'study-again',
    text: '新本事要从入门班学起，教室里大多是刚二十出头的年轻人。',
    question: '走过半生之后，还愿意重新显得笨拙吗？',
    choices: [
      adultChoice('student', '正式报班坐进第一排', '把资历留在门外认真记笔记。', { money: -1, heart: 1, energy: 1 }, '第一次作业七十分，你盯着红笔批注笑了很久。', { mark: MARKS.studentAgain, trait: 'insight' }),
      adultChoice('exchange', '用经验跟年轻人换课', '在同一张桌上互为师生。', { bonds: 1, heart: 1 }, '年龄不再只是代沟，而是可以互换的视野。', { mark: MARKS.mentor, trait: 'empathy' }),
      adultChoice('self-pace', '按自己步子慢慢自学', '不追证书，也不急着证明。', { energy: 2, heart: 1 }, '进度很慢，但半年后你确实推开了那扇新门。', { trait: 'nerve' }),
    ],
  },
  {
    id: 'care-years', afterChapter: 4, age: 42, category: '照护与日常', title: '被切成小格的日历',
    artId: 'care-years',
    text: '长辈需要长期照护，复查、药盒、工作与睡眠挤在同一张日历上。',
    question: '怎样扛起一场不能靠一次勇敢解决的长跑？',
    choices: [
      adultChoice('network', '建一份轮班与求助清单', '承认不是铁打的，清晰分工。', { money: -1, bonds: 2, energy: 1 }, '清单不浪漫，却让每个人都知道何时顶上。', { mark: MARKS.caregiver, trait: 'insight' }),
      adultChoice('professional', '请专业照护分担日常', '爱不等于凡事亲手硬扛。', { money: -2, heart: 2, energy: 2 }, '琐碎被接手后，探望时你终于能安心陪着说话。', { requirement: { resource: 'money', min: 3, text: '需要至少 3 点余钱（避免归零）' }, mark: MARKS.caregiver, trait: 'empathy' }),
      adultChoice('alone', '自己先全部接下', '习惯先用肩膀挡在外面。', { heart: -1, energy: -1, bonds: 1 }, '一切井井有条，直到某天在走廊才想起替自己买份热饭。', { mark: MARKS.caregiver, trait: 'nerve' }),
    ],
  },
];
