import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArrowRight,
  Award,
  Check,
  Compass,
  GitMerge,
  Layers,
  MapPin,
  Pause,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  AmbitionStage,
  CuriosityThreadId,
  GameState,
  OutcomeCategory,
  PossibilityItem,
  ScreenId,
} from '../types/game';
import {
  CURIOSITY_THREAD_ORDER,
  CURIOSITY_THREADS,
  evaluatePossibilityProgress,
  getEmergingPossibilitySuggestions,
} from '../data/possibilities';

interface PossibilityBoardScreenProps {
  state: GameState;
  onAdoptTemplate: (templateId: string, stage?: AmbitionStage) => void;
  onDismissTemplate: (templateId: string) => void;
  onUpdateStage: (itemId: string, nextStage: AmbitionStage) => void;
  onRemoveItem: (itemId: string) => void;
  onAddCustom: (params: {
    title: string;
    summary: string;
    outcomeCategory: OutcomeCategory;
    thread?: CuriosityThreadId;
    milestones: string[];
  }) => void;
  onToggleMilestone: (itemId: string, milestoneId: string) => void;
  onAddMilestone: (itemId: string, label: string) => void;
  onCombine: (
    idA: string,
    idB: string,
    title: string,
    summary: string,
    outcomeCategory: OutcomeCategory
  ) => void;
  onSaveReflection: (itemId: string, note: string) => void;
  onNavigate: (screen: ScreenId) => void;
}

const STAGE_META: Record<
  AmbitionStage,
  { label: string; badgeClass: string; nextStage?: AmbitionStage; nextLabel?: string }
> = {
  curiosity: {
    label: 'Curiosity Spark',
    badgeClass: 'bg-[#51DDF2] text-[#17152A]',
    nextStage: 'interest',
    nextLabel: 'Nurture Interest',
  },
  interest: {
    label: 'Growing Interest',
    badgeClass: 'bg-[#C8B8FF] text-[#17152A]',
    nextStage: 'direction',
    nextLabel: 'Test Direction',
  },
  direction: {
    label: 'Active Direction',
    badgeClass: 'bg-[#FF9B42] text-[#17152A]',
    nextStage: 'ambition',
    nextLabel: 'Claim as Ambition',
  },
  ambition: {
    label: 'Evolving Ambition',
    badgeClass: 'bg-[#D7FF43] text-[#17152A]',
  },
  realized: {
    label: 'Outcome Realized',
    badgeClass: 'bg-[#D7FF43] text-[#17152A]',
  },
  paused: {
    label: 'Set Aside',
    badgeClass: 'bg-[#38204F] text-[#C8B8FF]',
    nextStage: 'interest',
    nextLabel: 'Rediscover',
  },
};

const OUTCOME_CATEGORIES: OutcomeCategory[] = [
  'Sustainable Venture',
  'Craft & Expertise',
  'Community Problem-Solving',
  'Original Creation',
  'Financial Independence',
  'Personal Path',
];

const STAGE_RANK: Record<AmbitionStage, number> = {
  ambition: 0,
  direction: 1,
  interest: 2,
  curiosity: 3,
  paused: 4,
  realized: 5,
};

