import type { FamilyTier } from './types';

export type StaticSceneVisualId = 'origin' | 'contract-table' | 'deck' | 'ending';
export type SceneVisualId = StaticSceneVisualId | `growth-${string}` | `chapter-${string}` | `adult-${string}`;
export type SceneTone = 'childhood' | 'threshold' | 'adult' | 'aftermath';

export interface SceneVisual {
  id: SceneVisualId;
  src: string;
  alt: string;
  caption: string;
  panelCuts?: readonly [number, number];
  tone: SceneTone;
}

export const ART_WIDTH = 1672;
export const ART_HEIGHT = 941;

// The illustrations are also reused in family previews and echoes. Keep the
// two cuts in original image pixels, independent of age and story phase.
const PANEL_CUTS: Partial<Record<string, readonly [number, number]>> = {
  './art/adult-care-years-v1.webp': [568, 1103],
  './art/adult-checkup-v1.webp': [557, 1112],
  './art/adult-empty-week-v1.webp': [577, 1102],
  './art/adult-first-salary-v1.webp': [556, 1108],
  './art/adult-friend-loan-v1.webp': [555, 1115],
  './art/adult-friend-startup-v1.webp': [550, 1122],
  './art/adult-hometown-flat-v1.webp': [554, 1101],
  './art/adult-lease-renewal-v1.webp': [555, 1115],
  './art/adult-mentor-young-v1.webp': [555, 1115],
  './art/adult-night-class-v1.webp': [544, 1079],
  './art/adult-parent-call-v1.webp': [548, 1122],
  './art/adult-relationship-crossroad-v1.webp': [578, 1117],
  './art/adult-study-again-v1.webp': [564, 1115],
  './art/growth-07-v1.webp': [533, 1127],
  './art/growth-09-v1.webp': [594, 1132],
  './art/growth-10-v1.webp': [583, 1080],
  './art/growth-12-v1.webp': [548, 1099],
  './art/growth-13-v1.webp': [496, 1167],
  './art/growth-15-v1.webp': [550, 1113],
  './art/growth-16-v1.webp': [567, 1096],
  './art/growth-17-v1.webp': [496, 1095],
};

function makeVisual(visual: SceneVisual): SceneVisual {
  const panelCuts = PANEL_CUTS[visual.src];
  return panelCuts ? { ...visual, panelCuts } : visual;
}

const SCENE_VISUALS: Record<StaticSceneVisualId, SceneVisual> = {
  origin: makeVisual({ id: 'origin', src: './art/origin-key-art-v1.webp', alt: '清晨门口等待上学的旧书包', caption: '人生档案 00 · 家境是起点，不是终点', tone: 'childhood' }),
  'contract-table': makeVisual({ id: 'contract-table', src: './art/contract-key-art-v1.webp', alt: '签字倒计时前摆在桌上的合同与工作装备', caption: '成年困局 · 世界已经把问题放到桌上', tone: 'adult' }),
  deck: makeVisual({ id: 'deck', src: './art/deck-key-art-v1.webp', alt: '摊开在桌上的十二张童年记忆档案', caption: '十八岁 · 带上哪些经历进入成年', tone: 'threshold' }),
  ending: makeVisual({ id: 'ending', src: './art/ending-key-art-v1.webp', alt: '旧档案围着一本仍有许多空白页的人生册', caption: '人生档案 · 暂时结卷，不是停止生长', tone: 'aftermath' }),
};

const GROWTH_ART_MAP: Record<string, string> = {
  'growth-07': './art/growth-07-v1.webp',
  'growth-09': './art/growth-09-v1.webp',
  'growth-10': './art/growth-10-v1.webp',
  'growth-12': './art/growth-12-v1.webp',
  'growth-13': './art/growth-13-v1.webp',
  'growth-13-affluent': './art/growth-13-affluent-v1.webp',
  'growth-13-moderate': './art/growth-13-moderate-v1.webp',
  'growth-14-sports': './art/growth-14-sports-v1.webp',
  'growth-15': './art/growth-15-v1.webp',
  'growth-16': './art/growth-16-v1.webp',
  'growth-16-first-love': './art/growth-16-first-love-v1.webp',
  'growth-17': './art/growth-17-v1.webp',
  'adult-relationship-crossroad': './art/adult-relationship-crossroad-v1.webp',
};

