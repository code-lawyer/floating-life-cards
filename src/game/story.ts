import { BASE_ADULT_EVENTS, MARKS } from './content';
import { CONSTRAINT_FALLBACK } from './constants';
import { getArchetype } from './identities';
import { SCHOOL_TRACK_LABEL } from './presentation';
import type {
  AdultEvent,
  FamilyTier,
  GameState,
  GrowthChoice,
  GrowthNode,
  LifeCard,
  MemoryEcho,
  SchoolTrack,
} from './types';

function makeChoice(
  id: string,
  verb: string,
  detail: string,
  approach: GrowthChoice['approach'],
  changes: GrowthChoice['changes'],
  costText: string,
  card: GrowthChoice['card'],
  extras: Partial<Pick<GrowthChoice, 'trackEffect' | 'storyFlag'>> = {},
): GrowthChoice {
  const trait = approach === '洞察' ? 'insight' : approach === '行动' ? 'nerve' : 'empathy';
  return { id, verb, detail, approach, trait, changes, costText, card, ...extras };
}

/**
 * 10 站精简童年节点（4 个共通大节点 + 6 个日常/出身片段）。
 * 文字精炼、留白充足，每张记忆牌只保留「做法 + 牌力 + 一句回忆」。
 */
export function resolveGrowthNode(
  state: Pick<GameState, 'growthIndex' | 'origin' | 'schoolTrack' | 'storyFlags' | 'cards'>,
): GrowthNode | null {
  const tier: FamilyTier = state.origin?.tier ?? 'moderate';
  const track: SchoolTrack = state.schoolTrack ?? 'regular-high';

  switch (state.growthIndex) {
    case 0: {
      const familyContext = tier === 'affluent'
        ? '餐桌旁已经摆好了明天要报的衔接班传单。'
        : tier === 'humble'
          ? '大人刚收工回来，认真擦干手准备看你的卷子。'
          : '厨房飘出饭菜香，门锁已经响了。';
      return {
        index: 0, id: 'node-elementary', age: 7, kind: 'milestone', stage: '小学',
        title: '第一张要签字的卷子', artId: 'growth-07',
        text: `小学第一次正式测验，红笔写着六十八分。${familyContext}`,
        question: '你怎么把这张卷子递出去？',
        choices: [
          makeChoice('7a', '先逐行订正错题再签字', '让错误排成一张能看懂的地图。', '洞察',
            { energy: -1 }, '在台灯下多坐了一小时，你第一次发现分数背后是有规律的。',
            { title: '错题地图', approach: '洞察', power: 4, memory: '逐行订正后，失败第一次变成下一步的地图。' },
            { storyFlag: '7-correct' }),
          makeChoice('7b', '进门就坦白递过去', '先承担最难熬的那十秒。', '行动',
            { heart: 1, energy: -1 }, '空气安静了片刻，说出口后你拿回了主动权。',
            { title: '不藏的试卷', approach: '行动', power: 4, memory: '最难开口的十秒过去后，坦白比躲藏更省力。' },
            { storyFlag: '7-honest' }),
          makeChoice('7c', '问大人小时候考过几分', '把审问变成两代人的交谈。', '共情',
            { bonds: 1 }, '大人讲起早年考砸的糗事，晚饭重新有了笑声。',
            { title: '大人的六十八分', approach: '共情', power: 4, memory: '大人们也不是生来就会，问题可以坐下来谈。' },
            { storyFlag: '7-talk' }),
        ],
      };
    }

    case 1: {
      const hint = tier === 'affluent'
        ? '家里留出了课外班预算，你可以自由挑一个去处。'
        : tier === 'humble'
          ? '没有兴趣班，但旧巷、操场和修理铺都是免费课堂。'
          : '放学后两小时属于你，这是童年最轻快的空白。';
      return {
        index: 1, id: 'node-talent-seed', age: 9, kind: 'fragment', stage: '小学',
        title: '下午四点半的去处', artId: 'growth-09',
        text: `放学铃响后同学们散开。${hint}`,
        question: '你把最多的课余下午留给了哪里？',
        choices: [
          makeChoice('9-run', '去操场跟着校队练长跑', '汗涩了眼睛，风声却让人着迷。', '行动',
            { heart: 1, energy: 1 }, '腿酸了一周，你的呼吸和耐力悄悄稳了一截。',
            { title: '四百米节奏', approach: '行动', power: 5, playCost: { energy: -1 }, memory: '跑不动时别盯终点，只数脚下这十步。' },
            { storyFlag: 'talent-sport' }),
          makeChoice('9-read', '泡在旧书摊与图书馆', '顺着问题一直往下追查。', '洞察',
            { energy: 1 }, '你在纸页里攒下安静的观察法，遇事先看脉络。',
            { title: '页边批注', approach: '洞察', power: 4, memory: '书页空白处的几行铅笔字，比死记硬背留得更久。' },
            { storyFlag: 'talent-study' }),
          makeChoice('9-club', '帮大家组织课后游戏和值日', '有人吵架就拉到一边讲和。', '共情',
            { bonds: 1 }, '多操心了不少琐事，但大家都愿意听你把话说完。',
            { title: '共同值日表', approach: '共情', power: 4, memory: '闹别扭的人只要分到清楚位置，也能一起做事。' },
            { storyFlag: 'talent-social' }),
        ],
      };
    }

    case 2:
      return {
        index: 2, id: 'node-teacher', age: 10, kind: 'fragment', stage: '小学',
        title: '讲台与红笔', artId: 'growth-10',
        text: '周老师念了你的作文，却把你最在意的那句实话划掉了，说“考试这样写不讨巧”。',
        question: '当权威递来更稳妥的标准，你怎么回应？',
        choices: [
          makeChoice('10a', '拿草稿去问清评分标准', '弄明白好文章和高分卷隔着什么。', '洞察',
            { energy: -1 }, '周老师认真讲了半小时规则。你看懂了标准，也留着自己的底稿。',
            { title: '两份底稿', approach: '洞察', power: 4, memory: '一份应付标准，一份留给自己——你看清了规则边界。' },
            { storyFlag: 'teacher-ask' }),
          makeChoice('10b', '当面坚持保留那句实话', '哪怕少拿两分，也不愿改圆滑。', '行动',
            { bonds: -1, heart: 1 }, '气氛微僵，周老师却在末尾悄悄写下：“有骨气，别丢了。”',
            { title: '没删的那一行', approach: '行动', power: 5, playCost: { bonds: -1 }, memory: '你宁可丢两分，也没让别人擦掉真正想说的话。' },
            { storyFlag: 'teacher-stand' }),
          makeChoice('10c', '听懂老师善意，顺着请教', '看出老师在护着你少吃暗亏。', '共情',
            { bonds: 1, energy: 1 }, '周老师拍了拍你的肩，往后很多年都在关键处提醒你。',
            { title: '办公室里的茶杯', approach: '共情', power: 4, memory: '善意有时穿着严厉外套，听懂背后用意便多了引路人。' },
            { storyFlag: 'teacher-bond' }),
        ],
      };

    case 3:
      return {
        index: 3, id: 'node-primary-grad', age: 12, kind: 'milestone', stage: '小升初',
        title: '小升初前的最后一天', artId: 'growth-12',
        text: '拍毕业照前，同桌阿禾偷偷告诉你家里出了变故要外地借读。班会上老师正追问他为何发呆。',
        question: '告别童年以前，你怎么护住这段同窗情分？',
        choices: [
          makeChoice('12a', '替他理清转学后的联系方式', '记下新地址约定写信别断线。', '洞察',
            { bonds: 1 }, '你们认真交换了地址条，告别不再只是稀里糊涂地走散。',
            { title: '工整的地址条', approach: '洞察', power: 4, memory: '你把“以后再联系”落实成了一行真正能寄到的字。' },
            { storyFlag: 'ahe-plan' }),
          makeChoice('12b', '拉上全班去医务室门口补合影', '少一个人就不算完整毕业。', '行动',
            { heart: 1, energy: -1 }, '那张光线发白的合影成了阿禾离开前最珍贵的纪念。',
            { title: '人齐的毕业照', approach: '行动', power: 4, memory: '效率可以等一分钟，重要的人不能被落在镜头外。' },
            { storyFlag: 'ahe-photo' }),
          makeChoice('12c', '替他挡住追问，说“给他一点时间”', '守住一个十二岁孩子的体面。', '共情',
            { bonds: 1, energy: 1 }, '阿禾红着眼眶点了点头，这句话被他带去了很远的地方。',
            { title: '安静的盾', approach: '共情', power: 4, memory: '没有追问，也是一种把人接住的方式。' },
            { storyFlag: 'ahe-shield' }),
        ],
      };

    case 4: {
      if (tier === 'affluent') {
        return {
          index: 4, id: 'node-family-affluent', age: 13, kind: 'fragment', stage: '初中',
          title: '餐桌上的“为你好”', artId: 'growth-13-affluent',
          echo: { sourceAge: '出身', text: '优渥家境第一次亮出附带条款：资源充足，但轨迹早已画好。' },
          text: '刚上初一，长辈就在家宴上替你敲定了重点班、竞赛、留学的十年路线。',
          question: '面对铺好的红毯与隐形栏杆，你怎么回应？',
          choices: [
            makeChoice('13-aff-a', '拆解利弊，提出补充条件', '借势但不交出全部方向盘。', '洞察',
              { energy: -1 }, '长辈惊讶于你的冷静，第一次把你当成可以谈判的对象。',
              { title: '餐桌谈判', approach: '洞察', power: 5, playCost: { bonds: -1 }, memory: '借力不等于交权，你学会在优渥里划出自己条款。' },
              { storyFlag: 'family-negotiate' }),
            makeChoice('13-aff-b', '当场推开剧本，坚持自选路', '宁可少拿倾斜资源也要自己做主。', '行动',
              { money: -1, heart: 1 }, '家宴冷场十分钟，走出门时夜风却格外清爽。',
              { title: '推开的剧本', approach: '行动', power: 5, playCost: { money: -1 }, memory: '第一次对既定轨道说不，知道自由要自己付账。' },
              { storyFlag: 'family-rebel' }),
            makeChoice('13-aff-c', '先安抚父母，私下攒自己本事', '照顾期待，也留出自己的时间。', '共情',
              { bonds: 1, energy: 1 }, '餐桌维持体面，你在灯下悄悄多留一小时给自己。',
              { title: '体面的留白', approach: '共情', power: 4, memory: '照顾他人期待，不等于放弃心里真正想守的东西。' },
              { storyFlag: 'family-gentle' }),
          ],
        };
      }
      if (tier === 'humble') {
        return {
          index: 4, id: 'node-family-humble', age: 13, kind: 'fragment', stage: '初中',
          title: '柜台后的账本', artId: 'growth-15',
          echo: { sourceAge: '出身', text: '家里从不诉苦，但你比同龄人更早读懂了账本。' },
          text: '家里一笔应收款拖了半年，学费和冬衣钱撞在一起。大人们在灯下压低声音算账。',
          question: '听懂没说出口的难处后，你做了什么？',
          choices: [
            makeChoice('13-hum-a', '帮家里把零散单据列清', '把焦灼变成能逐项解决的数字。', '洞察',
              { money: 1 }, '理清账目找回一笔漏算尾款，大人第一次认真听你算账。',
              { title: '家庭账本', approach: '洞察', power: 4, memory: '数字不会安慰人，却能让最慌的夜里看见出路。' },
              { storyFlag: 'family-budget' }),
            makeChoice('13-hum-b', '周末去邻街铺子搬货挣贴补', '先用自己的力气顶上去。', '行动',
              { money: 2, energy: -1 }, '掌心磨出红印，攥着第一笔工钱时脊背挺得很直。',
              { title: '第一份工钱', approach: '行动', power: 5, playCost: { energy: -1 }, memory: '很少，但那是你靠双手从世界实打实换来的。' },
              { storyFlag: 'family-work' }),
            makeChoice('13-hum-c', '照常讲学校趣事，接过家务', '不让窘迫吹散家里的热气。', '共情',
              { bonds: 1, heart: 1 }, '饭桌重现笑声，你知道守住日常有多重要。',
              { title: '热着的晚饭', approach: '共情', power: 4, memory: '日子再紧，有人稳住热饭和笑声，家就不会散。' },
              { storyFlag: 'family-warmth' }),
          ],
        };
      }
      return {
        index: 4, id: 'node-family-moderate', age: 13, kind: 'fragment', stage: '初中',
        title: '停掉的加班车', artId: 'growth-13-moderate',
        echo: { sourceAge: '出身', text: '小康的安稳看似寻常，其实经不起太多风浪。' },
        text: '父母单位效益下滑，家里取消出游，正纠结要不要咬牙报昂贵的培优班。',
        question: '你怎样分担普通家庭的这份紧绷？',
        choices: [
          makeChoice('13-mod-a', '列出薄弱项，自己定省钱计划', '把钱和精力都用在刀刃上。', '洞察',
            { money: 1 }, '父母松了口气，你也学会为精力排优先级。',
            { title: '必要与想要', approach: '洞察', power: 4, memory: '资源有限时，清楚排序比盲目堆砌更管用。' },
            { storyFlag: 'family-plan' }),
          makeChoice('13-mod-b', '练出一门拿得出手的实操本事', '不把全部赌注只押在卷子上。', '行动',
            { heart: 1 }, '你在课外攒下一套看得见的本事，心里踏实许多。',
            { title: '留一手本事', approach: '行动', power: 5, playCost: { money: -1 }, memory: '多握一件自己能做成的事，就不必怕风向突变。' },
            { storyFlag: 'family-craft' }),
          makeChoice('13-mod-c', '主动分担家务，让餐桌轻松点', '彼此照应才能扛过低谷。', '共情',
            { bonds: 1, energy: 1 }, '大人们不再把担忧全咽在肚子里，一家人靠得更近。',
            { title: '饭桌上的笑声', approach: '共情', power: 4, memory: '轻松不是假装无事，而是在动荡里护住彼此。' },
            { storyFlag: 'family-ease' }),
        ],
      };
    }

    case 5: {
      const hadSport = state.storyFlags['node:talent-seed'] === 'talent-sport';
      return {
        index: 5, id: 'node-sports', age: 14, kind: 'fragment', stage: '初中',
        title: '操场最后一圈', artId: 'growth-14-sports',
        echo: hadSport ? { sourceAge: 9, text: '九岁在操场跑出的耐力，十四岁迎来真正的检阅。' } : undefined,
        text: '校运会接力临时缺人，看台上还有人拿班里跑得最慢的同学起哄开玩笑。',
        question: '发令枪响前，你站在操场哪个位置？',
        choices: [
          makeChoice('14a', '系紧鞋带顶上最难的第三棒', '哪怕腿像灌了铅也扛下来。', '行动',
            { heart: 1, energy: hadSport ? 0 : -1 }, '冲过终点几乎喘不上气，胸口那股硬扛过去的热劲久久没散。',
            { title: '没停下的最后一圈', approach: '行动', power: 5, playCost: { energy: -1 }, memory: '肺里发烫时没放慢，身体记住了怎样把苦活熬过去。' },
            { storyFlag: 'sport-runner' }),
          makeChoice('14b', '重新排布棒次和配速', '用合理分工把全班短板兜住。', '洞察',
            { energy: 1 }, '调棒后班级反超两名，你尝到了调度和节奏的甜头。',
            { title: '配速表', approach: '洞察', power: 4, memory: '蛮力跑不完全程，分好体力节奏才能笑到最后。' },
            { storyFlag: 'sport-pace' }),
          makeChoice('14c', '打断起哄，陪跑最后一百米', '没人该在全校面前被孤立。', '共情',
            { bonds: 1 }, '嘲笑停了下来，看台响起真正落到人身上的掌声。',
            { title: '陪跑一百米', approach: '共情', power: 4, memory: '站在人群对面很难，但陪落单的人过终点更值得记住。' },
            { storyFlag: 'sport-stand' }),
        ],
      };
    }

    case 6: {
      const hint = tier === 'affluent'
        ? '冲刺名校资源充足，但每天只睡六小时。'
        : tier === 'humble'
          ? '早点学手艺挣钱，还是咬牙走升学路，全家都在等你开口。'
          : '重点高中、普通高中和优质职校摆在同一张志愿纸上。';
      return {
        index: 6, id: 'node-zhongkao', age: 15, kind: 'milestone', stage: '中考',
        title: '中考分岔口', artId: 'growth-13',
        text: `初三最后一个晚自习，模拟排位铺满课桌。${hint}`,
        question: '这张分流志愿，你把自己送往哪条路？',
        choices: [
          makeChoice('15a', '拼尽全力冲进重点高中', '接受更高竞争，抓紧上升通道。', '洞察',
            { energy: -1 }, '你跨进分数线最高的门，也提前尝到密不透风的紧绷。',
            { title: '模拟卷堆栈', approach: '洞察', power: 5, playCost: { bonds: -1 }, memory: '你学会在密不透风的考场里稳住呼吸，把难题拆开。' },
            { trackEffect: 'key-high', storyFlag: 'track-key' }),
          makeChoice('15b', '报读实操过硬的职校技术专业', '把青春押在一门硬手艺上。', '行动',
            { money: 1, energy: 1 }, '走进实训车间第一天，你觉得双手终于放对了地方。',
            { title: '第一套工装', approach: '行动', power: 4, memory: '你选了早早接触真实工序的路，不再只盯红叉排名。' },
            { trackEffect: 'vocational', storyFlag: 'track-voc' }),
          makeChoice('15c', '进入普通高中，留出摸索空间', '边读书边保留视野和人际。', '共情',
            { heart: 1, bonds: 1 }, '校园没那么卷，你多了喘息，也更早学会自己拿主意。',
            { title: '留白的课表', approach: '共情', power: 4, memory: '不在最挤赛道里，反而有空看清窗外更大的世界。' },
            { trackEffect: 'regular-high', storyFlag: 'track-reg' }),
        ],
      };
    }

    case 7: {
      const sceneSetting = track === 'vocational'
        ? '实训楼后林荫道上，隔壁班林舟塞来一张小纸条，问周末要不要一起去江边。'
        : track === 'key-high'
          ? '晚自习停电十分钟里，前排林舟递来折成方块的纸条——只有你们偷偷聊过远方。'
          : '秋游大巴最后一排，林舟分来一半耳机，轻声问你以后想留下还是远行。';
      return {
        index: 7, id: 'node-first-love', age: 16, kind: 'fragment', stage: SCHOOL_TRACK_LABEL[track],
        title: '没寄出的纸条', artId: 'growth-16-first-love',
        text: `${sceneSetting}心动毫无预兆，前途与毕业同样近在眼前。`,
        question: '面对人生第一场认真喜欢，你怎么安放？',
        choices: [
          makeChoice('16a', '约定先各自往前走', '不回避心动，也不替未来欠账。', '洞察',
            { heart: 1, bonds: 1 }, '你们在扉页写下同一句约定，后来熬不住的夜里常想起那晚。',
            { title: '克制的约定', approach: '洞察', power: 4, memory: '真正的喜欢不是拉住彼此停下，而是站稳后再重逢。' },
            { storyFlag: 'love-promise' }),
          makeChoice('16b', '勇敢牵手过好这个夏天', '哪怕未必同路，也不留遗憾。', '行动',
            { heart: 2, energy: -1 }, '时光短暂却明亮，分别酸涩，却教会你全心投入过一个人。',
            { title: '夏天的单车后座', approach: '行动', power: 4, memory: '十六岁晚风教会你：敢认真爱过，就不算白走一程。' },
            { storyFlag: 'love-brave' }),
          makeChoice('16c', '把纸条夹进书页，退后半步', '在最干净的时候留一份温柔克制。', '共情',
            { bonds: 1, energy: 1 }, '你们成了最懂彼此沉默的朋友，没说破的话反而陪了很久。',
            { title: '书页里的纸条', approach: '共情', power: 4, memory: '懂得克制与放手，是少年人第一堂成年课。' },
            { storyFlag: 'love-gentle' }),
        ],
      };
    }

    case 8: {
      const originCard = state.cards[1] ?? state.cards[0];
      return {
        index: 8, id: 'node-turning-17', age: 17, kind: 'fragment', stage: SCHOOL_TRACK_LABEL[track],
        title: '毕业前最后一个深秋', artId: 'growth-16',
        echo: originCard
          ? { sourceAge: originCard.originAge === '格局' || originCard.originAge === '世界' ? '出身' : originCard.originAge, sourceCardId: originCard.id, text: '从早年一路攒下的性情与习惯，在成年前迎来最后一次正面检验。' }
          : undefined,
        text: '离毕业只剩最后一年，身边都在催你“收收心，别折腾自己的想法，照最稳妥的路走”。',
        question: '面对现实的催促，你怎样守住自己的底气？',
        choices: [
          makeChoice('17a', '顶住质疑，把真本事磨硬', '熬过瓶颈期，让底气站稳脚跟。', '行动',
            { heart: 1, energy: -1 }, '后来你才发现，成年后最救命的恰恰是这股不肯松手的底子。',
            { title: '磨亮的底气', approach: '行动', power: 5, memory: '你没在最累时松手，让倔强长成了抢不走的底牌。' },
            { storyFlag: '17-push' }),
          makeChoice('17b', '拆清现实和热爱的平衡点', '把眼前与长远放进同一本账算清。', '洞察',
            { energy: 0 }, '进度没孤注一掷快，却稳稳留住了退路与清醒。',
            { title: '长期账', approach: '洞察', power: 4, memory: '你第一次把热爱和现实放进同一本账里算清。' },
            { storyFlag: '17-balance' }),
          makeChoice('17c', '请教几位过来人，稳步蓄力', '先安顿眼前与家人，再择机出发。', '共情',
            { bonds: 1, energy: 1 }, '前辈们答案不同，却共同告诉你：只要人不忘，本事不过期。',
            { title: '借来的远见', approach: '共情', power: 4, memory: '从别人的遗憾里认出自己，懂得何时收力、何时出发。' },
            { storyFlag: '17-mentor' }),
        ],
      };
    }

    case 9: {
      const prompt = track === 'vocational'
        ? '技能等级考与顶岗实习名单同时贴出：专升本、进厂技术岗、或直接闯荡城市。'
        : '高考志愿截止只剩十一分钟：远方名校、应用技术院校、或直接走进社会。';
      return {
        index: 9, id: 'node-gaokao', age: 18, kind: 'milestone', stage: '高考 · 成年',
        title: '志愿表最后一格', artId: 'growth-17',
        text: `${prompt}这是成年前最后一张别人替你设好倒计时的表格。`,
        question: '你打算以什么姿态迈进成年？',
        choices: [
          makeChoice('18a', '瞄准更高学历与制度通道', '相信知识规则，愿背更高期待。', '洞察',
            { energy: -1 }, '确认键按下，你为自己选定了一条长期进阶的长坡。',
            { title: '十一分钟模型', approach: '洞察', power: 5, memory: '越大的决定越要算清最坏情况，你替勇敢留好后路。' },
            { storyFlag: '18a' }),
          makeChoice('18b', '押注实操技能与专业工位', '最快把真本事变成手里底气。', '行动',
            { money: 1 }, '工具包与专业书装进同一只箱子，你准备用结果说话。',
            { title: '离站车票', approach: '行动', power: 5, memory: '目的地从名词变成具体日期，你迈出属于自己的一步。' },
            { storyFlag: '18b' }),
          makeChoice('18c', '先投身城市灵活谋生', '把自由与主动握在自己手里。', '共情',
            { heart: 1, bonds: 1 }, '和家人聊清边界后，你拎着旧行李箱走进了人潮。',
            { title: '可以离开的家', approach: '共情', power: 5, memory: '牵挂没变成绳子，走出去也能守住回家的路。' },
            { storyFlag: '18c' }),
        ],
      };
    }

    default:
      return null;
  }
}

