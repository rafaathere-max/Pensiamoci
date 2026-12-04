import React, { useState } from 'react';
import { Package, ShieldAlert, Wallet } from 'lucide-react';
import { GameState } from '../types/game';
import { ASSETS } from '../data/world';
import { SKILL_ORDER, SKILLS } from '../data/skills';

interface InventoryScreenProps {
  state: GameState;
  onPayObligation: (obligationId: string) => void;
}

export const InventoryScreen: React.FC<InventoryScreenProps> = ({
  state,
  onPayObligation,
}) => {
  const [viewTab, setViewTab] = useState<'finances' | 'gear'>('finances');
  const [showUnowned, setShowUnowned] = useState(false);

  const ownedAssets = state.assets.map((id) => ASSETS[id]).filter(Boolean);
  const unownedAssets = Object.values(ASSETS).filter((a) => !state.assets.includes(a.id));
  const learnedSkills = SKILL_ORDER.filter((id) => state.skills[id].level > 0);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Calm Unboxed Header & View Switcher */}
      <div className="flex flex-col gap-3 border-b border-[#C8B8FF]/15 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-xs font-mono text-[#D7FF43] tabular-nums">
            Cash ${state.money} · Tools {ownedAssets.length} · Active Work {state.activeCareers.length}
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#FFF2D8]">
            Ledger &amp; Gear
          </h1>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setViewTab('finances')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold pixel-btn whitespace-nowrap ${
              viewTab === 'finances'
                ? 'bg-[#D7FF43] text-[#17152A]'
                : 'bg-[#38204F] text-[#C8B8FF]'
            }`}
          >
            <Wallet className="h-3.5 w-3.5" />
            Cash &amp; Bills ({state.obligations.length})
          </button>
          <button
            onClick={() => setViewTab('gear')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold pixel-btn whitespace-nowrap ${
              viewTab === 'gear'
                ? 'bg-[#3155F5] text-[#FFF2D8]'
                : 'bg-[#38204F] text-[#C8B8FF]'
            }`}
          >
            <Package className="h-3.5 w-3.5" />
            Tools &amp; Skills ({ownedAssets.length})
          </button>
        </div>
      </div>

      {/* VIEW 1: Cash & Bills */}
      {viewTab === 'finances' && (
        <section className="bg-[#FFF2D8] p-5 sm:p-6 text-[#17152A] pixel-panel space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#17152A]/15 pb-3">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-[#C62828]" />
              <h2 className="font-display text-xl font-bold">Upcoming Financial Obligations</h2>
            </div>
            <span
              className={`font-mono text-lg font-bold tabular-nums ${
                state.money < 150 ? 'text-[#C62828]' : 'text-[#3155F5]'
              }`}
            >
              Available Cash: ${state.money}
            </span>
          </div>

          <div className="space-y-3">
            {state.obligations.map((obl) => {
              const totalDue = obl.amountDue + (obl.overdue ? 45 : 0);
              return (
                <div
                  key={obl.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-2 border-[#17152A] bg-white p-4"
                >
                  <div>
                    <div className="text-sm font-bold text-[#17152A]">{obl.title}</div>
                    <div
                      className={`mt-0.5 font-mono text-xs tabular-nums ${
                        obl.overdue ? 'font-bold text-[#C62828]' : 'text-[#38204F]'
                      }`}
                    >
                      {obl.category} · Due Day {obl.dueDay}
                      {obl.overdue ? ' · OVERDUE (+$45 late fee)' : ''}
                    </div>
                    <div className="mt-1 text-xs text-[#17152A]/75">
                      {obl.consequenceIfMissed}
                    </div>
                  </div>
                  <button
                    onClick={() => onPayObligation(obl.id)}
                    className="shrink-0 bg-[#3155F5] px-4 py-2.5 font-pixel text-[10px] font-bold text-[#FFF2D8] pixel-btn whitespace-nowrap hover:bg-[#D7FF43] hover:text-[#17152A] tabular-nums"
                  >
                    SETTLE ${totalDue}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* VIEW 2: Tools, Credentials & Learned Skills */}
      {viewTab === 'gear' && (
        <div className="grid gap-5 lg:grid-cols-12 items-start">
          <section className="lg:col-span-7 bg-[#17152A] p-5 space-y-4 pixel-panel">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#FFF2D8]">
                Owned Equipment &amp; Permits ({ownedAssets.length})
              </h2>
              {unownedAssets.length > 0 && (
                <button
                  onClick={() => setShowUnowned((v) => !v)}
                  className="text-xs font-semibold text-[#51DDF2] hover:underline"
                >
                  {showUnowned ? 'Hide world catalog' : `Show findable gear (${unownedAssets.length})`}
                </button>
              )}
            </div>

            {ownedAssets.length === 0 ? (
              <p className="bg-[#38204F]/50 p-4 text-sm text-[#C8B8FF] border border-[#0B0A16]">
                No specialized tools or permits yet. Visit workshops, libraries, or markets inside either city to acquire gear.
              </p>
            ) : (
              <div className="space-y-3">
                {ownedAssets.map((asset) => (
                  <div key={asset.id} className="bg-[#38204F]/75 p-4 pixel-panel">
                    <div className="flex items-center justify-between text-xs font-mono text-[#51DDF2] tabular-nums">
                      <span>{asset.category}</span>
                      <span className="text-[#D7FF43]">Value ${asset.purchaseCost}</span>
                    </div>
                    <div className="mt-1 font-display text-base font-bold text-[#FFF2D8]">
                      {asset.name}
                    </div>
                    <p className="mt-1 text-xs text-[#C8B8FF]">{asset.description}</p>
                    <ul className="mt-2 space-y-0.5 text-xs text-[#D7FF43]">
                      {asset.benefits.map((b) => (
                        <li key={b}>· {b}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}

            {showUnowned && unownedAssets.length > 0 && (
              <div className="border-t border-[#C8B8FF]/15 pt-4 space-y-2">
                <div className="font-pixel text-[10px] text-[#51DDF2]">
                  FINDABLE IN CITY LOCATIONS
                </div>
                {unownedAssets.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between bg-[#38204F]/35 px-3.5 py-2.5 text-xs border border-[#0B0A16]"
                  >
                    <span className="text-[#FFF2D8]">{a.name}</span>
                    <span className="font-mono font-bold text-[#FF9B42] tabular-nums">
                      ${a.purchaseCost}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="lg:col-span-5 bg-[#17152A] p-5 space-y-3 pixel-panel">
            <h2 className="font-display text-lg font-bold text-[#FFF2D8]">
              Developed Skills ({learnedSkills.length})
            </h2>
            {learnedSkills.length === 0 ? (
              <p className="text-sm text-[#C8B8FF]">
                Visit Skills to build initial foundations.
              </p>
            ) : (
              <div className="space-y-2">
                {learnedSkills.map((id) => (
                  <div
                    key={id}
                    className="flex items-center justify-between bg-[#38204F]/65 px-3.5 py-2.5 text-xs border border-[#0B0A16]"
                  >
                    <span className="font-medium text-[#FFF2D8]">{SKILLS[id].name}</span>
                    <span className="font-mono font-bold text-[#D7FF43] tabular-nums">
                      Lv.{state.skills[id].level}
                    </span>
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
