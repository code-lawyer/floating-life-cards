import { ADULT_EVENTS_PER_CHAPTER, CHAPTER_COUNT, HAND_SIZE } from './constants';
import {
  BASE_ADULT_EVENTS,
  CHAPTERS_BY_IDENTITY,
  FAMILY_TIERS,
  MARKS,
  ORIGIN_CONFIGS,
  WORLD_CLIMATES,
  makeOrigin,
  makeOriginCard,
} from './content';
import { ARCHETYPES, STARTING_IDENTITIES, makeArchetypeCard } from './identities';
import { PROTOTYPE_CARDS, getPrototypeChapter } from './prototype';
import { ALL_ADULT_EVENTS, getAllPossibleGrowthNodes } from './story';
import { getAdultEventSceneVisual, getChapterSceneVisual, getGrowthSceneVisual, getOriginSceneVisual } from './visuals';
import type { AdultEvent, Chapter, LifeCard } from './types';

type CardShape = Pick<LifeCard, 'title' | 'approach' | 'power'>;

export interface ContentValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

interface Report {
  errors: string[];
  warnings: string[];
}

function findDuplicates(values: string[]): string[] {
  const seen = new Set<string>();
  const duplicated = new Set<string>();
  for (const value of values) {
    if (seen.has(value)) duplicated.add(value);
    seen.add(value);
  }
  return [...duplicated];
}

function checkCard(card: CardShape, label: string, report: Report): void {
  if (card.power < 1 || card.power > 9) report.errors.push(`${label}：power 应在 1–9 之间，当前为 ${card.power}`);
}

function checkChapter(chapter: Chapter, label: string, report: Report): void {
  if (chapter.rounds < 1) report.errors.push(`${label}：rounds 必须至少为 1`);
  if (chapter.intents.length < chapter.rounds) {
    report.errors.push(`${label}：需要至少 ${chapter.rounds} 条世界意图，当前只有 ${chapter.intents.length} 条`);
  }
  if (chapter.target < 1) report.errors.push(`${label}：target 必须为正数`);
  for (const duplicate of findDuplicates(chapter.intents.map((intent) => intent.id))) {
    report.errors.push(`${label}：世界意图 id 重复「${duplicate}」`);
  }
  try {
    getChapterSceneVisual(chapter.artChapterId, chapter.title);
  } catch (error) {
    report.errors.push(`${label}：${error instanceof Error ? error.message : '缺少视觉配置'}`);
  }
}

function checkAdultEvent(event: AdultEvent, report: Report): void {
  const label = `成年事件 ${event.id}`;
  if (!Number.isInteger(event.afterChapter) || event.afterChapter < 0 || event.afterChapter >= CHAPTER_COUNT) {
    report.errors.push(`${label}：afterChapter ${event.afterChapter} 超出 0–${CHAPTER_COUNT - 1}`);
  }
  if (event.choices.length < 2) report.errors.push(`${label}：至少需要 2 个选择`);
  for (const duplicate of findDuplicates(event.choices.map((choice) => choice.id))) {
    report.errors.push(`${label}：选择 id 重复「${duplicate}」`);
  }
  try {
    getAdultEventSceneVisual(event.artId, event.age, event.title);
  } catch (error) {
    report.errors.push(`${label}：${error instanceof Error ? error.message : '缺少视觉配置'}`);
  }
  for (const choice of event.choices) {
    if (!choice.outcome.trim()) report.errors.push(`${label} · ${choice.id}：outcome 不能为空`);
    if (event.afterChapter === CHAPTER_COUNT - 1 && choice.mark && choice.mark.effect.kind !== 'narrative') {
      report.errors.push(`${label} · ${choice.id}：终局阶段事件不应再发放战斗数值型状态「${choice.mark.title}」`);
    }
  }
}