/** 因果与回响成年事件（每章必排入 1 个，串联零岁家门、阿禾、林舟、周老师与终局旧物）。 */
export const ECHO_ADULT_EVENTS: AdultEvent[] = [
  {
    id: 'echo-origin-affluent', afterChapter: 0, age: 21, category: '出身回响', title: '家里打来的一通安排电话',
    artId: 'origin-echo', isEcho: true,
    echo: { sourceAge: '出身', text: '富贵之家的护栏再次出现：捷径摆在眼前，代价是交出方向盘。' },
    text: '长辈托关系找好清闲去处，劝你别在外面吃苦：“我们铺路，也是怕你走弯路。”',
    question: '成年第一站，要接过家里递来的拐杖吗？',
    choices: [
      { id: 'accept-help', verb: '接受助力，但明说工作边界', detail: '借势同时自己扛下实事。', changes: { money: 2, energy: -1 }, mark: MARKS.debt, trait: 'insight', outcome: '拿到更好启动筹码，也清楚人情早晚要用成绩还清。' },
      { id: 'refuse-firm', verb: '谢绝安排，靠自己再熬两年', detail: '守住自己选的路。', changes: { heart: 1, bonds: -2 }, trait: 'nerve', outcome: '电话那头沉默了很久却没再反驳，账上紧些，心里却踏实。' },
      { id: 'negotiate-middle', verb: '请长辈只给建议，不代敲门', detail: '把控制改成两代交流。', changes: { bonds: 1, energy: 1 }, trait: 'empathy', outcome: '那晚你们像两个大人聊了很久，旧包袱仿佛轻了一点。' },
      { id: 'aff-echo-boundary', verb: '重申十三岁餐桌的约定', detail: '资源可合作，人生自己签字。', changes: { money: 1, heart: 1, energy: 1 }, flagRequirement: { key: 'node:family-affluent', values: ['family-negotiate', 'family-rebel'], text: '需要 13 岁家宴上曾谈清条件或推开剧本' }, trait: 'insight', outcome: '长辈笑着摇头：“从十三岁起就这套脾气。”这一次他们真正尊重了你。' },
    ],
  },
  {
    id: 'echo-origin-moderate', afterChapter: 0, age: 21, category: '出身回响', title: '父母攒下的一笔应急钱',
    artId: 'origin-echo', isEcho: true,
    echo: { sourceAge: '出身', text: '普通家庭最熟悉的画面：不多不少的积蓄，裹着沉甸甸牵挂。' },
    text: '父母转来省吃俭用攒下的钱说“不够家里还有”，你知道那是他们留着换旧电器的钱。',
    question: '面对毫无保留的托举，你怎么接？',
    choices: [
      { id: 'return-half', verb: '原路退回，只收心意', detail: '让他们把钱留着养老。', changes: { heart: 2, bonds: 1 }, trait: 'nerve', outcome: '他们嘴上说你见外，转身却在亲戚群里骄傲提了三次你已独立。' },
      { id: 'borrow-formal', verb: '立借据记账，约定两年还清', detail: '收下余量，不让爱变消耗。', changes: { money: 2 }, mark: MARKS.debt, trait: 'insight', outcome: '救急的钱稳住眼前房租，你把还款日期工整写进备忘录。' },
      { id: 'buy-gift', verb: '留一小部分，顺手给家换电器', detail: '有来有往，两代人都体面。', changes: { money: -1, bonds: 2, energy: 1 }, trait: 'empathy', outcome: '送货师傅走后，家里那种勉强凑合的旧响声少了一样。' },
      { id: 'mod-echo-plan', verb: '像十三岁那年一起把账算清', detail: '摊开收支表让他们真正放心。', changes: { money: 1, bonds: 1, energy: 1 }, flagRequirement: { key: 'node:family-moderate', values: ['family-plan', 'family-ease'], text: '需要 13 岁时曾主动理清计划或稳住餐桌' }, trait: 'insight', outcome: '父母看完收支表彻底安心，把钱存回定期，你也少了一层愧疚。' },
    ],
  },
  {
    id: 'echo-origin-humble', afterChapter: 0, age: 21, category: '出身回响', title: '老家急需周转的那天',
    artId: 'origin-echo', isEcho: true,
    echo: { sourceAge: '出身', text: '贫困人家的早熟不会随成年消失，刚稳住的收入很快迎来考验。' },
    text: '家里突然有修缮和医药急支，大人不好意思开口，只发语音问你最近冷不冷。',
    question: '自己也才勉强站稳时，你怎么伸手？',
    choices: [
      { id: 'send-money', verb: '咬牙寄回大半积蓄', detail: '先替家里补上窟窿。', changes: { money: -1, bonds: 2, energy: -1 }, trait: 'empathy', outcome: '账户瘦下去，但听见电话那头踏实的声音，知道花得值。' },
      { id: 'plan-together', verb: '帮家里拆解报销与分期', detail: '把每分钱算在刀刃上。', changes: { money: -1, bonds: 1, energy: 1 }, trait: 'insight', outcome: '报销和分期省下一大截，清醒比硬扛更能护住家人。' },
      { id: 'borrow-peer', verb: '向信得过的同行周转先顶上', detail: '保住现金流，背上一份人情。', changes: { money: 1, bonds: 1 }, mark: MARKS.debt, trait: 'nerve', outcome: '急事顺利扛过，你牢牢记下这份雪中送炭的情分。' },
      { id: 'hum-echo-craft', verb: '靠十三岁攒下的手艺多接一单', detail: '用早年本事带全家渡关。', changes: { money: 1, bonds: 2 }, flagRequirement: { key: 'node:family-humble', values: ['family-budget', 'family-work'], text: '需要 13 岁时曾帮家里理账或打工贴补' }, trait: 'nerve', outcome: '窟窿补上了，手里也没见底。大人眼里既有心疼也有踏实。' },
    ],
  },
  {
    id: 'echo-classmate-ahe', afterChapter: 1, age: 25, category: '同窗回响', title: '阿禾发来的长语音',
    artId: 'friend-loan', isEcho: true,
    echo: { sourceAge: 12, text: '十二岁告别的那位同桌，隔了十三年再次敲响你的生活。' },
    text: '阿禾刚失业想借钱撑过空窗期：“不方便直说，当年你替我留过体面，我懂。”',
    question: '同窗情分落到成年账本上，你怎么答？',
    choices: [
      { id: 'lend-clear', verb: '借给他，写清宽裕还款计划', detail: '让信任和边界同时落地。', changes: { money: -1, bonds: 2 }, trait: 'insight', outcome: '金额与日期写清后，友情没有变薄，反而更安心。' },
      { id: 'help-job', verb: '陪他改简历、找门路', detail: '不许空诺，实打实陪走一程。', changes: { energy: -1, bonds: 2 }, trait: 'empathy', outcome: '改完最后一版天已全黑，他重新有了抬头看路的劲头。' },
      { id: 'decline-honest', verb: '坦白自己也紧绷，诚实婉拒', detail: '给友情留一扇清醒的门。', changes: { heart: 1, bonds: -2, energy: 1 }, trait: 'nerve', outcome: '他回了句“照顾好自己”，之后彼此默契地少了联络。' },
      { id: 'ahe-shield-echo', verb: '沿用十二岁默契：先问最急缺口', detail: '用最小代价帮他渡最难三天。', changes: { money: -1, bonds: 2, energy: 1 }, flagRequirement: { key: 'node:primary-grad', values: ['ahe-shield', 'ahe-plan'], text: '需要 12 岁时为阿禾留过余地或联系约定' }, trait: 'empathy', outcome: '原来他只急缺面试前一周房租，十二岁那份默契真的活到了今天。' },
    ],
  },
  {
    id: 'echo-first-love', afterChapter: 2, age: 29, category: '初恋回响', title: '站台上的那张熟面孔',
    artId: 'relationship-crossroad', isEcho: true,
    echo: { sourceAge: 16, text: '十六岁那张纸条，在二十九岁换乘站里突然有了回声。' },
    text: '在地铁换乘口，你又遇见了十六岁那年认识的林舟。便利店里聊起弯路，对方轻声问：还有没有可能再并肩？',
    question: '少年悸动撞上二十九岁现实，你怎么答？',
    choices: [
      { id: 'reconnect', verb: '认真约定保持联系，允许生长', detail: '不盲目抛下眼前，也不焊死心门。', changes: { heart: 2, bonds: 1 }, mark: MARKS.mutualAid, trait: 'empathy', outcome: '走出便利店天在下小雨，心口久违地重新暖了起来。' },
      { id: 'bless-part', verb: '微笑祝福，体面画上句号', detail: '承认两条路长成不同形状。', changes: { heart: 1, energy: 2 }, mark: MARKS.portableHome, trait: 'insight', outcome: '碰了碰温热纸杯，有些重逢是为了替当年的自己好好告别。' },
      { id: 'exchange-city', verb: '互留联络，成异乡照应', detail: '把悸动安放成成年人的守望。', changes: { bonds: 1, energy: 1 }, trait: 'insight', outcome: '没有勉强拧成一条路，陌生城市里多了一个随时能打通的号码。' },
      { id: 'love-echo-special', verb: '聊起十六岁那份真心，坦诚近况', detail: '把当年约定或夏天摊在桌上彼此照亮。', changes: { heart: 2, bonds: 1, energy: 1 }, flagRequirement: { key: 'node:first-love', values: ['love-promise', 'love-brave'], text: '需要 16 岁时认真约定或勇敢走过夏天' }, trait: 'empathy', outcome: '世上有一个人见过你最初的样子，也认可你如今的模样，这就够了。' },
    ],
  },
  {
    id: 'echo-teacher-specialty', afterChapter: 3, age: 34, category: '师长回响', title: '周老师的来信与邀约',
    artId: 'growth-10', isEcho: true,
    echo: { sourceAge: 10, text: '十岁讲台前谈过规则的周老师，二十四年后又递来一道题。' },
    text: '快退休的周老师找到你，请几位真正踩过坑的毕业生回去分享一次。',
    question: '三十四岁，你把怎样的自己带回教室？',
    choices: [
      { id: 'share-real', verb: '讲真实的跌倒与重新站起', detail: '不包装神话，留真实的解题过程。', changes: { heart: 1, bonds: 1, energy: 1 }, removeMark: 'burnout', trait: 'empathy', outcome: '走下讲台时，你觉得心底卡了很久的结也跟着松开了。' },
      { id: 'teach-skill', verb: '带去一套实用方法拆给年轻人', detail: '替后来人省去一点白走的弯路。', changes: { heart: 1, energy: 1 }, trait: 'insight', outcome: '周老师笑得眼角全是皱纹：“当年那点较真，真长成气候了。”' },
      { id: 'decline-busy', verb: '寄去长信和书，把周末留给生活', detail: '分身乏术也认真回应惦记。', changes: { money: -1, energy: 2 }, removeMark: 'body-warning', trait: 'nerve', outcome: '周老师回信说，懂得量力而行本身就是最体面的长大。' },
      { id: 'teacher-echo-draft', verb: '带去十岁没删掉的底稿讲规则与底线', detail: '把当年读懂的道理交还二十四年后的讲台。', changes: { heart: 2, bonds: 1, energy: 1 }, flagRequirement: { key: 'node:teacher', values: ['teacher-ask', 'teacher-stand'], text: '需要 10 岁时曾追问标准或坚持实话' }, removeMark: 'burnout', trait: 'insight', outcome: '读懂规则不是屈服，而是为了护住那句不想被划掉的真话。' },
    ],
  },
  {
    id: 'echo-final-reflection', afterChapter: 4, age: 41, category: '人生回望', title: '箱底的那件旧物',
    artId: 'mentor-young', isEcho: true,
    echo: { sourceAge: '出身', text: '走过五场风浪，你重新摸到从零岁起留在身边的旧物。' },
    text: '整理旧箱翻出那件最早的旧物。年轻亲友来问：普通人这一生，到底怎样才算赢？',
    question: '四十一岁回望，你怎么定义自己打过的牌？',
    choices: [
      { id: 'keep-playing', verb: '不把普通牌看轻，就一直在牌桌上', detail: '每张认真打出的牌都算数。', changes: { heart: 1, energy: 1 }, mark: MARKS.mentor, trait: 'nerve', outcome: '你把旧物擦干净，放回了伸手就能摸到的抽屉。' },
      { id: 'gentle-peace', verb: '保住心气和在乎的人，比分数重要', detail: '不把人生熬成只剩输赢的竞赛。', changes: { bonds: 1, energy: 1 }, mark: MARKS.mentor, trait: 'empathy', outcome: '暮色温柔，你第一次彻底不再拿别人的标尺量自己。' },
      { id: 'keep-learning', verb: '四十一岁依然可以重新起手', detail: '过去是底牌，不是钉死原地的钉子。', changes: { heart: 1, energy: 1 }, mark: MARKS.studentAgain, trait: 'insight', outcome: '你在本子新页写下明年想学的小事。档案暂结，日子仍在继续。' },
    ],
  },
];

