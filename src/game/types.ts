export type Approach = '洞察' | '行动' | '共情';
export type FamilyTier = 'affluent' | 'moderate' | 'humble';
export type SchoolTrack = 'key-high' | 'regular-high' | 'vocational';
export type StartingIdentityId = 'elite-graduate' | 'technical-worker' | 'gig-worker';
export type ArchetypeId = `${FamilyTier}__${StartingIdentityId}`;
export type EncounterResolution = 'cleared' | 'compromised' | 'reframed' | 'exhausted';

/** 四项正向资源：心气 / 余钱 / 人情 / 精力，上限 9，任意一项归零即结卷。 */
export type ResourceKey = 'heart' | 'money' | 'bonds' | 'energy';
export type GameMode = 'story' | 'prototype';

export type Phase =
  | 'title'
  | 'origin'
  | 'growth'
  | 'growth-result'
  | 'identity'
  | 'encounter'
  | 'encounter-result'
  | 'adult-event'
  | 'adult-result'
  | 'ending';

export interface Resources {
  heart: number;
  money: number;
  bonds: number;
  energy: number;
}

export interface Traits {
  insight: number;
  nerve: number;
  empathy: number;
}

export type PassiveEffect =
  | { kind: 'first-round'; amount: number }
  | { kind: 'approach'; approach: Approach; amount: number }
  | { kind: 'world'; amount: number }
  | { kind: 'low-resource'; resource: ResourceKey | 'any'; max: number; amount: number }
  | { kind: 'recovery'; resource: 'heart' | 'energy'; amount: number }
  | { kind: 'free-redraw' }
  | { kind: 'narrative' };

export interface PassiveEntry {
  source: '出身' | '格局' | '气候' | '状态';
  title: string;
  description: string;
  tone: 'good' | 'bad' | 'plain';
  effect: PassiveEffect;
}

export interface StartingIdentity {
  id: StartingIdentityId;
  title: string;
  description: string;
  passiveTitle: string;
  passiveText: string;
  passive: PassiveEffect;
}

export interface Archetype {
  id: ArchetypeId;
  tier: FamilyTier;
  identityId: StartingIdentityId;
  title: string;
  tagline: string;
  transitionText: string;
  passiveTitle: string;
  passiveText: string;
  passive: PassiveEffect;
  card: Omit<LifeCard, 'id' | 'originAge'>;
}

export interface LifeCard {
  id: string;
  title: string;
  approach: Approach;
  /** 牌面唯一数值：基础牌力。 */
  power: number;
  /** 可选的资源代价或收益（精简为最多 1 项直观资源变化）。 */
  playCost?: Partial<Resources>;
  originAge: number | '出身' | '格局' | '世界';
  memory: string;
}

export interface GrowthChoice {
  id: string;
  verb: string;
  detail: string;
  approach: Approach;
  trait: keyof Traits;
  changes: Partial<Resources>;
  costText: string;
  card: Omit<LifeCard, 'id' | 'originAge'>;
  trackEffect?: SchoolTrack;
  storyFlag?: string;
}

/** 回响必须指向这一生真实留下过的某段记忆，绝不编造未发生过的过去。 */
export interface MemoryEcho {
  sourceAge: number | '出身';
  sourceCardId?: string;
  text: string;
}

export interface GrowthNode {
  index: number;
  id: string;
  age: number;
  kind: 'milestone' | 'fragment';
  stage: string;
  title: string;
  text: string;
  question: string;
  artId: string;
  echo?: MemoryEcho;
  choices: GrowthChoice[];
}

export interface Origin {
  tier: FamilyTier;
  tierLabel: string;
  serial: string;
  place: string;
  household: string;
  texture: string;
  keepsake: string;
  sentence: string;
  summary: string;
  passiveTitle: string;
  passiveText: string;
  passive: PassiveEffect;
  initialResources: Resources;
}

export interface Intent {
  id: string;
  title: string;
  approach: Approach;
  power: number;
  text: string;
}

export interface Chapter {
  id: string;
  index: number;
  year: number;
  title: string;
  location: string;
  artChapterId: string;
  premise: string;
  target: number;
  rounds: number;
  intents: Intent[];
  clearedText: string;
  compromisedText: string;
  exhaustedText: string;
  reframedText: string;
}

export interface WorldClimate {
  id: string;
  title: string;
  description: string;
  tone: 'good' | 'bad' | 'plain';
  effect: PassiveEffect;
}

export interface AdultMark {
  id: string;
  title: string;
  description: string;
  tone: 'good' | 'bad' | 'plain';
  effect: PassiveEffect;
}

