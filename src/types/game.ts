export type ScreenId =
  | 'title'
  | 'onboarding'
  | 'dashboard'
  | 'map'
  | 'possibilities'
  | 'skills'
  | 'careers'
  | 'decisions'
  | 'inventory'
  | 'relationships'
  | 'thinking'
  | 'journal';

export type CityId = 'northgate' | 'meridian';

export type CareerPath =
  | 'employment'
  | 'entrepreneurship'
  | 'business'
  | 'freelancing'
  | 'independent';

export type ReputationDomain =
  | 'civic'
  | 'tech'
  | 'commerce'
  | 'corporate'
  | 'creative';

export type ConsequenceTier =
  | 'reversible'
  | 'recoverable'
  | 'long_term'
  | 'permanent';

export type ThinkingDimension =
  | 'creativeProblemSolving'
  | 'systemsThinking'
  | 'resourcefulness'
  | 'adaptability'
  | 'criticalThinking'
  | 'riskEvaluation'
  | 'experimentation'
  | 'decisionUnderUncertainty'
  | 'reflection'
  | 'problemReframing';

export type LearningMode = 'course' | 'self_study' | 'mentorship' | 'project';

export interface AvatarConfig {
  skinTone: string;
  hairStyle: 'short' | 'wavy' | 'curls' | 'bob' | 'buzz' | 'tied';
  hairColor: string;
  outfitColor: string;
  glasses: boolean;
  scarfOrCollar: 'collar' | 'scarf' | 'hoodie';
}

export interface BackgroundPreset {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  startingMoney: number;
  startingSkills: Partial<Record<SkillId, number>>;
  startingAssets: string[];
  housingType: string;
  weeklyRent: number;
}

export type SkillId =
  | 'tech_programming'
  | 'communication'
  | 'finance_economics'
  | 'marketing'
  | 'business_operations'
  | 'research'
  | 'design'
  | 'negotiation'
  | 'leadership'
  | 'logistics'
  | 'problem_solving'
  | 'project_management';

export interface SkillDefinition {
  id: SkillId;
  name: string;
  category: string;
  description: string;
  difficulty: 'Foundational' | 'Intermediate' | 'Advanced';
  prerequisites: SkillId[];
  hoursPerLevel: number;
  resources: string[];
  practicalExercise: string;
  worldApplications: string[];
  courseCost: number;
  courseLocationId: string;
  mentorId: string;
}

export interface SkillProgress {
  level: number; // 0 to 5
  xp: number; // 0 to 100 per level
  hoursInvested: number;
  practicalExercisesCompleted: number;
}

export interface CityInfo {
  id: CityId;
  name: string;
  tagline: string;
  description: string;
  costOfLivingIndex: number;
  transitBaseCost: number;
  mapImage: string;
  unlockRequirementText: string;
}

export interface LocationAction {
  id: string;
  label: string;
  description: string;
  timeMinutes: number;
  energyCost: number;
  moneyCost: number;
  moneyGain?: number;
  effectType:
    | 'rest'
    | 'eat'
    | 'study_library'
    | 'practice_workshop'
    | 'network'
    | 'odd_job'
    | 'investigate'
    | 'buy_asset'
    | 'travel_meridian'
    | 'travel_northgate';
  assetId?: string;
  skillId?: SkillId;
  reputationGain?: Partial<Record<ReputationDomain, number>>;
  unlockHint?: string;
  propX?: number; // percentage 0-100 inside 16:9 interior scene
  propY?: number; // percentage 0-100 inside 16:9 interior scene
  propLabel?: string;
}

export interface CityLocation {
  id: string;
  cityId: CityId;
  name: string;
  district: string;
  summary: string;
  purpose: string;
  mapX: number; // percentage 0-100
  mapY: number; // percentage 0-100
  travelMinutesFromHub: number;
  transitCost: number;
  characterIds: string[];
  actions: LocationAction[];
  tags: string[];
  interiorImage?: string;
  ambientRumor?: string;
  linkedAssetId?: string;
}

export interface CharacterMemory {
  day: number;
  summary: string;
  sentiment: 'positive' | 'neutral' | 'negative';
}

export interface CharacterProfile {
  id: string;
  name: string;
  role: string;
  cityId: CityId;
  locationId: string;
  domain: ReputationDomain;
  bio: string;
  personality: string;
  initialTrust: number; // -100 to 100
  avatar: AvatarConfig;
  mentorshipSkill?: SkillId;
  opportunityNote: string;
}

export interface CharacterState {
  trust: number;
  met: boolean;
  strained: boolean;
  lastInteractionDay: number | null;
  memories: CharacterMemory[];
  unlockedCollaboration: boolean;
}

