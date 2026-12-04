import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Compass,
  DollarSign,
  EyeOff,
  HelpCircle,
  Sparkles,
  Zap,
} from 'lucide-react';
import { GameState, MeridianTutorialStep, ScreenId } from '../types/game';
import { SITUATIONS } from '../data/situations';

interface MeridianTutorialGuideProps {
  state: GameState;
  activeScreen: ScreenId;
  onSetStep: (step: MeridianTutorialStep) => void;
  onToggleActive: (active: boolean) => void;
  onFinishTutorial: () => void;
  onTestMeterAction: (kind: 'espresso' | 'rest_bench' | 'transit_board') => void;
  onNavigate: (screen: ScreenId) => void;
}

const STEP_ORDER: MeridianTutorialStep[] = [
  'welcome_city',
  'money_time_energy',
  'active_challenge',
  'suggested_approaches',
  'invent_strategy',
  'outcome_shown',
  'why_outcome_occurred',
];

export const MeridianTutorialGuide: React.FC<MeridianTutorialGuideProps> = ({
  state,
  activeScreen,
  onSetStep,
  onToggleActive,
  onFinishTutorial,
  onTestMeterAction,
  onNavigate,
}) => {
  const tut = state.meridianTutorial;
  if (!tut || !tut.started || tut.step === 'completed') return null;

  const stepIndex = Math.max(0, STEP_ORDER.indexOf(tut.step)) + 1;

  if (!tut.active) {
    return (
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 bg-[#38204F] px-4 py-2 text-xs text-[#FFF2D8] pixel-panel-cobalt">
        <div className="flex items-center gap-2">
          <Compass className="h-4 w-4 text-[#51DDF2]" />
          <span className="font-pixel text-[10px] text-[#51DDF2]">
            MERIDIAN MECHANICS GUIDE ({stepIndex}/7 PAUSED)
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onToggleActive(true)}
            className="bg-[#D7FF43] px-3 py-1 font-pixel text-[10px] font-bold text-[#17152A] pixel-btn"
          >
            RESUME GUIDE
          </button>
          <button
            onClick={onFinishTutorial}
            className="bg-[#17152A] px-2.5 py-1 font-pixel text-[10px] text-[#C8B8FF] pixel-btn"
          >
            DISMISS
          </button>
        </div>
      </div>
    );
  }

  const meridianChallenge =
    SITUATIONS.find((s) => s.id === 'sit_meridian_first_week' && state.activeSituationIds.includes(s.id)) ??
    SITUATIONS.find((s) => state.activeSituationIds.includes(s.id)) ??
    SITUATIONS.find((s) => s.id === 'sit_meridian_first_week');

  const lastDecision =
    state.decisions.find((d) => d.id === tut.lastDecisionId) ?? state.decisions[0] ?? null;

  return (
    <section
      aria-label="Meridian interactive mechanics guide"
      className="mb-4 bg-[#38204F] p-4 sm:p-5 text-[#FFF2D8] pixel-panel-lime"
    >
      {/* Top Progress Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#0B0A16] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="bg-[#D7FF43] px-2 py-0.5 font-pixel text-[10px] font-bold text-[#17152A]">
            MERIDIAN GUIDE · {stepIndex}/7
          </span>
          <span className="text-xs text-[#C8B8FF]">
            Mechanics overview — every real choice stays yours
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onToggleActive(false)}
            className="inline-flex items-center gap-1 bg-[#17152A] px-2.5 py-1 font-pixel text-[9px] text-[#51DDF2] pixel-btn"
          >
            <EyeOff className="h-3 w-3" />
            MINIMIZE
          </button>
          <button
            onClick={onFinishTutorial}
            className="bg-[#17152A] px-2.5 py-1 font-pixel text-[9px] text-[#C8B8FF] pixel-btn hover:text-[#FF665E]"
          >
            SKIP GUIDE
          </button>
        </div>
      </div>

      {/* Step 1: Welcome to Meridian */}
      {tut.step === 'welcome_city' && (
        <div className="mt-4 space-y-3">
          <h2 className="font-display text-xl font-bold text-[#FFF2D8]">
            1. Welcome to Meridian
          </h2>
          <p className="text-sm leading-relaxed text-[#FFF2D8]/90">
            You have crossed the bay into <strong>Meridian</strong>. Compared to Northgate, Meridian moves faster and costs more to stay in (~$18/day for meals vs. $11/day in Northgate), with three busy districts nearby: <strong>Grand Market</strong> (trade &amp; stalls), <strong>Foundry Lofts</strong> (startups &amp; freelance work), and <strong>Glassline Plaza</strong> (corporate offices).
          </p>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-xs text-[#51DDF2]">
              You can walk the map, enter buildings, or take the rail back to Northgate anytime.
            </span>
            <button
              onClick={() => onSetStep('money_time_energy')}
              className="inline-flex items-center gap-1.5 bg-[#D7FF43] px-4 py-2 font-pixel text-[10px] font-bold text-[#17152A] pixel-btn"
            >
              NEXT: CASH, CLOCK &amp; ENERGY
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Money, Time & Energy Small Interaction */}
      {tut.step === 'money_time_energy' && (
        <div className="mt-4 space-y-3">
          <h2 className="font-display text-xl font-bold text-[#FFF2D8]">
            2. How Money, Time &amp; Energy Work
          </h2>
          <p className="text-sm leading-relaxed text-[#FFF2D8]/90">
            Look at your top bar: every action trades between <strong>Cash ($)</strong>, the <strong>City Clock (HH:MM)</strong>, and your <strong>Energy (EN %)</strong>. When the clock passes midnight or you hit <strong>REST</strong>, a new day starts and daily food costs are deducted. Try one small station interaction below to watch all three update live:
          </p>

          <div className="grid gap-2.5 sm:grid-cols-3">
            <button
              onClick={() => onTestMeterAction('espresso')}
              className="bg-[#17152A] p-3 text-left text-[#FFF2D8] pixel-btn hover:bg-[#3155F5]"
            >
              <div className="font-display text-sm font-bold text-[#D7FF43]">
                Station Espresso
              </div>
              <div className="mt-1 flex flex-wrap gap-2 font-mono text-[11px] text-[#C8B8FF] tabular-nums">
                <span className="inline-flex items-center gap-0.5 text-[#FF665E]">
                  <DollarSign className="h-3 w-3" />-5
                </span>
                <span className="inline-flex items-center gap-0.5 text-[#51DDF2]">
                  <Clock className="h-3 w-3" />+15m
                </span>
                <span className="inline-flex items-center gap-0.5 text-[#D7FF43]">
                  <Zap className="h-3 w-3" />+8% EN
                </span>
              </div>
            </button>

            <button
              onClick={() => onTestMeterAction('rest_bench')}
              className="bg-[#17152A] p-3 text-left text-[#FFF2D8] pixel-btn hover:bg-[#3155F5]"
            >
              <div className="font-display text-sm font-bold text-[#51DDF2]">
                Platform Bench Pause
              </div>
              <div className="mt-1 flex flex-wrap gap-2 font-mono text-[11px] text-[#C8B8FF] tabular-nums">
                <span className="text-[#D7FF43]">$0</span>
                <span>+25m</span>
                <span className="text-[#D7FF43]">+6% EN</span>
              </div>
            </button>

            <button
              onClick={() => onTestMeterAction('transit_board')}
              className="bg-[#17152A] p-3 text-left text-[#FFF2D8] pixel-btn hover:bg-[#3155F5]"
            >
              <div className="font-display text-sm font-bold text-[#FF9B42]">
                Read Fare Map
              </div>
              <div className="mt-1 flex flex-wrap gap-2 font-mono text-[11px] text-[#C8B8FF] tabular-nums">
                <span className="text-[#FF665E]">-$2</span>
                <span>+10m</span>
                <span>-2% EN · +1 Civic</span>
              </div>
            </button>
          </div>

          {tut.lastMeterTestSummary && (
            <div className="bg-[#FFF2D8] p-3 text-xs font-medium text-[#17152A] pixel-panel">
              <span className="font-pixel text-[9px] text-[#3155F5]">LIVE RESULT: </span>
              {tut.lastMeterTestSummary}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-xs text-[#C8B8FF]">
              {tut.hasTestedMeters
                ? 'Notice how the top HUD updated immediately.'
                : 'Pick one small action above first to test the meters.'}
            </span>
            <button
              onClick={() => {
                onSetStep('active_challenge');
                if (activeScreen !== 'decisions') onNavigate('decisions');
              }}
              disabled={!tut.hasTestedMeters}
              className="inline-flex items-center gap-1.5 bg-[#D7FF43] px-4 py-2 font-pixel text-[10px] font-bold text-[#17152A] pixel-btn disabled:opacity-45"
            >
              NEXT: ACTIVE CHALLENGE
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Introduce Active Challenge */}
      {tut.step === 'active_challenge' && (
        <div className="mt-4 space-y-3">
          <h2 className="font-display text-xl font-bold text-[#FFF2D8]">
            3. Your Active Challenge
          </h2>
          <p className="text-sm leading-relaxed text-[#FFF2D8]/90">
            Entering Meridian triggered an active situation:{' '}
            <strong className="text-[#D7FF43]">
              {meridianChallenge?.title ?? 'Arrival in Meridian: Cost vs. Opportunity'}
            </strong>
            . Active challenges appear in the Decision Crossroads when your location, cash, or world events create a real tension to resolve. The brief below lays out <strong>What You Know</strong>, <strong>Constraints</strong>, and <strong>Resources</strong> currently on hand.
          </p>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex gap-2">
              {activeScreen !== 'decisions' && (
                <button
                  onClick={() => onNavigate('decisions')}
                  className="bg-[#3155F5] px-3.5 py-2 font-pixel text-[10px] font-bold text-[#FFF2D8] pixel-btn"
                >
                  OPEN DECISIONS SCREEN
                </button>
              )}
              <button
                onClick={() => onSetStep('money_time_energy')}
                className="bg-[#17152A] px-3 py-2 font-pixel text-[10px] text-[#C8B8FF] pixel-btn"
              >
                BACK
              </button>
            </div>
            <button
              onClick={() => {
                if (activeScreen !== 'decisions') onNavigate('decisions');
                onSetStep('suggested_approaches');
              }}
              className="inline-flex items-center gap-1.5 bg-[#D7FF43] px-4 py-2 font-pixel text-[10px] font-bold text-[#17152A] pixel-btn"
            >
              NEXT: SUGGESTED APPROACHES
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Explain Suggested Approaches */}
      {tut.step === 'suggested_approaches' && (
        <div className="mt-4 space-y-3">
          <h2 className="font-display text-xl font-bold text-[#FFF2D8]">
            4. How Suggested Approaches Work
          </h2>
          <p className="text-sm leading-relaxed text-[#FFF2D8]/90">
            Under <strong>Possible Approaches</strong> below, each card shows a ready-to-run option along with its exact <strong>Time (h)</strong>, <strong>Energy (EN)</strong>, <strong>Cash ($)</strong> cost, and <strong>Risk level</strong>. None of them is secretly flagged as &ldquo;right&rdquo; or &ldquo;wrong&rdquo;—each trades resources differently depending on what you want next.
          </p>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex gap-2">
              {activeScreen !== 'decisions' && (
                <button
                  onClick={() => onNavigate('decisions')}
                  className="bg-[#3155F5] px-3.5 py-2 font-pixel text-[10px] font-bold text-[#FFF2D8] pixel-btn"
                >
                  OPEN DECISIONS SCREEN
                </button>
              )}
              <button
                onClick={() => onSetStep('active_challenge')}
                className="bg-[#17152A] px-3 py-2 font-pixel text-[10px] text-[#C8B8FF] pixel-btn"
              >
                BACK
              </button>
            </div>
            <button
              onClick={() => {
                if (activeScreen !== 'decisions') onNavigate('decisions');
                onSetStep('invent_strategy');
              }}
              className="inline-flex items-center gap-1.5 bg-[#D7FF43] px-4 py-2 font-pixel text-[10px] font-bold text-[#17152A] pixel-btn"
            >
              NEXT: INVENT A STRATEGY
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Step 5: Let the Player Invent a Strategy (or choose on their own!) */}
      {tut.step === 'invent_strategy' && (
        <div className="mt-4 space-y-3">
          <h2 className="font-display text-xl font-bold text-[#FFF2D8]">
            5. Invent Your Own Strategy (Your Decision)
          </h2>
          <p className="text-sm leading-relaxed text-[#FFF2D8]/90">
            Below the suggested cards is <strong>Invent Your Own Third-Door Strategy</strong>. You can write any concrete plan in plain language (who you will talk to, where you will go, or what tool/skill you will use), and the engine checks whether you have the cash, energy, and equipment to run it.
          </p>
          <div className="bg-[#17152A] px-3.5 py-2.5 text-xs text-[#51DDF2] pixel-panel">
            <Sparkles className="mr-1.5 inline h-3.5 w-3.5 text-[#D7FF43]" />
            <strong>Over to you:</strong> This guide will not decide for you. Submit your own written strategy—or select any approach card on the Decisions screen—to advance to the outcome breakdown.
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex gap-2">
              {activeScreen !== 'decisions' && (
                <button
                  onClick={() => onNavigate('decisions')}
                  className="bg-[#3155F5] px-3.5 py-2 font-pixel text-[10px] font-bold text-[#FFF2D8] pixel-btn"
                >
                  GO TO DECISIONS SCREEN
                </button>
              )}
              <button
                onClick={() => onSetStep('suggested_approaches')}
                className="bg-[#17152A] px-3 py-2 font-pixel text-[10px] text-[#C8B8FF] pixel-btn"
              >
                BACK
              </button>
            </div>
            <span className="font-pixel text-[9px] text-[#FF9B42]">
              WAITING FOR YOUR DECISION ON THE CHALLENGE BELOW
            </span>
          </div>
        </div>
      )}

      {/* Step 6: Show What Happened After Their Decision */}
      {tut.step === 'outcome_shown' && (
        <div className="mt-4 space-y-3">
          <h2 className="font-display text-xl font-bold text-[#FFF2D8]">
            6. What Happened After Your Decision
          </h2>
          {lastDecision ? (
            <div className="bg-[#FFF2D8] p-4 text-[#17152A] space-y-2 pixel-panel">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums">
                <span className="bg-[#38204F] px-2 py-0.5 font-pixel text-[9px] text-[#D7FF43]">
                  {lastDecision.mode === 'custom' ? 'YOUR CUSTOM STRATEGY' : 'CHOSEN APPROACH'}
                </span>
                <span className="font-bold text-[#3155F5]">
                  {lastDecision.moneyDelta >= 0
                    ? `+$${lastDecision.moneyDelta}`
                    : `-$${Math.abs(lastDecision.moneyDelta)}`}{' '}
                  · {lastDecision.timeSpentHours}h · {lastDecision.energyDelta} EN
                </span>
              </div>
              <div className="font-display text-base font-bold text-[#17152A]">
                &ldquo;{lastDecision.playerProposal}&rdquo;
              </div>
              <p className="text-sm leading-relaxed text-[#17152A]/90">
                {lastDecision.outcomeText}
              </p>
              <div className="text-xs text-[#38204F]">
                This result is now saved in your <strong>Field Journal</strong> and <strong>Thinking Profile</strong>.
              </div>
            </div>
          ) : (
            <p className="text-sm text-[#C8B8FF]">
              Your decision was recorded and your resources updated cleanly.
            </p>
          )}

          <div className="flex justify-end pt-1">
            <button
              onClick={() => onSetStep('why_outcome_occurred')}
              className="inline-flex items-center gap-1.5 bg-[#D7FF43] px-4 py-2 font-pixel text-[10px] font-bold text-[#17152A] pixel-btn"
            >
              NEXT: WHY THIS HAPPENED
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Step 7: Explain Why the Outcome Occurred */}
      {tut.step === 'why_outcome_occurred' && (
        <div className="mt-4 space-y-3">
          <h2 className="font-display text-xl font-bold text-[#FFF2D8]">
            7. Why That Outcome Occurred
          </h2>
          <p className="text-xs text-[#C8B8FF]">
            Here are the exact simulation rules and resource factors behind what just happened:
          </p>
          <ul className="space-y-2 bg-[#17152A] p-4 text-xs sm:text-sm text-[#FFF2D8] pixel-panel">
            {(tut.lastOutcomeExplanation && tut.lastOutcomeExplanation.length > 0
              ? tut.lastOutcomeExplanation
              : [
                  'Your decision spent real clock hours, energy, and any upfront cash required.',
                  'The simulation checked feasibility, your current skill depth, and local city conditions before calculating the result.',
                ]
            ).map((line, i) => (
              <li key={i} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#51DDF2]" />
                <span>{line}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="inline-flex items-center gap-1.5 text-xs text-[#C8B8FF]">
              <HelpCircle className="h-3.5 w-3.5 text-[#51DDF2]" />
              You can tap <strong>What&rsquo;s happening?</strong> in the top bar on any screen anytime.
            </span>
            <button
              onClick={onFinishTutorial}
              className="bg-[#D7FF43] px-4 py-2 font-pixel text-[10px] font-bold text-[#17152A] pixel-btn"
            >
              FINISH GUIDE &amp; EXPLORE MERIDIAN
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
