import {
  ConsequenceTier,
  GameState,
  ReputationDomain,
  SituationDefinition,
  SkillId,
  ThinkingDimension,
} from '../types/game';
import { SKILLS } from '../data/skills';
import { ASSETS, LOCATIONS } from '../data/world';

export interface CustomEvaluationResult {
  feasible: boolean;
  detectedApproach: string;
  missingRequirements: string[];
  timeCostHours: number;
  energyCost: number;
  moneyCost: number;
  success: boolean;
  moneyDelta: number;
  reputationDelta: Partial<Record<ReputationDomain, number>>;
  thinkingBoosts: Partial<Record<ThinkingDimension, number>>;
  consequenceTier: ConsequenceTier;
  feasibilityExplanation: string;
  assumptionsHighlighted: string[];
  unintendedConsequences: string[];
  outcomeNarrative: string;
}

interface PatternRule {
  id: string;
  label: string;
  keywords: RegExp;
  baseHours: number;
  baseEnergy: number;
  baseMoneyCost: number;
  relevantSkills: SkillId[];
  thinkingBoosts: Partial<Record<ThinkingDimension, number>>;
  reputationTarget: ReputationDomain;
  baseReward: number;
  riskProfile: string;
}

const STRATEGY_PATTERNS: PatternRule[] = [
  {
    id: 'investigate_diagnose',
    label: 'Primary Research & Problem Diagnosis',
    keywords: /\b(research|investigate|interview|ask|survey|observe|audit|data|archive|diagnose|study|understand|listen)\b/i,
    baseHours: 2.5,
    baseEnergy: 15,
    baseMoneyCost: 5,
    relevantSkills: ['research', 'problem_solving', 'communication'],
    thinkingBoosts: { criticalThinking: 6, systemsThinking: 5, reflection: 3 },
    reputationTarget: 'civic',
    baseReward: 65,
    riskProfile: 'Low downside; surfaces hidden root causes before committing capital.',
  },
  {
    id: 'prototype_test_cheaply',
    label: 'Cheap Experiment & Rapid Prototype',
    keywords: /\b(prototype|pilot|test|trial|demo|sample|mockup|experiment|mvp|small batch|showcase|portfolio)\b/i,
    baseHours: 3.5,
    baseEnergy: 22,
    baseMoneyCost: 25,
    relevantSkills: ['design', 'tech_programming', 'problem_solving'],
    thinkingBoosts: { experimentation: 7, creativeProblemSolving: 6, riskEvaluation: 3 },
    reputationTarget: 'creative',
    baseReward: 135,
    riskProfile: 'Bounded cost; tests real buyer or employer reaction with tangible proof.',
  },
  {
    id: 'negotiate_reframe',
    label: 'Structural Negotiation & Reframing',
    keywords: /\b(negotiate|barter|trade|propose|counter|split|share|retainer|terms|contract|partner|collaborate|bundle|reframe)\b/i,
    baseHours: 2.5,
    baseEnergy: 18,
    baseMoneyCost: 0,
    relevantSkills: ['negotiation', 'communication', 'finance_economics'],
    thinkingBoosts: { problemReframing: 7, resourcefulness: 6, decisionUnderUncertainty: 4 },
    reputationTarget: 'corporate',
    baseReward: 150,
    riskProfile: 'Depends on credibility and mutual value; can unlock structural relief.',
  },
  {
    id: 'cut_costs_systemize',
    label: 'Systems Restructuring & Cost Control',
    keywords: /\b(cut|reduce|budget|automate|template|batch|schedule|cook|walk|restructure|streamline|simplify|overhead)\b/i,
    baseHours: 2,
    baseEnergy: 14,
    baseMoneyCost: 0,
    relevantSkills: ['finance_economics', 'business_operations', 'logistics'],
    thinkingBoosts: { systemsThinking: 7, resourcefulness: 5, riskEvaluation: 4 },
    reputationTarget: 'commerce',
    baseReward: 90,
    riskProfile: 'High reliability; lowers burn rate immediately without external permission.',
  },
  {
    id: 'network_outreach',
    label: 'Targeted Relationship & Referral Outreach',
    keywords: /\b(meet|coffee|mentor|contact|introduce|refer|reach out|talk to|visit|network|elena|marco|clara|priya|rosa|samir|nadia|julian|meiling|arthur|devon|tomasz)\b/i,
    baseHours: 2,
    baseEnergy: 15,
    baseMoneyCost: 10,
    relevantSkills: ['communication', 'marketing', 'leadership'],
    thinkingBoosts: { adaptability: 5, resourcefulness: 5, reflection: 3 },
    reputationTarget: 'commerce',
    baseReward: 110,
    riskProfile: 'Strengthens human trust; payoffs compound across future introductions.',
  },
  {
    id: 'direct_execution',
    label: 'Direct Effort & Immediate Execution',
    keywords: /\b(apply|work|shift|sell|deliver|build|hire|launch|finish|push|earn)\b/i,
    baseHours: 3.5,
    baseEnergy: 26,
    baseMoneyCost: 15,
    relevantSkills: ['project_management', 'business_operations'],
    thinkingBoosts: { decisionUnderUncertainty: 4, adaptability: 3 },
    reputationTarget: 'commerce',
    baseReward: 120,
    riskProfile: 'Direct action; effective when constraints are already well understood.',
  },
];