export interface AssetDefinition {
  id: string;
  name: string;
  category: 'Equipment' | 'Credential' | 'Venture' | 'Transit' | 'Housing';
  description: string;
  purchaseCost: number;
  availableAtLocationId: string;
  benefits: string[];
  monthlyMaintenance?: number;
}

export interface Obligation {
  id: string;
  title: string;
  category: 'Rent' | 'Loan' | 'Contract' | 'Tax';
  amountDue: number;
  dueDay: number;
  recurringDays?: number;
  consequenceIfMissed: string;
  paidCount: number;
  overdue: boolean;
}

export interface CareerOpportunity {
  id: string;
  path: CareerPath;
  cityId: CityId;
  locationId: string;
  title: string;
  organization: string;
  description: string;
  requiredSkills: Partial<Record<SkillId, number>>;
  requiredReputation?: Partial<Record<ReputationDomain, number>>;
  requiredAssets?: string[];
  compensationText: string;
  payAmount: number;
  payCycleDays?: number; // for employment/business
  timeHoursPerSession: number;
  energyPerSession: number;
  startupCost?: number;
  domain: ReputationDomain;
  contactCharacterId?: string;
}

export interface ActiveCareerCommitment {
  opportunityId: string;
  title: string;
  path: CareerPath;
  organization: string;
  startedDay: number;
  sessionsCompleted: number;
  status: 'active' | 'interview_scheduled' | 'pending_review';
  interviewDay?: number;
  dailyIncomePotential: number;
  weeklyOverhead: number;
  healthScore: number; // 0-100
  customerSatisfaction: number; // 0-100
}

export interface SuggestedAction {
  id: string;
  label: string;
  approachCategory: 'direct' | 'iterative' | 'reframing';
  description: string;
  timeHours: number;
  energyCost: number;
  moneyCost: number;
  requiredSkills?: Partial<Record<SkillId, number>>;
  requiredAssets?: string[];
  outcomeSummary: string;
  successProbabilityBase: number;
  moneyDeltaOnSuccess: number;
  moneyDeltaOnFail: number;
  reputationDelta: Partial<Record<ReputationDomain, number>>;
  thinkingBoosts: Partial<Record<ThinkingDimension, number>>;
  consequenceTier: ConsequenceTier;
  followUpEventId?: string;
  unlocksSituationId?: string;
}

export interface SituationDefinition {
  id: string;
  title: string;
  cityId: CityId | 'any';
  category: 'Financial' | 'Career' | 'Relationship' | 'Business' | 'Civic';
  urgency: 'Calm' | 'Attention' | 'Pressing';
  description: string;
  availableInfo: string[];
  knownConstraints: string[];
  relevantResourcesHint: string[];
  reflectionQuestions: string[];
  suggestedActions: SuggestedAction[];
  triggerCondition: {
    minDay?: number;
    maxMoney?: number;
    minMoney?: number;
    cityId?: CityId;
    minTotalSkillLevels?: number;
    requiresRejections?: number;
    requiresPath?: CareerPath;
    requiresAsset?: string;
  };
  repeatable?: boolean;
}

export type EventCategory = 'scheduled' | 'dynamic' | 'consequence';

export interface GameEventDefinition {
  id: string;
  title: string;
  category: EventCategory;
  cityId: CityId | 'any';
  description: string;
  impactSummary: string;
  consequenceTier: ConsequenceTier;
  effects: {
    moneyDelta?: number;
    energyDelta?: number;
    reputationDelta?: Partial<Record<ReputationDomain, number>>;
    unlockSituationId?: string;
    marketDemandDelta?: number;
    hiringFreeze?: boolean;
    transitCostDelta?: number;
  };
  conditionType:
    | 'day_modulo'
    | 'low_money'
    | 'high_skill'
    | 'meridian_arrival'
    | 'strained_relationship'
    | 'active_business'
    | 'multiple_rejections'
    | 'high_reputation'
    | 'overdue_obligation'
    | 'project_referral'
    | 'adaptive_pressure'
    | 'manual';
  conditionValue?: number;
}

export interface EventNotification {
  id: string;
  eventId: string;
  day: number;
  title: string;
  category: EventCategory;
  description: string;
  impactSummary: string;
  read: boolean;
}

export interface DecisionRecord {
  id: string;
  day: number;
  situationId: string;
  situationTitle: string;
  mode: 'suggested' | 'custom';
  playerProposal: string;
  lessonIdentified: string;
  feasibilityNote: string;
  outcomeText: string;
  success: boolean;
  moneyDelta: number;
  timeSpentHours: number;
  energyDelta: number;
  consequenceTier: ConsequenceTier;
  thinkingTags: ThinkingDimension[];
}

