import React, { useState } from 'react';
import { ArrowRight, Bell, Compass, MapPin, ShieldAlert, Wallet } from 'lucide-react';
import { GameState, ReputationDomain, ScreenId } from '../types/game';
import { CITIES, LOCATIONS } from '../data/world';
import { SITUATIONS } from '../data/situations';
import { PixelSprite } from '../components/PixelSprite';
import { formatTime, getTimeOfDayLabel, getTotalSkillLevels } from '../engine/simulation';

interface DashboardScreenProps {
  state: GameState;
  onNavigate: (screen: ScreenId) => void;
  onLocationAction: (actionId: string) => void;
  onMarkNotificationsRead: () => void;
  onPayObligation: (obligationId: string) => void;
}

const REP_LABELS: Record<ReputationDomain, string> = {
  civic: 'Civic & Community',
  tech: 'Tech & Digital',
  commerce: 'Commerce & Markets',
  corporate: 'Corporate',
  creative: 'Creative & Indie',
};

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  state,
  onNavigate,
  onMarkNotificationsRead,
  onPayObligation,
}) => {
  const [lowerTab, setLowerTab] = useState<'signals' | 'obligations' | 'reputation'>('signals');
  const currentLoc = LOCATIONS.find((l) => l.id === state.locationId) ?? LOCATIONS[0];
  const currentCity = CITIES[state.cityId];
  const activeSituations = SITUATIONS.filter((s) =>
    state.activeSituationIds.includes(s.id)
  );
  const totalSkillLevels = getTotalSkillLevels(state);
  const unreadCount = state.notifications.filter((n) => !n.read).length;

  const urgentObligation = [...state.obligations].sort((a, b) => a.dueDay - b.dueDay)[0];
  const daysUntilBill = urgentObligation ? urgentObligation.dueDay - state.day : 99;

  // Dynamic plain-language summary of what matters right now
  const nextMoves: {
    id: string;
    title: string;
    detail: string;
    cta: string;
    onClick: () => void;
    tone: 'lime' | 'cobalt' | 'amber';
  }[] = [];

  if (activeSituations.length > 0) {
    nextMoves.push({
      id: 'dilemma',
      title: `Active Dilemma: ${activeSituations[0].title}`,
      detail: 'Read the clues, compare paths, or invent your own strategy.',
      cta: 'Open Decisions',
      onClick: () => onNavigate('decisions'),
      tone: 'lime',
    });
  }

  if (urgentObligation && (urgentObligation.overdue || daysUntilBill <= 3)) {
    const dueTotal = urgentObligation.amountDue + (urgentObligation.overdue ? 45 : 0);
    nextMoves.push({
      id: 'bill',
      title: urgentObligation.overdue
        ? `${urgentObligation.title} is overdue ($${dueTotal})`
        : `${urgentObligation.title} ($${dueTotal}) due in ${daysUntilBill} day${daysUntilBill === 1 ? '' : 's'}`,
      detail: urgentObligation.consequenceIfMissed,
      cta: 'View Obligations',
      onClick: () => setLowerTab('obligations'),
      tone: 'amber',
    });
  }

  if (state.money < 140 || state.activeCareers.length === 0) {
    nextMoves.push({
      id: 'income',
      title:
        state.activeCareers.length === 0
          ? 'No active income route yet'
          : `Cash buffer is tight ($${state.money})`,
      detail: 'Take a local shift, freelance sprint, or talk to locals in town for unposted leads.',
      cta: 'Browse Work',
      onClick: () => onNavigate('careers'),
      tone: 'cobalt',
    });
  }

  const activePossibilities = (state.ambitionState?.items ?? []).filter(
    (i) => i.stage !== 'paused' && i.stage !== 'realized'
  );
  if (activePossibilities.length > 0) {
    const topPoss = activePossibilities[0];
    nextMoves.push({
      id: 'possibility',
      title: `Emerging Path: ${topPoss.title}`,
      detail: `${topPoss.originLabel}. Shape, combine, pause, or add personal milestones on your board.`,
      cta: 'Possibility Board',
      onClick: () => onNavigate('possibilities'),
      tone: 'lime',
    });
  } else {
    nextMoves.push({
      id: 'possibility_empty',
      title: 'Possibility Board: Open Horizon',
      detail: 'Walk buildings and meet locals to spark curiosities—or author your own personal goal anytime.',
      cta: 'Open Possibilities',
      onClick: () => onNavigate('possibilities'),
      tone: 'cobalt',
    });
  }

  if (nextMoves.length < 2) {
    nextMoves.push({
      id: 'explore',
      title: `Out in ${currentCity.name} at ${currentLoc.name}`,
      detail: 'Walk the district, practice a skill at a station, or build rapport with residents.',
      cta: 'Return to City',
      onClick: () => onNavigate('map'),
      tone: 'cobalt',
    });
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Calm Unboxed Typographic Briefing Header */}
      <div className="flex flex-col gap-4 border-b border-[#C8B8FF]/15 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="bg-[#38204F] p-1.5 pixel-panel shrink-0">
            <PixelSprite avatar={state.player.avatar} size={56} anim="idle" />
          </div>
          <div>
            <div className="text-xs font-mono text-[#51DDF2] tabular-nums">
              Day {state.day} · {formatTime(state.minuteOfDay)} ({getTimeOfDayLabel(state.minuteOfDay)}) · {currentCity.name} · Skill Depth {totalSkillLevels}
            </div>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#FFF2D8]">
              What&rsquo;s Happening Right Now
            </h1>
          </div>
        </div>

        <button
          onClick={() => onNavigate('map')}
          className="inline-flex items-center gap-2 bg-[#D7FF43] px-4 py-2.5 font-pixel text-[11px] font-bold text-[#17152A] pixel-btn self-start sm:self-auto whitespace-nowrap"
        >
          <MapPin className="h-4 w-4" />
          BACK TO {currentCity.name.toUpperCase()}
        </button>
      </div>

      {/* Focal Anchor: Plain-Language Status & Clear Next Doors */}
      <section className="bg-[#FFF2D8] p-5 sm:p-6 text-[#17152A] pixel-panel space-y-4">
        <div>
          <div className="font-pixel text-[10px] text-[#3155F5]">YOUR CURRENT PICTURE</div>
          <p className="mt-1.5 text-sm sm:text-base leading-relaxed text-[#17152A]/90">
            You are currently in <strong>{currentCity.name}</strong> at{' '}
            <strong>{currentLoc.name}</strong> with{' '}
            <strong className="font-mono tabular-nums">${state.money}</strong> on hand and{' '}
            <strong className="font-mono tabular-nums">{state.energy}%</strong> energy.{' '}
            {activeSituations.length > 0
              ? `There ${activeSituations.length === 1 ? 'is' : 'are'} ${activeSituations.length} active situation${activeSituations.length === 1 ? '' : 's'} waiting for your call.`
              : 'Nothing urgent is blocking you right now—explore buildings, grow a skill, or take work.'}
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-2 pt-1">
          {nextMoves.slice(0, 3).map((move) => (
            <div
              key={move.id}
              className="flex flex-col justify-between gap-3 border-2 border-[#17152A] bg-white p-4"
            >
              <div>
                <div className="font-display text-base font-bold text-[#17152A]">
                  {move.title}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#17152A]/75">
                  {move.detail}
                </p>
              </div>
              <button
                onClick={move.onClick}
                className={`inline-flex items-center justify-between px-3.5 py-2 font-pixel text-[10px] font-bold pixel-btn ${
                  move.tone === 'lime'
                    ? 'bg-[#D7FF43] text-[#17152A]'
                    : move.tone === 'amber'
                    ? 'bg-[#FF9B42] text-[#17152A]'
                    : 'bg-[#3155F5] text-[#FFF2D8]'
                }`}
              >
                <span>{move.cta.toUpperCase()}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Quiet Tabbed Lower Inspector (No Competing Columns) */}
      <section className="bg-[#17152A] p-5 pixel-panel space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#C8B8FF]/15 pb-3">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setLowerTab('signals')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold pixel-btn whitespace-nowrap ${
                lowerTab === 'signals'
                  ? 'bg-[#3155F5] text-[#FFF2D8]'
                  : 'bg-[#38204F] text-[#C8B8FF]'
              }`}
            >
              <Bell className="h-3.5 w-3.5" />
              City Signals {unreadCount > 0 ? `(${unreadCount})` : ''}
            </button>
            <button
              onClick={() => setLowerTab('obligations')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold pixel-btn whitespace-nowrap ${
                lowerTab === 'obligations'
                  ? 'bg-[#3155F5] text-[#FFF2D8]'
                  : 'bg-[#38204F] text-[#C8B8FF]'
              }`}
            >
              <Wallet className="h-3.5 w-3.5" />
              Bills ({state.obligations.length})
            </button>
            <button
              onClick={() => setLowerTab('reputation')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold pixel-btn whitespace-nowrap ${
                lowerTab === 'reputation'
                  ? 'bg-[#3155F5] text-[#FFF2D8]'
                  : 'bg-[#38204F] text-[#C8B8FF]'
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              Standing
            </button>
          </div>

          {lowerTab === 'signals' && unreadCount > 0 && (
            <button
              onClick={onMarkNotificationsRead}
              className="font-pixel text-[10px] text-[#D7FF43] hover:underline"
            >
              MARK ALL READ
            </button>
          )}
        </div>

        {lowerTab === 'signals' && (
          <div className="space-y-2.5">
            {state.notifications.slice(0, 6).map((n) => (
              <div
                key={n.id}
                className={`p-4 ${
                  n.read
                    ? 'bg-[#38204F]/40 text-[#FFF2D8] border border-[#0B0A16]'
                    : 'bg-[#38204F]/85 text-[#FFF2D8] pixel-panel-cobalt'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono text-[#51DDF2] tabular-nums">
                  <span>{n.category} event</span>
                  <span>Day {n.day}</span>
                </div>
                <div className="mt-1 font-display text-base font-bold">{n.title}</div>
                <p className="mt-1 text-xs text-[#C8B8FF] leading-relaxed">{n.description}</p>
              </div>
            ))}
          </div>
        )}

        {lowerTab === 'obligations' && (
          <div className="space-y-2.5">
            {state.obligations.map((obl) => {
              const daysLeft = obl.dueDay - state.day;
              const totalDue = obl.amountDue + (obl.overdue ? 45 : 0);
              return (
                <div
                  key={obl.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#38204F]/55 p-4 border border-[#0B0A16]"
                >
                  <div>
                    <div className="flex items-center gap-2 font-display text-sm font-bold text-[#FFF2D8]">
                      {obl.overdue && <ShieldAlert className="h-4 w-4 text-[#FF665E]" />}
                      <span>{obl.title}</span>
                    </div>
                    <div
                      className={`mt-0.5 font-mono text-xs tabular-nums ${
                        obl.overdue ? 'font-bold text-[#FF665E]' : 'text-[#C8B8FF]'
                      }`}
                    >
                      {obl.overdue
                        ? `OVERDUE (+$45 late fee) · $${totalDue}`
                        : `Due Day ${obl.dueDay} (${daysLeft}d left) · $${totalDue}`}
                    </div>
                    <p className="mt-1 text-xs text-[#C8B8FF]/80">{obl.consequenceIfMissed}</p>
                  </div>
                  <button
                    onClick={() => onPayObligation(obl.id)}
                    className="shrink-0 bg-[#D7FF43] px-4 py-2 font-pixel text-[10px] font-bold text-[#17152A] pixel-btn whitespace-nowrap tabular-nums"
                  >
                    PAY ${totalDue}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {lowerTab === 'reputation' && (
          <div className="grid gap-4 sm:grid-cols-2">
            {(Object.keys(state.reputation) as ReputationDomain[]).map((domain) => {
              const val = state.reputation[domain];
              return (
                <div key={domain} className="bg-[#38204F]/45 p-3.5 border border-[#0B0A16]">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#FFF2D8]">{REP_LABELS[domain]}</span>
                    <span className="font-mono text-[#D7FF43] tabular-nums">{val}/100</span>
                  </div>
                  <div className="mt-2 h-2 w-full bg-[#17152A] border border-[#0B0A16]">
                    <div
                      className="h-full bg-[#51DDF2]"
                      style={{ width: `${Math.max(3, Math.min(100, val))}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
