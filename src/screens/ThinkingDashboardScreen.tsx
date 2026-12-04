import React, { useState } from 'react';
import { GameState, ThinkingDimension } from '../types/game';
import { buildThinkingFeedback } from '../engine/simulation';

interface ThinkingDashboardScreenProps {
  state: GameState;
}

const DIMENSION_META: { id: ThinkingDimension; label: string; desc: string }[] = [
  {
    id: 'problemReframing',
    label: 'Problem Reframing',
    desc: 'Questioning hidden assumptions and redefining the bottleneck itself.',
  },
  {
    id: 'systemsThinking',
    label: 'Systems Thinking',
    desc: 'Connecting linked causes like commute burn, cashflow, and partner incentives.',
  },
  {
    id: 'creativeProblemSolving',
    label: 'Creative Problem-Solving',
    desc: 'Inventing viable paths outside standard templates.',
  },
  {
    id: 'resourcefulness',
    label: 'Resourcefulness',
    desc: 'Combining tools, contacts, and neglected assets already on hand.',
  },
  {
    id: 'criticalThinking',
    label: 'Critical Thinking',
    desc: 'Testing claims against primary evidence before committing resources.',
  },
  {
    id: 'experimentation',
    label: 'Experimentation',
    desc: 'Running small, low-cost trials to validate demand early.',
  },
  {
    id: 'riskEvaluation',
    label: 'Risk Evaluation',
    desc: 'Distinguishing reversible bets from long-term obligations.',
  },
  {
    id: 'adaptability',
    label: 'Adaptability',
    desc: 'Pivoting cleanly when conditions or hiring markets shift.',
  },
  {
    id: 'decisionUnderUncertainty',
    label: 'Decision-Making Under Uncertainty',
    desc: 'Moving constructively with incomplete information.',
  },
  {
    id: 'reflection',
    label: 'Reflection',
    desc: 'Extracting explicit lessons from both wins and setbacks.',
  },
];