export const PossibilityBoardScreen: React.FC<PossibilityBoardScreenProps> = ({
  state,
  onAdoptTemplate,
  onDismissTemplate,
  onUpdateStage,
  onRemoveItem,
  onAddCustom,
  onToggleMilestone,
  onAddMilestone,
  onCombine,
  onSaveReflection,
  onNavigate,
}) => {
  const [tab, setTab] = useState<'board' | 'emerging' | 'outcomes' | 'paused'>('board');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [showCombineModal, setShowCombineModal] = useState(false);
  const [newMilestoneInput, setNewMilestoneInput] = useState('');
  const [reflectionDraft, setReflectionDraft] = useState('');

  // Custom goal form state
  const [customTitle, setCustomTitle] = useState('');
  const [customSummary, setCustomSummary] = useState('');
  const [customCategory, setCustomCategory] = useState<OutcomeCategory>('Personal Path');
  const [customThread, setCustomThread] = useState<CuriosityThreadId>('civic_community');
  const [customMilestonesRaw, setCustomMilestonesRaw] = useState(
    'Talk with someone already doing this\nRun a small low-risk test this week'
  );

  // Combine form state
  const [combineIdA, setCombineIdA] = useState('');
  const [combineIdB, setCombineIdB] = useState('');
  const [combineTitle, setCombineTitle] = useState('');
  const [combineSummary, setCombineSummary] = useState('');
  const [combineCategory, setCombineCategory] = useState<OutcomeCategory>('Original Creation');

  const ambitionState = state.ambitionState;
  const allItems = ambitionState?.items ?? [];

  const activeItems = useMemo(
    () =>
      allItems
        .filter((i) => i.stage !== 'realized' && i.stage !== 'paused')
        .sort((a, b) => STAGE_RANK[a.stage] - STAGE_RANK[b.stage] || b.discoveredDay - a.discoveredDay),
    [allItems]
  );

  const pausedItems = useMemo(
    () => allItems.filter((i) => i.stage === 'paused'),
    [allItems]
  );

  const realizedItems = useMemo(
    () => allItems.filter((i) => i.stage === 'realized'),
    [allItems]
  );

  const emergingSuggestions = useMemo(() => getEmergingPossibilitySuggestions(state), [state]);

  const curiosityPoints = ambitionState?.curiosityPoints ?? {
    civic_community: 0,
    tech_systems: 0,
    markets_ventures: 0,
    craft_research: 0,
    resilience_autonomy: 0,
  };
  const maxThreadPoints = Math.max(4, ...Object.values(curiosityPoints));

  const visibleList: PossibilityItem[] =
    tab === 'board'
      ? activeItems
      : tab === 'paused'
      ? pausedItems
      : tab === 'outcomes'
      ? realizedItems
      : [];

  const activeItem =
    visibleList.find((i) => i.id === selectedId) ?? visibleList[0] ?? null;

  React.useEffect(() => {
    setReflectionDraft(activeItem?.reflectionNote ?? '');
  }, [activeItem?.id, activeItem?.reflectionNote]);

  const handleOpenCombine = () => {
    const combinable = allItems.filter((i) => i.stage !== 'paused');
    if (combinable.length >= 2) {
      setCombineIdA(combinable[0].id);
      setCombineIdB(combinable[1].id);
      setCombineTitle('');
      setCombineSummary('');
      setShowCombineModal(true);
    }
  };

  const handleSubmitCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim()) return;
    const steps = customMilestonesRaw
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    onAddCustom({
      title: customTitle.trim(),
      summary: customSummary.trim(),
      outcomeCategory: customCategory,
      thread: customThread,
      milestones: steps,
    });
    setCustomTitle('');
    setCustomSummary('');
    setCustomMilestonesRaw('');
    setShowCustomModal(false);
    setTab('board');
  };

  const handleSubmitCombine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!combineIdA || !combineIdB || combineIdA === combineIdB) return;
    onCombine(combineIdA, combineIdB, combineTitle, combineSummary, combineCategory);
    setShowCombineModal(false);
    setTab('board');
  };

  const activeProgress = activeItem ? evaluatePossibilityProgress(state, activeItem) : null;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Unboxed Calm Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#C8B8FF]/15 pb-4">
        <div>
          <div className="text-xs font-mono text-[#51DDF2]">
            Exploration-Driven Goals · Day {state.day}
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#FFF2D8]">
            Possibility Board
          </h1>
          <p className="mt-1 max-w-2xl text-xs sm:text-sm text-[#C8B8FF]">
            Nothing here is forced or assigned upfront. Sparks surface as you explore both cities; adopt, combine, reshape, pause, or write your own direction anytime.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {allItems.filter((i) => i.stage !== 'paused').length >= 2 && (
            <button
              onClick={handleOpenCombine}
              className="inline-flex items-center gap-1.5 bg-[#38204F] px-3.5 py-2.5 text-xs font-bold text-[#FFF2D8] pixel-btn hover:bg-[#3155F5]"
            >
              <GitMerge className="h-4 w-4 text-[#51DDF2]" />
              Combine Two Paths
            </button>
          )}
          <button
            onClick={() => setShowCustomModal(true)}
            className="inline-flex items-center gap-1.5 bg-[#D7FF43] px-4 py-2.5 font-pixel text-[10px] font-bold text-[#17152A] pixel-btn"
          >
            <Plus className="h-4 w-4" />
            ADD OWN GOAL
          </button>
        </div>
      </div>

      {/* Organic Curiosity Compass (Behavior-Derived, Never Quiz) */}
      <section className="bg-[#17152A] p-4 pixel-panel">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 font-pixel text-[10px] text-[#51DDF2]">
            <Compass className="h-3.5 w-3.5" />
            CURIOSITY COMPASS (LEARNED FROM YOUR ACTIONS)
          </div>
          <div className="text-[11px] text-[#C8B8FF]">
            {Object.values(curiosityPoints).every((v) => v === 0)
              ? 'Walk buildings, talk to locals, or test actions to see themes emerge'
              : 'Reflects what you actually spend time exploring'}
          </div>
        </div>

        <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {CURIOSITY_THREAD_ORDER.map((tid) => {
            const meta = CURIOSITY_THREADS[tid];
            const pts = curiosityPoints[tid] ?? 0;
            const pct = Math.min(100, Math.round((pts / maxThreadPoints) * 100));
            return (
              <div
                key={tid}
                className="bg-[#38204F]/45 p-2.5 border border-[#0B0A16]"
                title={meta.description}
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-[#FFF2D8]">{meta.shortLabel}</span>
                  <span className="font-mono text-[#C8B8FF] tabular-nums">
                    {pts === 0 ? 'Uncharted' : pts < 4 ? 'Faint' : pts < 9 ? 'Warming' : 'Strong'}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full bg-[#17152A]">
                  <div
                    className="h-full transition-all"
                    style={{
                      width: `${Math.max(pts > 0 ? 12 : 3, pct)}%`,
                      backgroundColor: meta.accentHex,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Focused View Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setTab('board')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold pixel-btn ${
            tab === 'board' ? 'bg-[#3155F5] text-[#FFF2D8]' : 'bg-[#38204F] text-[#C8B8FF]'
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          On Your Board ({activeItems.length})
        </button>
        <button
          onClick={() => setTab('emerging')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold pixel-btn ${
            tab === 'emerging' ? 'bg-[#3155F5] text-[#FFF2D8]' : 'bg-[#38204F] text-[#C8B8FF]'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          Suggested Leads ({emergingSuggestions.length})
        </button>
        <button
          onClick={() => setTab('outcomes')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold pixel-btn ${
            tab === 'outcomes' ? 'bg-[#D7FF43] text-[#17152A]' : 'bg-[#38204F] text-[#C8B8FF]'
          }`}
        >
          <Award className="h-3.5 w-3.5" />
          Realized Outcomes ({realizedItems.length})
        </button>
        <button
          onClick={() => setTab('paused')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold pixel-btn ${
            tab === 'paused' ? 'bg-[#3155F5] text-[#FFF2D8]' : 'bg-[#38204F] text-[#C8B8FF]'
          }`}
        >
          <Archive className="h-3.5 w-3.5" />
          Set Aside ({pausedItems.length})
        </button>
      </div>

      {/* TAB: EMERGING SUGGESTIONS (Non-Forced Discovery Leads) */}
      {tab === 'emerging' && (
        <section className="space-y-4">
          {emergingSuggestions.length === 0 ? (
            <div className="bg-[#38204F]/45 p-8 text-center pixel-panel space-y-3">
              <div className="font-display text-lg font-bold text-[#FFF2D8]">
                No New Unadopted Leads Waiting Right Now
              </div>
              <p className="mx-auto max-w-lg text-xs sm:text-sm text-[#C8B8FF]">
                Explore new buildings across Northgate or Meridian, speak with residents, or try different skills—opportunities surface naturally from what you experience.
              </p>
              <button
                onClick={() => onNavigate('map')}
                className="inline-flex items-center gap-2 bg-[#D7FF43] px-4 py-2 font-pixel text-[10px] font-bold text-[#17152A] pixel-btn"
              >
                <MapPin className="h-3.5 w-3.5" />
                EXPLORE CITY WORLD
              </button>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {emergingSuggestions.map(({ template, reason }) => {
                const progress = template.evaluateMilestones(state);
                const done = progress.filter((m) => m.completed).length;
                return (
                  <div
                    key={template.id}
                    className="flex flex-col justify-between gap-4 bg-[#FFF2D8] p-5 text-[#17152A] pixel-panel"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="bg-[#17152A] px-2 py-0.5 font-pixel text-[9px] text-[#51DDF2]">
                          {template.outcomeCategory.toUpperCase()}
                        </span>
                        <span className="font-mono text-[#17152A]/70 tabular-nums">
                          {done}/{progress.length} signals met
                        </span>
                      </div>
                      <h3 className="mt-2 font-display text-xl font-bold">{template.title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#17152A]/85">
                        {template.summary}
                      </p>
                      <div className="mt-3 bg-[#17152A]/5 p-2.5 text-xs text-[#17152A]/80 border border-[#17152A]/15">
                        <strong>Why it appeared:</strong> {reason}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#17152A]/15 pt-3">
                      <button
                        onClick={() => onDismissTemplate(template.id)}
                        className="px-3 py-2 text-xs font-semibold text-[#17152A]/70 hover:text-[#FF665E]"
                      >
                        Not interested right now
                      </button>
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            onAdoptTemplate(template.id, 'curiosity');
                            setTab('board');
                          }}
                          className="bg-[#38204F] px-3 py-2 font-pixel text-[9px] text-[#FFF2D8] pixel-btn"
                        >
                          SAVE AS CURIOSITY
                        </button>
                        <button
                          onClick={() => {
                            onAdoptTemplate(template.id, 'direction');
                            setTab('board');
                          }}
                          className="bg-[#D7FF43] px-3 py-2 font-pixel text-[9px] font-bold text-[#17152A] pixel-btn"
                        >
                          PURSUE DIRECTION
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB: ACTIVE BOARD / REALIZED / PAUSED (Master-Detail Calm Layout) */}
      {tab !== 'emerging' && (
        <>
          {visibleList.length === 0 ? (
            <div className="bg-[#38204F]/45 p-8 text-center pixel-panel space-y-4">
              {tab === 'board' && (
                <>
                  <div className="font-display text-xl font-bold text-[#FFF2D8]">
                    Your Horizon Is Wide Open
                  </div>
                  <p className="mx-auto max-w-xl text-xs sm:text-sm text-[#C8B8FF] leading-relaxed">
                    You didn&rsquo;t start with a pre-assigned dream or career label. Walk around Northgate—visit the Library, Cafe, or Makers Workshop—talk with neighbors, or write a personal goal whenever something catches your attention.
                  </p>
                  <div className="flex flex-wrap justify-center gap-3 pt-1">
                    <button
                      onClick={() => onNavigate('map')}
                      className="inline-flex items-center gap-2 bg-[#D7FF43] px-4 py-2.5 font-pixel text-[10px] font-bold text-[#17152A] pixel-btn"
                    >
                      <MapPin className="h-3.5 w-3.5" />
                      WALK THE CITY
                    </button>
                    <button
                      onClick={() => setShowCustomModal(true)}
                      className="inline-flex items-center gap-2 bg-[#3155F5] px-4 py-2.5 font-pixel text-[10px] font-bold text-[#FFF2D8] pixel-btn"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      WRITE A PERSONAL GOAL
                    </button>
                  </div>
                </>
              )}
              {tab === 'outcomes' && (
                <>
                  <div className="font-display text-xl font-bold text-[#FFF2D8]">
                    No Realized Life Outcomes Yet
                  </div>
                  <p className="mx-auto max-w-xl text-xs sm:text-sm text-[#C8B8FF]">
                    Outcomes here celebrate sustainable ventures, deep craft, civic problem-solving, original creations, or financial independence—without ending your story.
                  </p>
                </>
              )}
              {tab === 'paused' && (
                <>
                  <div className="font-display text-xl font-bold text-[#FFF2D8]">
                    Nothing Set Aside
                  </div>
                  <p className="mx-auto max-w-xl text-xs sm:text-sm text-[#C8B8FF]">
                    You can pause or pivot away from any goal on your board at zero penalty and rediscover it later here.
                  </p>
                </>
              )}
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-12 items-start">
              {/* Left Selector List */}
              <div className="lg:col-span-5 space-y-2.5">
                {visibleList.map((item) => {
                  const prog = evaluatePossibilityProgress(state, item);
                  const meta = STAGE_META[item.stage];
                  const selected = activeItem?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setSelectedId(item.id)}
                      className={`w-full p-4 text-left transition-colors ${
                        selected
                          ? 'bg-[#3155F5] text-[#FFF2D8] pixel-panel-lime'
                          : 'bg-[#17152A] text-[#FFF2D8] pixel-panel hover:bg-[#38204F]/75'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`px-2 py-0.5 font-pixel text-[9px] font-bold ${meta.badgeClass}`}>
                          {meta.label.toUpperCase()}
                        </span>
                        <span className="font-mono text-xs text-[#D7FF43] tabular-nums">
                          {prog.completedCount}/{prog.totalCount}
                        </span>
                      </div>
                      <div className="mt-2 font-display text-base font-bold">{item.title}</div>
                      <div className="mt-0.5 text-[11px] text-[#C8B8FF]">
                        {item.outcomeCategory} · {item.originLabel}
                      </div>
                      <div className="mt-2.5 h-1.5 w-full bg-[#0B0A16]">
                        <div
                          className="h-full bg-[#D7FF43] transition-all"
                          style={{ width: `${Math.max(4, prog.percent)}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Right Focused Detail Sheet */}
              {activeItem && activeProgress && (
                <div className="lg:col-span-7 bg-[#FFF2D8] p-5 sm:p-6 text-[#17152A] pixel-panel space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-[#17152A]/15 pb-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2 py-0.5 font-pixel text-[9px] font-bold ${
                            STAGE_META[activeItem.stage].badgeClass
                          }`}
                        >
                          {STAGE_META[activeItem.stage].label.toUpperCase()}
                        </span>
                        <span className="text-xs font-mono text-[#3155F5]">
                          {activeItem.outcomeCategory}
                        </span>
                      </div>
                      <h2 className="mt-2 font-display text-2xl font-bold">{activeItem.title}</h2>
                      <div className="mt-0.5 text-xs text-[#17152A]/65">
                        {activeItem.originLabel} · Discovered Day {activeItem.discoveredDay}
                        {activeItem.realizedDay ? ` · Realized Day ${activeItem.realizedDay}` : ''}
                      </div>
                    </div>

                    <div className="text-right font-mono tabular-nums">
                      <div className="text-2xl font-bold text-[#3155F5]">
                        {activeProgress.percent}%
                      </div>
                      <div className="text-[11px] text-[#17152A]/70">Milestones</div>
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed text-[#17152A]/90">
                    {activeItem.summary}
                  </p>

                  {activeItem.combinedFromTitles && activeItem.combinedFromTitles.length > 0 && (
                    <div className="bg-[#3155F5]/10 p-3 text-xs text-[#17152A] border border-[#3155F5]/25">
                      <strong>Synthesized Path:</strong> Merges{' '}
                      {activeItem.combinedFromTitles.join(' + ')} into one personal direction.
                    </div>
                  )}

                  {/* Milestones Tracker */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="font-pixel text-[10px] text-[#3155F5]">
                        MEANINGFUL MILESTONES
                      </div>
                      <span className="font-mono text-xs text-[#17152A]/70 tabular-nums">
                        {activeProgress.completedCount} of {activeProgress.totalCount} complete
                      </span>
                    </div>

                    <div className="space-y-2">
                      {activeProgress.milestones.map((m) => {
                        const isManual = activeItem.manualMilestones?.some((mm) => mm.id === m.id);
                        return (
                          <div
                            key={m.id}
                            className={`flex items-center justify-between gap-3 border border-[#17152A]/20 p-3 text-xs sm:text-sm ${
                              m.completed ? 'bg-[#D7FF43]/25' : 'bg-white'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              {isManual ? (
                                <button
                                  type="button"
                                  onClick={() => onToggleMilestone(activeItem.id, m.id)}
                                  className={`flex h-5 w-5 shrink-0 items-center justify-center border-2 border-[#17152A] ${
                                    m.completed ? 'bg-[#D7FF43] text-[#17152A]' : 'bg-white'
                                  }`}
                                  aria-label={`Toggle milestone ${m.label}`}
                                >
                                  {m.completed && <Check className="h-3.5 w-3.5" />}
                                </button>
                              ) : (
                                <div
                                  className={`flex h-5 w-5 shrink-0 items-center justify-center border border-[#17152A]/40 ${
                                    m.completed
                                      ? 'bg-[#D7FF43] text-[#17152A]'
                                      : 'bg-[#17152A]/5 text-transparent'
                                  }`}
                                >
                                  <Check className="h-3.5 w-3.5" />
                                </div>
                              )}
                              <span
                                className={
                                  m.completed ? 'font-semibold text-[#17152A]' : 'text-[#17152A]/85'
                                }
                              >
                                {m.label}
                              </span>
                            </div>
                            {m.detail && (
                              <span className="shrink-0 font-mono text-[11px] text-[#3155F5] tabular-nums">
                                {m.detail}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Add personal checkpoint to any goal */}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!newMilestoneInput.trim()) return;
                        onAddMilestone(activeItem.id, newMilestoneInput);
                        setNewMilestoneInput('');
                      }}
                      className="flex gap-2 pt-1"
                    >
                      <input
                        type="text"
                        value={newMilestoneInput}
                        onChange={(e) => setNewMilestoneInput(e.target.value)}
                        placeholder="Add your own step or checkpoint..."
                        className="flex-1 border border-[#17152A]/30 bg-white px-3 py-1.5 text-xs text-[#17152A] focus:border-[#3155F5] focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="bg-[#38204F] px-3 py-1.5 font-pixel text-[9px] text-[#FFF2D8] pixel-btn"
                      >
                        ADD STEP
                      </button>
                    </form>
                  </div>

                  {/* Next Lead Hint */}
                  <div className="bg-[#17152A] p-3.5 text-xs text-[#FFF2D8] pixel-panel">
                    <span className="font-pixel text-[9px] text-[#51DDF2]">WORLD LEAD: </span>
                    {activeItem.suggestedNextHint}
                  </div>

                  {/* Personal Note */}
                  <div>
                    <label className="block font-pixel text-[9px] text-[#17152A]/70">
                      PERSONAL NOTE ON THIS DIRECTION
                    </label>
                    <div className="mt-1.5 flex gap-2">
                      <input
                        type="text"
                        value={reflectionDraft}
                        onChange={(e) => setReflectionDraft(e.target.value)}
                        placeholder="Why does this matter—or what changed?"
                        className="flex-1 border border-[#17152A]/30 bg-white px-3 py-1.5 text-xs text-[#17152A] focus:border-[#3155F5] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => onSaveReflection(activeItem.id, reflectionDraft)}
                        className="bg-[#3155F5] px-3 py-1.5 font-pixel text-[9px] text-[#FFF2D8] pixel-btn"
                      >
                        SAVE NOTE
                      </button>
                    </div>
                  </div>

                  {/* Stage Evolution & Freedom Controls (Change / Combine / Pause / Abandon) */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#17152A]/15 pt-4">
                    <div className="flex flex-wrap gap-2">
                      {STAGE_META[activeItem.stage].nextStage && (
                        <button
                          onClick={() =>
                            onUpdateStage(
                              activeItem.id,
                              STAGE_META[activeItem.stage].nextStage!
                            )
                          }
                          className="inline-flex items-center gap-1.5 bg-[#D7FF43] px-3.5 py-2 font-pixel text-[10px] font-bold text-[#17152A] pixel-btn"
                        >
                          <ArrowRight className="h-3.5 w-3.5" />
                          {STAGE_META[activeItem.stage].nextLabel?.toUpperCase()}
                        </button>
                      )}

                      {activeItem.isCustom && activeItem.stage !== 'realized' && (
                        <button
                          onClick={() => onUpdateStage(activeItem.id, 'realized')}
                          className="inline-flex items-center gap-1.5 bg-[#D7FF43] px-3.5 py-2 font-pixel text-[10px] font-bold text-[#17152A] pixel-btn"
                        >
                          <Award className="h-3.5 w-3.5" />
                          MARK REALIZED
                        </button>
                      )}

                      {activeItem.stage === 'realized' && (
                        <button
                          onClick={() => onUpdateStage(activeItem.id, 'direction')}
                          className="inline-flex items-center gap-1.5 bg-[#3155F5] px-3.5 py-2 font-pixel text-[10px] text-[#FFF2D8] pixel-btn"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          EVOLVE FURTHER
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {activeItem.stage !== 'paused' && activeItem.stage !== 'realized' && (
                        <button
                          onClick={() => onUpdateStage(activeItem.id, 'paused')}
                          className="inline-flex items-center gap-1 bg-[#38204F] px-3 py-2 text-xs font-semibold text-[#FFF2D8] pixel-btn"
                        >
                          <Pause className="h-3.5 w-3.5" />
                          Pause
                        </button>
                      )}
                      <button
                        onClick={() => onRemoveItem(activeItem.id)}
                        className="inline-flex items-center gap-1 bg-[#FF665E]/20 px-3 py-2 text-xs font-semibold text-[#17152A] border border-[#FF665E] hover:bg-[#FF665E]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Let Go
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Modal: Author Personal Goal */}
      {showCustomModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#17152A]/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Author Personal Goal"
        >
          <form
            onSubmit={handleSubmitCustom}
            className="w-full max-w-lg bg-[#FFF2D8] p-5 sm:p-6 text-[#17152A] pixel-panel-lime space-y-4"
          >
            <div className="flex items-center justify-between border-b-2 border-[#17152A] pb-3">
              <div>
                <div className="font-pixel text-[9px] text-[#3155F5]">SELF-AUTHORED PATH</div>
                <h2 className="font-display text-xl font-bold">Add Your Own Personal Goal</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                className="bg-[#FF665E] p-1.5 text-[#17152A] pixel-btn"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="block font-pixel text-[9px] text-[#17152A]">GOAL TITLE</label>
              <input
                type="text"
                required
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="e.g., Pay off next month's rent ahead and prototype a cafe menu"
                className="mt-1.5 w-full border-2 border-[#17152A] bg-white px-3 py-2 text-sm text-[#17152A] focus:outline-none"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block font-pixel text-[9px] text-[#17152A]">OUTCOME TYPE</label>
                <select
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value as OutcomeCategory)}
                  className="mt-1.5 w-full border-2 border-[#17152A] bg-white px-2.5 py-2 text-xs font-semibold text-[#17152A]"
                >
                  {OUTCOME_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-pixel text-[9px] text-[#17152A]">CURIOSITY THEME</label>
                <select
                  value={customThread}
                  onChange={(e) => setCustomThread(e.target.value as CuriosityThreadId)}
                  className="mt-1.5 w-full border-2 border-[#17152A] bg-white px-2.5 py-2 text-xs font-semibold text-[#17152A]"
                >
                  {CURIOSITY_THREAD_ORDER.map((tid) => (
                    <option key={tid} value={tid}>
                      {CURIOSITY_THREADS[tid].shortLabel}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block font-pixel text-[9px] text-[#17152A]">
                WHY THIS MATTERS TO YOU
              </label>
              <textarea
                rows={2}
                value={customSummary}
                onChange={(e) => setCustomSummary(e.target.value)}
                placeholder="What would success actually look like for you?"
                className="mt-1.5 w-full border-2 border-[#17152A] bg-white px-3 py-2 text-xs text-[#17152A] focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-pixel text-[9px] text-[#17152A]">
                STEPS / CHECKPOINTS (ONE PER LINE)
              </label>
              <textarea
                rows={3}
                value={customMilestonesRaw}
                onChange={(e) => setCustomMilestonesRaw(e.target.value)}
                className="mt-1.5 w-full border-2 border-[#17152A] bg-white px-3 py-2 text-xs text-[#17152A] focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                className="bg-[#38204F] px-4 py-2 font-pixel text-[10px] text-[#FFF2D8] pixel-btn"
              >
                CANCEL
              </button>
              <button
                type="submit"
                className="bg-[#D7FF43] px-4 py-2 font-pixel text-[10px] font-bold text-[#17152A] pixel-btn"
              >
                PIN TO BOARD
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Combine Two Possibilities */}
      {showCombineModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#17152A]/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Combine Two Possibilities"
        >
          <form
            onSubmit={handleSubmitCombine}
            className="w-full max-w-lg bg-[#FFF2D8] p-5 sm:p-6 text-[#17152A] pixel-panel-lime space-y-4"
          >
            <div className="flex items-center justify-between border-b-2 border-[#17152A] pb-3">
              <div>
                <div className="font-pixel text-[9px] text-[#3155F5]">SYNTHESIZE YOUR OWN PATH</div>
                <h2 className="font-display text-xl font-bold">Combine Two Directions</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCombineModal(false)}
                className="bg-[#FF665E] p-1.5 text-[#17152A] pixel-btn"
                aria-label="Close combine modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block font-pixel text-[9px] text-[#17152A]">FIRST DIRECTION</label>
                <select
                  value={combineIdA}
                  onChange={(e) => setCombineIdA(e.target.value)}
                  className="mt-1.5 w-full border-2 border-[#17152A] bg-white px-2.5 py-2 text-xs font-semibold text-[#17152A]"
                >
                  {allItems
                    .filter((i) => i.stage !== 'paused')
                    .map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.title}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block font-pixel text-[9px] text-[#17152A]">SECOND DIRECTION</label>
                <select
                  value={combineIdB}
                  onChange={(e) => setCombineIdB(e.target.value)}
                  className="mt-1.5 w-full border-2 border-[#17152A] bg-white px-2.5 py-2 text-xs font-semibold text-[#17152A]"
                >
                  {allItems
                    .filter((i) => i.stage !== 'paused')
                    .map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.title}
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block font-pixel text-[9px] text-[#17152A]">COMBINED AMBITION NAME</label>
              <input
                type="text"
                value={combineTitle}
                onChange={(e) => setCombineTitle(e.target.value)}
                placeholder="e.g., Community Design & Civic Tech Collective"
                className="mt-1.5 w-full border-2 border-[#17152A] bg-white px-3 py-2 text-sm text-[#17152A] focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-pixel text-[9px] text-[#17152A]">OUTCOME TYPE</label>
              <select
                value={combineCategory}
                onChange={(e) => setCombineCategory(e.target.value as OutcomeCategory)}
                className="mt-1.5 w-full border-2 border-[#17152A] bg-white px-2.5 py-2 text-xs font-semibold text-[#17152A]"
              >
                {OUTCOME_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-pixel text-[9px] text-[#17152A]">HOW THEY CONNECT</label>
              <textarea
                rows={2}
                value={combineSummary}
                onChange={(e) => setCombineSummary(e.target.value)}
                placeholder="Describe how blending these two paths creates something uniquely yours."
                className="mt-1.5 w-full border-2 border-[#17152A] bg-white px-3 py-2 text-xs text-[#17152A] focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCombineModal(false)}
                className="bg-[#38204F] px-4 py-2 font-pixel text-[10px] text-[#FFF2D8] pixel-btn"
              >
                CANCEL
              </button>
              <button
                type="submit"
                disabled={combineIdA === combineIdB}
                className="bg-[#D7FF43] px-4 py-2 font-pixel text-[10px] font-bold text-[#17152A] pixel-btn disabled:opacity-45"
              >
                COMBINE PATHS
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
