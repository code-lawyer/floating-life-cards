import { ADULT_EVENTS_PER_CHAPTER, CHAPTER_COUNT, GROWTH_NODE_COUNT } from './constants';
import { CHAPTERS_BY_IDENTITY } from './content';
import { getArchetype, getStartingIdentity } from './identities';
import { RESOURCE_KEYS } from './presentation';
import { getPrototypeChapter } from './prototype';
import { ALL_ADULT_EVENTS } from './story';
import type {
  AdultEventSlot,
  AdultMark,
  EncounterState,
  GameMode,
  GameState,
  LifeCard,
  PassiveEffect,
  Phase,
  ResourceKey,
  Resources,
  StartingIdentityId,
  Traits,
} from './types';

const PHASES = new Set<Phase>([
  'title', 'origin', 'growth', 'growth-result', 'identity',
  'encounter', 'encounter-result', 'adult-event', 'adult-result', 'ending',
]);
const ADULT_PHASES: Phase[] = ['identity', 'encounter', 'encounter-result', 'adult-event', 'adult-result', 'ending'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isInteger(value: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max;
}

function hasStrings(value: Record<string, unknown>, fields: string[]): boolean {
  return fields.every((field) => typeof value[field] === 'string');
}

function isOneOf(value: unknown, options: readonly string[]): boolean {
  return typeof value === 'string' && options.includes(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isUniqueStringArray(value: unknown): value is string[] {
  return isStringArray(value) && new Set(value).size === value.length;
}

function isApproach(value: unknown): boolean {
  return isOneOf(value, ['洞察', '行动', '共情']);
}

function isResourceKey(value: unknown): value is ResourceKey {
  return isOneOf(value, RESOURCE_KEYS);
}

function isResources(value: unknown): value is Resources {
  return isRecord(value)
    && RESOURCE_KEYS.every((key) => isInteger(value[key], 0, 9))
    && Object.keys(value).every(isResourceKey);
}

function isResourceChanges(value: unknown): boolean {
  return isRecord(value)
    && Object.entries(value).every(([key, amount]) => isResourceKey(key) && isInteger(amount, -9, 9));
}

function isTraits(value: unknown): value is Traits {
  return isRecord(value) && ['insight', 'nerve', 'empathy'].every((key) => isInteger(value[key]));
}

function isValidPassive(value: unknown): value is PassiveEffect {
  if (!isRecord(value) || typeof value.kind !== 'string') return false;
  switch (value.kind) {
    case 'first-round':
    case 'world':
      return isInteger(value.amount, -9, 9);
    case 'approach':
      return isApproach(value.approach) && isInteger(value.amount, -9, 9);
    case 'low-resource':
      return (value.resource === 'any' || isResourceKey(value.resource)) && isInteger(value.max, 0, 9) && isInteger(value.amount, -9, 9);
    case 'recovery':
      return isOneOf(value.resource, ['heart', 'energy']) && isInteger(value.amount, -9, 9);
    case 'free-redraw':
    case 'narrative':
      return true;
    default:
      return false;
  }
}

function isValidCard(value: unknown): value is LifeCard {
  return isRecord(value)
    && hasStrings(value, ['id', 'title', 'memory'])
    && Boolean(value.id)
    && isApproach(value.approach)
    && isInteger(value.power, 1, 9)
    && (isInteger(value.originAge, 0, 120) || isOneOf(value.originAge, ['出身', '格局', '世界']))
    && (value.playCost === undefined || isResourceChanges(value.playCost));
}

function isValidMark(value: unknown): value is AdultMark {
  return isRecord(value)
    && hasStrings(value, ['id', 'title', 'description'])
    && Boolean(value.id)
    && isOneOf(value.tone, ['good', 'bad', 'plain'])
    && isValidPassive(value.effect);
}

function isValidJournalEntry(value: unknown): boolean {
  return isRecord(value) && hasStrings(value, ['id', 'stamp', 'title', 'body'])
    && (value.tone === undefined || isOneOf(value.tone, ['good', 'bad', 'plain']));
}

function isValidScheduleSlot(value: unknown): value is AdultEventSlot {
  if (!isRecord(value)) return false;
  const event = ALL_ADULT_EVENTS.find((item) => item.id === value.eventId);
  return Boolean(event && value.afterChapter === event.afterChapter && value.age === event.age);
}

function isValidOrigin(value: unknown): boolean {
  if (value === null) return true;
  return isRecord(value)
    && isOneOf(value.tier, ['affluent', 'moderate', 'humble'])
    && hasStrings(value, ['tierLabel', 'serial', 'place', 'household', 'texture', 'keepsake', 'sentence', 'summary', 'passiveTitle', 'passiveText'])
    && isValidPassive(value.passive)
    && isResources(value.initialResources);
}

function isValidGrowthResult(value: unknown, cardIds: Set<string>): boolean {
  if (value === null) return true;
  return isRecord(value)
    && isInteger(value.nodeIndex, 0, GROWTH_NODE_COUNT - 1)
    && isInteger(value.age, 4, 20)
    && hasStrings(value, ['nodeTitle', 'artId', 'choice', 'costText', 'text'])
    && isValidCard(value.card) && cardIds.has(value.card.id)
    && isResourceChanges(value.changes);
}

function isValidAdultResult(value: unknown): boolean {
  if (value === null) return true;
  return isRecord(value) && hasStrings(value, ['eventId', 'choice', 'outcome'])
    && ALL_ADULT_EVENTS.some((event) => event.id === value.eventId)
    && isResourceChanges(value.changes)
    && (value.mark === null || isValidMark(value.mark))
    && (value.removedMarkTitle === null || typeof value.removedMarkTitle === 'string')
    && (value.failedResource === null || isResourceKey(value.failedResource));
}

function isValidRoundRecord(value: unknown): boolean {
  return isRecord(value) && hasStrings(value, ['id', 'cardTitle', 'intentTitle', 'text'])
    && isInteger(value.round, 1, 10)
    && isInteger(value.playerScore) && isInteger(value.worldScore) && isInteger(value.progressGain)
    && isOneOf(value.outcome, ['win', 'loss', 'draw']);
}

function isValidEncounter(
  value: unknown,
  cardIds: string[],
  mode: GameMode,
  identity: StartingIdentityId | null,
): value is EncounterState | null {
  if (value === null) return true;
  if (!isRecord(value) || !isInteger(value.chapterIndex, 0, mode === 'prototype' ? 0 : CHAPTER_COUNT - 1)) return false;
  const chapter = mode === 'prototype'
    ? (identity ? getPrototypeChapter(identity) : null)
    : (identity ? CHAPTERS_BY_IDENTITY[identity][value.chapterIndex] : null);
  if (!chapter || !isInteger(value.round, 1, chapter.rounds) || !isInteger(value.progress)
    || typeof value.resolved !== 'boolean'
    || (value.resolved ? !isOneOf(value.resolution, ['cleared', 'compromised', 'reframed', 'exhausted']) : value.resolution !== null)
    || typeof value.redrawUsed !== 'boolean') return false;
  if (!isRecord(value.currentIntent) || !hasStrings(value.currentIntent, ['id', 'title', 'text'])
    || !isApproach(value.currentIntent.approach)
    || !isInteger(value.currentIntent.power)
    || value.currentIntent.id !== chapter.intents[value.round - 1]?.id) return false;
  if (!isRecord(value.climate) || !hasStrings(value.climate, ['id', 'title', 'description'])
    || !isOneOf(value.climate.tone, ['good', 'bad', 'plain'])
    || !isValidPassive(value.climate.effect)) return false;
  if (!Array.isArray(value.records) || !value.records.every(isValidRoundRecord)) return false;
  if (!isStringArray(value.drawPile) || !isStringArray(value.hand) || !isStringArray(value.discardPile)) return false;
  const cardZones = [...value.drawPile, ...value.hand, ...value.discardPile];
  return cardZones.length === cardIds.length
    && new Set(cardZones).size === cardZones.length
    && cardZones.every((id) => cardIds.includes(id))
    && (value.resolved || value.hand.length > 0);
}

export function isValidGameState(value: unknown, expectedMode: GameMode): value is GameState {
  if (!isRecord(value) || value.version !== 9 || value.mode !== expectedMode
    || !isInteger(value.seed, 0, 0xffffffff) || !isInteger(value.rng, 1, 0xffffffff)
    || typeof value.phase !== 'string' || !PHASES.has(value.phase as Phase)
    || !isInteger(value.growthIndex, 0, GROWTH_NODE_COUNT)
    || !isInteger(value.age, 0, 120)
    || (value.schoolTrack !== null && !isOneOf(value.schoolTrack, ['key-high', 'regular-high', 'vocational']))
    || !isResources(value.resources) || !isTraits(value.traits)
    || !isValidOrigin(value.origin)
    || (value.failedResource !== null && !isResourceKey(value.failedResource))
    || !isRecord(value.storyFlags) || !Object.values(value.storyFlags).every((v) => typeof v === 'string')) return false;

  if (value.startingIdentity !== null && (typeof value.startingIdentity !== 'string'
    || !getStartingIdentity(value.startingIdentity as StartingIdentityId))) return false;
  if (value.archetypeId !== null && (typeof value.archetypeId !== 'string'
    || !getArchetype(value.archetypeId as GameState['archetypeId']))) return false;

  if (!Array.isArray(value.cards) || !value.cards.every(isValidCard)) return false;
  const cardIdList = value.cards.map((card) => card.id);
  const cardIds = new Set<string>(cardIdList);
  if (cardIds.size !== value.cards.length) return false;

  if (!Array.isArray(value.chapterOutcomes) || value.chapterOutcomes.length > CHAPTER_COUNT
    || !value.chapterOutcomes.every((item) => isOneOf(item, ['cleared', 'compromised', 'reframed', 'exhausted']))) return false;
  if (!Array.isArray(value.marks) || !value.marks.every(isValidMark)
    || new Set(value.marks.map((mark) => mark.id)).size !== value.marks.length) return false;
  if (!Array.isArray(value.journal) || !value.journal.every(isValidJournalEntry)) return false;
  if (!isRecord(value.cardUsage) || !Object.entries(value.cardUsage).every(([id, count]) => cardIds.has(id) && isInteger(count))) return false;
  if (!isValidGrowthResult(value.growthResult, cardIds) || !isValidAdultResult(value.adultEventResult)) return false;
  if (value.ending !== null && (!isRecord(value.ending) || !hasStrings(value.ending, ['title', 'kicker', 'text', 'postscript']))) return false;

  if (!Array.isArray(value.adultSchedule) || !value.adultSchedule.every(isValidScheduleSlot)
    || !isUniqueStringArray(value.adultEventsResolved)) return false;
  const scheduledIds = new Set<string>(value.adultSchedule.map((slot) => slot.eventId));
  if (scheduledIds.size !== value.adultSchedule.length
    || !value.adultEventsResolved.every((id) => scheduledIds.has(id))) return false;
  if (value.activeAdultEventId !== null && (typeof value.activeAdultEventId !== 'string'
    || !scheduledIds.has(value.activeAdultEventId) || value.adultEventsResolved.includes(value.activeAdultEventId))) return false;

  if (!isValidEncounter(value.encounter, cardIdList, expectedMode, value.startingIdentity as StartingIdentityId | null)) return false;

  const phase = value.phase as Phase;
  const encounter = value.encounter;
  if (ADULT_PHASES.includes(phase) && value.startingIdentity === null) return false;
  if (expectedMode === 'story' && phase !== 'title' && value.origin === null) return false;
  if (expectedMode === 'prototype' && !['encounter', 'encounter-result'].includes(phase)) return false;
  if (['encounter', 'encounter-result', 'adult-event', 'adult-result', 'ending'].includes(phase)) {
    if (!encounter || encounter.resolved !== (phase !== 'encounter')
      || value.chapterOutcomes.length !== encounter.chapterIndex + (encounter.resolved ? 1 : 0)) return false;
    if (expectedMode === 'story' && value.adultSchedule.length !== CHAPTER_COUNT * ADULT_EVENTS_PER_CHAPTER) return false;
  } else if (encounter !== null) return false;
  if (phase === 'growth-result' && value.growthResult === null) return false;
  if (phase === 'adult-result' && value.adultEventResult === null) return false;
  if (phase === 'ending' && value.ending === null) return false;
  return true;
}
