import {
  CuriosityThreadId,
  GameState,
  OutcomeCategory,
  PossibilityItem,
  PossibilityMilestone,
} from '../types/game';

export interface CuriosityThreadMeta {
  id: CuriosityThreadId;
  label: string;
  shortLabel: string;
  description: string;
  accentHex: string;
  leadHint: string;
}

export const CURIOSITY_THREADS: Record<CuriosityThreadId, CuriosityThreadMeta> = {
  civic_community: {
    id: 'civic_community',
    label: 'Community & Civic Solutions',
    shortLabel: 'Community',
    description: 'Noticing local bottlenecks, helping neighbors, and mediating fair agreements.',
    accentHex: '#51DDF2',
    leadHint: 'Visit Crossroads Cafe, Makers Workshop, or Canal Row neighbors.',
  },
  tech_systems: {
    id: 'tech_systems',
    label: 'Software, Tooling & Systems',
    shortLabel: 'Systems',
    description: 'Fixing brittle workflows, coding practical tools, and diagnosing technical gaps.',
    accentHex: '#D7FF43',
    leadHint: 'Explore Foundry Lofts, Glassline Plaza, or practice Programming & Problem Solving.',
  },
  markets_ventures: {
    id: 'markets_ventures',
    label: 'Markets & Independent Ventures',
    shortLabel: 'Markets',
    description: 'Testing customer appetite, pricing margins cleanly, and running neighborhood commerce.',
    accentHex: '#FF9B42',
    leadHint: 'Walk Grand Covered Market, talk with Mei-Ling or Clara, or run retail shifts.',
  },
  craft_research: {
    id: 'craft_research',
    label: 'Craft, Design & Field Writing',
    shortLabel: 'Craft',
    description: 'Building prototypes, publishing original field studies, and refining visual clarity.',
    accentHex: '#C8B8FF',
    leadHint: 'Study Northgate Library archives, prototype at the Workshop, or talk with Elena & Nadia.',
  },
  resilience_autonomy: {
    id: 'resilience_autonomy',
    label: 'Operations & Financial Autonomy',
    shortLabel: 'Autonomy',
    description: 'Bridging logistics across cities, keeping healthy cash runway, and avoiding brittle debt.',
    accentHex: '#FF665E',
    leadHint: 'Audit personal finances, pay bills cleanly, or explore East River & Rail hubs.',
  },
};

export const CURIOSITY_THREAD_ORDER: CuriosityThreadId[] = [
  'civic_community',
  'tech_systems',
  'markets_ventures',
  'craft_research',
  'resilience_autonomy',
];

export interface PossibilityTemplate {
  id: string;
  title: string;
  summary: string;
  thread: CuriosityThreadId;
  outcomeCategory: OutcomeCategory;
  originType: 'location' | 'npc' | 'challenge' | 'skill' | 'experiment';
  originLabel: string;
  suggestedNextHint: string;
  discoveryCheck: (state: GameState) => boolean;
  whySurfaced: (state: GameState) => string;
  evaluateMilestones: (state: GameState) => PossibilityMilestone[];
}

function getVisited(state: GameState): Set<string> {
  return new Set(state.ambitionState?.visitedLocationIds ?? [state.locationId]);
}

function getActions(state: GameState): Set<string> {
  return new Set(state.ambitionState?.performedActionIds ?? []);
}

function getPoints(state: GameState, thread: CuriosityThreadId): number {
  return state.ambitionState?.curiosityPoints[thread] ?? 0;
}