export const ThinkingDashboardScreen: React.FC<ThinkingDashboardScreenProps> = ({
  state,
}) => {
  const [activeView, setActiveView] = useState<'summary' | 'capacities' | 'evidence'>('summary');
  const feedback = buildThinkingFeedback(state);
  const t = state.thinking;

  const funnelStages = [
    { label: 'Proposed', value: t.ideasProposed, accent: 'text-[#51DDF2]' },
    { label: 'Attempted', value: t.ideasAttempted, accent: 'text-[#C8B8FF]' },
    { label: 'Completed', value: t.actionsCompleted, accent: 'text-[#FFF2D8]' },
    { label: 'Outcomes', value: t.outcomesAchieved, accent: 'text-[#D7FF43]' },
    { label: 'Lessons', value: t.lessonsIdentified, accent: 'text-[#FF9B42]' },
  ];

  const historyPoints = t.history.map((snap) => {
    const vals = Object.values(snap.dimensions);
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    return { day: snap.day, avg: Math.round(avg) };
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Calm Unboxed Header & 3-Tab Focus */}
      <div className="flex flex-col gap-3 border-b border-[#C8B8FF]/15 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-xs font-mono text-[#D7FF43]">
            Descriptive Observations · Not a Test or Grade
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#FFF2D8]">
            Thinking Profile
          </h1>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'summary' as const, label: 'Pattern Summary' },
            { id: 'capacities' as const, label: '10 Capacities' },
            { id: 'evidence' as const, label: `Evidence (${feedback.evidenceExamples.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveView(tab.id)}
              className={`px-3.5 py-2 text-xs font-bold pixel-btn whitespace-nowrap ${
                activeView === tab.id
                  ? 'bg-[#D7FF43] text-[#17152A]'
                  : 'bg-[#38204F] text-[#C8B8FF] hover:text-[#FFF2D8]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: Pattern Summary + Action Funnel */}
      {activeView === 'summary' && (
        <div className="space-y-5">
          <section className="bg-[#FFF2D8] p-6 text-[#17152A] space-y-3 pixel-panel">
            <div className="font-pixel text-[10px] text-[#3155F5]">
              HOW YOUR REASONING LOOKS SO FAR
            </div>
            <h2 className="font-display text-2xl font-bold text-[#17152A]">
              {feedback.headline}
            </h2>
            <div className="space-y-2 text-sm leading-relaxed text-[#17152A]/85">
              {feedback.observations.map((obs, idx) => (
                <p key={idx}>{obs}</p>
              ))}
            </div>
          </section>

          <section className="bg-[#17152A] p-5 pixel-panel">
            <h2 className="font-display text-lg font-bold text-[#FFF2D8]">
              From Thought to Evidence
            </h2>
            <p className="mt-1 text-xs text-[#C8B8FF]">
              Testing ideas that hit real-world limits and require revision builds stronger reasoning than safe clicking.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
              {funnelStages.map((stage) => (
                <div key={stage.label} className="bg-[#38204F]/65 p-4 border border-[#0B0A16]">
                  <div className="font-pixel text-[9px] text-[#C8B8FF]">
                    {stage.label.toUpperCase()}
                  </div>
                  <div className={`mt-2 font-mono text-2xl font-bold tabular-nums ${stage.accent}`}>
                    {stage.value}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: 10 Capacities */}
      {activeView === 'capacities' && (
        <section className="grid gap-3.5 sm:grid-cols-2">
          {DIMENSION_META.map((dim) => {
            const score = Math.round(t.dimensions[dim.id] ?? 20);
            return (
              <div key={dim.id} className="bg-[#17152A] p-4 pixel-panel">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-display text-sm font-bold text-[#FFF2D8]">
                    {dim.label}
                  </span>
                  <span className="font-mono font-bold text-[#D7FF43] tabular-nums">
                    {score}/100
                  </span>
                </div>
                <div className="mt-2.5 h-2 w-full bg-[#38204F] border border-[#0B0A16]">
                  <div
                    className="h-full bg-[#51DDF2]"
                    style={{ width: `${Math.min(100, score)}%` }}
                  />
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#C8B8FF]">
                  {dim.desc}
                </p>
              </div>
            );
          })}
        </section>
      )}

      {/* TAB 3: Timeline & Concrete Decision Evidence */}
      {activeView === 'evidence' && (
        <div className="grid gap-5 lg:grid-cols-12 items-start">
          <section className="lg:col-span-5 bg-[#17152A] p-5 pixel-panel">
            <h2 className="font-display text-lg font-bold text-[#FFF2D8]">
              Development Over Time
            </h2>
            <p className="mt-0.5 text-xs text-[#C8B8FF]">
              Across {historyPoints.length} recorded day snapshot
              {historyPoints.length > 1 ? 's' : ''}.
            </p>
            <div className="mt-4 bg-[#38204F]/75 p-4 border border-[#0B0A16]">
              {historyPoints.length <= 1 ? (
                <div className="py-8 text-center text-xs text-[#C8B8FF]">
                  Baseline recorded on Day {historyPoints[0]?.day ?? 1} (index{' '}
                  {historyPoints[0]?.avg ?? 23}). Advance days and make decisions to chart growth.
                </div>
              ) : (
                <svg viewBox="0 0 320 120" className="w-full h-32">
                  <line x1="24" y1="100" x2="305" y2="100" stroke="#17152A" strokeWidth="2" />
                  <line
                    x1="24"
                    y1="20"
                    x2="305"
                    y2="20"
                    stroke="#C8B8FF44"
                    strokeDasharray="3 3"
                    strokeWidth="1"
                  />
                  <polyline
                    fill="none"
                    stroke="#D7FF43"
                    strokeWidth="3"
                    points={historyPoints
                      .map((pt, i) => {
                        const x = 28 + (i / Math.max(1, historyPoints.length - 1)) * 270;
                        const y = 100 - Math.min(80, Math.max(5, pt.avg * 0.8));
                        return `${x},${y}`;
                      })
                      .join(' ')}
                  />
                  {historyPoints.map((pt, i) => {
                    const x = 28 + (i / Math.max(1, historyPoints.length - 1)) * 270;
                    const y = 100 - Math.min(80, Math.max(5, pt.avg * 0.8));
                    return <rect key={pt.day} x={x - 3} y={y - 3} width="6" height="6" fill="#51DDF2" />;
                  })}
                </svg>
              )}
            </div>
          </section>

          <section className="lg:col-span-7 bg-[#17152A] p-5 space-y-3 pixel-panel">
            <h2 className="font-display text-lg font-bold text-[#FFF2D8]">
              Evidence From Your Decisions
            </h2>
            {feedback.evidenceExamples.length === 0 ? (
              <p className="text-xs text-[#C8B8FF]">
                No decision evidence yet. Resolve a situation or submit a custom strategy in Decisions.
              </p>
            ) : (
              <div className="space-y-2.5">
                {feedback.evidenceExamples.map((ev) => (
                  <div
                    key={ev.id}
                    className="bg-[#38204F]/65 p-3.5 text-xs space-y-1 border border-[#0B0A16]"
                  >
                    <div className="flex items-center justify-between font-mono text-[11px] text-[#51DDF2] tabular-nums">
                      <span>
                        Day {ev.day} · {ev.situationTitle}
                      </span>
                      <span className={ev.success ? 'text-[#D7FF43]' : 'text-[#FF9B42]'}>
                        {ev.mode === 'custom' ? 'Custom' : 'Chosen Path'}
                      </span>
                    </div>
                    <div className="font-medium text-[#FFF2D8]">
                      &ldquo;{ev.playerProposal}&rdquo;
                    </div>
                    {ev.lessonIdentified && (
                      <div className="text-[#C8B8FF]">Note: {ev.lessonIdentified}</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