const CHAPTER_ART_MAP: Record<string, string> = {
  'first-job': './art/chapter-first-job-v1.webp',
  city: './art/chapter-city-v1.webp',
  trust: './art/chapter-trust-v1.webp',
  turning: './art/chapter-turning-v1.webp',
  proposal: './art/chapter-proposal-v1.webp',
  'contract-terms': './art/contract-key-art-v1.webp',
};

const ADULT_ART_MAP: Record<string, string> = {
  'first-salary': './art/adult-first-salary-v1.webp',
  'friend-loan': './art/adult-friend-loan-v1.webp',
  'night-class': './art/adult-night-class-v1.webp',
  'lease-renewal': './art/adult-lease-renewal-v1.webp',
  checkup: './art/adult-checkup-v1.webp',
  'parent-call': './art/adult-parent-call-v1.webp',
  'origin-echo': './art/adult-origin-echo-v1.webp',
  'relationship-crossroad': './art/adult-relationship-crossroad-v1.webp',
  'empty-week': './art/adult-empty-week-v1.webp',
  'friend-startup': './art/adult-friend-startup-v1.webp',
  'hometown-flat': './art/adult-hometown-flat-v1.webp',
  'mentor-young': './art/adult-mentor-young-v1.webp',
  'study-again': './art/adult-study-again-v1.webp',
  'care-years': './art/adult-care-years-v1.webp',
  'growth-09': './art/growth-09-v1.webp',
  'growth-10': './art/growth-10-v1.webp',
  'growth-15': './art/growth-15-v1.webp',
};

export function getSceneVisual(id: StaticSceneVisualId): SceneVisual {
  return SCENE_VISUALS[id];
}

export function getOriginSceneVisual(tier: FamilyTier): SceneVisual {
  if (tier === 'affluent') {
    return makeVisual({
      id: 'origin',
      src: './art/growth-13-affluent-v1.webp',
      alt: '暮色落地窗旁灯火温润的深木餐桌与规划册',
      caption: '人生档案 00 · 富贵之家，筹码与期待并存',
      tone: 'childhood',
    });
  }
  if (tier === 'humble') {
    return makeVisual({
      id: 'origin',
      src: './art/growth-15-v1.webp',
      alt: '暖灯下的家用账本、硬币、帆布围裙与旧书包',
      caption: '人生档案 00 · 贫困人家，早熟与耐力并存',
      tone: 'childhood',
    });
  }
  return SCENE_VISUALS.origin;
}

export function getGrowthSceneVisual(artId: string, age: number, title: string): SceneVisual {
  const src = GROWTH_ART_MAP[artId];
  if (!src) throw new Error(`没有为成长场景 ${artId} 配置剧情视觉`);
  return makeVisual({
    id: `growth-${artId}`,
    src,
    alt: `${age} 岁「${title}」`,
    caption: `成长档案 ${String(age).padStart(2, '0')} · ${title}`,
    tone: 'childhood',
  });
}

export function getChapterSceneVisual(artChapterId: string, title: string): SceneVisual {
  const src = CHAPTER_ART_MAP[artChapterId];
  if (!src) throw new Error(`没有为成年牌局 ${artChapterId} 配置剧情视觉`);
  return makeVisual({
    id: `chapter-${artChapterId}`,
    src,
    alt: `成年牌局「${title}」的现场`,
    caption: `成年牌局 · ${title}`,
    tone: 'adult',
  });
}

export function getChapterResultSceneVisual(artChapterId: string, title: string): SceneVisual {
  const visual = getChapterSceneVisual(artChapterId, title);
  return {
    ...visual,
    id: `chapter-${artChapterId}-result`,
    alt: `成年牌局「${title}」的结案现场`,
    caption: `结案档案 · ${title}`,
    tone: 'aftermath',
  };
}

export function getAdultEventSceneVisual(artId: string, age: number, title: string): SceneVisual {
  const src = ADULT_ART_MAP[artId];
  if (!src) throw new Error(`没有为成年事件 ${artId} 配置剧情视觉`);
  return makeVisual({
    id: `adult-${artId}`,
    src,
    alt: `${age} 岁「${title}」`,
    caption: `成年档案 ${age} 岁 · ${title}`,
    tone: 'adult',
  });
}