export const WORLD_POSSIBILITIES: PossibilityTemplate[] = [
  {
    id: 'poss_neighborhood_fixer',
    title: 'Neighborhood Problem-Solver',
    summary:
      'Turn noticeboard leads, workshop repairs, and local shop frustrations into practical community solutions.',
    thread: 'civic_community',
    outcomeCategory: 'Community Problem-Solving',
    originType: 'location',
    originLabel: 'Sparked in Northgate workshops & cafes',
    suggestedNextHint:
      'Inspect the Crossroads Cafe pinboard, help Marco with repairs, or build rapport with Northgate locals.',
    discoveryCheck: (state) => {
      const visited = getVisited(state);
      const actions = getActions(state);
      return (
        visited.has('ng_cafe') ||
        visited.has('ng_workshop') ||
        actions.has('ng_cafe_board') ||
        actions.has('ng_work_repair') ||
        (state.characters.marco_bellini?.met ?? false) ||
        getPoints(state, 'civic_community') >= 2
      );
    },
    whySurfaced: () =>
      'Your time around Northgate workshops, cafes, and neighbors opened eyes to practical local problems.',
    evaluateMilestones: (state) => {
      const actions = getActions(state);
      const trustedNg = ['elena_vance', 'marco_bellini', 'clara_lindqvist', 'rosa_delgado'].filter(
        (id) => (state.characters[id]?.trust ?? 0) >= 24
      ).length;
      const localWorkDone =
        actions.has('ng_work_repair') ||
        actions.has('ng_cafe_shift') ||
        actions.has('ng_cafe_board') ||
        state.activeCareers.some(
          (c) => c.opportunityId === 'ent_ng_micro_service' || c.opportunityId === 'free_ng_local_audit'
        );
      const civicDecisions = state.decisions.filter((d) => d.success).length;

      return [
        {
          id: 'm_ng_rapport',
          label: 'Build solid rapport (24+ Trust) with 2+ Northgate residents',
          completed: trustedNg >= 2,
          detail: `${trustedNg}/2 residents`,
        },
        {
          id: 'm_ng_hands',
          label: 'Pitch in on local repairs, shop counter work, or a neighborhood audit',
          completed: localWorkDone,
        },
        {
          id: 'm_ng_dilemmas',
          label: 'Resolve at least 2 real-world dilemmas constructively',
          completed: civicDecisions >= 2,
          detail: `${Math.min(2, civicDecisions)}/2 resolved`,
        },
        {
          id: 'm_ng_standing',
          label: 'Earn Civic reputation of 14+',
          completed: state.reputation.civic >= 14,
          detail: `${state.reputation.civic}/14 Civic`,
        },
      ];
    },
  },
  {
    id: 'poss_civic_chronicler',
    title: 'Civic Economy Chronicler',
    summary:
      'Investigate how small businesses and neighborhoods adapt, then publish original documented field studies.',
    thread: 'craft_research',
    outcomeCategory: 'Original Creation',
    originType: 'npc',
    originLabel: 'Sparked at Northgate Public Library',
    suggestedNextHint:
      'Study Research & Communication at the library, publish a Case-Study Portfolio, and talk with Elena Vance.',
    discoveryCheck: (state) => {
      const visited = getVisited(state);
      const actions = getActions(state);
      return (
        visited.has('ng_library') ||
        actions.has('ng_lib_research') ||
        actions.has('ng_lib_comm') ||
        (state.characters.elena_vance?.memories.length ?? 0) > 0 ||
        state.skills.research.level >= 2
      );
    },
    whySurfaced: () =>
      'Digging into library filings and speaking with Elena Vance points toward original civic writing.',
    evaluateMilestones: (state) => {
      const elenaTrust = state.characters.elena_vance?.trust ?? 0;
      const monograph = state.activeCareers.find((c) => c.opportunityId === 'ind_urban_research');
      return [
        {
          id: 'm_cc_skills',
          label: 'Reach Research Lv.2 & Communication Lv.1+',
          completed: state.skills.research.level >= 2 && state.skills.communication.level >= 1,
          detail: `Research Lv.${state.skills.research.level}, Comm Lv.${state.skills.communication.level}`,
        },
        {
          id: 'm_cc_portfolio',
          label: 'Publish a Case-Study Portfolio at Northgate Library',
          completed: state.assets.includes('portfolio_site'),
        },
        {
          id: 'm_cc_elena',
          label: 'Build Elena Vance Trust to 26+ through honest dialogue or advice',
          completed: elenaTrust >= 26,
          detail: `${elenaTrust}/26 Trust`,
        },
        {
          id: 'm_cc_publish',
          label: 'Launch Civic Economy Field Study & complete 1+ issue session',
          completed: Boolean(monograph && monograph.sessionsCompleted >= 1),
        },
      ];
    },
  },
  {
    id: 'poss_systems_builder',
    title: 'Practical Software & Systems Builder',
    summary:
      'Replace brittle spreadsheets and manual chaos with dependable tools, diagnostics, and client automation.',
    thread: 'tech_systems',
    outcomeCategory: 'Craft & Expertise',
    originType: 'location',
    originLabel: 'Sparked around Foundry Lofts & hardware',
    suggestedNextHint:
      'Acquire the Refurbished Laptop, practice Programming, and test bug-triage sprints at Foundry Lofts.',
    discoveryCheck: (state) => {
      const visited = getVisited(state);
      const actions = getActions(state);
      return (
        visited.has('md_foundry') ||
        actions.has('md_foundry_sprint') ||
        state.skills.tech_programming.level >= 1 ||
        state.assets.includes('refurbished_laptop') ||
        (state.characters.tomasz_kowalski?.met ?? false)
      );
    },
    whySurfaced: () =>
      'Hands-on tech exposure and Foundry Lofts workflow chatter highlighted practical software building.',
    evaluateMilestones: (state) => {
      const techCareer = state.activeCareers.find(
        (c) =>
          c.opportunityId === 'emp_md_product_dev' ||
          c.opportunityId === 'free_md_tech_retainer' ||
          c.opportunityId === 'ent_md_supply_saas'
      );
      const actions = getActions(state);
      return [
        {
          id: 'm_sb_laptop',
          label: 'Own a Refurbished Workstation Laptop',
          completed: state.assets.includes('refurbished_laptop'),
        },
        {
          id: 'm_sb_skill',
          label: 'Develop Programming & Systems to Lv.2+',
          completed: state.skills.tech_programming.level >= 2,
          detail: `Lv.${state.skills.tech_programming.level}/2`,
        },
        {
          id: 'm_sb_work',
          label: 'Complete a Foundry bug-triage sprint or launch a Tech role/retainer',
          completed: actions.has('md_foundry_sprint') || Boolean(techCareer && techCareer.sessionsCompleted >= 1),
        },
        {
          id: 'm_sb_rep',
          label: 'Build Tech standing to 12+',
          completed: state.reputation.tech >= 12,
          detail: `${state.reputation.tech}/12 Tech`,
        },
      ];
    },
  },
  {
    id: 'poss_market_venture',
    title: 'Independent Market Merchant',
    summary:
      'Listen closely to Meridian buyers, validate product bundles, and run a profitable Grand Market stall.',
    thread: 'markets_ventures',
    outcomeCategory: 'Sustainable Venture',
    originType: 'location',
    originLabel: 'Sparked at Grand Covered Market',
    suggestedNextHint:
      'Interview shoppers in Grand Market, meet Mei-Ling Zhou, and prepare a Market Vendor Permit.',
    discoveryCheck: (state) => {
      const visited = getVisited(state);
      const actions = getActions(state);
      return (
        visited.has('md_market') ||
        actions.has('md_market_research') ||
        actions.has('md_market_help') ||
        state.assets.includes('market_permit') ||
        (state.characters.meiling_zhou?.memories.length ?? 0) > 0
      );
    },
    whySurfaced: () =>
      'Exploring Grand Covered Market revealed direct customer demand waiting for a disciplined stall.',
    evaluateMilestones: (state) => {
      const actions = getActions(state);
      const stall = state.activeCareers.find((c) => c.opportunityId === 'biz_md_market_stall');
      return [
        {
          id: 'm_mv_listen',
          label: 'Interview market shoppers or assist wholesale stall logistics',
          completed: actions.has('md_market_research') || actions.has('md_market_help'),
        },
        {
          id: 'm_mv_permit',
          label: 'Secure Grand Market Vendor Permit ($220)',
          completed: state.assets.includes('market_permit'),
        },
        {
          id: 'm_mv_open',
          label: 'Open Specialty Pantry & Craft Stall (Stall B-14)',
          completed: Boolean(stall),
        },
        {
          id: 'm_mv_sustain',
          label: 'Run 2+ stall operating cycles keeping Satisfaction 75+',
          completed: Boolean(stall && stall.sessionsCompleted >= 2 && stall.customerSatisfaction >= 75),
          detail: stall ? `${stall.sessionsCompleted}/2 cycles · ${stall.customerSatisfaction}% sat` : 'Not opened yet',
        },
      ];
    },
  },
  {
    id: 'poss_tangible_maker',
    title: 'Tangible Design & Prototype Studio',
    summary:
      'Blend spatial design, visual packaging, and hands-on prototyping into original kits or vendor identity work.',
    thread: 'craft_research',
    outcomeCategory: 'Original Creation',
    originType: 'npc',
    originLabel: 'Sparked by Design prototyping & Nadia Okafor',
    suggestedNextHint:
      'Build prototypes at Civic Makers Workshop, practice Design, and connect with Nadia Okafor.',
    discoveryCheck: (state) => {
      const actions = getActions(state);
      return (
        actions.has('ng_work_prototype') ||
        state.skills.design.level >= 2 ||
        state.assets.includes('design_tablet') ||
        (state.characters.nadia_okafor?.memories.length ?? 0) > 0
      );
    },
    whySurfaced: () =>
      'Hands-on prototyping and visual design practice pointed toward independent maker studio craft.',
    evaluateMilestones: (state) => {
      const actions = getActions(state);
      const nadiaTrust = state.characters.nadia_okafor?.trust ?? 0;
      const designWork = state.activeCareers.find(
        (c) =>
          (c.opportunityId === 'free_md_brand_sprint' || c.opportunityId === 'ind_open_toolkit') &&
          c.sessionsCompleted >= 1
      );
      return [
        {
          id: 'm_tm_skill',
          label: 'Reach Visual & Service Design Lv.2+',
          completed: state.skills.design.level >= 2,
          detail: `Lv.${state.skills.design.level}/2`,
        },
        {
          id: 'm_tm_tool',
          label: 'Build a workshop prototype or acquire Portable Drafting Tablet',
          completed: actions.has('ng_work_prototype') || state.assets.includes('design_tablet'),
        },
        {
          id: 'm_tm_nadia',
          label: 'Earn Nadia Okafor Trust 24+',
          completed: nadiaTrust >= 24,
          detail: `${nadiaTrust}/24 Trust`,
        },
        {
          id: 'm_tm_ship',
          label: 'Deliver a Market Brand Sprint or Modular Workshop Kit cycle',
          completed: Boolean(designWork),
        },
      ];
    },
  },
  {
    id: 'poss_cross_city_bridge',
    title: 'Cross-City Supply & Operations Bridge',
    summary:
      'Connect Northgate’s grounded workshops with Meridian’s fast-moving demand through reliable logistics and dispatch.',
    thread: 'resilience_autonomy',
    outcomeCategory: 'Sustainable Venture',
    originType: 'experiment',
    originLabel: 'Sparked by crossing between Northgate & Meridian',
    suggestedNextHint:
      'Visit East River Industrial Studio, talk with Samir Haddad, and build Logistics & Operations.',
    discoveryCheck: (state) => {
      const visited = getVisited(state);
      return (
        visited.has('md_industrial') ||
        visited.has('ng_training') ||
        (visited.has('ng_rail') && visited.has('md_station')) ||
        (state.characters.samir_haddad?.memories.length ?? 0) > 0 ||
        state.skills.logistics.level >= 2
      );
    },
    whySurfaced: () =>
      'Moving between Northgate and Meridian or inspecting freight bays revealed cross-city bottlenecks.',
    evaluateMilestones: (state) => {
      const visited = getVisited(state);
      const actions = getActions(state);
      const samirTrust = state.characters.samir_haddad?.trust ?? 0;
      const visitedBoth =
        Array.from(visited).some((id) => id.startsWith('ng_')) &&
        Array.from(visited).some((id) => id.startsWith('md_'));
      return [
        {
          id: 'm_cb_cities',
          label: 'Explore locations in both Northgate and Meridian',
          completed: visitedBoth,
        },
        {
          id: 'm_cb_skill',
          label: 'Build Logistics or Business Operations Lv.2+',
          completed: state.skills.logistics.level >= 2 || state.skills.business_operations.level >= 2,
          detail: `Logistics Lv.${state.skills.logistics.level} · Ops Lv.${state.skills.business_operations.level}`,
        },
        {
          id: 'm_cb_freight',
          label: 'Assist Campus/Riverbend dispatch OR build Samir Haddad Trust 22+',
          completed:
            actions.has('md_ind_contract') ||
            actions.has('md_ind_audit') ||
            actions.has('ng_train_temp') ||
            samirTrust >= 22,
        },
        {
          id: 'm_cb_reserve',
          label: 'Hold $650+ cash alongside an active work route',
          completed: state.money >= 650 && state.activeCareers.length >= 1,
        },
      ];
    },
  },
  {
    id: 'poss_independent_consultancy',
    title: 'Independent Systems Consultancy',
    summary:
      'Bypass rigid resume filters by packaging your diagnostic judgment into a registered solo practice.',
    thread: 'tech_systems',
    outcomeCategory: 'Craft & Expertise',
    originType: 'challenge',
    originLabel: 'Sparked at Glassline Plaza & corporate bottlenecks',
    suggestedNextHint:
      'Build Problem Solving & Negotiation, register a Micro-Enterprise Charter, and launch advisory work.',
    discoveryCheck: (state) => {
      const visited = getVisited(state);
      return (
        visited.has('md_glassline') ||
        state.assets.includes('business_registration') ||
        state.modifiers.rejectedApplicationsCount >= 1 ||
        state.modifiers.hiringFreezeActive ||
        (state.characters.arthur_sterling?.memories.length ?? 0) > 0
      );
    },
    whySurfaced: () =>
      'Seeing corporate hiring bottlenecks up close points toward serving clients directly as an independent firm.',
    evaluateMilestones: (state) => {
      const b2b = state.activeCareers.find(
        (c) => c.opportunityId === 'biz_md_studio_agency' || c.opportunityId === 'free_md_tech_retainer'
      );
      return [
        {
          id: 'm_ic_skills',
          label: 'Build Problem Solving Lv.2 & Negotiation Lv.1+',
          completed: state.skills.problem_solving.level >= 2 && state.skills.negotiation.level >= 1,
          detail: `Prob Lv.${state.skills.problem_solving.level} · Neg Lv.${state.skills.negotiation.level}`,
        },
        {
          id: 'm_ic_charter',
          label: 'File Registered Micro-Enterprise Charter ($190)',
          completed: state.assets.includes('business_registration'),
        },
        {
          id: 'm_ic_proof',
          label: 'Publish Case-Study Portfolio ($85)',
          completed: state.assets.includes('portfolio_site'),
        },
        {
          id: 'm_ic_launch',
          label: 'Complete 1+ B2B Retainer or Boutique Consultancy cycle',
          completed: Boolean(b2b && b2b.sessionsCompleted >= 1),
        },
      ];
    },
  },
  {
    id: 'poss_financial_independence',
    title: 'Steady Debt-Free Financial Autonomy',
    summary:
      'Construct a calm, resilient life with paid-ahead rent, clean budgeting habits, and multi-option cash runway.',
    thread: 'resilience_autonomy',
    outcomeCategory: 'Financial Independence',
    originType: 'skill',
    originLabel: 'Sparked from budgeting & obligation discipline',
    suggestedNextHint:
      'Audit expenses at home, keep bills paid on time, build Finance Lv.1+, and grow liquid reserves above $1,200.',
    discoveryCheck: (state) => {
      const actions = getActions(state);
      const paidTotal = state.obligations.reduce((s, o) => s + o.paidCount, 0);
      return (
        actions.has('ng_review_budget') ||
        paidTotal >= 1 ||
        state.skills.finance_economics.level >= 1 ||
        state.money >= 1150 ||
        state.day >= 4
      );
    },
    whySurfaced: () =>
      'Managing weekly rent, cash runway, and daily margins highlighted steady personal autonomy as its own goal.',
    evaluateMilestones: (state) => {
      const paidCount = state.obligations.reduce((s, o) => s + o.paidCount, 0);
      const anyOverdue = state.obligations.some((o) => o.overdue);
      const skillsLv2 = Object.values(state.skills).filter((s) => s.level >= 2).length;
      return [
        {
          id: 'm_fi_bills',
          label: 'Settle recurring obligations at least 2 times cleanly',
          completed: paidCount >= 2,
          detail: `${paidCount}/2 settled`,
        },
        {
          id: 'm_fi_fin',
          label: 'Develop Finance & Economics Lv.1+',
          completed: state.skills.finance_economics.level >= 1,
          detail: `Lv.${state.skills.finance_economics.level}/1`,
        },
        {
          id: 'm_fi_runway',
          label: 'Hold $1,200+ liquid cash with zero overdue obligations',
          completed: state.money >= 1200 && !anyOverdue,
          detail: `$${state.money}/$1,200`,
        },
        {
          id: 'm_fi_breadth',
          label: 'Hold Lv.2+ in at least 2 distinct transferable skills',
          completed: skillsLv2 >= 2,
          detail: `${skillsLv2}/2 skills`,
        },
      ];
    },
  },
  {
    id: 'poss_trusted_mediator',
    title: 'Trusted Community & Partner Mediator',
    summary:
      'Become someone both Northgate neighbors and Meridian founders turn to for candid agreements and repairs.',
    thread: 'civic_community',
    outcomeCategory: 'Community Problem-Solving',
    originType: 'npc',
    originLabel: 'Sparked through resident dialogue & trust',
    suggestedNextHint:
      'Speak candidly with Rosa Delgado and other locals, repair any tension, and run collaborations at Trust 30+.',
    discoveryCheck: (state) => {
      const metCount = Object.values(state.characters).filter((c) => c.memories.length > 0).length;
      const anyStrained = Object.values(state.characters).some((c) => c.strained);
      return metCount >= 2 || anyStrained || (state.characters.rosa_delgado?.memories.length ?? 0) > 0;
    },
    whySurfaced: () =>
      'Real conversations and trust-building across residents opened a path centered on human reliability.',
    evaluateMilestones: (state) => {
      const highTrust = Object.values(state.characters).filter((c) => c.trust >= 30).length;
      const anyStrained = Object.values(state.characters).some((c) => c.strained);
      const anyCollab = Object.values(state.characters).some((c) => c.unlockedCollaboration);
      return [
        {
          id: 'm_med_trust',
          label: 'Reach 30+ Trust with at least 2 residents',
          completed: highTrust >= 2,
          detail: `${highTrust}/2 residents`,
        },
        {
          id: 'm_med_repair',
          label: 'Maintain zero unresolved strained relationships',
          completed: !anyStrained,
        },
        {
          id: 'm_med_comm',
          label: 'Build Communication or Negotiation Lv.2+',
          completed: state.skills.communication.level >= 2 || state.skills.negotiation.level >= 2,
        },
        {
          id: 'm_med_collab',
          label: 'Complete a paid collaboration with any trusted resident',
          completed: anyCollab,
        },
      ];
    },
  },
];

