import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Compass,
  FileSearch,
  GitFork,
  History,
  Send,
  Sparkles,
} from 'lucide-react';
import { GameState, SituationDefinition, SuggestedAction } from '../types/game';
import { SITUATIONS } from '../data/situations';
import { ASSETS } from '../data/world';
import { CustomEvaluationResult } from '../engine/decisionEvaluator';

interface DecisionCentreScreenProps {
  state: GameState;
  onResolveSuggested: (
    situation: SituationDefinition,
    action: SuggestedAction,
    lessonText: string
  ) => void;
  onResolveCustom: (
    situation: SituationDefinition,
    proposalText: string,
    lessonText: string
  ) => CustomEvaluationResult;
}

type EncounterTab = 'brief' | 'approaches' | 'custom';
type TopMode = 'active' | 'history';

export const DecisionCentreScreen: React.FC<DecisionCentreScreenProps> = ({
  state,
  onResolveSuggested,
  onResolveCustom,
}) => {
  const activeSituations = SITUATIONS.filter((s) =>
    state.activeSituationIds.includes(s.id)
  );
  const [topMode, setTopMode] = useState<TopMode>('active');
  const [selectedId, setSelectedId] = useState<string>(
    activeSituations[0]?.id ?? SITUATIONS[0].id
  );
  const [encounterTab, setEncounterTab] = useState<EncounterTab>('brief');
  const [customText, setCustomText] = useState('');
  const [lessonText, setLessonText] = useState('');
  const [showNoteField, setShowNoteField] = useState(false);
  const [lastEval, setLastEval] = useState<CustomEvaluationResult | null>(null);

  const tutStep = state.meridianTutorial?.active ? state.meridianTutorial.step : null;

  useEffect(() => {
    if (
      state.activeSituationIds.includes('sit_meridian_first_week') &&
      state.meridianTutorial?.active
    ) {
      setSelectedId('sit_meridian_first_week');
      setTopMode('active');
    } else if (!activeSituations.some((s) => s.id === selectedId) && activeSituations[0]) {
      setSelectedId(activeSituations[0].id);
    }
  }, [state.activeSituationIds, state.meridianTutorial?.active]);

  useEffect(() => {
    if (tutStep === 'active_challenge') {
      setTopMode('active');
      setEncounterTab('brief');
    } else if (tutStep === 'suggested_approaches') {
      setTopMode('active');
      setEncounterTab('approaches');
    } else if (tutStep === 'invent_strategy') {
      setTopMode('active');
      setEncounterTab('custom');
    }
  }, [tutStep]);

  const selectedSit =
    activeSituations.find((s) => s.id === selectedId) ?? activeSituations[0] ?? null;

  const handleSubmitCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSit) return;
    const result = onResolveCustom(selectedSit, customText, lessonText);
    setLastEval(result);
    if (result.feasible) {
      setCustomText('');
      setLessonText('');
      setShowNoteField(false);
    }
  };

  const ownedAssetChips = state.assets
    .map((id) => ASSETS[id]?.name)
    .filter(Boolean)
    .slice(0, 3);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Calm Unboxed Header + Active vs Past Switch */}
      <div className="flex flex-col gap-4 border-b border-[#C8B8FF]/15 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-xs font-mono text-[#D7FF43]">
            Third-Door Crossroads · Step-by-Step Decision Desk
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#FFF2D8]">
            {topMode === 'active' ? 'Decisions & Challenges' : 'Past Decisions'}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setTopMode('active')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold pixel-btn whitespace-nowrap ${
              topMode === 'active'
                ? 'bg-[#D7FF43] text-[#17152A]'
                : 'bg-[#38204F] text-[#C8B8FF]'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            Active ({activeSituations.length})
          </button>
          <button
            onClick={() => setTopMode('history')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold pixel-btn whitespace-nowrap ${
              topMode === 'history'
                ? 'bg-[#3155F5] text-[#FFF2D8]'
                : 'bg-[#38204F] text-[#C8B8FF]'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            History ({state.decisions.length})
          </button>
        </div>
      </div>

      {/* VIEW A: Active Dilemma Focus (One Challenge at a Time) */}
      {topMode === 'active' && (
        <>
          {activeSituations.length === 0 ? (
            <div className="bg-[#38204F]/65 p-8 text-center pixel-panel">
              <Compass className="mx-auto h-8 w-8 text-[#D7FF43]" />
              <h2 className="mt-3 font-display text-xl font-bold text-[#FFF2D8]">
                No Active Dilemmas Right Now
              </h2>
              <p className="mt-2 mx-auto max-w-md text-sm text-[#C8B8FF]">
                Walk Northgate or Meridian, talk with residents, take shifts, or rest overnight for new crossroads to appear.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Show clean switcher ONLY if more than 1 dilemma is active */}
              {activeSituations.length > 1 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-[#C8B8FF]">Choose dilemma:</span>
                  {activeSituations.map((sit) => {
                    const active = selectedSit?.id === sit.id;
                    return (
                      <button
                        key={sit.id}
                        onClick={() => {
                          setSelectedId(sit.id);
                          setLastEval(null);
                          setEncounterTab('brief');
                        }}
                        className={`px-3 py-1.5 text-xs font-bold pixel-btn whitespace-nowrap ${
                          active
                            ? 'bg-[#3155F5] text-[#FFF2D8]'
                            : 'bg-[#17152A] text-[#C8B8FF] hover:text-[#FFF2D8]'
                        }`}
                      >
                        {sit.title}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Focused Single Encounter Card */}
              {selectedSit && (
                <div className="bg-[#FFF2D8] p-5 sm:p-7 text-[#17152A] pixel-panel space-y-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#38204F]">
                      <span>{selectedSit.category}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          selectedSit.urgency === 'Pressing'
                            ? 'font-bold text-[#C62828]'
                            : 'font-bold text-[#3155F5]'
                        }
                      >
                        {selectedSit.urgency}
                      </span>
                    </div>
                    <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#17152A]">
                      {selectedSit.title}
                    </h2>
                  </div>

                  {/* Calm 3-Step Flow Selector */}
                  <div className="grid grid-cols-3 gap-2 border-y border-[#17152A]/15 py-2.5">
                    <button
                      onClick={() => setEncounterTab('brief')}
                      className={`flex items-center justify-center gap-1.5 px-2.5 py-2 font-pixel text-[9px] sm:text-[10px] pixel-btn whitespace-nowrap ${
                        encounterTab === 'brief'
                          ? 'bg-[#17152A] text-[#D7FF43]'
                          : 'bg-white text-[#17152A]'
                      }`}
                    >
                      <FileSearch className="h-3.5 w-3.5 shrink-0" />
                      <span>1. CLUES</span>
                    </button>
                    <button
                      onClick={() => setEncounterTab('approaches')}
                      className={`flex items-center justify-center gap-1.5 px-2.5 py-2 font-pixel text-[9px] sm:text-[10px] pixel-btn whitespace-nowrap ${
                        encounterTab === 'approaches'
                          ? 'bg-[#3155F5] text-[#FFF2D8]'
                          : 'bg-white text-[#17152A]'
                      }`}
                    >
                      <GitFork className="h-3.5 w-3.5 shrink-0" />
                      <span>2. OPTIONS ({selectedSit.suggestedActions.length})</span>
                    </button>
                    <button
                      onClick={() => setEncounterTab('custom')}
                      className={`flex items-center justify-center gap-1.5 px-2.5 py-2 font-pixel text-[9px] sm:text-[10px] pixel-btn whitespace-nowrap ${
                        encounterTab === 'custom'
                          ? 'bg-[#D7FF43] text-[#17152A]'
                          : 'bg-white text-[#17152A]'
                      }`}
                    >
                      <Sparkles className="h-3.5 w-3.5 shrink-0" />
                      <span>3. INVENT OWN</span>
                    </button>
                  </div>

                  {/* STAGE 1: Understand What's Happening */}
                  {encounterTab === 'brief' && (
                    <div className="space-y-4">
                      <p className="text-sm sm:text-base leading-relaxed text-[#17152A]/90">
                        {selectedSit.description}
                      </p>

                      <div className="grid gap-3 sm:grid-cols-2 text-xs">
                        <div className="bg-[#17152A] p-4 text-[#FFF2D8]">
                          <div className="font-pixel text-[10px] text-[#51DDF2]">
                            WHAT YOU KNOW &amp; CONSTRAINTS
                          </div>
                          <ul className="mt-2 space-y-1.5 text-[#FFF2D8]/90">
                            {selectedSit.availableInfo.map((info) => (
                              <li key={info}>· {info}</li>
                            ))}
                            {selectedSit.knownConstraints.map((con) => (
                              <li key={con} className="text-[#FF9B42]">
                                · Limit: {con}
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="bg-[#17152A] p-4 text-[#FFF2D8]">
                          <div className="font-pixel text-[10px] text-[#D7FF43]">
                            USEFUL LEVERAGE &amp; QUESTION
                          </div>
                          <ul className="mt-2 space-y-1.5 text-[#C8B8FF]">
                            {selectedSit.relevantResourcesHint.map((res) => (
                              <li key={res}>· {res}</li>
                            ))}
                          </ul>
                          {selectedSit.reflectionQuestions[0] && (
                            <p className="mt-3 border-t border-[#C8B8FF]/20 pt-2.5 text-[#D7FF43]">
                              Ask yourself: {selectedSit.reflectionQuestions[0]}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap justify-end gap-2.5 pt-2">
                        <button
                          onClick={() => setEncounterTab('approaches')}
                          className="inline-flex items-center gap-1.5 bg-[#3155F5] px-4 py-2.5 font-pixel text-[10px] font-bold text-[#FFF2D8] pixel-btn"
                        >
                          NEXT: WEIGH OPTIONS
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => setEncounterTab('custom')}
                          className="inline-flex items-center gap-1.5 bg-[#D7FF43] px-4 py-2.5 font-pixel text-[10px] font-bold text-[#17152A] pixel-btn"
                        >
                          OR INVENT YOUR OWN
                          <Sparkles className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* STAGE 2: Suggested Paths */}
                  {encounterTab === 'approaches' && (
                    <div
                      className={`space-y-3 ${
                        tutStep === 'suggested_approaches'
                          ? 'ring-4 ring-[#3155F5] p-3 bg-[#3155F5]/5'
                          : ''
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-[#17152A]/80">
                          Each path uses real time, cash, and energy—none is pre-labeled &ldquo;right.&rdquo;
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowNoteField((v) => !v)}
                          className="font-semibold text-[#3155F5] hover:underline"
                        >
                          {showNoteField ? 'Hide hypothesis note' : '+ Add reasoning note'}
                        </button>
                      </div>

                      {showNoteField && (
                        <input
                          type="text"
                          value={lessonText}
                          onChange={(e) => setLessonText(e.target.value)}
                          placeholder="What assumption are you testing with this choice?"
                          className="w-full border-2 border-[#17152A] bg-white px-3.5 py-2 text-xs text-[#17152A] placeholder:text-[#17152A]/45 focus:outline-none"
                        />
                      )}

                      {selectedSit.suggestedActions.map((act) => (
                        <div
                          key={act.id}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-2 border-[#17152A] bg-white p-4"
                        >
                          <div>
                            <div className="font-display text-base font-bold text-[#17152A]">
                              {act.label}
                            </div>
                            <p className="mt-1 text-xs text-[#17152A]/75">{act.description}</p>
                            <div className="mt-2 flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#38204F] tabular-nums">
                              <span>{act.timeHours}h</span>
                              <span>·</span>
                              <span>
                                {act.energyCost < 0
                                  ? `+${Math.abs(act.energyCost)} EN`
                                  : `-${act.energyCost} EN`}
                              </span>
                              {act.moneyCost > 0 && (
                                <>
                                  <span>·</span>
                                  <span className="font-bold text-[#FF665E]">-${act.moneyCost}</span>
                                </>
                              )}
                              <span>·</span>
                              <span className="inline-flex items-center gap-1 font-sans font-semibold text-[#3155F5]">
                                <AlertTriangle className="h-3 w-3" />
                                Risk: {act.consequenceTier.replace('_', ' ')}
                              </span>
                            </div>
                          </div>

                          <button
                            onClick={() => {
                              onResolveSuggested(selectedSit, act, lessonText);
                              setLessonText('');
                              setShowNoteField(false);
                              setLastEval(null);
                            }}
                            className="shrink-0 bg-[#3155F5] px-4 py-2.5 font-pixel text-[10px] font-bold text-[#FFF2D8] pixel-btn hover:bg-[#D7FF43] hover:text-[#17152A] whitespace-nowrap"
                          >
                            CHOOSE PATH
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* STAGE 3: Custom Strategy Composer */}
                  {encounterTab === 'custom' && (
                    <form
                      onSubmit={handleSubmitCustom}
                      className={`space-y-3 bg-[#17152A] p-5 text-[#FFF2D8] pixel-panel-lime ${
                        tutStep === 'invent_strategy' ? 'ring-4 ring-[#D7FF43]' : ''
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label
                          htmlFor="custom-strategy"
                          className="flex items-center gap-2 font-pixel text-xs text-[#D7FF43]"
                        >
                          <Sparkles className="h-4 w-4" />
                          WRITE YOUR OWN THIRD-DOOR STRATEGY
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowNoteField((v) => !v)}
                          className="text-xs text-[#51DDF2] hover:underline"
                        >
                          {showNoteField ? 'Hide hypothesis note' : '+ Add hypothesis note'}
                        </button>
                      </div>

                      <p className="text-xs text-[#C8B8FF]">
                        Combine people you know, owned tools, barter, or low-cost experiments.
                        {ownedAssetChips.length > 0 && (
                          <span className="text-[#51DDF2]">
                            {' '}
                            On hand: {ownedAssetChips.join(', ')}.
                          </span>
                        )}
                      </p>

                      <textarea
                        id="custom-strategy"
                        rows={4}
                        value={customText}
                        onChange={(e) => setCustomText(e.target.value)}
                        placeholder="Example: Observe rush-hour queues at Grand Market for two hours, identify one bottle-neck stall owner, and propose a paid afternoon fix using my ledger."
                        className="w-full border-2 border-[#51DDF2]/50 bg-[#38204F]/70 px-4 py-3 text-sm text-[#FFF2D8] placeholder:text-[#C8B8FF]/50 focus:border-[#D7FF43] focus:outline-none"
                      />

                      {showNoteField && (
                        <input
                          id="lesson-input-custom"
                          type="text"
                          value={lessonText}
                          onChange={(e) => setLessonText(e.target.value)}
                          placeholder="Hypothesis: e.g., Testing whether buyers pay upfront for clearer counts"
                          className="w-full border-2 border-[#51DDF2]/40 bg-[#38204F]/60 px-3.5 py-2 text-xs text-[#FFF2D8] placeholder:text-[#C8B8FF]/45 focus:border-[#D7FF43] focus:outline-none"
                        />
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <span className="text-[11px] font-mono text-[#C8B8FF] tabular-nums">
                          Checked against real cash (${state.money}) and energy ({state.energy}%).
                        </span>
                        <button
                          type="submit"
                          className="inline-flex items-center gap-2 bg-[#D7FF43] px-5 py-2.5 font-pixel text-[11px] font-bold text-[#17152A] pixel-btn"
                        >
                          <Send className="h-3.5 w-3.5" />
                          TEST STRATEGY
                        </button>
                      </div>

                      {lastEval && (
                        <div
                          className={`mt-3 border-2 p-4 text-xs space-y-2 ${
                            lastEval.feasible
                              ? 'border-[#D7FF43] bg-[#38204F]'
                              : 'border-[#FF665E] bg-[#FF665E]/15'
                          }`}
                        >
                          <div className="flex items-center gap-2 font-display text-sm font-bold">
                            {lastEval.feasible ? (
                              <CheckCircle2 className="h-4 w-4 text-[#D7FF43]" />
                            ) : (
                              <AlertCircle className="h-4 w-4 text-[#FF665E]" />
                            )}
                            <span>
                              {lastEval.feasible
                                ? lastEval.detectedApproach
                                : `Missing Requirements: ${lastEval.detectedApproach}`}
                            </span>
                          </div>
                          <p className="text-[#FFF2D8] leading-relaxed">
                            {lastEval.feasibilityExplanation}
                          </p>
                          {lastEval.assumptionsHighlighted.length > 0 && (
                            <ul className="space-y-1 text-[#51DDF2]">
                              {lastEval.assumptionsHighlighted.map((a) => (
                                <li key={a}>· {a}</li>
                              ))}
                            </ul>
                          )}
                          {lastEval.missingRequirements.length > 0 && (
                            <ul className="space-y-1 text-[#FF9B42]">
                              {lastEval.missingRequirements.map((req) => (
                                <li key={req}>· {req}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                    </form>
                  )}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* VIEW B: Recorded Decisions Archive */}
      {topMode === 'history' && (
        <section className="space-y-3">
          {state.decisions.length === 0 ? (
            <div className="bg-[#38204F]/55 p-8 text-center text-sm text-[#C8B8FF] pixel-panel">
              No past decisions recorded yet. Resolve an active dilemma or test your own strategy first.
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {state.decisions.map((dec) => (
                <div key={dec.id} className="bg-[#17152A] p-4 pixel-panel text-xs space-y-1.5">
                  <div className="flex items-center justify-between font-mono text-[#C8B8FF] tabular-nums">
                    <span>
                      Day {dec.day} · {dec.mode === 'custom' ? 'Custom Strategy' : 'Chosen Path'}
                    </span>
                    <span className={dec.moneyDelta >= 0 ? 'text-[#D7FF43]' : 'text-[#FF665E]'}>
                      {dec.moneyDelta >= 0 ? `+$${dec.moneyDelta}` : `-$${Math.abs(dec.moneyDelta)}`} · {dec.timeSpentHours}h
                    </span>
                  </div>
                  <div className="font-display text-sm font-bold text-[#FFF2D8]">
                    {dec.playerProposal}
                  </div>
                  <p className="text-[#C8B8FF] leading-relaxed">{dec.outcomeText}</p>
                  {dec.lessonIdentified && (
                    <p className="text-[#51DDF2]">Note: &ldquo;{dec.lessonIdentified}&rdquo;</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
