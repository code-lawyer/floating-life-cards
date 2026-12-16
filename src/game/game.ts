import {
  ADULT_EVENTS_PER_CHAPTER,
  CHAPTER_COUNT,
  CONSTRAINT_FALLBACK,
  GROWTH_NODE_COUNT,
  HAND_SIZE,
  MAX_RESOURCE,
} from './constants';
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
import {
  deriveStartingIdentity,
  getArchetype,
  getStartingIdentity,
  makeArchetypeCard,
} from './identities';
import { APPROACH_BEATS, RESOLUTION_LABEL, RESOURCE_KEYS, RESOURCE_META } from './presentation';
import { getPrototypeChapter, PROTOTYPE_CARDS, PROTOTYPE_CLIMATE, PROTOTYPE_SEED } from './prototype';
import { shuffle, takeOne } from './rng';
import {
  ALL_ADULT_EVENTS,
  getScheduledEchoEvent,
  personalPostscript,
  resolveGrowthNode,
} from './story';
import type {
  AdultEvent,
  AdultEventChoice,
  Approach,
  Chapter,
  CombatPreview,
  EncounterResolution,
  EncounterState,
  Ending,
  FamilyTier,
  GameAction,
  GameState,
  GrowthNode,
  Intent,
  JournalEntry,
  LifeCard,
  PassiveEntry,
  ResourceKey,
  Resources,
  StartingIdentityId,
  WorldClimate,
} from './types';

function appendJournal(journal: JournalEntry[], entry: Omit<JournalEntry, 'id'>): JournalEntry[] {
  return [...journal, { ...entry, id: `j-${journal.length + 1}` }];
}

function mixSeed(seed: number): number {
  let s = (seed ^ 0x6d2b79f5) >>> 0;
  s = Math.imul(s ^ (s >>> 15), s | 1) >>> 0;
  s = (s ^ (s + Math.imul(s ^ (s >>> 7), s | 61))) >>> 0;
  return ((s ^ (s >>> 14)) >>> 0) || 0x9e3779b9;
}

export function createGame(seed = Date.now() >>> 0): GameState {
  return {
    version: 9,
    mode: 'story',
    seed,
    rng: mixSeed(seed),
    phase: 'title',
    origin: null,
    growthIndex: 0,
    age: 7,
    schoolTrack: null,
    resources: { heart: 7, money: 5, bonds: 6, energy: 7 },
    traits: { insight: 0, nerve: 0, empathy: 0 },
    startingIdentity: null,
    archetypeId: null,
    storyFlags: {},
    cards: [],
    growthResult: null,
    encounter: null,
    chapterOutcomes: [],
    adultSchedule: [],
    adultEventsResolved: [],
    activeAdultEventId: null,
    adultEventResult: null,
    marks: [],
    cardUsage: {},
    failedResource: null,
    journal: [],
    ending: null,
  };
}

export function findZeroResource(resources: Resources): ResourceKey | null {
  for (const key of RESOURCE_KEYS) {
    if (resources[key] <= 0) return key;
  }
  return null;
}

export function getGrowthNode(state: GameState): GrowthNode | null {
  return resolveGrowthNode(state);
}

export function getChaptersForState(state: Pick<GameState, 'mode' | 'startingIdentity'>): Chapter[] {
  if (state.mode === 'prototype') {
    return state.startingIdentity ? [getPrototypeChapter(state.startingIdentity)] : [];
  }
  const identity = state.startingIdentity ?? 'elite-graduate';
  return CHAPTERS_BY_IDENTITY[identity] ?? CHAPTERS_BY_IDENTITY['elite-graduate'];
}

function getChapterAt(state: GameState, chapterIndex: number): Chapter | null {
  return getChaptersForState(state)[chapterIndex] ?? null;
}

export function getChapter(state: GameState): Chapter | null {
  return state.encounter ? getChapterAt(state, state.encounter.chapterIndex) : null;
}

export function getAdultEvent(state: GameState): AdultEvent | null {
  return state.activeAdultEventId
    ? ALL_ADULT_EVENTS.find((event) => event.id === state.activeAdultEventId) ?? null
    : null;
}