export const ALL_ADULT_EVENTS: AdultEvent[] = [...BASE_ADULT_EVENTS, ...ECHO_ADULT_EVENTS];

export function getScheduledEchoEvent(state: Pick<GameState, 'origin'>, afterChapter: number): AdultEvent | undefined {
  if (afterChapter === 0) {
    const tier = state.origin?.tier ?? 'moderate';
    return ECHO_ADULT_EVENTS.find((event) => event.id === `echo-origin-${tier}`);
  }
  if (afterChapter === 1) return ECHO_ADULT_EVENTS.find((event) => event.id === 'echo-classmate-ahe');
  if (afterChapter === 2) return ECHO_ADULT_EVENTS.find((event) => event.id === 'echo-first-love');
  if (afterChapter === 3) return ECHO_ADULT_EVENTS.find((event) => event.id === 'echo-teacher-specialty');
  if (afterChapter === 4) return ECHO_ADULT_EVENTS.find((event) => event.id === 'echo-final-reflection');
  return undefined;
}

export function memoryForEcho(state: Pick<GameState, 'cards'>, echo: MemoryEcho): LifeCard | null {
  if (echo.sourceCardId) {
    const exact = state.cards.find((card) => card.id === echo.sourceCardId);
    if (exact) return exact;
  }
  return state.cards.find((card) => card.originAge === echo.sourceAge) ?? null;
}