export function validateContent(): ContentValidationResult {
  const report: Report = { errors: [], warnings: [] };

  for (const tier of FAMILY_TIERS) {
    const cfg = ORIGIN_CONFIGS[tier];
    getOriginSceneVisual(tier);
    const origin = makeOrigin(tier, 'FL-0000-000', cfg.places[0]!, cfg.households[0]!, cfg.textures[0]!, cfg.keepsakes[0]!);
    checkCard(makeOriginCard(origin), `出身底牌「${cfg.tierLabel}」`, report);
    for (const identity of STARTING_IDENTITIES) {
      const key = `${tier}__${identity.id}` as const;
      const archetype = ARCHETYPES[key];
      if (!archetype) {
        report.errors.push(`缺少 3×3 格局定义：${key}`);
      } else {
        checkCard(makeArchetypeCard(archetype), `格局牌「${archetype.title}」`, report);
      }
    }
  }

  for (const identity of STARTING_IDENTITIES) {
    const chapters = CHAPTERS_BY_IDENTITY[identity.id];
    if (chapters.length !== CHAPTER_COUNT) {
      report.errors.push(`身份 ${identity.id} 应有 ${CHAPTER_COUNT} 章，当前为 ${chapters.length}`);
    }
    chapters.forEach((chapter, index) => {
      if (chapter.index !== index) report.errors.push(`${identity.id} 第 ${index + 1} 章 index 异常`);
      checkChapter(chapter, `${identity.title} · 第 ${index + 1} 章「${chapter.title}」`, report);
    });
  }

  const allNodes = getAllPossibleGrowthNodes();
  for (const node of allNodes) {
    if (node.choices.length < 3) report.errors.push(`童年节点 ${node.id} 选择少于 3 个`);
    try {
      getGrowthSceneVisual(node.artId, node.age, node.title);
    } catch (error) {
      report.errors.push(`童年节点 ${node.id}：${error instanceof Error ? error.message : '缺少视觉配置'}`);
    }
    for (const choice of node.choices) {
      checkCard(choice.card, `童年节点 ${node.id} · ${choice.card.title}`, report);
    }
  }

  for (const duplicate of findDuplicates(ALL_ADULT_EVENTS.map((event) => event.id))) {
    report.errors.push(`成年事件 id 重复「${duplicate}」`);
  }
  for (const event of ALL_ADULT_EVENTS) {
    checkAdultEvent(event, report);
  }
  for (let afterChapter = 0; afterChapter < CHAPTER_COUNT; afterChapter += 1) {
    const baseCount = BASE_ADULT_EVENTS.filter((event) => event.afterChapter === afterChapter).length;
    if (baseCount < ADULT_EVENTS_PER_CHAPTER - 1) {
      report.errors.push(`第 ${afterChapter + 1} 章后公共成年事件不足`);
    }
  }

  const badMarkGainChapter = new Map<string, number>();
  const markRemoveChapters = new Map<string, number[]>();
  for (const event of ALL_ADULT_EVENTS) {
    for (const choice of event.choices) {
      if (choice.mark?.tone === 'bad') {
        const prev = badMarkGainChapter.get(choice.mark.id);
        badMarkGainChapter.set(choice.mark.id, prev === undefined ? event.afterChapter : Math.max(prev, event.afterChapter));
      }
      if (choice.removeMark) {
        if (!Object.values(MARKS).some((mark) => mark.id === choice.removeMark)) {
          report.errors.push(`成年事件 ${event.id} · ${choice.id}：removeMark 引用了未知状态「${choice.removeMark}」`);
        }
        markRemoveChapters.set(choice.removeMark, [...(markRemoveChapters.get(choice.removeMark) ?? []), event.afterChapter]);
      }
    }
  }
  for (const [markId, maxGainChapter] of badMarkGainChapter.entries()) {
    const removeList = markRemoveChapters.get(markId) ?? [];
    if (!removeList.some((chapterIdx) => chapterIdx > maxGainChapter)) {
      report.errors.push(`负面状态「${markId}」缺少晚于第 ${maxGainChapter + 1} 章的卸下路径`);
    }
  }

  if (WORLD_CLIMATES.length === 0) report.errors.push('缺少时代气候定义');

  if (PROTOTYPE_CARDS.length < HAND_SIZE) report.errors.push('原型记忆牌数量不足');
  for (const card of PROTOTYPE_CARDS) {
    checkCard(card, `原型牌「${card.title}」`, report);
  }
  for (const identity of STARTING_IDENTITIES) {
    checkChapter(getPrototypeChapter(identity.id), `原型章节 · ${identity.title}`, report);
  }

  return { valid: report.errors.length === 0, ...report };
}