/** 汇总所有当前生效的被动效果（出身 + 格局 + 时代气候 + 人生状态），全局统一规则与展示。 */
export function getActivePassives(state: GameState): PassiveEntry[] {
  const list: PassiveEntry[] = [];
  if (state.origin) {
    list.push({
      source: '出身',
      title: state.origin.passiveTitle,
      description: state.origin.passiveText,
      tone: 'good',
      effect: state.origin.passive,
    });
  }
  const archetype = getArchetype(state.archetypeId);
  if (archetype) {
    list.push({
      source: '格局',
      title: archetype.passiveTitle,
      description: archetype.passiveText,
      tone: 'good',
      effect: archetype.passive,
    });
  } else if (state.startingIdentity) {
    const identity = getStartingIdentity(state.startingIdentity);
    if (identity) {
      list.push({
        source: '格局',
        title: identity.passiveTitle,
        description: identity.passiveText,
        tone: 'good',
        effect: identity.passive,
      });
    }
  }
  if (state.encounter && state.encounter.climate.effect.kind !== 'narrative') {
    list.push({
      source: '气候',
      title: state.encounter.climate.title,
      description: state.encounter.climate.description,
      tone: state.encounter.climate.tone,
      effect: state.encounter.climate.effect,
    });
  }
  for (const mark of state.marks) {
    if (mark.effect.kind === 'narrative') continue;
    list.push({
      source: '状态',
      title: mark.title,
      description: mark.description,
      tone: mark.tone,
      effect: mark.effect,
    });
  }
  return list;
}

export function getWorldPower(state: GameState, intent = state.encounter?.currentIntent): number | null {
  if (!intent) return null;
  const passives = getActivePassives(state);
  const worldDelta = passives.reduce(
    (sum, item) => (item.effect.kind === 'world' ? sum + item.effect.amount : sum),
    0,
  );
  return Math.max(1, intent.power + worldDelta);
}

export function scoreRound(playerScore: number, worldScore: number) {
  const outcome = playerScore > worldScore ? 'win' : playerScore === worldScore ? 'draw' : 'loss';
  const progressGain = outcome === 'win' ? 2 + Math.min(2, playerScore - worldScore) : outcome === 'draw' ? 1 : 0;
  return { outcome, progressGain } as const;
}

export function getRedrawEnergyCost(state: GameState): number {
  const free = getActivePassives(state).some((item) => item.effect.kind === 'free-redraw');
  return free ? 0 : 1;
}

export function canReframeEncounter(state: GameState): boolean {
  return state.mode === 'story' && state.phase === 'encounter' && Boolean(state.encounter)
    && !state.encounter!.resolved && state.encounter!.round >= 2;
}

export function approachRelation(card: Approach, intent: Approach): 'advantage' | 'disadvantage' | 'even' {
  if (card === intent) return 'even';
  return APPROACH_BEATS[card] === intent ? 'advantage' : 'disadvantage';
}

function clamp(value: number, min = 0): number {
  return Math.max(min, Math.min(MAX_RESOURCE, value));
}

function changeResource(resources: Resources, key: ResourceKey, amount: number, min = 0): Resources {
  return { ...resources, [key]: clamp(resources[key] + amount, min) };
}

function applyChanges(resources: Resources, changes: Partial<Resources>, min = 0): Resources {
  let next = resources;
  for (const [key, amount] of Object.entries(changes) as Array<[ResourceKey, number]>) {
    if (amount) next = changeResource(next, key, amount, min);
  }
  return next;
}

/** Keep a zero entry when a cost or gain was clipped, so the UI can explain why. */
export function effectiveChanges(resources: Resources, changes: Partial<Resources>, min = 0): Partial<Resources> {
  const actual: Partial<Resources> = {};
  for (const key of RESOURCE_KEYS) {
    const delta = changes[key];
    if (delta) actual[key] = clamp(resources[key] + delta, min) - resources[key];
  }
  return actual;
}

function makeConstraintFallback(event: AdultEvent): AdultEventChoice {
  return {
    ...CONSTRAINT_FALLBACK,
    detail: '眼下资源不足以承担其它选项，局面只能按惯性推进。',
    changes: { energy: -1 },
    outcome: `你暂时没有余量处理「${event.title}」，生活替你作了并不轻松的决定。`,
  };
}

export function getAdultChoiceBlockReason(state: GameState, choice: AdultEventChoice): string | null {
  if (state.phase !== 'adult-event') return '当前不在成年选择阶段';
  if (choice.flagRequirement) {
    const actual = state.storyFlags[choice.flagRequirement.key];
    if (!actual || !choice.flagRequirement.values.includes(actual)) {
      return choice.flagRequirement.text;
    }
  }
  if (choice.requirement && state.resources[choice.requirement.resource] < choice.requirement.min) {
    return choice.requirement.text;
  }
  for (const [resource, amount] of Object.entries(choice.changes) as Array<[ResourceKey, number]>) {
    if (amount >= 0) continue;
    const required = Math.abs(amount);
    if (state.resources[resource] < required) {
      return `${RESOURCE_META[resource].label}不足：需要 ${required}，当前 ${state.resources[resource]}`;
    }
  }
  return null;
}

export function canChooseAdultChoice(state: GameState, choice: AdultEventChoice): boolean {
  return getAdultChoiceBlockReason(state, choice) === null;
}

export function previewMarks(state: GameState, choice: AdultEventChoice) {
  const removedMark = state.marks.find((mark) => mark.id === choice.removeMark) ?? null;
  const remaining = removedMark ? state.marks.filter((mark) => mark.id !== removedMark.id) : state.marks;
  const gainedMark = choice.mark && !remaining.some((mark) => mark.id === choice.mark?.id) ? choice.mark : null;
  return { removedMark, gainedMark, marks: gainedMark ? [...remaining, gainedMark] : remaining };
}