export function evaluateCustomStrategy(
  state: GameState,
  situation: SituationDefinition,
  proposalText: string,
  lessonText: string
): CustomEvaluationResult {
  const trimmed = proposalText.trim();
  const missingRequirements: string[] = [];

  if (trimmed.length < 18) {
    return {
      feasible: false,
      detectedApproach: 'Incomplete Proposal',
      missingRequirements: ['Describe concrete actions, who is involved, or what resources you plan to use (at least a full sentence).'],
      timeCostHours: 0,
      energyCost: 0,
      moneyCost: 0,
      success: false,
      moneyDelta: 0,
      reputationDelta: {},
      thinkingBoosts: {},
      consequenceTier: 'reversible',
      feasibilityExplanation:
        'Your plan is currently too brief to evaluate against time, money, and city constraints. Add specific steps so the simulation can test it.',
      assumptionsHighlighted: [],
      unintendedConsequences: [],
      outcomeNarrative: '',
    };
  }

  // Detect matching strategy patterns
  const matched = STRATEGY_PATTERNS.filter((p) => p.keywords.test(trimmed));
  const primary = matched[0] ?? {
    id: 'custom_hybrid',
    label: 'Self-Directed Custom Plan',
    keywords: /.*/,
    baseHours: 3,
    baseEnergy: 20,
    baseMoneyCost: 15,
    relevantSkills: ['problem_solving', 'communication'] as SkillId[],
    thinkingBoosts: { creativeProblemSolving: 5, experimentation: 4, decisionUnderUncertainty: 4 },
    reputationTarget: 'civic' as ReputationDomain,
    baseReward: 95,
    riskProfile: 'Novel path evaluated by local resource sufficiency and specificity.',
  };

  // Detect mentions of expensive capital or unavailable things
  const mentionsLoanOrCapital = /\b(invest \$?\d{3,}|buy a store|hire staff|rent an office|buy equipment|laptop|tablet|permit|charter)\b/i.test(
    trimmed
  );
  const mentionsMeridian = /\bmeridian\b/i.test(trimmed);
  const mentionsSoftware = /\b(software|code|app|website|automate|dashboard|script)\b/i.test(trimmed);

  let estimatedMoneyCost = primary.baseMoneyCost;
  if (matched.length > 1) {
    estimatedMoneyCost += 10;
  }

  // Check hard feasibility constraints transparently
  if (mentionsMeridian && state.cityId === 'northgate' && state.money < 45) {
    missingRequirements.push('Meridian rail ticket ($45) — current cash is insufficient.');
  }
  if (mentionsSoftware && !state.assets.includes('refurbished_laptop') && state.skills.tech_programming.level < 1) {
    missingRequirements.push(
      'Workstation Laptop or baseline Technology skill (visit Civic Makers Workshop or study at Library).'
    );
  }
  if (mentionsLoanOrCapital && state.money < 180) {
    missingRequirements.push(
      'Capital requirement (~$180+) exceeds liquid cash. Consider pitching a smaller pilot or partnering first.'
    );
  }

  if (state.energy < primary.baseEnergy) {
    missingRequirements.push(
      `Energy (${state.energy}/${state.maxEnergy}) is below the ${primary.baseEnergy} energy needed. Rest or eat first.`
    );
  }
  if (state.money < estimatedMoneyCost) {
    missingRequirements.push(
      `Estimated out-of-pocket cost ($${estimatedMoneyCost}) exceeds available cash ($${state.money}).`
    );
  }

  const timeCostHours = Math.min(6, primary.baseHours + (matched.length > 1 ? 0.5 : 0));
  const energyCost = primary.baseEnergy;

  if (missingRequirements.length > 0) {
    return {
      feasible: false,
      detectedApproach: matched.map((m) => m.label).join(' + ') || primary.label,
      missingRequirements,
      timeCostHours,
      energyCost,
      moneyCost: estimatedMoneyCost,
      success: false,
      moneyDelta: 0,
      reputationDelta: {},
      thinkingBoosts: { reflection: 2 },
      consequenceTier: 'reversible',
      feasibilityExplanation:
        'Local rule check found missing prerequisites or resources for this plan as written. You can adjust your plan to work around what is missing, rest/gather resources first, or try a leaner step.',
      assumptionsHighlighted: [
        'Does your plan assume access to equipment, cash, or energy you have not secured yet?',
      ],
      unintendedConsequences: [],
      outcomeNarrative: '',
    };
  }

  // Compute transparent skill, clue, asset & specificity alignment
  let relevantSkillSum = 0;
  for (const sId of primary.relevantSkills) {
    relevantSkillSum += state.skills[sId]?.level ?? 0;
  }
  const lower = trimmed.toLowerCase();
  const hasDetail = trimmed.length >= 65 ? 0.12 : 0.04;
  const mentionsNamedAssetOrLocation =
    LOCATIONS.some((l) => lower.includes(l.name.toLowerCase().split(' ')[0])) ||
    Object.values(ASSETS).some((a) =>
      state.assets.includes(a.id) && lower.includes(a.name.toLowerCase().split(' ')[1] || 'xxxx')
    );

  const situationHintTokens = [...situation.relevantResourcesHint, ...situation.availableInfo]
    .join(' ')
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((w) => w.length >= 5);
  const uniqueHintTokens = Array.from(new Set(situationHintTokens));
  const matchedClueCount = uniqueHintTokens.filter((tok) => lower.includes(tok)).length;

  const matchedAllyName = [
    'elena',
    'rosa',
    'clara',
    'marco',
    'samir',
    'nadia',
    'priya',
    'tomasz',
    'meiling',
    'julian',
    'devon',
    'arthur',
  ].find((n) => lower.includes(n));

  const clueBonus = Math.min(0.1, matchedClueCount * 0.03);
  const specificityBonus = (mentionsNamedAssetOrLocation ? 0.1 : 0) + hasDetail + clueBonus;
  const multiAngleBonus = matched.length >= 2 ? 0.1 : 0;
  const lessonBonus = lessonText.trim().length > 12 ? 0.05 : 0;

  const probability = Math.min(
    0.94,
    Math.max(0.35, 0.52 + relevantSkillSum * 0.06 + specificityBonus + multiAngleBonus + lessonBonus)
  );

  // Deterministic-feeling yet varied roll seeded lightly on text + state day
  const textHash = trimmed.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const pseudoRoll = ((textHash * 31 + state.day * 17 + state.decisions.length * 13) % 100) / 100;
  const success = pseudoRoll <= probability;

  const repBoost = success ? 4 : 1;
  const reputationDelta: Partial<Record<ReputationDomain, number>> = {
    [primary.reputationTarget]: repBoost,
  };

  const thinkingBoosts: Partial<Record<ThinkingDimension, number>> = {
    ...primary.thinkingBoosts,
    creativeProblemSolving:
      (primary.thinkingBoosts.creativeProblemSolving ?? 0) + (matched.length >= 2 ? 3 : 2),
    systemsThinking:
      (primary.thinkingBoosts.systemsThinking ?? 0) + (matchedClueCount >= 2 ? 2 : 0),
    reflection: (primary.thinkingBoosts.reflection ?? 0) + (lessonText.trim().length > 10 ? 4 : 1),
  };

  const moneyDelta = success
    ? Math.round((primary.baseReward + relevantSkillSum * 18) * state.modifiers.marketDemandMultiplier) - estimatedMoneyCost
    : -estimatedMoneyCost;

  const skillNames = primary.relevantSkills.map((id) => SKILLS[id].name).join(', ');
  const assumptionsHighlighted = [
    `Relied on ${skillNames} (combined level ${relevantSkillSum}).`,
    matched.length >= 2
      ? 'Combined multiple strategic levers instead of relying on a single linear move.'
      : 'Focused on a single primary lever; pairing research with execution can widen options.',
    ...(matchedClueCount >= 2
      ? ['Connected specific clues or local constraints from the situation brief.']
      : []),
    ...(matchedAllyName
      ? [`Incorporated direct human outreach (${matchedAllyName[0].toUpperCase()}${matchedAllyName.slice(1)}).`]
      : []),
  ];

  const unintendedConsequences = success
    ? [
        'People involved now remember your initiative—raising future expectations.',
        timeCostHours >= 3.5 ? 'Longer execution block narrowed remaining hours for today.' : 'Left room in the day for follow-up.',
      ]
    : [
        'Time and energy were spent testing the hypothesis, revealing friction earlier rather than later.',
        'You may want to adjust assumptions or speak with a relevant contact before trying again.',
      ];

  const outcomeNarrative = success
    ? `Your ${primary.label.toLowerCase()} approach landed well in "${situation.title}". Concrete specificity and alignment with your skills (${skillNames}) yielded tangible progress (${moneyDelta >= 0 ? `+$${moneyDelta}` : `-$${Math.abs(moneyDelta)}`}).`
    : `Your attempt ran into real-world friction: the counterparty or market wasn't ready for this framing yet, costing $${estimatedMoneyCost} and ${energyCost} energy—but giving you sharper evidence on what to revise.`;

  return {
    feasible: true,
    detectedApproach: matched.map((m) => m.label).join(' + ') || primary.label,
    missingRequirements: [],
    timeCostHours,
    energyCost,
    moneyCost: estimatedMoneyCost,
    success,
    moneyDelta,
    reputationDelta,
    thinkingBoosts,
    consequenceTier: situation.urgency === 'Pressing' ? 'recoverable' : 'reversible',
    feasibilityExplanation: `Transparent local evaluation: Matched ${primary.label}. Probability ~${Math.round(probability * 100)}% based on ${skillNames}, strategy detail, and market conditions. ${primary.riskProfile}`,
    assumptionsHighlighted,
    unintendedConsequences,
    outcomeNarrative,
  };
}