export function evaluatePossibilityProgress(
  state: GameState,
  item: PossibilityItem
): {
  milestones: PossibilityMilestone[];
  completedCount: number;
  totalCount: number;
  percent: number;
  isComplete: boolean;
} {
  let milestones: PossibilityMilestone[] = [];

  if (item.templateId) {
    const tmpl = WORLD_POSSIBILITIES.find((t) => t.id === item.templateId);
    if (tmpl) {
      milestones = tmpl.evaluateMilestones(state);
    }
  } else if (item.combinedFromIds && item.combinedFromIds.length > 0) {
    // Combined ambition merges milestones from its parent world templates + any custom checkpoints
    const seenIds = new Set<string>();
    const allItems = state.ambitionState?.items ?? [];
    for (const pid of item.combinedFromIds) {
      const parent = allItems.find((x) => x.id === pid);
      if (parent?.templateId) {
        const tmpl = WORLD_POSSIBILITIES.find((t) => t.id === parent.templateId);
        if (tmpl) {
          for (const m of tmpl.evaluateMilestones(state).slice(0, 2)) {
            const key = `${pid}_${m.id}`;
            if (!seenIds.has(key)) {
              seenIds.add(key);
              milestones.push({ ...m, id: key });
            }
          }
        }
      }
    }
    if (item.manualMilestones) {
      for (const mm of item.manualMilestones) {
        milestones.push({
          id: mm.id,
          label: mm.label,
          completed: mm.done,
          detail: 'Personal checkpoint',
        });
      }
    }
  } else if (item.manualMilestones && item.manualMilestones.length > 0) {
    milestones = item.manualMilestones.map((mm) => ({
      id: mm.id,
      label: mm.label,
      completed: mm.done,
      detail: 'Personal checkpoint',
    }));
  }

  // Fallback for custom goals with no manual steps listed: allow reflection/progress check
  if (milestones.length === 0) {
    milestones = [
      {
        id: 'm_custom_default',
        label: 'Define your next step or mark this personal milestone realized when ready',
        completed: item.stage === 'realized',
      },
    ];
  }

  const completedCount = milestones.filter((m) => m.completed).length;
  const totalCount = milestones.length;
  const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return {
    milestones,
    completedCount,
    totalCount,
    percent,
    isComplete: totalCount > 0 && completedCount === totalCount && !item.isCustom,
  };
}

export interface EmergingSuggestion {
  template: PossibilityTemplate;
  reason: string;
  relevanceScore: number;
}

export function getEmergingPossibilitySuggestions(state: GameState): EmergingSuggestion[] {
  const existingTemplateIds = new Set(
    (state.ambitionState?.items ?? []).map((i) => i.templateId).filter(Boolean) as string[]
  );
  const dismissed = new Set(state.ambitionState?.dismissedTemplateIds ?? []);

  const suggestions: EmergingSuggestion[] = [];

  for (const tmpl of WORLD_POSSIBILITIES) {
    if (existingTemplateIds.has(tmpl.id) || dismissed.has(tmpl.id)) continue;

    const points = getPoints(state, tmpl.thread);
    const matchesTrigger = tmpl.discoveryCheck(state);

    if (matchesTrigger || points >= 2) {
      const progress = tmpl.evaluateMilestones(state);
      const done = progress.filter((m) => m.completed).length;
      suggestions.push({
        template: tmpl,
        reason: tmpl.whySurfaced(state),
        relevanceScore: points + done * 3 + (matchesTrigger ? 2 : 0),
      });
    }
  }

  return suggestions.sort((a, b) => b.relevanceScore - a.relevanceScore).slice(0, 4);
}