export function getAdultChoices(state: GameState): AdultEventChoice[] {
  const event = getAdultEvent(state);
  if (!event) return [];
  if (event.choices.some((choice) => canChooseAdultChoice(state, choice))) return event.choices;
  return [...event.choices, makeConstraintFallback(event)];
}

export function getChapterRecovery(state: GameState): Pick<Resources, 'heart' | 'energy'> {
  const passives = getActivePassives(state);
  const heartBonus = passives.reduce(
    (sum, item) => (item.effect.kind === 'recovery' && item.effect.resource === 'heart' ? sum + item.effect.amount : sum),
    0,
  );
  const energyBonus = passives.reduce(
    (sum, item) => (item.effect.kind === 'recovery' && item.effect.resource === 'energy' ? sum + item.effect.amount : sum),
    0,
  );
  return {
    heart: Math.min(MAX_RESOURCE - state.resources.heart, Math.max(0, 1 + heartBonus)),
    energy: Math.min(MAX_RESOURCE - state.resources.energy, Math.max(0, 2 + energyBonus)),
  };
}

function rollOriginForTier(state: GameState, requestedTier?: FamilyTier): GameState {
  let rng = state.rng;
  let tier: FamilyTier;
  if (requestedTier) {
    tier = requestedTier;
  } else {
    [tier, rng] = takeOne(FAMILY_TIERS, rng);
  }
  const cfg = ORIGIN_CONFIGS[tier];
  let place: string;
  let household: string;
  let texture: string;
  let keepsake: string;
  [place, rng] = takeOne(cfg.places, rng);
  [household, rng] = takeOne(cfg.households, rng);
  [texture, rng] = takeOne(cfg.textures, rng);
  [keepsake, rng] = takeOne(cfg.keepsakes, rng);
  const serial = `FL-${String(state.seed % 10000).padStart(4, '0')}-${String((rng >>> 8) % 1000).padStart(3, '0')}`;
  const origin = makeOrigin(tier, serial, place, household, texture, keepsake);
  return { ...state, rng, origin, resources: { ...origin.initialResources }, phase: 'origin' };
}

function refillHand(encounter: EncounterState, target: number, rng: number): [EncounterState, number] {
  let drawPile = [...encounter.drawPile];
  let discardPile = [...encounter.discardPile];
  const hand = [...encounter.hand];
  let next = rng;
  while (hand.length < target) {
    if (drawPile.length === 0) {
      if (discardPile.length === 0) break;
      [drawPile, next] = shuffle(discardPile, next);
      discardPile = [];
    }
    const drawn = drawPile.shift();
    if (drawn) hand.push(drawn);
  }
  return [{ ...encounter, drawPile, discardPile, hand }, next];
}

function startEncounter(state: GameState, chapterIndex: number, fixedClimate?: WorldClimate): GameState {
  const chapter = getChapterAt(state, chapterIndex);
  if (!chapter) return state;
  const allCardIds = state.cards.map((card) => card.id);
  let drawPile: string[];
  let rng: number;
  [drawPile, rng] = shuffle(allCardIds, state.rng);
  let climate: WorldClimate;
  if (fixedClimate) {
    climate = fixedClimate;
  } else {
    [climate, rng] = takeOne(WORLD_CLIMATES, rng);
  }
  let encounter: EncounterState = {
    chapterIndex,
    round: 1,
    progress: 0,
    drawPile,
    hand: [],
    discardPile: [],
    currentIntent: chapter.intents[0]!,
    climate,
    records: [],
    redrawUsed: false,
    resolved: false,
    resolution: null,
  };
  [encounter, rng] = refillHand(encounter, HAND_SIZE, rng);
  return {
    ...state,
    rng,
    age: chapter.year,
    phase: 'encounter',
    encounter,
    journal: appendJournal(state.journal, {
      stamp: `${chapter.year} 岁 · 第 ${chapterIndex + 1} 章`,
      title: chapter.title,
      body: chapter.premise,
      tone: 'plain',
    }),
  };
}

function startPrototype(identityId: StartingIdentityId): GameState {
  const prototype = createGame(PROTOTYPE_SEED);
  return startEncounter({
    ...prototype,
    mode: 'prototype',
    resources: { heart: 5, money: 4, bonds: 4, energy: 5 },
    traits: { insight: 3, nerve: 3, empathy: 3 },
    startingIdentity: identityId,
    archetypeId: `moderate__${identityId}`,
    cards: PROTOTYPE_CARDS,
    journal: [{
      id: 'j-1',
      stamp: '24 岁 · 原型',
      title: '合同上没有写的事',
      body: '跳过童年流程，直接验证「牌力克制 + 被动效果」对局规则。',
      tone: 'plain',
    }],
  }, 0, PROTOTYPE_CLIMATE);
}

