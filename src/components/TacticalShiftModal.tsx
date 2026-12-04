import React from 'react';
import { Clock, ShieldCheck, Sparkles, TrendingUp, X, Zap } from 'lucide-react';
import { CareerOpportunity, GameState } from '../types/game';
import { ShiftTactic } from '../engine/simulation';

interface TacticalShiftModalProps {
  open: boolean;
  opportunity: CareerOpportunity | null;
  state: GameState;
  onSelectTactic: (tactic: ShiftTactic) => void;
  onClose: () => void;
}

const SCENARIO_PROMPT_BY_PATH: Record<string, string> = {
  employment:
    'Two requests hit your desk before closing: a messy edge case nobody documented cleanly, and standard queue targets.',
  freelancing:
    'Halfway through the sprint, the client asks for slightly sharper edge-case polish before wrapping up.',
  business:
    'Peak afternoon foot traffic just tested your booth rhythm—how do you run today’s floor?',
  entrepreneurship:
    'Early adopters are giving noisy feedback while your prototype queue stacks up.',
  independent:
    'Fresh creative ideas are flowing, though you still have to deliver work on budget.',
};

export const TacticalShiftModal: React.FC<TacticalShiftModalProps> = ({
  open,
  opportunity,
  state,
  onSelectTactic,
  onClose,
}) => {
  if (!open || !opportunity) return null;

  const basePay = opportunity.payAmount;
  const demandMult =
    opportunity.path === 'employment' ? 1 : state.modifiers.marketDemandMultiplier;

  const tactics: {
    id: ShiftTactic;
    title: string;
    subtitle: string;
    payEstimate: number;
    energyCost: number;
    hours: number;
    upside: string;
    accent: string;
  }[] = [
    {
      id: 'steady',
      title: 'Thorough Quality Check',
      subtitle: 'Verify details cleanly before signing off.',
      payEstimate: Math.round(basePay * demandMult),
      energyCost: opportunity.energyPerSession,
      hours: opportunity.timeHoursPerSession,
      upside: '+3 Domain Rep · +4% Trust/Satisfaction · +26 XP',
      accent: 'border-[#51DDF2] bg-[#17152A]',
    },
    {
      id: 'sprint',
      title: 'Push Rush Output (+25% Pay)',
      subtitle: 'Absorb extra strain to clear backlogged tickets fast.',
      payEstimate: Math.round(basePay * demandMult * 1.25),
      energyCost: opportunity.energyPerSession + 6,
      hours: opportunity.timeHoursPerSession,
      upside: '+25% Cash Payout · Higher fatigue (-6 EN extra)',
      accent: 'border-[#FF9B42] bg-[#17152A]',
    },
    {
      id: 'systemize',
      title: 'Build Reusable Checklist (-1 hr)',
      subtitle: 'Organize repeatable steps instead of rushing raw effort.',
      payEstimate: Math.round(basePay * demandMult * 0.9),
      energyCost: Math.max(8, opportunity.energyPerSession - 4),
      hours: Math.max(1, opportunity.timeHoursPerSession - 1),
      upside: '+3 Systems Thinking · +30 XP · Saves 1 hr & 4 EN',
      accent: 'border-[#D7FF43] bg-[#17152A]',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#17152A]/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Run tactical work session"
    >
      <div className="w-full max-w-2xl bg-[#38204F] p-5 sm:p-6 pixel-panel-lime">
        <div className="flex items-start justify-between gap-3 border-b-2 border-[#0B0A16] pb-3">
          <div>
            <div className="font-pixel text-[10px] text-[#FF9B42]">
              MID-SHIFT CHOICE · {opportunity.organization.toUpperCase()}
            </div>
            <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold text-[#FFF2D8]">
              {opportunity.title}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="bg-[#FF665E] p-1.5 text-[#17152A] pixel-btn"
            aria-label="Cancel session"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 bg-[#FFF2D8] p-3.5 text-xs sm:text-sm font-medium text-[#17152A] pixel-panel">
          {SCENARIO_PROMPT_BY_PATH[opportunity.path] ?? SCENARIO_PROMPT_BY_PATH.employment}
        </p>

        <div className="mt-4 space-y-3">
          {tactics.map((t) => {
            const enoughEnergy = state.energy >= t.energyCost;
            return (
              <button
                key={t.id}
                onClick={() => onSelectTactic(t.id)}
                disabled={!enoughEnergy}
                className={`w-full border-2 p-4 text-left transition-colors ${t.accent} ${
                  enoughEnergy
                    ? 'hover:bg-[#3155F5]/40 pixel-btn'
                    : 'opacity-50 cursor-not-allowed'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-display text-base font-bold text-[#FFF2D8]">
                    {t.title}
                  </div>
                  <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                    <span className="text-[#D7FF43] font-bold">~${t.payEstimate}</span>
                    <span className="inline-flex items-center gap-1 text-[#C8B8FF]">
                      <Clock className="h-3 w-3" /> {t.hours}h
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#FF9B42]">
                      <Zap className="h-3 w-3" /> -{t.energyCost}%
                    </span>
                  </div>
                </div>
                <p className="mt-1 text-xs text-[#C8B8FF]">{t.subtitle}</p>
                <div className="mt-2 inline-flex items-center gap-1.5 font-mono text-[11px] text-[#51DDF2]">
                  {t.id === 'steady' ? (
                    <ShieldCheck className="h-3.5 w-3.5" />
                  ) : t.id === 'sprint' ? (
                    <TrendingUp className="h-3.5 w-3.5 text-[#FF9B42]" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 text-[#D7FF43]" />
                  )}
                  <span>{t.upside}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
