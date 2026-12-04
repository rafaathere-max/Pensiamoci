import {
  ActiveCareerCommitment,
  AmbitionStage,
  AvatarConfig,
  CareerOpportunity,
  CharacterState,
  CityId,
  CuriosityThreadId,
  DecisionRecord,
  EventNotification,
  ExplorationAmbitionState,
  GameState,
  JournalEntry,
  LearningMode,
  OutcomeCategory,
  PossibilityItem,
  ReputationDomain,
  SituationDefinition,
  SkillId,
  SuggestedAction,
  ThinkingDimension,
} from '../types/game';
import { ASSETS, BACKGROUND_PRESETS, CITIES, LOCATIONS } from '../data/world';
import { SKILL_ORDER, SKILLS } from '../data/skills';
import { CHARACTERS } from '../data/characters';
import { CAREER_OPPORTUNITIES } from '../data/careers';
import { SITUATIONS } from '../data/situations';
import { GAME_EVENTS } from '../data/events';
import {
  evaluatePossibilityProgress,
  WORLD_POSSIBILITIES,
} from '../data/possibilities';
import { CustomEvaluationResult, evaluateCustomStrategy } from './decisionEvaluator';

export function formatTime(minuteOfDay: number): string {
  const m = ((minuteOfDay % 1440) + 1440) % 1440;
  const hrs = Math.floor(m / 60);
  const mins = m % 60;
  return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
}

export function getTimeOfDayLabel(minuteOfDay: number): string {
  const m = ((minuteOfDay % 1440) + 1440) % 1440;
  if (m < 360) return 'Late Night';
  if (m < 720) return 'Morning';
  if (m < 1050) return 'Afternoon';
  if (m < 1290) return 'Evening';
  return 'Night';
}

export function getTotalSkillLevels(state: GameState): number {
  return Object.values(state.skills).reduce((sum, s) => sum + s.level, 0);
}

export function createDefaultAmbitionState(initialLoc = 'ng_residence'): ExplorationAmbitionState {
  return {
    curiosityPoints: {
      civic_community: 0,
      tech_systems: 0,
      markets_ventures: 0,
      craft_research: 0,
      resilience_autonomy: 0,
    },
    visitedLocationIds: [initialLoc],
    performedActionIds: [],
    items: [],
    realizedOutcomes: [],
    dismissedTemplateIds: [],
  };
}

export function hydrateGameState(raw: GameState): GameState {
  if (!raw) return raw;
  if (raw.ambitionState && raw.ambitionState.curiosityPoints) {
    return raw;
  }

  // Migrate legacy save cleanly without losing any progress
  const baseAmbition = createDefaultAmbitionState(raw.locationId || 'ng_residence');
  const visited = new Set<string>(baseAmbition.visitedLocationIds);
  if (raw.cityId === 'meridian') {
    visited.add('ng_rail');
    visited.add('md_station');
  }
  for (const c of raw.activeCareers ?? []) {
    const opp = CAREER_OPPORTUNITIES.find((o) => o.id === c.opportunityId);
    if (opp) visited.add(opp.locationId);
  }
  baseAmbition.visitedLocationIds = Array.from(visited);

  // Derive natural curiosity points from already-practiced skills & reputation
  baseAmbition.curiosityPoints = {
    civic_community: Math.max(0, Math.round((raw.reputation?.civic ?? 0) / 3)),
    tech_systems: (raw.skills?.tech_programming?.level ?? 0) * 2 + (raw.skills?.problem_solving?.level ?? 0),
    markets_ventures: (raw.skills?.marketing?.level ?? 0) * 2 + (raw.skills?.business_operations?.level ?? 0),
    craft_research: (raw.skills?.research?.level ?? 0) * 2 + (raw.skills?.design?.level ?? 0) * 2,
    resilience_autonomy: (raw.skills?.finance_economics?.level ?? 0) * 2 + (raw.skills?.logistics?.level ?? 0),
  };

  const hydrated: GameState = {
    ...raw,
    ambitionState: baseAmbition,
  };
  return syncAmbitionsFromWorld(hydrated, { maxNewSparks: 2 }).state;
}

export function createInitialGameState(params: {
  name: string;
  backgroundId: string;
  interests: string[];
  ambitionNote: string;
  avatar: AvatarConfig;
  retainedInsights?: string[];
  pastRestartCount?: number;
}): GameState {
  const preset =
    BACKGROUND_PRESETS.find((b) => b.id === params.backgroundId) ?? BACKGROUND_PRESETS[0];

  const skills = {} as GameState['skills'];
  for (const id of SKILL_ORDER) {
    skills[id] = {
      level: preset.startingSkills[id] ?? 0,
      xp: 0,
      hoursInvested: (preset.startingSkills[id] ?? 0) * 4,
      practicalExercisesCompleted: 0,
    };
  }

  const characters: Record<string, CharacterState> = {};
  for (const char of CHARACTERS) {
    characters[char.id] = {
      trust: char.initialTrust,
      met: char.cityId === 'northgate' && char.initialTrust >= 18,
      strained: false,
      lastInteractionDay: null,
      memories: [],
      unlockedCollaboration: false,
    };
  }

  const initialThinkingDimensions: Record<ThinkingDimension, number> = {
    creativeProblemSolving: 24,
    systemsThinking: 22,
    resourcefulness: 26,
    adaptability: 24,
    criticalThinking: 25,
    riskEvaluation: 22,
    experimentation: 20,
    decisionUnderUncertainty: 22,
    reflection: 25,
    problemReframing: 20,
  };

  return {
    version: 2,
    started: true,
    player: {
      name: params.name.trim() || 'Jordan',
      backgroundId: preset.id,
      interests: [],
      ambitionNote: '',
      avatar: params.avatar,
    },
    cityId: 'northgate',
    locationId: 'ng_residence',
    day: 1,
    minuteOfDay: 540, // 09:00
    money: preset.startingMoney,
    savings: 0,
    energy: 92,
    maxEnergy: 100,
    reputation: {
      civic: 4,
      tech: 0,
      commerce: 2,
      corporate: 0,
      creative: 1,
    },
    skills,
    assets: [...preset.startingAssets],
    obligations: [
      {
        id: 'obl_rent',
        title: `${preset.housingType} Weekly Rent`,
        category: 'Rent',
        amountDue: preset.weeklyRent,
        dueDay: 7,
        recurringDays: 7,
        consequenceIfMissed: 'Adds $45 late fee and damages civic/housing trust.',
        paidCount: 0,
        overdue: false,
      },
    ],
    activeCareers: [],
    appliedOpportunityIds: [],
    characters,
    activeSituationIds: ['sit_early_footing'],
    notifications: [
      {
        id: 'notif_welcome',
        eventId: 'welcome',
        day: 1,
        title: 'Arrival in Northgate — Open Horizon',
        category: 'scheduled',
        description: `You woke up at ${preset.housingType} with $${preset.startingMoney} and no fixed script. Walk Northgate, meet locals, test small experiments, and see which curiosities pull at you.`,
        impactSummary: 'Open Possibilities whenever a spark appears, or author your own goal anytime.',
        read: false,
      },
    ],
    triggeredEventIds: [],
    decisions: [],
    journal: [
      {
        id: 'j_start',
        day: 1,
        timeFormatted: '09:00',
        cityId: 'northgate',
        category: 'Turning Point',
        title: 'Starting Out in Northgate',
        body: `Began as a ${preset.title} with $${preset.startingMoney} and no predetermined path—ready to discover what actually resonates.`,
      },
    ],
    thinking: {
      dimensions: initialThinkingDimensions,
      ideasProposed: 0,
      ideasAttempted: 0,
      actionsCompleted: 0,
      outcomesAchieved: 0,
      lessonsIdentified: 0,
      history: [{ day: 1, dimensions: { ...initialThinkingDimensions } }],
    },
    modifiers: {
      hiringFreezeActive: false,
      marketDemandMultiplier: 1.0,
      transitSurcharge: 0,
      adaptiveDifficultyLevel: 1,
      discoveredOpportunities: [],
      completedSituations: [],
      rejectedApplicationsCount: 0,
      pastRestartCount: params.pastRestartCount ?? 0,
      unlockedArchiveInsights: params.retainedInsights ?? [],
    },
    settings: {
      muted: false,
      volume: 0.45,
      ambienceEnabled: true,
      reducedMotion: false,
    },
    meridianTutorial: {
      started: false,
      active: false,
      step: 'welcome_city',
      hasTestedMeters: false,
    },
    ambitionState: createDefaultAmbitionState('ng_residence'),
    lastSavedAt: new Date().toISOString(),
  };
}