function buildAdultSchedule(state: GameState): [GameState['adultSchedule'], number] {
  const schedule: GameState['adultSchedule'] = [];
  let rng = state.rng;
  for (let afterChapter = 0; afterChapter < CHAPTER_COUNT; afterChapter += 1) {
    const pool = BASE_ADULT_EVENTS.filter((event) => event.afterChapter === afterChapter);
    let shuffled: AdultEvent[];
    [shuffled, rng] = shuffle(pool, rng);
    const echo = getScheduledEchoEvent(state, afterChapter);
    const selected = echo ? [echo, shuffled[0]!] : shuffled.slice(0, ADULT_EVENTS_PER_CHAPTER);
    schedule.push(
      ...selected.map((event) => ({ eventId: event.id, afterChapter, age: event.age })),
    );
  }
  return [schedule.sort((a, b) => a.afterChapter - b.afterChapter || a.age - b.age), rng];
}

const LOSS_RESOURCE_BY_APPROACH: Record<Approach, ResourceKey> = {
  行动: 'energy',
  洞察: 'money',
  共情: 'bonds',
};

export function previewCardPlay(state: GameState, card: LifeCard): CombatPreview | null {
  if (!state.encounter) return null;
  const intent = state.encounter.currentIntent;
  const relation = approachRelation(card.approach, intent.approach);
  const relationBonus = relation === 'advantage' ? 2 : relation === 'disadvantage' ? -1 : 0;

  let passiveBonus = 0;
  for (const item of getActivePassives(state)) {
    const eff = item.effect;
    if (eff.kind === 'first-round' && state.encounter.round === 1) passiveBonus += eff.amount;
    else if (eff.kind === 'approach' && eff.approach === card.approach) passiveBonus += eff.amount;
    else if (eff.kind === 'low-resource') {
      const triggered = eff.resource === 'any'
        ? RESOURCE_KEYS.some((key) => state.resources[key] <= eff.max)
        : state.resources[eff.resource] <= eff.max;
      if (triggered) passiveBonus += eff.amount;
    }
  }

  const playerScore = Math.max(0, card.power + relationBonus + passiveBonus);
  const worldScore = getWorldPower(state) ?? intent.power;
  const { outcome, progressGain } = scoreRound(playerScore, worldScore);

  const rawChanges: Record<ResourceKey, number> = { heart: 0, money: 0, bonds: 0, energy: 0 };
  if (card.playCost) {
    for (const [key, amount] of Object.entries(card.playCost) as Array<[ResourceKey, number]>) {
      rawChanges[key] += amount;
    }
  }
  if (outcome === 'loss') {
    const gap = worldScore - playerScore;
    rawChanges.heart -= gap >= 3 ? 2 : 1;
    rawChanges[LOSS_RESOURCE_BY_APPROACH[intent.approach]] -= 1;
  } else if (outcome === 'draw') {
    rawChanges.energy -= 1;
  }

  // 若本轮为最后一轮且将进入「带代价妥协」，提前将妥协扣 1 点精力计入预览与归零预警。
  const chapter = getChapter(state);
  const preCompromiseFail = RESOURCE_KEYS.some((key) => clamp(state.resources[key] + rawChanges[key]) <= 0);
  if (chapter && !preCompromiseFail) {
    const nextProgress = state.encounter.progress + progressGain;
    const hitTarget = nextProgress >= chapter.target;
    const outOfRounds = state.encounter.round >= chapter.rounds;
    if (!hitTarget && outOfRounds && nextProgress >= Math.ceil(chapter.target * 0.6)) {
      rawChanges.energy -= 1;
    }
  }

  const netChanges = effectiveChanges(state.resources, rawChanges);
  const willFailResources = RESOURCE_KEYS.filter((key) => state.resources[key] + (netChanges[key] ?? 0) <= 0);

  return {
    playerScore,
    worldScore,
    progressGain,
    netChanges,
    willFailResources,
    relation,
    relationBonus,
    passiveBonus,
  };
}

function resolveRoundText(
  card: LifeCard,
  intent: Intent,
  score: number,
  world: number,
  custom?: string,
): string {
  if (custom?.trim()) return custom.trim();
  const base = `你打出了「${card.title}」——${card.memory}`;
  if (score > world) return `${base}这一轮，${intent.title}让了一步。`;
  if (score === world) return `${base}双方僵持，局面勉强向前挪了一格。`;
  const lostLabel = RESOURCE_META[LOSS_RESOURCE_BY_APPROACH[intent.approach]].label;
  return `${base}这一轮没能压过${intent.title}，付出了心气与${lostLabel}。`;
}