export interface LifeThread {
  id: string;
  title: string;
  origin: LifeCard;
  adultEvent: AdultEvent;
  choice: string | null;
  outcome: string | null;
}

export function getLifeThreads(state: Pick<GameState, 'cards' | 'origin' | 'storyFlags' | 'adultEventsResolved'>): LifeThread[] {
  const tier = state.origin?.tier ?? 'moderate';
  const specs: Array<{ id: string; title: string; sourceAge: number | '出身'; adultEventId: string }> = [
    { id: 'thread-origin', title: '家门与起点', sourceAge: '出身', adultEventId: `echo-origin-${tier}` },
    { id: 'thread-ahe', title: '同窗阿禾', sourceAge: 12, adultEventId: 'echo-classmate-ahe' },
    { id: 'thread-love', title: '十六岁的林舟', sourceAge: 16, adultEventId: 'echo-first-love' },
    { id: 'thread-teacher', title: '周老师与底稿', sourceAge: 10, adultEventId: 'echo-teacher-specialty' },
  ];

  return specs.flatMap((spec) => {
    const origin = state.cards.find((card) => card.originAge === spec.sourceAge);
    const adultEvent = ECHO_ADULT_EVENTS.find((event) => event.id === spec.adultEventId);
    if (!origin || !adultEvent) return [];
    const chosenId = state.storyFlags[`adult:${adultEvent.id}`];
    const chosen = adultEvent.choices.find((item) => item.id === chosenId);
    const resolved = state.adultEventsResolved.includes(adultEvent.id);
    return [{
      id: spec.id,
      title: spec.title,
      origin,
      adultEvent,
      choice: resolved ? (chosen?.verb ?? (chosenId === CONSTRAINT_FALLBACK.id ? CONSTRAINT_FALLBACK.verb : null)) : null,
      outcome: resolved ? (chosen?.outcome ?? (chosenId === CONSTRAINT_FALLBACK.id ? '当时余量不够，生活替你作了决定。' : null)) : null,
    }];
  });
}

