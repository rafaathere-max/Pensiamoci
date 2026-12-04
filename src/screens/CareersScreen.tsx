import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  Building2,
  CheckCircle2,
  Compass,
  Hammer,
  Sparkles,
} from 'lucide-react';
import {
  CareerOpportunity,
  CareerPath,
  GameState,
  ReputationDomain,
  SkillId,
} from '../types/game';
import { CAREER_OPPORTUNITIES } from '../data/careers';
import { ASSETS, CITIES } from '../data/world';
import { SKILLS } from '../data/skills';
import { ShiftTactic } from '../engine/simulation';
import { TacticalShiftModal } from '../components/TacticalShiftModal';

interface CareersScreenProps {
  state: GameState;
  onPursue: (opportunityId: string) => void;
  onExecuteSession: (opportunityId: string, tactic?: ShiftTactic) => void;
  onStepDown: (opportunityId: string) => void;
}

const PATH_TABS: { id: CareerPath | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'employment', label: 'Jobs' },
  { id: 'freelancing', label: 'Freelance' },
  { id: 'entrepreneurship', label: 'Ventures' },
  { id: 'business', label: 'Business' },
  { id: 'independent', label: 'Indie' },
];

export const CareersScreen: React.FC<CareersScreenProps> = ({
  state,
  onPursue,
  onExecuteSession,
  onStepDown,
}) => {
  const [activeTab, setActiveTab] = useState<CareerPath | 'all'>('all');
  const [selectedOppId, setSelectedOppId] = useState<string>(
    state.activeCareers[0]?.opportunityId ?? CAREER_OPPORTUNITIES[0].id
  );
  const [activeShiftOpp, setActiveShiftOpp] = useState<CareerOpportunity | null>(null);

  const filtered = useMemo(
    () => CAREER_OPPORTUNITIES.filter((o) => activeTab === 'all' || o.path === activeTab),
    [activeTab]
  );

  const selectedOpp =
    CAREER_OPPORTUNITIES.find((o) => o.id === selectedOppId) ??
    filtered[0] ??
    CAREER_OPPORTUNITIES[0];

  const getMissing = (opp: CareerOpportunity) => {
    const missingSkills = (Object.keys(opp.requiredSkills) as SkillId[]).filter(
      (s) => state.skills[s].level < (opp.requiredSkills[s] ?? 0)
    );
    const missingAssets = (opp.requiredAssets ?? []).filter(
      (a) => !state.assets.includes(a)
    );
    const missingRep = (
      Object.keys(opp.requiredReputation ?? {}) as ReputationDomain[]
    ).filter((d) => state.reputation[d] < (opp.requiredReputation?.[d] ?? 0));
    const missingMoney =
      opp.startupCost && state.money < opp.startupCost ? opp.startupCost : 0;
    return {
      missingSkills,
      missingAssets,
      missingRep,
      missingMoney,
      ready:
        missingSkills.length === 0 &&
        missingAssets.length === 0 &&
        missingRep.length === 0 &&
        missingMoney === 0,
    };
  };

  const selectedActive = state.activeCareers.find(
    (c) => c.opportunityId === selectedOpp.id
  );
  const selectedReadiness = getMissing(selectedOpp);

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Calm Unboxed Header */}
      <div className="flex flex-col gap-3 border-b border-[#C8B8FF]/15 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-xs font-mono text-[#FF9B42] tabular-nums">
            Work &amp; Ventures · Market Demand {Math.round(state.modifiers.marketDemandMultiplier * 100)}%
            {state.modifiers.hiringFreezeActive ? ' · Corporate Hiring Slowdown' : ''}
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#FFF2D8]">
            Career &amp; Opportunity Board
          </h1>
        </div>

        {/* Route Filter Bar */}
        <div className="flex flex-wrap gap-1.5">
          {PATH_TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 text-xs font-bold pixel-btn whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-[#D7FF43] text-[#17152A]'
                  : 'bg-[#38204F] text-[#C8B8FF] hover:text-[#FFF2D8]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Compact Active Commitments Strip (if player holds active roles) */}
      {state.activeCareers.length > 0 && (
        <section className="bg-[#38204F]/65 p-4 pixel-panel-lime space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-pixel text-[10px] text-[#D7FF43]">
              YOUR ACTIVE ROLES ({state.activeCareers.length})
            </span>
            <span className="text-[#C8B8FF]">Pick a shift to earn cash or step away anytime</span>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {state.activeCareers.map((ac) => {
              const opp = CAREER_OPPORTUNITIES.find((o) => o.id === ac.opportunityId);
              return (
                <div
                  key={ac.opportunityId}
                  className="flex items-center justify-between gap-3 bg-[#17152A] p-3.5 pixel-panel"
                >
                  <div className="min-w-0">
                    <div className="font-display text-sm font-bold text-[#FFF2D8] truncate">
                      {ac.title}
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-[#C8B8FF] tabular-nums">
                      {ac.status === 'interview_scheduled'
                        ? `Interview Day ${ac.interviewDay}`
                        : `~$${ac.dailyIncomePotential}/shift · ${ac.sessionsCompleted} done`}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {ac.status === 'active' && (
                      <button
                        onClick={() => {
                          if (opp) setActiveShiftOpp(opp);
                          else onExecuteSession(ac.opportunityId);
                        }}
                        className="bg-[#D7FF43] px-3 py-2 font-pixel text-[10px] font-bold text-[#17152A] pixel-btn whitespace-nowrap"
                      >
                        WORK SHIFT
                      </button>
                    )}
                    <button
                      onClick={() => onStepDown(ac.opportunityId)}
                      className="bg-[#38204F] px-2.5 py-2 text-[11px] font-semibold text-[#FF665E] pixel-btn whitespace-nowrap"
                    >
                      Leave
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Master-Detail Opportunity Board */}
      <div className="grid gap-5 lg:grid-cols-12 items-start">
        {/* Left: Quiet Scannable Listing Rows */}
        <div className="lg:col-span-5 space-y-2">
          {filtered.map((opp) => {
            const isSelected = selectedOpp.id === opp.id;
            const isActive = state.activeCareers.some((c) => c.opportunityId === opp.id);
            const readiness = getMissing(opp);
            const icon =
              opp.path === 'employment' ? (
                <Briefcase className="h-3.5 w-3.5 text-[#51DDF2]" />
              ) : opp.path === 'business' ? (
                <Building2 className="h-3.5 w-3.5 text-[#FF9B42]" />
              ) : opp.path === 'entrepreneurship' ? (
                <Sparkles className="h-3.5 w-3.5 text-[#D7FF43]" />
              ) : opp.path === 'freelancing' ? (
                <Hammer className="h-3.5 w-3.5 text-[#D7FF43]" />
              ) : (
                <Compass className="h-3.5 w-3.5 text-[#C8B8FF]" />
              );

            return (
              <button
                key={opp.id}
                onClick={() => setSelectedOppId(opp.id)}
                className={`flex w-full items-center justify-between gap-3 p-3.5 text-left transition-colors ${
                  isSelected
                    ? 'bg-[#3155F5] text-[#FFF2D8] pixel-panel-lime'
                    : 'bg-[#17152A] text-[#FFF2D8] pixel-panel hover:bg-[#38204F]/75'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#C8B8FF]">
                    {icon}
                    <span>{CITIES[opp.cityId].name}</span>
                    <span>·</span>
                    <span>{opp.path}</span>
                  </div>
                  <div className="mt-1 font-display text-sm font-bold truncate">
                    {opp.title}
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="font-mono text-xs font-bold text-[#D7FF43] tabular-nums">
                    {opp.compensationText}
                  </div>
                  <div
                    className={`mt-0.5 text-[10px] font-semibold ${
                      isActive
                        ? 'text-[#D7FF43]'
                        : readiness.ready
                        ? 'text-[#51DDF2]'
                        : 'text-[#FF9B42]'
                    }`}
                  >
                    {isActive ? 'Active' : readiness.ready ? 'Eligible' : 'Needs prep'}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: Single Focused Opportunity Detail */}
        <aside className="lg:col-span-7 bg-[#FFF2D8] p-5 sm:p-6 text-[#17152A] pixel-panel space-y-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#38204F] tabular-nums">
              <span>
                {CITIES[selectedOpp.cityId].name} · {selectedOpp.organization}
              </span>
              <span className="font-bold text-[#3155F5]">{selectedOpp.compensationText}</span>
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold text-[#17152A]">
              {selectedOpp.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#17152A]/85">
              {selectedOpp.description}
            </p>
          </div>

          {/* Clear Time & Requirements Breakdown */}
          <div className="grid gap-3 sm:grid-cols-2 text-xs">
            <div className="border-2 border-[#17152A] bg-white p-3.5 space-y-1.5">
              <div className="font-pixel text-[9px] text-[#3155F5]">EFFORT PER SHIFT</div>
              <div className="font-mono text-sm font-bold tabular-nums">
                {selectedOpp.timeHoursPerSession} hrs · -{selectedOpp.energyPerSession} Energy
              </div>
              {selectedOpp.startupCost && (
                <div className="font-mono font-bold text-[#C65102] tabular-nums">
                  Startup capital needed: ${selectedOpp.startupCost}
                </div>
              )}
            </div>

            <div className="border-2 border-[#17152A] bg-white p-3.5 space-y-1.5">
              <div className="font-pixel text-[9px] text-[#3155F5]">REQUIREMENTS</div>
              <ul className="space-y-1">
                {(Object.keys(selectedOpp.requiredSkills) as SkillId[]).map((s) => {
                  const reqLv = selectedOpp.requiredSkills[s] ?? 0;
                  const met = state.skills[s].level >= reqLv;
                  return (
                    <li
                      key={s}
                      className={met ? 'text-[#17152A]' : 'font-semibold text-[#C62828]'}
                    >
                      {met ? '✓' : '·'} {SKILLS[s].name} Lv.{reqLv} (you: Lv.{state.skills[s].level})
                    </li>
                  );
                })}
                {(selectedOpp.requiredAssets ?? []).map((a) => {
                  const met = state.assets.includes(a);
                  return (
                    <li
                      key={a}
                      className={met ? 'text-[#17152A]' : 'font-semibold text-[#C62828]'}
                    >
                      {met ? '✓' : '·'} {ASSETS[a]?.name ?? a}
                    </li>
                  );
                })}
                {(
                  Object.keys(selectedOpp.requiredReputation ?? {}) as ReputationDomain[]
                ).map((d) => {
                  const req = selectedOpp.requiredReputation?.[d] ?? 0;
                  const met = state.reputation[d] >= req;
                  return (
                    <li
                      key={d}
                      className={met ? 'text-[#17152A]' : 'font-semibold text-[#C62828]'}
                    >
                      {met ? '✓' : '·'} {d} standing {req}+ (now {state.reputation[d]})
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          {/* Primary Action */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#17152A]/15 pt-4">
            {selectedActive ? (
              <>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#3155F5]">
                  <CheckCircle2 className="h-4 w-4" />
                  {selectedActive.status === 'interview_scheduled'
                    ? `Interview scheduled for Day ${selectedActive.interviewDay}`
                    : `Active route (${selectedActive.sessionsCompleted} shifts completed)`}
                </span>
                {selectedActive.status === 'active' && (
                  <button
                    onClick={() => setActiveShiftOpp(selectedOpp)}
                    className="bg-[#D7FF43] px-5 py-2.5 font-pixel text-[11px] font-bold text-[#17152A] pixel-btn"
                  >
                    RUN WORK SESSION
                  </button>
                )}
              </>
            ) : (
              <>
                <span className="text-xs text-[#17152A]/75">
                  {selectedReadiness.ready
                    ? 'You meet all requirements for this path.'
                    : 'Build missing skills or gear first—no rush.'}
                </span>
                <button
                  onClick={() => onPursue(selectedOpp.id)}
                  className="bg-[#3155F5] px-5 py-2.5 font-pixel text-[11px] font-bold text-[#FFF2D8] pixel-btn hover:bg-[#D7FF43] hover:text-[#17152A]"
                >
                  {selectedOpp.path === 'employment' ? 'APPLY NOW' : 'START ROUTE'}
                </button>
              </>
            )}
          </div>
        </aside>
      </div>

      <TacticalShiftModal
        open={Boolean(activeShiftOpp)}
        opportunity={activeShiftOpp}
        state={state}
        onClose={() => setActiveShiftOpp(null)}
        onSelectTactic={(tactic) => {
          if (!activeShiftOpp) return;
          onExecuteSession(activeShiftOpp.id, tactic);
          setActiveShiftOpp(null);
        }}
      />
    </div>
  );
};