function endingFor(state: GameState): Ending {
  const cleared = state.chapterOutcomes.filter((item) => item === 'cleared').length;
  const compromised = state.chapterOutcomes.filter((item) => item === 'compromised').length;
  const reframed = state.chapterOutcomes.filter((item) => item === 'reframed').length;
  const exhaustedCount = state.chapterOutcomes.filter((item) => item === 'exhausted').length;
  const dominant = (Object.entries(state.traits) as Array<[keyof GameState['traits'], number]>)
    .sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'insight';
  const postscript = personalPostscript(state);
  const failed = state.failedResource ?? findZeroResource(state.resources);

  if (failed) {
    const failureCopy: Record<ResourceKey, { title: string; kicker: string; text: string }> = {
      heart: {
        title: '心气耗尽',
        kicker: '心气归零，这一局不得不提前停下。',
        text: '你曾把扛住一切误解成不能喘气。直到心口彻底空下来，世界才退回到睡好一觉、重新积攒念想。',
      },
      money: {
        title: '入不敷出',
        kicker: '余钱归零，现实账单先一步按下了暂停。',
        text: '手里再也腾不出一分周转余地。你不得不暂时离开这座牌桌，先替自己重新把底子一点点攒回来。',
      },
      bonds: {
        title: '孤立无援',
        kicker: '人情归零，身边再无可以托底的回声。',
        text: '一路顾着往前赶，却把愿意搭把手的人一个个留在身后。这一程被迫停住，提醒你下次别再独自硬撑。',
      },
      energy: {
        title: '精力透支',
        kicker: '精力归零，身体替你按下了强制停顿键。',
        text: '连续消耗终于撞上身体上限。牌局暂时合上，接下来唯一要紧的，是好好吃饭、睡一个整觉。',
      },
    };
    return { ...failureCopy[failed], postscript, failedResource: failed };
  }

  if (cleared === CHAPTER_COUNT) {
    return {
      title: '仍在牌桌上的人',
      kicker: '你没有把普通牌看轻，一路守住了自己的四条底线。',
      text: '你并没有赢过世界。你只是在一次次克制与取舍里，分清了哪些代价付得起、哪些底牌不能丢。',
      postscript,
      failedResource: null,
    };
  }
  if (cleared + compromised >= 4 && cleared >= 2) {
    const titles = { insight: '看清暗线的人', nerve: '先迈一步的人', empathy: '给彼此留座的人' } as const;
    const parts = [
      `${cleared} 次正面越过`,
      `${compromised} 次带代价妥协`,
      reframed > 0 ? `${reframed} 次体面止损` : null,
      exhaustedCount > 0 ? `${exhaustedCount} 次未能越过` : null,
    ].filter(Boolean);
    return {
      title: titles[dominant],
      kicker: `${parts.join('，')}。`,
      text: compromised
        ? '那几页改了又改的手稿还在。你记得当时让了哪一步，也记得自己守住了什么。'
        : '那几页改了又改的手稿还在。你把当年写下的答案读了一遍，有些字至今仍然清楚。',
      postscript,
      failedResource: null,
    };
  }
  return {
    title: reframed ? '改写题目的人' : '走过曲折的人',
    kicker: reframed ? '有些路，走到一半也可以换个方向。' : '你把那些没能如愿的日子，也留在了册子里。',
    text: reframed
      ? `这一路，你主动止损 ${reframed} 次。多年后再翻到那几页，你还记得自己为什么在那时停下。`
      : exhaustedCount
        ? `有 ${exhaustedCount} 道关口，你走到最后也没能越过。日子却还在往下写，一页接着一页。`
        : `你带着妥协走过了 ${compromised} 道关口。回头看，那些当时没能两全的事，后来也有了各自的去处。`,
    postscript,
    failedResource: null,
  };
}

export function chapterNarrative(chapter: Chapter, resolution: EncounterResolution, failed: ResourceKey | null) {
  if (failed) return `${RESOURCE_META[failed].label}归零，这一程提前停在了「${chapter.title}」。`;
  switch (resolution) {
    case 'cleared': return chapter.clearedText;
    case 'compromised': return chapter.compromisedText;
    case 'reframed': return chapter.reframedText;
    case 'exhausted': return chapter.exhaustedText;
  }
}