export function personalPostscript(state: GameState): string {
  const archetype = getArchetype(state.archetypeId);
  const keepsake = state.origin?.keepsake ?? '那件旧物';
  const mostUsed = state.cards
    .filter((card) => (state.cardUsage[card.id] ?? 0) > 0)
    .sort((a, b) => (state.cardUsage[b.id] ?? 0) - (state.cardUsage[a.id] ?? 0))[0];

  const originPhrase = mostUsed
    ? typeof mostUsed.originAge === 'number'
      ? `留在 ${mostUsed.originAge} 岁的牌`
      : mostUsed.originAge === '出身'
        ? '从零岁带在身边的牌'
        : '十八岁起手时拿到的牌'
    : '';
  const part1 = mostUsed
    ? `后来整理${keepsake}时，你又想起「${mostUsed.title}」——这张${originPhrase}，陪你走过了 ${state.cardUsage[mostUsed.id]} 轮对局。`
    : `后来你重新收好${keepsake}，把这 ${state.cards.length} 段记忆一页页折进档案。`;
  const part2 = archetype ? `从「${archetype.title}」起手，` : '';
  const lastEcho = state.adultEventsResolved
    .map((id) => ECHO_ADULT_EVENTS.find((event) => event.id === id))
    .filter((event) => event !== undefined).at(-1);
  const choiceId = lastEcho && state.storyFlags[`adult:${lastEcho.id}`];
  const choice = lastEcho?.choices.find((item) => item.id === choiceId);
  const part3 = lastEcho && choice
    ? `在「${lastEcho.title}」里，你最终选了「${choice.verb}」。`
    : '没有被写进简历的下午，同样组成了今天的你。';
  return `${part1}${part2}${part3}`;
}

export function getAllPossibleGrowthNodes(): GrowthNode[] {
  const tiers: FamilyTier[] = ['affluent', 'moderate', 'humble'];
  const tracks: SchoolTrack[] = ['key-high', 'regular-high', 'vocational'];
  const seen = new Map<string, GrowthNode>();

  for (const tier of tiers) {
    for (const track of tracks) {
      for (let growthIndex = 0; growthIndex < 10; growthIndex += 1) {
        const node = resolveGrowthNode({
          growthIndex,
          origin: {
            tier, tierLabel: '', serial: '', place: '', household: '', texture: '', keepsake: '',
            sentence: '', summary: '', passiveTitle: '', passiveText: '',
            passive: { kind: 'narrative' },
            initialResources: { heart: 6, money: 5, bonds: 5, energy: 6 },
          },
          schoolTrack: track,
          storyFlags: {},
          cards: [],
        });
        if (node) seen.set(`${node.id}-${tier}-${track}`, node);
      }
    }
  }
  return [...seen.values()];
}
