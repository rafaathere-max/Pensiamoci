import React from 'react';
import { Compass, Newspaper, Sun, TrendingUp, X } from 'lucide-react';
import { EventNotification, GameState } from '../types/game';
import { CITIES, LOCATIONS } from '../data/world';

export interface DayRecapData {
  previousDay: number;
  newDay: number;
  moneyBefore: number;
  moneyAfter: number;
  livingCost: number;
  restoredEnergy: number;
  newNotifications: EventNotification[];
}

interface DayRecapModalProps {
  recap: DayRecapData | null;
  state: GameState;
  onClose: () => void;
  onOpenDecisions: () => void;
}

export const DayRecapModal: React.FC<DayRecapModalProps> = ({
  recap,
  state,
  onClose,
  onOpenDecisions,
}) => {
  if (!recap) return null;

  const city = CITIES[state.cityId];
  const nextObligation = [...state.obligations].sort((a, b) => a.dueDay - b.dueDay)[0];
  const daysUntilRent = nextObligation ? nextObligation.dueDay - state.day : null;
  const cityLocations = LOCATIONS.filter((l) => l.cityId === state.cityId);
  const dailyRumorLoc =
    cityLocations[(state.day + cityLocations.length) % cityLocations.length];
  const netDelta = recap.moneyAfter - recap.moneyBefore;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#17152A]/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Morning Day Recap"
    >
      <div className="w-full max-w-xl bg-[#FFF2D8] text-[#17152A] p-5 sm:p-6 pixel-panel-lime max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 border-b-2 border-[#17152A] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="bg-[#17152A] p-2 text-[#D7FF43] pixel-panel">
              <Newspaper className="h-5 w-5" />
            </div>
            <div>
              <div className="font-pixel text-[10px] text-[#3155F5]">
                MORNING EDITION · {city.name.toUpperCase()}
              </div>
              <h2 className="font-display text-2xl font-bold text-[#17152A]">
                Day {recap.newDay} Briefing
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="bg-[#17152A] p-1.5 text-[#FFF2D8] pixel-btn"
            aria-label="Close morning briefing"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Overnight Summary Meters */}
        <div className="mt-4 grid grid-cols-3 gap-2.5 font-mono text-xs tabular-nums">
          <div className="bg-[#17152A] p-3 text-[#FFF2D8] pixel-panel">
            <div className="font-pixel text-[9px] text-[#51DDF2]">ENERGY</div>
            <div className="mt-1 text-base font-bold text-[#D7FF43]">
              {recap.restoredEnergy}%
            </div>
            <div className="text-[10px] text-[#C8B8FF]">Rested till 09:00</div>
          </div>

          <div className="bg-[#17152A] p-3 text-[#FFF2D8] pixel-panel">
            <div className="font-pixel text-[9px] text-[#FF9B42]">OVERNIGHT NET</div>
            <div
              className={`mt-1 text-base font-bold ${
                netDelta >= 0 ? 'text-[#D7FF43]' : 'text-[#FF665E]'
              }`}
            >
              {netDelta >= 0 ? `+$${netDelta}` : `-$${Math.abs(netDelta)}`}
            </div>
            <div className="text-[10px] text-[#C8B8FF]">
              Meals: -${recap.livingCost}
            </div>
          </div>

          <div className="bg-[#17152A] p-3 text-[#FFF2D8] pixel-panel">
            <div className="font-pixel text-[9px] text-[#C8B8FF]">DEMAND</div>
            <div className="mt-1 text-base font-bold text-[#FFF2D8]">
              {Math.round(state.modifiers.marketDemandMultiplier * 100)}%
            </div>
            <div className="text-[10px] text-[#51DDF2]">
              {daysUntilRent !== null
                ? daysUntilRent <= 0
                  ? 'Rent overdue!'
                  : `Rent in ${daysUntilRent}d`
                : 'No rent due'}
            </div>
          </div>
        </div>

        {/* Overnight Signals / City Events */}
        {recap.newNotifications.length > 0 && (
          <div className="mt-4 space-y-2">
            <div className="font-pixel text-[10px] text-[#3155F5]">
              OVERNIGHT DISPATCH ({recap.newNotifications.length})
            </div>
            {recap.newNotifications.slice(0, 3).map((evt) => (
              <div
                key={evt.id}
                className="bg-[#17152A] p-3.5 text-xs text-[#FFF2D8] pixel-panel space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-[#D7FF43]">
                    {evt.title}
                  </span>
                  <span className="font-pixel text-[8px] text-[#FF9B42]">
                    {evt.category.toUpperCase()}
                  </span>
                </div>
                <p className="text-[#C8B8FF] leading-relaxed">{evt.description}</p>
                <p className="font-mono text-[11px] text-[#51DDF2]">{evt.impactSummary}</p>
              </div>
            ))}
          </div>
        )}

        {/* Street Lead / Daily Observation */}
        {dailyRumorLoc?.ambientRumor && (
          <div className="mt-4 border-2 border-[#17152A] bg-white p-3.5 text-xs space-y-1">
            <div className="flex items-center gap-1.5 font-pixel text-[9px] text-[#38204F]">
              <TrendingUp className="h-3.5 w-3.5 text-[#3155F5]" />
              STREET WORD NEAR {dailyRumorLoc.name.toUpperCase()}
            </div>
            <p className="text-[#17152A]/90 font-medium">{dailyRumorLoc.ambientRumor}</p>
          </div>
        )}

        {/* Next Rent Reminder if due soon */}
        {nextObligation && daysUntilRent !== null && daysUntilRent <= 2 && (
          <div className="mt-3 bg-[#FF9B42] px-3.5 py-2 text-xs font-bold text-[#17152A] pixel-panel">
            Reminder: {nextObligation.title} (${nextObligation.amountDue}) is{' '}
            {daysUntilRent <= 0
              ? 'overdue — visit Ledger & Gear to settle or restructure.'
              : `due in ${daysUntilRent} day(s).`}
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#17152A]/15 pt-4">
          {state.activeSituationIds.length > 0 ? (
            <button
              onClick={() => {
                onClose();
                onOpenDecisions();
              }}
              className="inline-flex items-center gap-1.5 bg-[#3155F5] px-4 py-2 font-pixel text-[10px] font-bold text-[#FFF2D8] pixel-btn"
            >
              <Compass className="h-3.5 w-3.5" />
              OPEN DECISIONS ({state.activeSituationIds.length})
            </button>
          ) : (
            <span className="text-xs font-semibold text-[#38204F]">
              Step onto the map or visit a landmark.
            </span>
          )}

          <button
            onClick={onClose}
            className="inline-flex items-center gap-1.5 bg-[#D7FF43] px-5 py-2.5 font-pixel text-[11px] font-bold text-[#17152A] pixel-btn"
          >
            <Sun className="h-4 w-4" />
            START DAY {recap.newDay}
          </button>
        </div>
      </div>
    </div>
  );
};