// v3.0.0 stored the reframe copy for unsuccessful chapters. Reconstruct those
// lines from recorded outcomes, without changing choices, scores or the saved bytes.
export function restoreStoryNarrative(state: GameState): GameState {
  const debt = MARKS.debt!;
  if (state.marks.some((mark) => mark.id === debt.id) || state.adultEventResult?.mark?.id === debt.id) {
    state = {
      ...state,
      marks: state.marks.map((mark) => mark.id === debt.id ? { ...mark, description: debt.description } : mark),
      adultEventResult: state.adultEventResult?.mark?.id === debt.id
        ? { ...state.adultEventResult, mark: { ...state.adultEventResult.mark, description: debt.description } }
        : state.adultEventResult,
    };
  }
  if (!state.chapterOutcomes.length) return state;
  const chapters = getChaptersForState(state);
  const journal = state.journal.map((entry) => {
    const i = chapters.findIndex((chapter) => entry.title === `${chapter.title} · ${RESOLUTION_LABEL.exhausted}`);
    if (i < 0 || state.chapterOutcomes[i] !== 'exhausted') return entry;
    const failedHere = i === state.encounter?.chapterIndex && state.adultEventsResolved.length === i * ADULT_EVENTS_PER_CHAPTER
      && state.phase !== 'adult-result';
    return { ...entry, body: chapterNarrative(chapters[i]!, 'exhausted', failedHere ? state.failedResource : null) };
  });
  return { ...state, journal, ending: state.phase === 'ending' ? endingFor(state) : null };
}

function finalizeEncounter(
  state: GameState,
  chapter: Chapter,
  encounter: EncounterState,
  resolution: EncounterResolution,
  resources: Resources,
  cardUsage: Record<string, number>,
): GameState {
  const failedResource = findZeroResource(resources);
  const finalEncounter: EncounterState = { ...encounter, resolved: true, resolution };
  const body = chapterNarrative(chapter, resolution, failedResource);
  const tone = resolution === 'cleared' ? 'good' : resolution === 'compromised' ? 'plain' : 'bad';
  return {
    ...state,
    resources,
    failedResource: failedResource ?? state.failedResource,
    encounter: finalEncounter,
    cardUsage,
    phase: 'encounter-result',
    chapterOutcomes: [...state.chapterOutcomes, resolution],
    journal: appendJournal(state.journal, {
      stamp: `${chapter.year} 岁 · ${RESOLUTION_LABEL[resolution]}`,
      title: `${chapter.title} · ${RESOLUTION_LABEL[resolution]}`,
      body,
      tone,
    }),
  };
}

function advanceAdultJourney(state: GameState): GameState {
  if (!state.encounter) return state;
  const failed = state.failedResource ?? findZeroResource(state.resources);
  if (failed) {
    const nextState: GameState = { ...state, failedResource: failed, activeAdultEventId: null };
    return { ...nextState, phase: 'ending', ending: endingFor(nextState) };
  }
  const afterChapter = state.encounter.chapterIndex;
  const nextEvent = state.adultSchedule.find(
    (slot) => slot.afterChapter === afterChapter && !state.adultEventsResolved.includes(slot.eventId),
  );
  if (nextEvent) {
    return {
      ...state,
      age: nextEvent.age,
      phase: 'adult-event',
      activeAdultEventId: nextEvent.eventId,
      adultEventResult: null,
    };
  }
  const nextChapter = afterChapter + 1;
  if (nextChapter >= CHAPTER_COUNT) {
    return { ...state, phase: 'ending', activeAdultEventId: null, ending: endingFor(state) };
  }
  // 自动章节休整后直接进入下一章（不再经过繁琐配牌墙）
  const recovery = getChapterRecovery(state);
  const restedResources = applyChanges(state.resources, {
    heart: recovery.heart,
    energy: recovery.energy,
  });
  const restedState: GameState = {
    ...state,
    resources: restedResources,
    activeAdultEventId: null,
    adultEventResult: null,
  };
  return startEncounter(restedState, nextChapter);
}