export interface AdultEventChoice {
  id: string;
  verb: string;
  detail: string;
  changes: Partial<Resources>;
  requirement?: { resource: ResourceKey; min: number; text: string };
  flagRequirement?: { key: string; values: string[]; text: string };
  mark?: AdultMark;
  removeMark?: string;
  trait?: keyof Traits;
  outcome: string;
}

export interface AdultEvent {
  id: string;
  afterChapter: number;
  age: number;
  category: string;
  title: string;
  text: string;
  question: string;
  artId: string;
  isEcho?: boolean;
  echo?: MemoryEcho;
  choices: AdultEventChoice[];
}

export interface AdultEventSlot {
  eventId: string;
  afterChapter: number;
  age: number;
}

export interface GrowthResult {
  nodeIndex: number;
  age: number;
  nodeTitle: string;
  artId: string;
  choice: string;
  card: LifeCard;
  changes: Partial<Resources>;
  /** Older v9 results stored the nominal value before resource limits. */
  changesApplied?: true;
  costText: string;
  text: string;
  trackEffect?: SchoolTrack;
}

export interface AdultEventResult {
  eventId: string;
  choice: string;
  outcome: string;
  changes: Partial<Resources>;
  changesApplied?: true;
  mark: AdultMark | null;
  removedMarkTitle: string | null;
  failedResource: ResourceKey | null;
}

export interface RoundRecord {
  id: string;
  round: number;
  cardTitle: string;
  intentTitle: string;
  playerScore: number;
  worldScore: number;
  progressGain: number;
  outcome: 'win' | 'loss' | 'draw';
  text: string;
}

export interface EncounterState {
  chapterIndex: number;
  round: number;
  progress: number;
  drawPile: string[];
  hand: string[];
  discardPile: string[];
  currentIntent: Intent;
  climate: WorldClimate;
  records: RoundRecord[];
  redrawUsed: boolean;
  resolved: boolean;
  resolution: EncounterResolution | null;
}

export interface JournalEntry {
  id: string;
  stamp: string;
  title: string;
  body: string;
  tone?: 'good' | 'bad' | 'plain';
}

export interface Ending {
  title: string;
  kicker: string;
  text: string;
  postscript: string;
  failedResource?: ResourceKey | null;
}

export interface CombatPreview {
  playerScore: number;
  worldScore: number;
  progressGain: number;
  netChanges: Partial<Resources>;
  willFailResources: ResourceKey[];
  relation: 'advantage' | 'disadvantage' | 'even';
  relationBonus: number;
  passiveBonus: number;
}

export interface GameState {
  version: 9;
  mode: GameMode;
  seed: number;
  rng: number;
  phase: Phase;
  origin: Origin | null;
  growthIndex: number;
  age: number;
  schoolTrack: SchoolTrack | null;
  resources: Resources;
  traits: Traits;
  startingIdentity: StartingIdentityId | null;
  archetypeId: ArchetypeId | null;
  storyFlags: Record<string, string>;
  cards: LifeCard[];
  growthResult: GrowthResult | null;
  encounter: EncounterState | null;
  chapterOutcomes: EncounterResolution[];
  adultSchedule: AdultEventSlot[];
  adultEventsResolved: string[];
  activeAdultEventId: string | null;
  adultEventResult: AdultEventResult | null;
  marks: AdultMark[];
  cardUsage: Record<string, number>;
  failedResource: ResourceKey | null;
  journal: JournalEntry[];
  ending: Ending | null;
}

export type GameAction =
  | { type: 'BEGIN'; tier?: FamilyTier }
  | { type: 'SELECT_ORIGIN_TIER'; tier: FamilyTier }
  | { type: 'REROLL_ORIGIN' }
  | { type: 'ACCEPT_ORIGIN' }
  | { type: 'CHOOSE_GROWTH'; choiceId: string }
  | { type: 'CONTINUE_GROWTH' }
  | { type: 'START_ADULT_JOURNEY' }
  | { type: 'START_PROTOTYPE'; identityId: StartingIdentityId }
  | { type: 'RESTART_PROTOTYPE' }
  | { type: 'PLAY_CARD'; cardId: string; judgeText?: string }
  | { type: 'REDRAW_HAND' }
  | { type: 'REFRAME_ENCOUNTER' }
  | { type: 'CONTINUE_ADVENTURE' }
  | { type: 'CHOOSE_ADULT_EVENT'; choiceId: string }
  | { type: 'CONTINUE_ADULT_EVENT' }
  | { type: 'RESTART'; seed?: number };