function addJournal(
  state: GameState,
  category: JournalEntry['category'],
  title: string,
  body: string,
  relatedDecisionId?: string
): JournalEntry {
  return {
    id: `j_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    day: state.day,
    timeFormatted: formatTime(state.minuteOfDay),
    cityId: state.cityId,
    category,
    title,
    body,
    relatedDecisionId,
  };
}

function applyReputationDelta(
  rep: Record<ReputationDomain, number>,
  delta?: Partial<Record<ReputationDomain, number>>
): Record<ReputationDomain, number> {
  if (!delta) return rep;
  const next = { ...rep };
  for (const key of Object.keys(delta) as ReputationDomain[]) {
    const val = delta[key] ?? 0;
    next[key] = Math.max(-20, Math.min(100, (next[key] ?? 0) + val));
  }
  return next;
}

function applyThinkingBoosts(
  state: GameState,
  boosts?: Partial<Record<ThinkingDimension, number>>
): GameState['thinking'] {
  if (!boosts) return state.thinking;
  const nextDims = { ...state.thinking.dimensions };
  for (const k of Object.keys(boosts) as ThinkingDimension[]) {
    nextDims[k] = Math.min(100, Math.max(0, (nextDims[k] ?? 20) + (boosts[k] ?? 0)));
  }
  return {
    ...state.thinking,
    dimensions: nextDims,
  };
}

export function advanceTime(
  state: GameState,
  minutes: number
): { state: GameState; dayChanged: boolean } {
  let totalMinutes = state.minuteOfDay + minutes;
  let daysPassed = 0;
  while (totalMinutes >= 1440) {
    totalMinutes -= 1440;
    daysPassed += 1;
  }

  let nextState: GameState = {
    ...state,
    day: state.day + daysPassed,
    minuteOfDay: totalMinutes,
  };

  if (daysPassed > 0) {
    nextState = processDayRollover(nextState, daysPassed);
  }
  return { state: nextState, dayChanged: daysPassed > 0 };
}

function processDayRollover(state: GameState, daysPassed: number): GameState {
  let next = { ...state };
  const dailyFoodCost = next.cityId === 'meridian' ? 18 : 11;
  const totalFood = dailyFoodCost * daysPassed;
  next.money = next.money - totalFood;

  // Check overdue obligations
  const newNotifications: EventNotification[] = [...next.notifications];
  const newJournal: JournalEntry[] = [...next.journal];

  next.obligations = next.obligations.map((obl) => {
    if (next.day > obl.dueDay && !obl.overdue) {
      return { ...obl, overdue: true };
    }
    return obl;
  });

  // Evaluate adaptive difficulty based on world state
  const totalSkills = getTotalSkillLevels(next);
  const avgTrust =
    Object.values(next.characters).reduce((s, c) => s + c.trust, 0) /
    Math.max(1, Object.keys(next.characters).length);
  let adaptive = 1;
  if (totalSkills >= 6 || next.activeCareers.length >= 1) adaptive = 2;
  if (totalSkills >= 10 && next.money >= 900) adaptive = 3;
  if (next.activeCareers.some((c) => c.path === 'business' || c.path === 'entrepreneurship') && next.money >= 1300) {
    adaptive = 4;
  }
  if (next.money < 150 && avgTrust < 15) {
    adaptive = Math.max(1, adaptive - 1);
  }
  next.modifiers = {
    ...next.modifiers,
    adaptiveDifficultyLevel: adaptive,
  };

  // Evaluate Events
  for (const evt of GAME_EVENTS) {
    if (evt.cityId !== 'any' && evt.cityId !== next.cityId) continue;
    if (next.triggeredEventIds.includes(evt.id) && evt.conditionType !== 'day_modulo') continue;

    let shouldTrigger = false;
    if (evt.conditionType === 'day_modulo' && evt.conditionValue) {
      shouldTrigger = next.day % evt.conditionValue === 0 && !next.triggeredEventIds.includes(`${evt.id}_d${next.day}`);
    } else if (evt.conditionType === 'low_money' && evt.conditionValue !== undefined) {
      shouldTrigger = next.money <= evt.conditionValue && next.day >= 3;
    } else if (evt.conditionType === 'high_skill' && evt.conditionValue !== undefined) {
      shouldTrigger = totalSkills >= evt.conditionValue;
    } else if (evt.conditionType === 'meridian_arrival') {
      shouldTrigger = next.cityId === 'meridian';
    } else if (evt.conditionType === 'active_business') {
      shouldTrigger = next.activeCareers.some(
        (c) => c.path === 'business' || c.path === 'entrepreneurship'
      );
    } else if (evt.conditionType === 'multiple_rejections' && evt.conditionValue !== undefined) {
      shouldTrigger = next.modifiers.rejectedApplicationsCount >= evt.conditionValue;
    } else if (evt.conditionType === 'strained_relationship') {
      shouldTrigger = Object.values(next.characters).some((c) => c.strained);
    } else if (evt.conditionType === 'overdue_obligation') {
      shouldTrigger = next.obligations.some((o) => o.overdue);
    } else if (evt.conditionType === 'project_referral') {
      shouldTrigger = next.decisions.filter((d) => d.success).length >= 4 && next.day >= 6;
    } else if (evt.conditionType === 'high_reputation' && evt.conditionValue !== undefined) {
      const maxRep = Math.max(...Object.values(next.reputation));
      shouldTrigger = maxRep >= evt.conditionValue;
    } else if (evt.conditionType === 'adaptive_pressure') {
      shouldTrigger = next.money < 120 && next.modifiers.rejectedApplicationsCount >= 1 && next.day >= 4;
    }

    if (shouldTrigger) {
      const marker = evt.conditionType === 'day_modulo' ? `${evt.id}_d${next.day}` : evt.id;
      next.triggeredEventIds = [...next.triggeredEventIds, marker];
      if (evt.effects.moneyDelta) next.money += evt.effects.moneyDelta;
      if (evt.effects.reputationDelta) {
        next.reputation = applyReputationDelta(next.reputation, evt.effects.reputationDelta);
      }
      if (evt.effects.hiringFreeze !== undefined) {
        next.modifiers = { ...next.modifiers, hiringFreezeActive: evt.effects.hiringFreeze };
      }
      if (evt.effects.marketDemandDelta) {
        next.modifiers = {
          ...next.modifiers,
          marketDemandMultiplier: Math.max(
            0.75,
            Math.min(1.35, Number((next.modifiers.marketDemandMultiplier + evt.effects.marketDemandDelta).toFixed(2)))
          ),
        };
      }
      if (evt.effects.transitCostDelta) {
        next.modifiers = {
          ...next.modifiers,
          transitSurcharge: next.modifiers.transitSurcharge + evt.effects.transitCostDelta,
        };
      }
      if (
        evt.effects.unlockSituationId &&
        !next.activeSituationIds.includes(evt.effects.unlockSituationId)
      ) {
        next.activeSituationIds = [...next.activeSituationIds, evt.effects.unlockSituationId];
      }

      newNotifications.unshift({
        id: `notif_${evt.id}_${next.day}`,
        eventId: evt.id,
        day: next.day,
        title: evt.title,
        category: evt.category,
        description: evt.description,
        impactSummary: evt.impactSummary,
        read: false,
      });

      newJournal.unshift(
        addJournal(
          next,
          evt.category === 'consequence' ? 'Setback' : 'Discovery',
          evt.title,
          `${evt.description} (${evt.impactSummary})`
        )
      );
    }
  }

  // Evaluate natural situation surfacing
  for (const sit of SITUATIONS) {
    if (next.activeSituationIds.includes(sit.id)) continue;
    if (!sit.repeatable && next.modifiers.completedSituations.includes(sit.id)) continue;

    const c = sit.triggerCondition;
    if (c.minDay && next.day < c.minDay) continue;
    if (c.cityId && next.cityId !== c.cityId) continue;
    if (c.maxMoney !== undefined && next.money > c.maxMoney) continue;
    if (c.minMoney !== undefined && next.money < c.minMoney) continue;
    if (c.minTotalSkillLevels && totalSkills < c.minTotalSkillLevels) continue;
    if (c.requiresRejections && next.modifiers.rejectedApplicationsCount < c.requiresRejections) continue;
    if (c.requiresPath && !next.activeCareers.some((ac) => ac.path === c.requiresPath)) continue;

    next.activeSituationIds = [...next.activeSituationIds, sit.id];
  }

  // Check scheduled interviews
  next.activeCareers = next.activeCareers.map((career) => {
    if (career.status === 'interview_scheduled' && career.interviewDay && next.day >= career.interviewDay) {
      const opp = CAREER_OPPORTUNITIES.find((o) => o.id === career.opportunityId);
      const comm = next.skills.communication.level;
      const probSolving = next.skills.problem_solving.level;
      const hasPortfolio = next.assets.includes('portfolio_site');
      const score = comm + probSolving + (hasPortfolio ? 2 : 0) + (next.reputation[opp?.domain ?? 'civic'] >= 6 ? 1 : 0);
      if (score >= 3 || !next.modifiers.hiringFreezeActive) {
        newNotifications.unshift({
          id: `notif_offer_${career.opportunityId}_${next.day}`,
          eventId: 'interview_result',
          day: next.day,
          title: `Role Offer: ${career.title}`,
          category: 'consequence',
          description: `${career.organization} liked how clearly you walked through practical scenarios during your interview.`,
          impactSummary: `Your position is now active in Careers & Opportunities.`,
          read: false,
        });
        newJournal.unshift(
          addJournal(
            next,
            'Success',
            `Accepted at ${career.organization}`,
            `Completed interview for ${career.title} and received an offer.`
          )
        );
        return { ...career, status: 'active' };
      }
    }
    return career;
  });

  // Record Thinking Snapshot once per day
  if (!next.thinking.history.some((h) => h.day === next.day)) {
    next.thinking = {
      ...next.thinking,
      history: [...next.thinking.history, { day: next.day, dimensions: { ...next.thinking.dimensions } }],
    };
  }

  next.notifications = newNotifications.slice(0, 30);
  next.journal = newJournal.slice(0, 80);
  return syncAmbitionsFromWorld(next, { maxNewSparks: 1 }).state;
}

export function sleepAndAdvanceDay(state: GameState): { state: GameState; message: string } {
  const minutesToMorning = state.minuteOfDay >= 540 ? 1440 - state.minuteOfDay + 540 : 540 - state.minuteOfDay;
  const { state: next } = advanceTime(state, minutesToMorning);
  const restoredEnergy = Math.min(next.maxEnergy, Math.max(next.energy, 88));
  const livingCost = next.cityId === 'meridian' ? 18 : 11;
  return {
    state: {
      ...next,
      energy: restoredEnergy,
      lastSavedAt: new Date().toISOString(),
    },
    message: `Rested overnight until 09:00 on Day ${next.day}. Energy restored to ${restoredEnergy}/${next.maxEnergy}. Daily meals: -$${livingCost}.`,
  };
}

export function travelToLocation(
  state: GameState,
  targetLocationId: string
): { state: GameState; ok: boolean; message: string } {
  const loc = LOCATIONS.find((l) => l.id === targetLocationId);
  if (!loc) return { state, ok: false, message: 'Location not found.' };

  if (loc.id === state.locationId) {
    return { state, ok: true, message: `Already at ${loc.name}.` };
  }

  if (loc.cityId !== state.cityId) {
    return {
      state,
      ok: false,
      message: `${loc.name} is in ${CITIES[loc.cityId].name}. Take the inter-city rail train to cross cities.`,
    };
  }

  const hasPass = state.assets.includes('transit_card');
  const rawCost = loc.transitCost + state.modifiers.transitSurcharge;
  const fare = hasPass ? Math.ceil(rawCost * 0.5) : rawCost;

  if (state.money < fare) {
    return { state, ok: false, message: `Need $${fare} for transit fare to ${loc.name}.` };
  }

  const { state: timed } = advanceTime(state, loc.travelMinutesFromHub);
  const moved: GameState = {
    ...timed,
    locationId: loc.id,
    money: timed.money - fare,
    energy: Math.max(0, timed.energy - 3),
  };
  const synced = syncAmbitionsFromWorld(moved, {
    visitedLocationId: loc.id,
    maxNewSparks: 1,
  });
  const sparkNote =
    synced.newlyDiscovered.length > 0
      ? ` Sparked curiosity: "${synced.newlyDiscovered[0].title}".`
      : '';

  return {
    state: synced.state,
    ok: true,
    message: `Arrived at ${loc.name} (${loc.travelMinutesFromHub} min${fare > 0 ? `, -$${fare} transit` : ''}).${sparkNote}`,
  };
}

export function performLocationAction(
  state: GameState,
  actionId: string
): { state: GameState; ok: boolean; message: string; feedbackType: 'success' | 'info' | 'warning' } {
  const loc = LOCATIONS.find((l) => l.id === state.locationId);
  const action = loc?.actions.find((a) => a.id === actionId);
  if (!loc || !action) {
    return { state, ok: false, message: 'Action unavailable here.', feedbackType: 'warning' };
  }

  if (action.moneyCost > state.money) {
    return {
      state,
      ok: false,
      message: `Insufficient cash ($${action.moneyCost} needed, you have $${state.money}).`,
      feedbackType: 'warning',
    };
  }
  if (action.energyCost > 0 && state.energy < action.energyCost) {
    return {
      state,
      ok: false,
      message: `Not enough energy (${action.energyCost} required). Rest or eat first.`,
      feedbackType: 'warning',
    };
  }

  if (action.effectType === 'buy_asset' && action.assetId && state.assets.includes(action.assetId)) {
    return {
      state,
      ok: false,
      message: `You already own ${ASSETS[action.assetId]?.name ?? 'this asset'}.`,
      feedbackType: 'info',
    };
  }

  let next: GameState = {
    ...state,
    money: state.money - action.moneyCost + (action.moneyGain ?? 0),
    energy: Math.max(0, Math.min(state.maxEnergy, state.energy - action.energyCost)),
    reputation: applyReputationDelta(state.reputation, action.reputationGain),
  };

  let message = `${action.label} completed.`;
  let feedbackType: 'success' | 'info' | 'warning' = 'success';

  if (action.effectType === 'travel_meridian') {
    next.cityId = 'meridian';
    next.locationId = 'md_station';
    if (
      !next.modifiers.completedSituations.includes('sit_meridian_first_week') &&
      !next.activeSituationIds.includes('sit_meridian_first_week')
    ) {
      next.activeSituationIds = ['sit_meridian_first_week', ...next.activeSituationIds];
    }
    if (!next.meridianTutorial?.started) {
      next.meridianTutorial = {
        started: true,
        active: true,
        step: 'welcome_city',
        hasTestedMeters: false,
      };
    }
    next.journal = [
      addJournal(
        next,
        'Turning Point',
        'Arrived in Meridian',
        'Crossed the bay into Meridian. Higher costs, dense ecosystems, and bigger opportunities await.'
      ),
      ...next.journal,
    ];
    message = 'Express train arrived at Meridian Central Station! Welcome to Meridian.';
  } else if (action.effectType === 'travel_northgate') {
    next.cityId = 'northgate';
    next.locationId = 'ng_rail';
    message = 'Returned by regional rail to Northgate Rail Terminal.';
  } else if (action.effectType === 'buy_asset' && action.assetId) {
    const asset = ASSETS[action.assetId];
    next.assets = [...next.assets, action.assetId];
    if (action.assetId === 'meridian_lease') {
      next.obligations = [
        ...next.obligations.filter((o) => o.id !== 'obl_rent'),
        {
          id: 'obl_rent_meridian',
          title: 'Harborlight Studio Weekly Rent',
          category: 'Rent',
          amountDue: 245,
          dueDay: next.day + 7,
          recurringDays: 7,
          consequenceIfMissed: 'Adds $45 late fee and damages Meridian housing trust.',
          paidCount: 0,
          overdue: false,
        },
      ];
    }
    next.journal = [
      addJournal(next, 'Discovery', `Acquired ${asset.name}`, asset.description),
      ...next.journal,
    ];
    message = `Acquired ${asset.name}. ${asset.benefits[0] ?? ''}`;
  } else if (action.skillId) {
    const res = addSkillXp(next, action.skillId, 38, Math.round(action.timeMinutes / 60));
    next = res.state;
    message = `${action.label} completed (+38 XP in ${SKILLS[action.skillId].name}${
      res.leveledUp ? ` — reached Level ${res.newLevel}!` : ''
    }).`;
  } else if (action.effectType === 'rest' || action.effectType === 'eat') {
    message = `${action.label} restored energy to ${next.energy}/${next.maxEnergy}.`;
    feedbackType = 'info';
  } else if (action.effectType === 'investigate') {
    next.thinking = applyThinkingBoosts(next, { criticalThinking: 3, systemsThinking: 2 });
    message = `${action.label} uncovered useful local context (+Critical & Systems Thinking).`;
  }

  const timed = advanceTime(next, action.timeMinutes);
  const synced = syncAmbitionsFromWorld(
    { ...timed.state, lastSavedAt: new Date().toISOString() },
    {
      visitedLocationId: timed.state.locationId,
      performedActionId: action.id,
      skillId: action.skillId,
      maxNewSparks: 1,
    }
  );
  const discoverySuffix =
    synced.newlyDiscovered.length > 0
      ? ` New spark on Possibility Board: ${synced.newlyDiscovered[0].title}.`
      : synced.newlyRealized.length > 0
      ? ` Outcome realized: ${synced.newlyRealized[0].title}!`
      : '';
  return {
    state: synced.state,
    ok: true,
    message: `${message}${discoverySuffix}`,
    feedbackType,
  };
}

export function boardIntercityTrain(
  state: GameState,
  targetCity: CityId
): { state: GameState; ok: boolean; message: string } {
  if (state.cityId === targetCity) {
    return { state, ok: true, message: `Already in ${CITIES[targetCity].name}.` };
  }
  const stationId = state.cityId === 'northgate' ? 'ng_rail' : 'md_station';
  const boardActionId = state.cityId === 'northgate' ? 'ng_rail_meridian' : 'md_return_ng';

  let current = state;
  if (current.locationId !== stationId) {
    const hop = travelToLocation(current, stationId);
    if (!hop.ok) return hop;
    current = hop.state;
  }

  const ride = performLocationAction(current, boardActionId);
  return {
    state: ride.state,
    ok: ride.ok,
    message: ride.message,
  };
}

export function addSkillXp(
  state: GameState,
  skillId: SkillId,
  xpGain: number,
  hoursSpent: number
): { state: GameState; leveledUp: boolean; newLevel: number } {
  const current = state.skills[skillId];
  if (current.level >= 5) {
    return {
      state: {
        ...state,
        skills: {
          ...state.skills,
          [skillId]: { ...current, hoursInvested: current.hoursInvested + hoursSpent },
        },
      },
      leveledUp: false,
      newLevel: 5,
    };
  }

  let totalXp = current.xp + xpGain;
  let level = current.level;
  let leveledUp = false;
  while (totalXp >= 100 && level < 5) {
    totalXp -= 100;
    level += 1;
    leveledUp = true;
  }
  if (level === 5) totalXp = 0;

  let next: GameState = {
    ...state,
    skills: {
      ...state.skills,
      [skillId]: {
        ...current,
        level,
        xp: totalXp,
        hoursInvested: current.hoursInvested + hoursSpent,
      },
    },
  };

  if (leveledUp) {
    next.journal = [
      addJournal(
        next,
        'Success',
        `Skill Milestone: ${SKILLS[skillId].name} Lv.${level}`,
        `Reached Level ${level} in ${SKILLS[skillId].name}, unlocking stronger real-world applications.`
      ),
      ...next.journal,
    ];
  }

  return { state: next, leveledUp, newLevel: level };
}

export function studySkill(
  state: GameState,
  skillId: SkillId,
  mode: LearningMode
): { state: GameState; ok: boolean; message: string } {
  const skill = SKILLS[skillId];
  const current = state.skills[skillId];

  if (current.level >= 5) {
    return { state, ok: false, message: `${skill.name} is already mastered at Level 5.` };
  }

  const missingPrereq = skill.prerequisites.find((p) => state.skills[p].level < 1);
  if (missingPrereq && current.level === 0) {
    return {
      state,
      ok: false,
      message: `Requires foundational Level 1 in ${SKILLS[missingPrereq].name} first.`,
    };
  }

  let cost = 0;
  let hours = 2;
  let energy = 16;
  let xpGain = 35;

  if (mode === 'course') {
    cost = skill.courseCost;
    hours = 3.5;
    energy = 24;
    xpGain = 65;
  } else if (mode === 'self_study') {
    cost = 0;
    hours = 2.5;
    energy = 16;
    xpGain = state.assets.includes('refurbished_laptop') ? 44 : 34;
  } else if (mode === 'mentorship') {
    const mentor = state.characters[skill.mentorId];
    if (!mentor || mentor.trust < 25) {
      const mentorName = CHARACTERS.find((c) => c.id === skill.mentorId)?.name ?? 'Mentor';
      return {
        state,
        ok: false,
        message: `Build at least 25 Trust with ${mentorName} in Relationships to unlock direct mentorship.`,
      };
    }
    cost = 15;
    hours = 2;
    energy = 15;
    xpGain = 70;
  } else if (mode === 'project') {
    cost = 12;
    hours = 3;
    energy = 22;
    xpGain = 55;
  }

  if (state.money < cost) {
    return { state, ok: false, message: `Need $${cost} for this learning option.` };
  }
  if (state.energy < energy) {
    return { state, ok: false, message: `Need ${energy} energy. Rest or eat first.` };
  }

  let next: GameState = {
    ...state,
    money: state.money - cost,
    energy: state.energy - energy,
  };

  const res = addSkillXp(next, skillId, xpGain, hours);
  next = res.state;
  if (mode === 'project') {
    next.skills[skillId] = {
      ...next.skills[skillId],
      practicalExercisesCompleted: next.skills[skillId].practicalExercisesCompleted + 1,
    };
    next.thinking = applyThinkingBoosts(next, { experimentation: 3, creativeProblemSolving: 2 });
  } else if (mode === 'self_study') {
    next.thinking = applyThinkingBoosts(next, { resourcefulness: 2, criticalThinking: 2 });
  }

  const timed = advanceTime(next, Math.round(hours * 60));
  const synced = syncAmbitionsFromWorld(
    { ...timed.state, lastSavedAt: new Date().toISOString() },
    { skillId, maxNewSparks: 1 }
  );
  const extra =
    synced.newlyRealized.length > 0
      ? ` Milestone realized: ${synced.newlyRealized[0].title}!`
      : synced.newlyDiscovered.length > 0
      ? ` Sparked: ${synced.newlyDiscovered[0].title}.`
      : '';
  return {
    state: synced.state,
    ok: true,
    message: `Practiced ${skill.name} (+${xpGain} XP${
      res.leveledUp ? ` · Leveled up to Lv.${res.newLevel}!` : ''
    }).${extra}`,
  };
}

export function interactWithCharacter(
  state: GameState,
  characterId: string,
  kind: 'talk' | 'advice' | 'collaborate' | 'repair'
): { state: GameState; ok: boolean; message: string } {
  const profile = CHARACTERS.find((c) => c.id === characterId);
  const current = state.characters[characterId];
  if (!profile || !current) return { state, ok: false, message: 'Character not found.' };

  let cost = 0;
  let energy = 10;
  let minutes = 45;
  let trustDelta = 6;
  let note = '';

  if (kind === 'talk') {
    cost = 6;
    minutes = 45;
    trustDelta = 7;
    note = `Had an honest conversation with ${profile.name} about ${profile.role.toLowerCase()} realities.`;
  } else if (kind === 'advice') {
    cost = 0;
    energy = 12;
    minutes = 60;
    trustDelta = 5;
    note = `Asked ${profile.name} for grounded perspective on local mistakes to avoid.`;
  } else if (kind === 'collaborate') {
    if (current.trust < 30 || current.strained) {
      return {
        state,
        ok: false,
        message: `${profile.name} needs higher trust (30+) and no unresolved strain before collaborating.`,
      };
    }
    cost = 15;
    energy = 20;
    minutes = 120;
    trustDelta = 10;
    note = `Collaborated on a small trial with ${profile.name}, building concrete mutual reliability.`;
  } else if (kind === 'repair') {
    cost = 12;
    energy = 16;
    minutes = 60;
    trustDelta = 16;
    note = `Addressed past tension candidly with ${profile.name} over coffee.`;
  }

  if (state.money < cost) return { state, ok: false, message: `Need $${cost}.` };
  if (state.energy < energy) return { state, ok: false, message: `Need ${energy} energy.` };

  let next: GameState = {
    ...state,
    money: state.money - cost + (kind === 'collaborate' ? 65 : 0),
    energy: state.energy - energy,
    reputation: applyReputationDelta(state.reputation, { [profile.domain]: kind === 'collaborate' ? 4 : 2 }),
    characters: {
      ...state.characters,
      [characterId]: {
        ...current,
        met: true,
        strained: kind === 'repair' ? false : current.strained,
        trust: Math.min(100, current.trust + trustDelta),
        lastInteractionDay: state.day,
        unlockedCollaboration: current.unlockedCollaboration || kind === 'collaborate',
        memories: [
          {
            day: state.day,
            summary: note,
            sentiment: 'positive' as const,
          },
          ...current.memories,
        ].slice(0, 10),
      },
    },
  };

  if (kind === 'advice' && profile.mentorshipSkill) {
    const res = addSkillXp(next, profile.mentorshipSkill, 20, 1);
    next = res.state;
  }

  const timed = advanceTime(next, minutes);
  const synced = syncAmbitionsFromWorld(
    { ...timed.state, lastSavedAt: new Date().toISOString() },
    { npcDomain: profile.domain, maxNewSparks: 1 }
  );
  const extra =
    synced.newlyDiscovered.length > 0
      ? ` Sparked: ${synced.newlyDiscovered[0].title}.`
      : synced.newlyRealized.length > 0
      ? ` Realized: ${synced.newlyRealized[0].title}!`
      : '';
  return {
    state: synced.state,
    ok: true,
    message:
      (kind === 'collaborate'
        ? `${note} (+$65 shared fee, +${trustDelta} Trust)`
        : `${note} (+${trustDelta} Trust)`) + extra,
  };
}

export function pursueCareerOpportunity(
  state: GameState,
  opportunityId: string
): { state: GameState; ok: boolean; message: string } {
  const opp = CAREER_OPPORTUNITIES.find((o) => o.id === opportunityId);
  if (!opp) return { state, ok: false, message: 'Opportunity not found.' };

  if (state.activeCareers.some((c) => c.opportunityId === opp.id)) {
    return { state, ok: false, message: `Already active or scheduled in ${opp.title}.` };
  }

  // Check skills & assets
  const missingSkills = (Object.keys(opp.requiredSkills) as SkillId[]).filter(
    (id) => state.skills[id].level < (opp.requiredSkills[id] ?? 0)
  );
  const missingAssets = (opp.requiredAssets ?? []).filter((a) => !state.assets.includes(a));
  const missingRep = (Object.keys(opp.requiredReputation ?? {}) as ReputationDomain[]).filter(
    (d) => state.reputation[d] < (opp.requiredReputation?.[d] ?? 0)
  );

  if (missingAssets.length > 0) {
    return {
      state,
      ok: false,
      message: `Missing required asset: ${missingAssets.map((a) => ASSETS[a]?.name ?? a).join(', ')}.`,
    };
  }

  if (opp.startupCost && state.money < opp.startupCost) {
    return {
      state,
      ok: false,
      message: `Needs $${opp.startupCost} startup capital (you have $${state.money}).`,
    };
  }

  if (state.energy < 14) {
    return { state, ok: false, message: 'Need at least 14 energy to prepare and submit.' };
  }

  let next: GameState = {
    ...state,
    energy: state.energy - 14,
    money: state.money - (opp.startupCost ?? 0),
    appliedOpportunityIds: [...state.appliedOpportunityIds, opp.id],
  };

  // Evaluate employment rejection vs interview vs direct venture launch
  if (opp.path === 'employment') {
    const freezePenalty = next.modifiers.hiringFreezeActive && opp.cityId === 'meridian' ? 2 : 0;
    const contactTrust = opp.contactCharacterId ? next.characters[opp.contactCharacterId]?.trust ?? 0 : 0;
    const hasPortfolio = next.assets.includes('portfolio_site');

    if (missingSkills.length > 0 || missingRep.length > 0 || (freezePenalty > 0 && !hasPortfolio && contactTrust < 25)) {
      next.modifiers = {
        ...next.modifiers,
        rejectedApplicationsCount: next.modifiers.rejectedApplicationsCount + 1,
      };
      next.journal = [
        addJournal(
          next,
          'Setback',
          `Application Passed Over: ${opp.title}`,
          `${opp.organization} passed on your standard application.${
            missingSkills.length > 0
              ? ` Gaps noted: ${missingSkills.map((s) => SKILLS[s].name).join(', ')}.`
              : ' Competition or hiring slowdown narrowed the queue—consider alternative entry routes.'
          }`
        ),
        ...next.journal,
      ];
      const timed = advanceTime(next, 60);
      return {
        state: timed.state,
        ok: false,
        message: `${opp.organization} sent a polite rejection.${
          next.modifiers.rejectedApplicationsCount >= 2
            ? ' Repeated rejections surfaced a new reflection in the Decision Centre.'
            : ''
        }`,
      };
    }

    // Interview scheduled for tomorrow!
    const commitment: ActiveCareerCommitment = {
      opportunityId: opp.id,
      title: opp.title,
      path: opp.path,
      organization: opp.organization,
      startedDay: next.day,
      sessionsCompleted: 0,
      status: 'interview_scheduled',
      interviewDay: next.day + 1,
      dailyIncomePotential: opp.payAmount,
      weeklyOverhead: 0,
      healthScore: 85,
      customerSatisfaction: 80,
    };
    next.activeCareers = [...next.activeCareers, commitment];
    next.journal = [
      addJournal(
        next,
        'Discovery',
        `Interview Scheduled: ${opp.title}`,
        `${opp.organization} invited you for an interview starting Day ${next.day + 1}.`
      ),
      ...next.journal,
    ];
    const timed = advanceTime(next, 60);
    return {
      state: timed.state,
      ok: true,
      message: `Interview scheduled with ${opp.organization} for Day ${next.day + 1}!`,
    };
  }

  // Freelancing / Business / Entrepreneurship / Independent launch immediately if skills met
  if (missingSkills.length > 0) {
    return {
      state,
      ok: false,
      message: `Needs stronger preparation in: ${missingSkills
        .map((s) => `${SKILLS[s].name} (Lv.${opp.requiredSkills[s]})`)
        .join(', ')}.`,
    };
  }

  const commitment: ActiveCareerCommitment = {
    opportunityId: opp.id,
    title: opp.title,
    path: opp.path,
    organization: opp.organization,
    startedDay: next.day,
    sessionsCompleted: 0,
    status: 'active',
    dailyIncomePotential: opp.payAmount,
    weeklyOverhead: opp.path === 'business' ? 75 : opp.path === 'entrepreneurship' ? 35 : 0,
    healthScore: 80,
    customerSatisfaction: 78,
  };
  next.activeCareers = [...next.activeCareers, commitment];
  next.journal = [
    addJournal(
      next,
      'Turning Point',
      `Launched ${opp.title}`,
      `Entered ${opp.path} track via ${opp.organization}.`
    ),
    ...next.journal,
  ];
  const timed = advanceTime(next, 90);
  const synced = syncAmbitionsFromWorld(
    { ...timed.state, lastSavedAt: new Date().toISOString() },
    { careerDomain: opp.domain, careerPath: opp.path, maxNewSparks: 1 }
  );
  return {
    state: synced.state,
    ok: true,
    message: `Started ${opp.title}! You can now run work sessions from Work & Ventures.`,
  };
}

export type ShiftTactic = 'steady' | 'sprint' | 'systemize';

export function executeCareerSession(
  state: GameState,
  opportunityId: string,
  tactic: ShiftTactic = 'steady'
): { state: GameState; ok: boolean; message: string; moneyDelta?: number; xpGain?: number } {
  const opp = CAREER_OPPORTUNITIES.find((o) => o.id === opportunityId);
  const active = state.activeCareers.find((c) => c.opportunityId === opportunityId);
  if (!opp || !active || active.status !== 'active') {
    return { state, ok: false, message: 'Active role or venture not ready yet.' };
  }

  const energyNeeded =
    tactic === 'sprint'
      ? opp.energyPerSession + 6
      : tactic === 'systemize'
      ? Math.max(8, opp.energyPerSession - 4)
      : opp.energyPerSession;

  if (state.energy < energyNeeded) {
    return {
      state,
      ok: false,
      message: `Need ${energyNeeded} energy for this session posture. Rest or try a lighter approach.`,
    };
  }

  const demandMult = opp.path === 'employment' ? 1 : state.modifiers.marketDemandMultiplier;
  const skillMatchBonus = (Object.keys(opp.requiredSkills) as SkillId[]).reduce(
    (sum, s) => sum + Math.max(0, state.skills[s].level - (opp.requiredSkills[s] ?? 0)) * 18,
    0
  );
  const tacticPayMult = tactic === 'sprint' ? 1.25 : tactic === 'systemize' ? 0.9 : 1;
  const gross = Math.round((opp.payAmount + skillMatchBonus) * demandMult * tacticPayMult);
  const net = Math.max(25, gross - Math.round(active.weeklyOverhead / 3));

  const satDelta = tactic === 'steady' ? 4 : tactic === 'sprint' ? -2 : 2;
  const repGain = tactic === 'steady' ? 3 : 2;
  const xpGain = tactic === 'systemize' ? 30 : tactic === 'steady' ? 26 : 20;
  const hoursUsed =
    tactic === 'systemize' ? Math.max(1, opp.timeHoursPerSession - 1) : opp.timeHoursPerSession;

  let next: GameState = {
    ...state,
    money: state.money + net,
    energy: state.energy - energyNeeded,
    reputation: applyReputationDelta(state.reputation, { [opp.domain]: repGain }),
    activeCareers: state.activeCareers.map((c) =>
      c.opportunityId === opp.id
        ? {
            ...c,
            sessionsCompleted: c.sessionsCompleted + 1,
            customerSatisfaction: Math.max(
              0,
              Math.min(100, c.customerSatisfaction + satDelta)
            ),
          }
        : c
    ),
  };

  if (tactic === 'systemize') {
    next.thinking = applyThinkingBoosts(next, { systemsThinking: 3 });
  } else if (tactic === 'sprint') {
    next.thinking = applyThinkingBoosts(next, { decisionUnderUncertainty: 2 });
  } else {
    next.thinking = applyThinkingBoosts(next, { criticalThinking: 2 });
  }

  const firstSkill = (Object.keys(opp.requiredSkills) as SkillId[])[0] ?? 'problem_solving';
  next = addSkillXp(next, firstSkill, xpGain, hoursUsed).state;

  const timed = advanceTime(next, hoursUsed * 60);
  const synced = syncAmbitionsFromWorld(
    { ...timed.state, lastSavedAt: new Date().toISOString() },
    { careerDomain: opp.domain, careerPath: opp.path, maxNewSparks: 1 }
  );
  const tacticLabel =
    tactic === 'sprint'
      ? 'Rush Sprint'
      : tactic === 'systemize'
      ? 'Systemize Workflow'
      : 'Thorough Check';
  const realizedNote =
    synced.newlyRealized.length > 0 ? ` Realized outcome: ${synced.newlyRealized[0].title}!` : '';
  return {
    state: synced.state,
    ok: true,
    moneyDelta: net,
    xpGain,
    message: `${opp.title} (${tacticLabel}): +$${net} net, +${xpGain} XP in ${SKILLS[firstSkill].name}.${realizedNote}`,
  };
}

export function stepDownCareer(state: GameState, opportunityId: string): GameState {
  const target = state.activeCareers.find((c) => c.opportunityId === opportunityId);
  if (!target) return state;
  return {
    ...state,
    activeCareers: state.activeCareers.filter((c) => c.opportunityId !== opportunityId),
    journal: [
      addJournal(
        state,
        'Turning Point',
        `Stepped Away from ${target.title}`,
        `Closed your active commitment with ${target.organization} to redirect time and energy.`
      ),
      ...state.journal,
    ],
    lastSavedAt: new Date().toISOString(),
  };
}

export function resolveSuggestedDecision(
  state: GameState,
  situation: SituationDefinition,
  action: SuggestedAction,
  lessonText: string
): { state: GameState; ok: boolean; record?: DecisionRecord; message: string } {
  if (state.energy < action.energyCost) {
    return { state, ok: false, message: `Need ${action.energyCost} energy. Rest or eat first.` };
  }
  if (state.money < action.moneyCost) {
    return { state, ok: false, message: `Need $${action.moneyCost} upfront.` };
  }
  if (action.requiredSkills) {
    const missing = (Object.keys(action.requiredSkills) as SkillId[]).find(
      (s) => state.skills[s].level < (action.requiredSkills?.[s] ?? 0)
    );
    if (missing) {
      return {
        state,
        ok: false,
        message: `Requires ${SKILLS[missing].name} Lv.${action.requiredSkills[missing]}.`,
      };
    }
  }

  const totalSkill = getTotalSkillLevels(state);
  const prob = Math.min(0.95, action.successProbabilityBase + Math.min(0.12, totalSkill * 0.015));
  const roll = ((state.day * 23 + state.decisions.length * 19 + action.label.length) % 100) / 100;
  const success = roll <= prob;

  const moneyDelta = (success ? action.moneyDeltaOnSuccess : action.moneyDeltaOnFail) - action.moneyCost;
  const lessonTrimmed = lessonText.trim();

  const record: DecisionRecord = {
    id: `dec_${Date.now()}`,
    day: state.day,
    situationId: situation.id,
    situationTitle: situation.title,
    mode: 'suggested',
    playerProposal: action.label,
    lessonIdentified: lessonTrimmed,
    feasibilityNote: `Approach tested: ${action.description}`,
    outcomeText: action.outcomeSummary,
    success,
    moneyDelta,
    timeSpentHours: action.timeHours,
    energyDelta: -action.energyCost,
    consequenceTier: action.consequenceTier,
    thinkingTags: Object.keys(action.thinkingBoosts) as ThinkingDimension[],
  };

  let next: GameState = {
    ...state,
    money: state.money + moneyDelta,
    energy: Math.max(0, Math.min(state.maxEnergy, state.energy - action.energyCost)),
    reputation: applyReputationDelta(state.reputation, action.reputationDelta),
    activeSituationIds: state.activeSituationIds.filter((id) => id !== situation.id),
    decisions: [record, ...state.decisions],
    modifiers: {
      ...state.modifiers,
      completedSituations: situation.repeatable
        ? state.modifiers.completedSituations
        : [...state.modifiers.completedSituations, situation.id],
    },
  };

  next.thinking = applyThinkingBoosts(next, {
    ...action.thinkingBoosts,
    reflection: (action.thinkingBoosts.reflection ?? 0) + (lessonTrimmed ? 3 : 0),
  });
  next.thinking = {
    ...next.thinking,
    ideasProposed: next.thinking.ideasProposed + 1,
    ideasAttempted: next.thinking.ideasAttempted + 1,
    actionsCompleted: next.thinking.actionsCompleted + 1,
    outcomesAchieved: next.thinking.outcomesAchieved + (success ? 1 : 0),
    lessonsIdentified: next.thinking.lessonsIdentified + (lessonTrimmed ? 1 : 0),
  };

  // If action was buying transit card inside situation
  if (action.id === 'act_comm_pass' && !next.assets.includes('transit_card')) {
    next.assets = [...next.assets, 'transit_card'];
  }

  next.journal = [
    addJournal(
      next,
      'Decision',
      `${situation.title}: ${action.label}`,
      `${action.outcomeSummary} (${moneyDelta >= 0 ? `+$${moneyDelta}` : `-$${Math.abs(moneyDelta)}`})${
        lessonTrimmed ? ` Lesson noted: "${lessonTrimmed}"` : ''
      }`,
      record.id
    ),
    ...next.journal,
  ];

  const timed = advanceTime(next, Math.round(action.timeHours * 60));
  let finalState: GameState = { ...timed.state, lastSavedAt: new Date().toISOString() };

  if (finalState.meridianTutorial?.started && finalState.meridianTutorial.step !== 'completed') {
    finalState = {
      ...finalState,
      meridianTutorial: {
        ...finalState.meridianTutorial,
        active: true,
        step: 'outcome_shown',
        lastDecisionId: record.id,
        lastOutcomeExplanation: buildMechanicalOutcomeExplanation(finalState, record, undefined, action),
      },
    };
  }

  finalState = syncAmbitionsFromWorld(finalState, {
    decisionCategory: situation.category,
    maxNewSparks: 1,
  }).state;

  return {
    state: finalState,
    ok: true,
    record,
    message: `${action.outcomeSummary} (${moneyDelta >= 0 ? `+$${moneyDelta}` : `-$${Math.abs(moneyDelta)}`})`,
  };
}

export function resolveCustomDecision(
  state: GameState,
  situation: SituationDefinition,
  proposalText: string,
  lessonText: string
): {
  state: GameState;
  evaluation: CustomEvaluationResult;
  record?: DecisionRecord;
} {
  const evalResult = evaluateCustomStrategy(state, situation, proposalText, lessonText);
  if (!evalResult.feasible) {
    // Still track that player proposed an idea so Proposed vs Attempted divergence is honest!
    const updated: GameState = {
      ...state,
      thinking: {
        ...state.thinking,
        ideasProposed: state.thinking.ideasProposed + 1,
      },
    };
    return { state: updated, evaluation: evalResult };
  }

  const lessonTrimmed = lessonText.trim();
  const record: DecisionRecord = {
    id: `dec_${Date.now()}`,
    day: state.day,
    situationId: situation.id,
    situationTitle: situation.title,
    mode: 'custom',
    playerProposal: proposalText.trim(),
    lessonIdentified: lessonTrimmed,
    feasibilityNote: evalResult.feasibilityExplanation,
    outcomeText: evalResult.outcomeNarrative,
    success: evalResult.success,
    moneyDelta: evalResult.moneyDelta,
    timeSpentHours: evalResult.timeCostHours,
    energyDelta: -evalResult.energyCost,
    consequenceTier: evalResult.consequenceTier,
    thinkingTags: Object.keys(evalResult.thinkingBoosts) as ThinkingDimension[],
  };

  let next: GameState = {
    ...state,
    money: state.money + evalResult.moneyDelta,
    energy: Math.max(0, Math.min(state.maxEnergy, state.energy - evalResult.energyCost)),
    reputation: applyReputationDelta(state.reputation, evalResult.reputationDelta),
    activeSituationIds: state.activeSituationIds.filter((id) => id !== situation.id),
    decisions: [record, ...state.decisions],
    modifiers: {
      ...state.modifiers,
      completedSituations: situation.repeatable
        ? state.modifiers.completedSituations
        : [...state.modifiers.completedSituations, situation.id],
    },
  };

  next.thinking = applyThinkingBoosts(next, evalResult.thinkingBoosts);
  next.thinking = {
    ...next.thinking,
    ideasProposed: next.thinking.ideasProposed + 1,
    ideasAttempted: next.thinking.ideasAttempted + 1,
    actionsCompleted: next.thinking.actionsCompleted + 1,
    outcomesAchieved: next.thinking.outcomesAchieved + (evalResult.success ? 1 : 0),
    lessonsIdentified: next.thinking.lessonsIdentified + (lessonTrimmed ? 1 : 0),
  };

  next.journal = [
    addJournal(
      next,
      'Decision',
      `Custom Strategy · ${situation.title}`,
      `Proposed: "${proposalText.trim()}". ${evalResult.outcomeNarrative}`,
      record.id
    ),
    ...next.journal,
  ];

  const timed = advanceTime(next, Math.round(evalResult.timeCostHours * 60));
  let finalState: GameState = { ...timed.state, lastSavedAt: new Date().toISOString() };

  if (finalState.meridianTutorial?.started && finalState.meridianTutorial.step !== 'completed') {
    finalState = {
      ...finalState,
      meridianTutorial: {
        ...finalState.meridianTutorial,
        active: true,
        step: 'outcome_shown',
        lastDecisionId: record.id,
        lastOutcomeExplanation: buildMechanicalOutcomeExplanation(finalState, record, evalResult),
      },
    };
  }

  finalState = syncAmbitionsFromWorld(finalState, {
    decisionCategory: situation.category,
    maxNewSparks: 1,
  }).state;

  return {
    state: finalState,
    evaluation: evalResult,
    record,
  };
}

export function performTutorialMeterAction(
  state: GameState,
  kind: 'espresso' | 'rest_bench' | 'transit_board'
): { state: GameState; ok: boolean; summary: string } {
  const specs = {
    espresso: {
      label: 'Station Espresso & City Map',
      moneyDelta: -5,
      minutes: 15,
      energyDelta: 8,
      repCivic: 0,
      note: 'Spent $5 on coffee, used 15 minutes of your day, and regained +8% Energy.',
    },
    rest_bench: {
      label: 'Platform Bench Pause',
      moneyDelta: 0,
      minutes: 25,
      energyDelta: 6,
      repCivic: 0,
      note: 'Spent $0, let 25 minutes pass on the clock, and recovered +6% Energy.',
    },
    transit_board: {
      label: 'Read District Fare Board',
      moneyDelta: -2,
      minutes: 10,
      energyDelta: -2,
      repCivic: 1,
      note: 'Paid $2 for a printed district map, spent 10 minutes and 2% Energy, and gained +1 Civic familiarity.',
    },
  } as const;

  const chosen = specs[kind];
  if (chosen.moneyDelta < 0 && state.money < Math.abs(chosen.moneyDelta)) {
    return {
      state,
      ok: false,
      summary: `Not enough cash ($${Math.abs(chosen.moneyDelta)} needed). Try Platform Bench Pause ($0) instead.`,
    };
  }

  const prevMoney = state.money;
  const prevTime = formatTime(state.minuteOfDay);
  const prevEnergy = state.energy;

  const updatedBase: GameState = {
    ...state,
    money: state.money + chosen.moneyDelta,
    energy: Math.max(0, Math.min(state.maxEnergy, state.energy + chosen.energyDelta)),
    reputation: applyReputationDelta(state.reputation, chosen.repCivic ? { civic: chosen.repCivic } : undefined),
  };

  const timed = advanceTime(updatedBase, chosen.minutes);
  const nextTime = formatTime(timed.state.minuteOfDay);
  const fullSummary = `${chosen.label}: Cash $${prevMoney} -> $${timed.state.money} | Clock ${prevTime} -> ${nextTime} | Energy ${prevEnergy}% -> ${timed.state.energy}%. ${chosen.note}`;

  const finalState: GameState = {
    ...timed.state,
    meridianTutorial: {
      ...(timed.state.meridianTutorial ?? {
        started: true,
        active: true,
        step: 'money_time_energy',
        hasTestedMeters: true,
      }),
      hasTestedMeters: true,
      lastMeterTestSummary: fullSummary,
    },
    lastSavedAt: new Date().toISOString(),
  };

  return { state: finalState, ok: true, summary: fullSummary };
}

export function buildMechanicalOutcomeExplanation(
  state: GameState,
  record: DecisionRecord,
  evalResult?: CustomEvaluationResult,
  suggestedAction?: SuggestedAction
): string[] {
  const points: string[] = [];
  const totalSkills = getTotalSkillLevels(state);

  if (evalResult) {
    points.push(
      `Your written plan matched "${evalResult.detectedApproach}", which checked against your cash ($${state.money} remaining), energy (${state.energy}% remaining), and owned equipment.`
    );
    if (evalResult.assumptionsHighlighted.length > 0) {
      points.push(`Rule check details: ${evalResult.assumptionsHighlighted.join(' ')}`);
    }
  } else if (suggestedAction) {
    const basePct = Math.round(suggestedAction.successProbabilityBase * 100);
    const skillBonusPct = Math.min(12, Math.round(totalSkills * 1.5));
    points.push(
      `This path started with a ${basePct}% baseline completion likelihood plus a +${skillBonusPct}% preparation modifier from your total skill depth (${totalSkills}).`
    );
  }

  const cashText =
    record.moneyDelta > 0
      ? `added +$${record.moneyDelta} net to your cash`
      : record.moneyDelta < 0
      ? `cost $${Math.abs(record.moneyDelta)} net from your cash`
      : 'left your cash unchanged';

  points.push(
    `Resource exchange: committing ${record.timeSpentHours}h moved the city clock forward, spent ${Math.abs(record.energyDelta)}% Energy, and ${cashText}.`
  );

  if (record.success) {
    points.push(
      `Outcome drivers: your available energy, funds, and preparation cleared the threshold for a positive result, recording evidence under ${record.thinkingTags.length || 1} reasoning dimension(s).`
    );
  } else {
    points.push(
      `Outcome drivers: real-world uncertainty and current resource/skill constraints lowered the return this round, though the attempt still logged experience and journal evidence.`
    );
  }

  return points;
}

export function payObligation(
  state: GameState,
  obligationId: string
): { state: GameState; ok: boolean; message: string } {
  const obl = state.obligations.find((o) => o.id === obligationId);
  if (!obl) return { state, ok: false, message: 'Obligation not found.' };
  const totalDue = obl.amountDue + (obl.overdue ? 45 : 0);
  if (state.money < totalDue) {
    return {
      state,
      ok: false,
      message: `Need $${totalDue} to settle ${obl.title}. Earn cash or propose a barter/restructure first.`,
    };
  }

  let updatedObligations = state.obligations.filter((o) => o.id !== obligationId);
  if (obl.recurringDays) {
    updatedObligations = [
      ...updatedObligations,
      {
        ...obl,
        dueDay: Math.max(state.day, obl.dueDay) + obl.recurringDays,
        paidCount: obl.paidCount + 1,
        overdue: false,
      },
    ];
  }

  const next: GameState = {
    ...state,
    money: state.money - totalDue,
    obligations: updatedObligations,
    reputation: applyReputationDelta(state.reputation, { civic: 2 }),
    journal: [
      addJournal(state, 'Success', `Settled ${obl.title}`, `Paid $${totalDue} on Day ${state.day}.`),
      ...state.journal,
    ],
    lastSavedAt: new Date().toISOString(),
  };

  const synced = syncAmbitionsFromWorld(next, { paidObligation: true, maxNewSparks: 1 });

  return {
    state: synced.state,
    ok: true,
    message: `Paid $${totalDue} toward ${obl.title}. Next cycle clear.${
      synced.newlyRealized.length > 0 ? ` Realized outcome: ${synced.newlyRealized[0].title}!` : ''
    }`,
  };
}

// THREE RESTART MECHANISMS (Part 14)
export function applyRestartRecovery(state: GameState): GameState {
  // 1. RECOVERY: Continue from current situation and stabilize it
  const emergencyBoost = state.money < 140 ? 150 : 0;
  const next: GameState = {
    ...state,
    money: state.money + emergencyBoost,
    energy: state.maxEnergy,
    locationId: state.cityId === 'northgate' ? 'ng_residence' : 'md_housing',
    obligations: state.obligations.map((o) => ({
      ...o,
      overdue: false,
      dueDay: state.day + 5,
    })),
    journal: [
      addJournal(
        state,
        'Turning Point',
        'Recovery Stabilization Activated',
        `Paused pressure, negotiated a 5-day grace window on obligations, restored full energy${
          emergencyBoost > 0 ? ', and secured a $150 community bridge grant' : ''
        }.`
      ),
      ...state.journal,
    ],
    lastSavedAt: new Date().toISOString(),
  };
  return next;
}

export function applyCareerReset(state: GameState): GameState {
  // 2. CAREER RESET: Keep skills & selected equipment, close active career commitments & pivot cleanly
  const severance = state.activeCareers.length > 0 ? 120 : 0;
  return {
    ...state,
    money: state.money + severance,
    energy: 95,
    activeCareers: [],
    appliedOpportunityIds: [],
    modifiers: {
      ...state.modifiers,
      rejectedApplicationsCount: 0,
      pastRestartCount: state.modifiers.pastRestartCount + 1,
    },
    journal: [
      addJournal(
        state,
        'Turning Point',
        'Career Reset Completed',
        `Closed previous active roles cleanly while preserving all earned skills, relationships, and tools. Ready to pursue a fresh professional direction.`
      ),
      ...state.journal,
    ],
    lastSavedAt: new Date().toISOString(),
  };
}

export function buildThinkingFeedback(state: GameState): {
  headline: string;
  observations: string[];
  evidenceExamples: DecisionRecord[];
} {
  const d = state.thinking.dimensions;
  const sorted = (Object.entries(d) as [ThinkingDimension, number][]).sort((a, b) => b[1] - a[1]);
  const top = sorted[0][0];
  const second = sorted[1][0];
  const labelMap: Record<ThinkingDimension, string> = {
    creativeProblemSolving: 'Creative Problem-Solving',
    systemsThinking: 'Systems Thinking',
    resourcefulness: 'Resourcefulness',
    adaptability: 'Adaptability',
    criticalThinking: 'Critical Thinking',
    riskEvaluation: 'Risk Evaluation',
    experimentation: 'Experimentation',
    decisionUnderUncertainty: 'Decision-Making Under Uncertainty',
    reflection: 'Reflection',
    problemReframing: 'Problem Reframing',
  };

  const observations: string[] = [];
  const customDecisions = state.decisions.filter((dec) => dec.mode === 'custom');

  if (state.decisions.length === 0) {
    observations.push(
      'Your thinking profile begins as an open slate. As you tackle situations and write custom strategies in the Decision Centre, real decision evidence will populate here.'
    );
  } else {
    observations.push(
      `Across ${state.decisions.length} recorded decision(s), your clearest recurring strengths are ${labelMap[top]} and ${labelMap[second]}.`
    );

    if (customDecisions.length > 0) {
      observations.push(
        `You authored ${customDecisions.length} original strategy proposal(s) outside the suggested prompts, demonstrating willingness to reshape conditions rather than only pick from menus.`
      );
    }

    if (state.thinking.ideasProposed > state.thinking.ideasAttempted) {
      observations.push(
        `You revised ${state.thinking.ideasProposed - state.thinking.ideasAttempted} proposal(s) after hitting resource constraints—treating feasibility friction as design feedback rather than a stop sign.`
      );
    }

    if (state.thinking.lessonsIdentified >= 2) {
      observations.push(
        `You documented ${state.thinking.lessonsIdentified} personal lessons alongside your decisions, strengthening reflective pattern recognition over time.`
      );
    }
  }

  return {
    headline:
      state.decisions.length === 0
        ? 'Emerging Explorer'
        : `${labelMap[top]} & ${labelMap[second]} Focus`,
    observations,
    evidenceExamples: state.decisions.slice(0, 6),
  };
}

// ============================================================================
// EXPLORATION-DRIVEN GOALS & POSSIBILITY BOARD ENGINE
// ============================================================================

export interface AmbitionSyncSignal {
  visitedLocationId?: string;
  performedActionId?: string;
  skillId?: SkillId;
  npcDomain?: ReputationDomain;
  careerDomain?: ReputationDomain;
  careerPath?: string;
  decisionCategory?: SituationDefinition['category'];
  paidObligation?: boolean;
  maxNewSparks?: number;
}

function addThreadPoints(
  points: Record<CuriosityThreadId, number>,
  thread: CuriosityThreadId,
  amount: number
): Record<CuriosityThreadId, number> {
  return {
    ...points,
    [thread]: Math.max(0, (points[thread] ?? 0) + amount),
  };
}

export function syncAmbitionsFromWorld(
  state: GameState,
  signal: AmbitionSyncSignal = {}
): {
  state: GameState;
  newlyDiscovered: PossibilityItem[];
  newlyRealized: PossibilityItem[];
} {
  const base = state.ambitionState ?? createDefaultAmbitionState(state.locationId);
  const visitedSet = new Set(base.visitedLocationIds);
  const actionSet = new Set(base.performedActionIds);
  let points = { ...base.curiosityPoints };

  if (signal.visitedLocationId && !visitedSet.has(signal.visitedLocationId)) {
    visitedSet.add(signal.visitedLocationId);
    // Natural curiosity bumps from walking different spaces
    if (signal.visitedLocationId === 'ng_cafe' || signal.visitedLocationId === 'ng_workshop') {
      points = addThreadPoints(points, 'civic_community', 1);
    } else if (signal.visitedLocationId === 'ng_library') {
      points = addThreadPoints(points, 'craft_research', 1);
    } else if (signal.visitedLocationId === 'md_foundry' || signal.visitedLocationId === 'md_glassline') {
      points = addThreadPoints(points, 'tech_systems', 1);
    } else if (signal.visitedLocationId === 'md_market') {
      points = addThreadPoints(points, 'markets_ventures', 1);
    } else if (signal.visitedLocationId === 'md_industrial' || signal.visitedLocationId === 'ng_training') {
      points = addThreadPoints(points, 'resilience_autonomy', 1);
    }
  }

  if (signal.performedActionId) {
    actionSet.add(signal.performedActionId);
    if (signal.performedActionId.includes('research') || signal.performedActionId.includes('prototype')) {
      points = addThreadPoints(points, 'craft_research', 2);
    } else if (signal.performedActionId.includes('market') || signal.performedActionId.includes('cafe_shift')) {
      points = addThreadPoints(points, 'markets_ventures', 2);
    } else if (signal.performedActionId.includes('sprint') || signal.performedActionId.includes('laptop')) {
      points = addThreadPoints(points, 'tech_systems', 2);
    } else if (signal.performedActionId.includes('repair') || signal.performedActionId.includes('board')) {
      points = addThreadPoints(points, 'civic_community', 2);
    } else if (signal.performedActionId.includes('budget') || signal.performedActionId.includes('audit') || signal.performedActionId.includes('ind_')) {
      points = addThreadPoints(points, 'resilience_autonomy', 2);
    }
  }

  if (signal.skillId) {
    if (signal.skillId === 'tech_programming' || signal.skillId === 'problem_solving') {
      points = addThreadPoints(points, 'tech_systems', 2);
    } else if (signal.skillId === 'research' || signal.skillId === 'design' || signal.skillId === 'communication') {
      points = addThreadPoints(points, 'craft_research', 2);
    } else if (signal.skillId === 'marketing' || signal.skillId === 'business_operations') {
      points = addThreadPoints(points, 'markets_ventures', 2);
    } else if (signal.skillId === 'finance_economics' || signal.skillId === 'logistics' || signal.skillId === 'project_management') {
      points = addThreadPoints(points, 'resilience_autonomy', 2);
    } else if (signal.skillId === 'negotiation' || signal.skillId === 'leadership') {
      points = addThreadPoints(points, 'civic_community', 2);
    }
  }

  const domain = signal.npcDomain ?? signal.careerDomain;
  if (domain === 'civic') points = addThreadPoints(points, 'civic_community', 1);
  if (domain === 'tech' || domain === 'corporate') points = addThreadPoints(points, 'tech_systems', 1);
  if (domain === 'commerce') points = addThreadPoints(points, 'markets_ventures', 1);
  if (domain === 'creative') points = addThreadPoints(points, 'craft_research', 1);

  if (signal.decisionCategory === 'Financial') points = addThreadPoints(points, 'resilience_autonomy', 2);
  if (signal.decisionCategory === 'Relationship' || signal.decisionCategory === 'Civic') {
    points = addThreadPoints(points, 'civic_community', 2);
  }
  if (signal.decisionCategory === 'Business') points = addThreadPoints(points, 'markets_ventures', 2);
  if (signal.decisionCategory === 'Career') points = addThreadPoints(points, 'tech_systems', 1);
  if (signal.paidObligation) points = addThreadPoints(points, 'resilience_autonomy', 1);

  let nextState: GameState = {
    ...state,
    ambitionState: {
      ...base,
      curiosityPoints: points,
      visitedLocationIds: Array.from(visitedSet),
      performedActionIds: Array.from(actionSet),
    },
  };

  const newlyDiscovered: PossibilityItem[] = [];
  const newlyRealized: PossibilityItem[] = [];
  const existingTemplates = new Set(base.items.map((i) => i.templateId).filter(Boolean) as string[]);
  const dismissedTemplates = new Set(base.dismissedTemplateIds ?? []);
  const cap = signal.maxNewSparks ?? 1;

  // Surface new natural curiosity sparks when player exploration triggers them
  let addedCount = 0;
  for (const tmpl of WORLD_POSSIBILITIES) {
    if (addedCount >= cap) break;
    if (existingTemplates.has(tmpl.id) || dismissedTemplates.has(tmpl.id)) continue;
    if (tmpl.discoveryCheck(nextState)) {
      const spark: PossibilityItem = {
        id: `pos_${tmpl.id}`,
        templateId: tmpl.id,
        title: tmpl.title,
        summary: tmpl.summary,
        thread: tmpl.thread,
        stage: 'curiosity',
        originType: tmpl.originType,
        originLabel: tmpl.originLabel,
        discoveredDay: nextState.day,
        isCustom: false,
        outcomeCategory: tmpl.outcomeCategory,
        suggestedNextHint: tmpl.suggestedNextHint,
      };
      newlyDiscovered.push(spark);
      existingTemplates.add(tmpl.id);
      addedCount += 1;
    }
  }

  let updatedItems = [...base.items, ...newlyDiscovered];
  const updatedJournal = [...nextState.journal];
  const updatedOutcomes = [...base.realizedOutcomes];

  for (const spark of newlyDiscovered) {
    updatedJournal.unshift(
      addJournal(
        nextState,
        'Discovery',
        `Possibility Noticed: ${spark.title}`,
        `${spark.originLabel}. Added as a gentle curiosity on your Possibility Board—explore, adapt, or set it aside anytime.`
      )
    );
  }

  // Check if any pursued direction/ambition/interest organically fulfilled all meaningful milestones!
  updatedItems = updatedItems.map((item) => {
    if (item.stage === 'realized' || item.stage === 'paused' || item.stage === 'curiosity') {
      return item;
    }
    const evalState: GameState = {
      ...nextState,
      ambitionState: {
        ...nextState.ambitionState!,
        items: updatedItems,
      },
    };
    const progress = evaluatePossibilityProgress(evalState, item);
    if (progress.isComplete) {
      const realizedItem: PossibilityItem = {
        ...item,
        stage: 'realized',
        realizedDay: nextState.day,
      };
      newlyRealized.push(realizedItem);
      if (!updatedOutcomes.some((o) => o.possibilityId === item.id)) {
        updatedOutcomes.unshift({
          id: `out_${item.id}_${nextState.day}`,
          possibilityId: item.id,
          title: item.title,
          outcomeCategory: item.outcomeCategory,
          day: nextState.day,
          summary: `${item.outcomeCategory} achieved through real choices across ${nextState.day} days without a forced script.`,
        });
      }
      updatedJournal.unshift(
        addJournal(
          nextState,
          'Success',
          `Ambition Realized: ${item.title}`,
          `Reached a meaningful milestone (${item.outcomeCategory}) on Day ${nextState.day}. Your world stays open for new directions.`
        )
      );
      return realizedItem;
    }
    return item;
  });

  nextState = {
    ...nextState,
    journal: updatedJournal.slice(0, 80),
    ambitionState: {
      ...nextState.ambitionState!,
      items: updatedItems,
      realizedOutcomes: updatedOutcomes,
    },
  };

  return { state: nextState, newlyDiscovered, newlyRealized };
}

export function recordCustomDialogueCuriosity(state: GameState, characterDomain: ReputationDomain): GameState {
  return syncAmbitionsFromWorld(state, { npcDomain: characterDomain, maxNewSparks: 1 }).state;
}

export function adoptPossibilityTemplate(
  state: GameState,
  templateId: string,
  stage: AmbitionStage = 'interest'
): GameState {
  const base = state.ambitionState ?? createDefaultAmbitionState(state.locationId);
  const tmpl = WORLD_POSSIBILITIES.find((t) => t.id === templateId);
  if (!tmpl) return state;

  const existing = base.items.find((i) => i.templateId === templateId);
  if (existing) {
    return updatePossibilityStage(state, existing.id, stage);
  }

  const created: PossibilityItem = {
    id: `pos_${tmpl.id}`,
    templateId: tmpl.id,
    title: tmpl.title,
    summary: tmpl.summary,
    thread: tmpl.thread,
    stage,
    originType: tmpl.originType,
    originLabel: tmpl.originLabel,
    discoveredDay: state.day,
    isCustom: false,
    outcomeCategory: tmpl.outcomeCategory,
    suggestedNextHint: tmpl.suggestedNextHint,
  };

  const next: GameState = {
    ...state,
    ambitionState: {
      ...base,
      dismissedTemplateIds: base.dismissedTemplateIds.filter((id) => id !== templateId),
      items: [created, ...base.items],
    },
    journal: [
      addJournal(
        state,
        'Discovery',
        `Adopted Direction: ${tmpl.title}`,
        `Added "${tmpl.title}" to your Possibility Board as ${stage}.`
      ),
      ...state.journal,
    ],
    lastSavedAt: new Date().toISOString(),
  };
  return syncAmbitionsFromWorld(next, { maxNewSparks: 0 }).state;
}

export function dismissPossibilityTemplate(state: GameState, templateId: string): GameState {
  const base = state.ambitionState ?? createDefaultAmbitionState(state.locationId);
  return {
    ...state,
    ambitionState: {
      ...base,
      dismissedTemplateIds: Array.from(new Set([...base.dismissedTemplateIds, templateId])),
    },
    lastSavedAt: new Date().toISOString(),
  };
}

export function updatePossibilityStage(
  state: GameState,
  itemId: string,
  nextStage: AmbitionStage
): GameState {
  const base = state.ambitionState ?? createDefaultAmbitionState(state.locationId);
  const target = base.items.find((i) => i.id === itemId);
  if (!target) return state;

  const updatedOutcomes = [...base.realizedOutcomes];
  let realizedDay = target.realizedDay;
  const journalUpdates = [...state.journal];

  if (nextStage === 'realized' && target.stage !== 'realized') {
    realizedDay = state.day;
    if (!updatedOutcomes.some((o) => o.possibilityId === target.id)) {
      updatedOutcomes.unshift({
        id: `out_${target.id}_${state.day}`,
        possibilityId: target.id,
        title: target.title,
        outcomeCategory: target.outcomeCategory,
        day: state.day,
        summary: `${target.outcomeCategory} marked complete on Day ${state.day}.`,
      });
    }
    journalUpdates.unshift(
      addJournal(
        state,
        'Success',
        `Personal Milestone Realized: ${target.title}`,
        `Celebrated completion of "${target.title}" (${target.outcomeCategory}) on Day ${state.day}.`
      )
    );
  }

  const next: GameState = {
    ...state,
    journal: journalUpdates.slice(0, 80),
    ambitionState: {
      ...base,
      realizedOutcomes: updatedOutcomes,
      items: base.items.map((item) =>
        item.id === itemId ? { ...item, stage: nextStage, realizedDay } : item
      ),
    },
    lastSavedAt: new Date().toISOString(),
  };
  return syncAmbitionsFromWorld(next, { maxNewSparks: 0 }).state;
}

export function removeOrAbandonPossibility(state: GameState, itemId: string): GameState {
  const base = state.ambitionState ?? createDefaultAmbitionState(state.locationId);
  const target = base.items.find((i) => i.id === itemId);
  if (!target) return state;
  return {
    ...state,
    ambitionState: {
      ...base,
      items: base.items.filter((i) => i.id !== itemId),
      dismissedTemplateIds: target.templateId
        ? Array.from(new Set([...base.dismissedTemplateIds, target.templateId]))
        : base.dismissedTemplateIds,
    },
    lastSavedAt: new Date().toISOString(),
  };
}

export function addCustomPossibility(
  state: GameState,
  params: {
    title: string;
    summary: string;
    outcomeCategory: OutcomeCategory;
    thread?: CuriosityThreadId;
    milestones: string[];
  }
): GameState {
  const base = state.ambitionState ?? createDefaultAmbitionState(state.locationId);
  const cleanTitle = params.title.trim();
  if (!cleanTitle) return state;

  const newItem: PossibilityItem = {
    id: `pos_custom_${Date.now()}`,
    title: cleanTitle,
    summary:
      params.summary.trim() ||
      'A personal direction authored from your own judgment and evolving experience.',
    thread: params.thread ?? 'civic_community',
    stage: 'ambition',
    originType: 'custom',
    originLabel: `Authored by you on Day ${state.day}`,
    discoveredDay: state.day,
    isCustom: true,
    outcomeCategory: params.outcomeCategory,
    suggestedNextHint: 'Check off your personal milestones below or evolve this goal as you learn.',
    manualMilestones: params.milestones
      .map((m) => m.trim())
      .filter(Boolean)
      .map((label, idx) => ({
        id: `mm_${Date.now()}_${idx}`,
        label,
        done: false,
      })),
  };

  return {
    ...state,
    journal: [
      addJournal(
        state,
        'Turning Point',
        `Personal Goal Added: ${cleanTitle}`,
        `Wrote a personal ambition on the Possibility Board (${params.outcomeCategory}).`
      ),
      ...state.journal,
    ],
    ambitionState: {
      ...base,
      items: [newItem, ...base.items],
    },
    lastSavedAt: new Date().toISOString(),
  };
}

export function toggleCustomMilestone(
  state: GameState,
  itemId: string,
  milestoneId: string
): GameState {
  const base = state.ambitionState ?? createDefaultAmbitionState(state.locationId);
  return {
    ...state,
    ambitionState: {
      ...base,
      items: base.items.map((item) =>
        item.id === itemId && item.manualMilestones
          ? {
              ...item,
              manualMilestones: item.manualMilestones.map((mm) =>
                mm.id === milestoneId ? { ...mm, done: !mm.done } : mm
              ),
            }
          : item
      ),
    },
    lastSavedAt: new Date().toISOString(),
  };
}

export function addCustomMilestoneToItem(
  state: GameState,
  itemId: string,
  label: string
): GameState {
  const clean = label.trim();
  if (!clean) return state;
  const base = state.ambitionState ?? createDefaultAmbitionState(state.locationId);
  return {
    ...state,
    ambitionState: {
      ...base,
      items: base.items.map((item) =>
        item.id === itemId
          ? {
              ...item,
              manualMilestones: [
                ...(item.manualMilestones ?? []),
                { id: `mm_${Date.now()}`, label: clean, done: false },
              ],
            }
          : item
      ),
    },
    lastSavedAt: new Date().toISOString(),
  };
}

export function combinePossibilities(
  state: GameState,
  idA: string,
  idB: string,
  newTitle: string,
  newSummary: string,
  outcomeCategory: OutcomeCategory
): GameState {
  const base = state.ambitionState ?? createDefaultAmbitionState(state.locationId);
  const itemA = base.items.find((i) => i.id === idA);
  const itemB = base.items.find((i) => i.id === idB);
  if (!itemA || !itemB || idA === idB) return state;

  const cleanTitle = newTitle.trim() || `${itemA.title} × ${itemB.title}`;
  const combined: PossibilityItem = {
    id: `pos_synth_${Date.now()}`,
    title: cleanTitle,
    summary:
      newSummary.trim() ||
      `Combines insights from ${itemA.title} and ${itemB.title} into a blended personal ambition.`,
    thread: itemA.thread,
    stage: 'ambition',
    originType: 'synthesis',
    originLabel: `Combined from ${itemA.title} + ${itemB.title}`,
    discoveredDay: state.day,
    isCustom: false,
    combinedFromIds: [itemA.id, itemB.id],
    combinedFromTitles: [itemA.title, itemB.title],
    outcomeCategory,
    suggestedNextHint:
      'Advances dynamically as you hit core milestones across both original directions.',
    manualMilestones: [
      {
        id: `mm_synth_${Date.now()}`,
        label: `Test a real decision or project uniting ${itemA.title} & ${itemB.title}`,
        done: false,
      },
    ],
  };

  const next: GameState = {
    ...state,
    journal: [
      addJournal(
        state,
        'Turning Point',
        `Combined Paths: ${cleanTitle}`,
        `Merged "${itemA.title}" and "${itemB.title}" into one original ambition on the Possibility Board.`
      ),
      ...state.journal,
    ],
    ambitionState: {
      ...base,
      items: [combined, ...base.items],
    },
    lastSavedAt: new Date().toISOString(),
  };
  return syncAmbitionsFromWorld(next, { maxNewSparks: 0 }).state;
}

export function updatePossibilityReflection(
  state: GameState,
  itemId: string,
  note: string
): GameState {
  const base = state.ambitionState ?? createDefaultAmbitionState(state.locationId);
  return {
    ...state,
    ambitionState: {
      ...base,
      items: base.items.map((item) =>
        item.id === itemId ? { ...item, reflectionNote: note } : item
      ),
    },
    lastSavedAt: new Date().toISOString(),
  };
}