export interface JournalEntry {
  id: string;
  day: number;
  timeFormatted: string;
  cityId: CityId;
  category: 'Decision' | 'Discovery' | 'Success' | 'Setback' | 'Turning Point' | 'Reflection';
  title: string;
  body: string;
  relatedDecisionId?: string;
}

export interface ThinkingSnapshot {
  day: number;
  dimensions: Record<ThinkingDimension, number>;
}

export interface ThinkingStats {
  dimensions: Record<ThinkingDimension, number>;
  ideasProposed: number;
  ideasAttempted: number;
  actionsCompleted: number;
  outcomesAchieved: number;
  lessonsIdentified: number;
  history: ThinkingSnapshot[];
}

export interface WorldModifiers {
  hiringFreezeActive: boolean;
  marketDemandMultiplier: number; // 0.75 to 1.35
  transitSurcharge: number;
  adaptiveDifficultyLevel: number; // 1 to 5
  discoveredOpportunities: string[];
  completedSituations: string[];
  rejectedApplicationsCount: number;
  pastRestartCount: number;
  unlockedArchiveInsights: string[];
}

export interface AudioSettings {
  muted: boolean;
  volume: number; // 0 to 1
  ambienceEnabled: boolean;
  reducedMotion: boolean;
}

export type MeridianTutorialStep =
  | 'welcome_city'
  | 'money_time_energy'
  | 'active_challenge'
  | 'suggested_approaches'
  | 'invent_strategy'
  | 'outcome_shown'
  | 'why_outcome_occurred'
  | 'completed';

export interface MeridianTutorialState {
  started: boolean;
  active: boolean;
  step: MeridianTutorialStep;
  hasTestedMeters: boolean;
  lastMeterTestSummary?: string;
  lastDecisionId?: string;
  lastOutcomeExplanation?: string[];
}

export type CuriosityThreadId =
  | 'civic_community'
  | 'tech_systems'
  | 'markets_ventures'
  | 'craft_research'
  | 'resilience_autonomy';

export type AmbitionStage =
  | 'curiosity'
  | 'interest'
  | 'direction'
  | 'ambition'
  | 'realized'
  | 'paused';

export type OutcomeCategory =
  | 'Sustainable Venture'
  | 'Craft & Expertise'
  | 'Community Problem-Solving'
  | 'Original Creation'
  | 'Financial Independence'
  | 'Personal Path';

export interface PossibilityMilestone {
  id: string;
  label: string;
  completed: boolean;
  detail?: string;
}

export interface ManualMilestone {
  id: string;
  label: string;
  done: boolean;
}

export interface PossibilityItem {
  id: string;
  templateId?: string;
  title: string;
  summary: string;
  thread: CuriosityThreadId;
  stage: AmbitionStage;
  originType: 'location' | 'npc' | 'challenge' | 'skill' | 'experiment' | 'custom' | 'synthesis';
  originLabel: string;
  discoveredDay: number;
  isCustom: boolean;
  combinedFromIds?: string[];
  combinedFromTitles?: string[];
  outcomeCategory: OutcomeCategory;
  suggestedNextHint: string;
  manualMilestones?: ManualMilestone[];
  realizedDay?: number;
  reflectionNote?: string;
}

export interface RealizedOutcomeRecord {
  id: string;
  possibilityId: string;
  title: string;
  outcomeCategory: OutcomeCategory;
  day: number;
  summary: string;
}

export interface ExplorationAmbitionState {
  curiosityPoints: Record<CuriosityThreadId, number>;
  visitedLocationIds: string[];
  performedActionIds: string[];
  items: PossibilityItem[];
  realizedOutcomes: RealizedOutcomeRecord[];
  dismissedTemplateIds: string[];
}

export interface GameState {
  version: number;
  started: boolean;
  player: {
    name: string;
    backgroundId: string;
    interests: string[];
    ambitionNote: string;
    avatar: AvatarConfig;
  };
  cityId: CityId;
  locationId: string;
  day: number;
  minuteOfDay: number; // 0 - 1439 (starts at 540 = 09:00)
  money: number;
  savings: number;
  energy: number; // 0 - 100
  maxEnergy: number;
  reputation: Record<ReputationDomain, number>;
  skills: Record<SkillId, SkillProgress>;
  assets: string[]; // asset IDs owned
  obligations: Obligation[];
  activeCareers: ActiveCareerCommitment[];
  appliedOpportunityIds: string[];
  characters: Record<string, CharacterState>;
  activeSituationIds: string[];
  notifications: EventNotification[];
  triggeredEventIds: string[];
  decisions: DecisionRecord[];
  journal: JournalEntry[];
  thinking: ThinkingStats;
  modifiers: WorldModifiers;
  settings: AudioSettings;
  meridianTutorial?: MeridianTutorialState;
  ambitionState?: ExplorationAmbitionState;
  lastSavedAt: string;
}