export function reduceGame(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'BEGIN':
      return state.phase === 'title' ? rollOriginForTier(createGame(state.seed), action.tier) : state;

    case 'SELECT_ORIGIN_TIER':
      return state.phase === 'origin' ? rollOriginForTier(state, action.tier) : state;

    case 'REROLL_ORIGIN':
      return state.phase === 'origin' ? rollOriginForTier(state) : state;

    case 'ACCEPT_ORIGIN': {
      if (state.phase !== 'origin' || !state.origin) return state;
      const card = makeOriginCard(state.origin);
      return {
        ...state,
        phase: 'growth',
        growthIndex: 0,
        age: 7,
        resources: { ...state.origin.initialResources },
        cards: [card],
        journal: appendJournal([], {
          stamp: `0 岁 · ${state.origin.tierLabel}`,
          title: `出身：${state.origin.tierLabel}`,
          body: `${state.origin.sentence}获得底牌「${card.title}」与被动「${state.origin.passiveTitle}」。`,
          tone: 'plain',
        }),
      };
    }

    case 'CHOOSE_GROWTH': {
      if (state.phase !== 'growth') return state;
      const node = getGrowthNode(state);
      const selected = node?.choices.find((item) => item.id === action.choiceId);
      if (!node || !selected) return state;
      const card: LifeCard = {
        ...selected.card,
        id: `node-${node.index}-${selected.id}`,
        originAge: node.age,
      };
      // 童年阶段保留最低 1 点底线，确保完整成长至 18 岁。
      const resources = applyChanges(state.resources, selected.changes, 1);
      const traits = { ...state.traits, [selected.trait]: state.traits[selected.trait] + 1 };
      const schoolTrack = selected.trackEffect ?? state.schoolTrack;
      const storyFlags: Record<string, string> = {
        ...state.storyFlags,
        [`growth:${node.age}`]: selected.id,
        [`node:${node.id.replace(/^node-/, '')}`]: selected.storyFlag ?? selected.id,
      };
      return {
        ...state,
        age: node.age,
        resources,
        traits,
        schoolTrack,
        storyFlags,
        cards: [...state.cards, card],
        phase: 'growth-result',
        growthResult: {
          nodeIndex: node.index,
          age: node.age,
          nodeTitle: node.title,
          artId: node.artId,
          choice: selected.verb,
          card,
          changes: effectiveChanges(state.resources, selected.changes, 1),
          changesApplied: true,
          costText: selected.costText,
          text: selected.costText,
          trackEffect: selected.trackEffect,
        },
        journal: appendJournal(state.journal, {
          stamp: `${node.age} 岁 · ${node.stage}`,
          title: node.title,
          body: `${selected.verb}。攒下「${card.title}」（${card.approach} · 牌力 ${card.power}）。`,
          tone: 'plain',
        }),
      };
    }

    case 'CONTINUE_GROWTH': {
      if (state.phase !== 'growth-result') return state;
      const nextIndex = state.growthIndex + 1;
      if (nextIndex >= GROWTH_NODE_COUNT) {
        const tier = state.origin?.tier ?? 'moderate';
        const profile = deriveStartingIdentity({
          tier,
          schoolTrack: state.schoolTrack,
          traits: state.traits,
          storyFlags: state.storyFlags,
        });
        const identity = getStartingIdentity(profile.identityId)!;
        const archetype = getArchetype(profile.archetypeId)!;
        const archetypeCard = makeArchetypeCard(archetype);
        const cards = [...state.cards, archetypeCard];
        // 18 岁毕业喘息：精力若偏低则回补至 5，避免刚入成年即枯竭。
        const resources: Resources = {
          ...state.resources,
          heart: Math.max(4, state.resources.heart),
          energy: Math.max(5, state.resources.energy),
        };
        return {
          ...state,
          growthIndex: nextIndex,
          age: 18,
          resources,
          startingIdentity: profile.identityId,
          archetypeId: profile.archetypeId,
          cards,
          growthResult: null,
          phase: 'identity',
          journal: appendJournal(state.journal, {
            stamp: '18 岁 · 成年起手格局',
            title: `${archetype.title}（${identity.title}）`,
            body: `${profile.reasons.join('；')}。获得格局被动「${archetype.passiveTitle}」与记忆牌「${archetypeCard.title}」。`,
            tone: 'plain',
          }),
        };
      }
      const nextNode = resolveGrowthNode({ ...state, growthIndex: nextIndex });
      return {
        ...state,
        growthIndex: nextIndex,
        age: nextNode?.age ?? state.age + 1,
        phase: 'growth',
        growthResult: null,
      };
    }

    case 'START_ADULT_JOURNEY': {
      if (state.phase !== 'identity' || !state.startingIdentity) return state;
      let adultSchedule: GameState['adultSchedule'];
      let rng: number;
      [adultSchedule, rng] = buildAdultSchedule(state);
      return startEncounter({ ...state, rng, adultSchedule }, 0);
    }

    case 'START_PROTOTYPE':
      return state.phase === 'title' ? startPrototype(action.identityId) : state;

    case 'RESTART_PROTOTYPE':
      return state.mode === 'prototype' && state.phase === 'encounter-result' && state.startingIdentity
        ? startPrototype(state.startingIdentity)
        : state;

    case 'PLAY_CARD': {
      if (state.phase !== 'encounter' || !state.encounter || state.encounter.resolved) return state;
      const card = state.cards.find((item) => item.id === action.cardId);
      if (!card || !state.encounter.hand.includes(card.id)) return state;
      const chapter = getChapter(state);
      if (!chapter) return state;
      const intent = state.encounter.currentIntent;
      const preview = previewCardPlay(state, card)!;
      const { playerScore, worldScore, progressGain, netChanges } = preview;
      const { outcome } = scoreRound(playerScore, worldScore);

      const resources = applyChanges(state.resources, netChanges);
      const cardUsage = { ...state.cardUsage, [card.id]: (state.cardUsage[card.id] ?? 0) + 1 };

      let encounter: EncounterState = {
        ...state.encounter,
        progress: state.encounter.progress + progressGain,
        hand: state.encounter.hand.filter((id) => id !== card.id),
        discardPile: [...state.encounter.discardPile, card.id],
        records: [
          ...state.encounter.records,
          {
            id: `c${state.encounter.chapterIndex}-r${state.encounter.round}`,
            round: state.encounter.round,
            cardTitle: card.title,
            intentTitle: intent.title,
            playerScore,
            worldScore,
            progressGain,
            outcome,
            text: resolveRoundText(card, intent, playerScore, worldScore, action.judgeText),
          },
        ],
      };

      const failed = findZeroResource(resources);
      const hitTarget = encounter.progress >= chapter.target;
      const outOfRounds = encounter.round >= chapter.rounds;

      if (failed || hitTarget || outOfRounds) {
        let resolution: EncounterResolution;
        if (failed) {
          resolution = 'exhausted';
        } else if (hitTarget) {
          resolution = 'cleared';
        } else if (encounter.progress >= Math.ceil(chapter.target * 0.6)) {
          resolution = 'compromised';
        } else {
          resolution = 'exhausted';
        }
        return finalizeEncounter(state, chapter, encounter, resolution, resources, cardUsage);
      }

      const nextRound = encounter.round + 1;
      encounter = {
        ...encounter,
        round: nextRound,
        currentIntent: chapter.intents[nextRound - 1]!,
      };
      let rng: number;
      [encounter, rng] = refillHand(encounter, HAND_SIZE, state.rng);
      return { ...state, rng, resources, encounter, cardUsage };
    }

    case 'REDRAW_HAND': {
      if (state.phase !== 'encounter' || !state.encounter || state.encounter.resolved || state.encounter.redrawUsed) return state;
      const cost = getRedrawEnergyCost(state);
      if (cost > 0 && state.resources.energy <= cost) return state;
      const previousHand = state.encounter.hand;
      let encounter: EncounterState = {
        ...state.encounter,
        hand: [],
        redrawUsed: true,
      };
      let rng: number;
      [encounter, rng] = refillHand(encounter, HAND_SIZE, state.rng);
      let drawPile: string[];
      [drawPile, rng] = shuffle([...encounter.drawPile, ...previousHand], rng);
      encounter = { ...encounter, drawPile };
      if (encounter.hand.length < HAND_SIZE) {
        [encounter, rng] = refillHand(encounter, HAND_SIZE, rng);
      }
      const resources = cost > 0 ? changeResource(state.resources, 'energy', -cost) : state.resources;
      return { ...state, rng, encounter, resources };
    }

    case 'REFRAME_ENCOUNTER': {
      if (!canReframeEncounter(state)) return state;
      const chapter = getChapter(state);
      if (!chapter || !state.encounter) return state;
      const resources = changeResource(state.resources, 'energy', 1);
      return finalizeEncounter(state, chapter, state.encounter, 'reframed', resources, state.cardUsage);
    }

    case 'CONTINUE_ADVENTURE': {
      if (state.mode !== 'story' || state.phase !== 'encounter-result' || !state.encounter) return state;
      return advanceAdultJourney(state);
    }

    case 'CHOOSE_ADULT_EVENT': {
      const event = getAdultEvent(state);
      const choice = getAdultChoices(state).find((item) => item.id === action.choiceId);
      if (!event || !choice || !canChooseAdultChoice(state, choice)) return state;

      const resources = applyChanges(state.resources, choice.changes);
      const failedResource = findZeroResource(resources);
      const traits = choice.trait ? { ...state.traits, [choice.trait]: state.traits[choice.trait] + 1 } : state.traits;

      const { removedMark, gainedMark, marks } = previewMarks(state, choice);

      return {
        ...state,
        resources,
        failedResource: failedResource ?? state.failedResource,
        traits,
        marks,
        adultEventResult: {
          eventId: event.id,
          choice: choice.verb,
          outcome: choice.outcome,
          changes: effectiveChanges(state.resources, choice.changes),
          changesApplied: true,
          mark: gainedMark,
          removedMarkTitle: removedMark?.title ?? null,
          failedResource,
        },
        phase: 'adult-result',
        storyFlags: { ...state.storyFlags, [`adult:${event.id}`]: choice.id },
        journal: appendJournal(state.journal, {
          stamp: `${event.age} 岁 · ${event.category}`,
          title: event.title,
          body: `${choice.verb}。${choice.outcome}${removedMark ? `卸下了「${removedMark.title}」。` : ''}`,
          tone: gainedMark?.tone === 'bad' ? 'bad' : gainedMark?.tone === 'good' || removedMark ? 'good' : 'plain',
        }),
      };
    }

    case 'CONTINUE_ADULT_EVENT': {
      if (state.phase !== 'adult-result' || !state.activeAdultEventId) return state;
      const adultEventsResolved = state.adultEventsResolved.includes(state.activeAdultEventId)
        ? state.adultEventsResolved
        : [...state.adultEventsResolved, state.activeAdultEventId];
      return advanceAdultJourney({
        ...state,
        adultEventsResolved,
        activeAdultEventId: null,
        adultEventResult: null,
      });
    }

    case 'RESTART':
      return createGame(action.seed);

    default:
      return state;
  }
}
