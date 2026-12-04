import React, { useState } from 'react';
import { AlertTriangle, Compass, RefreshCw, ShieldCheck, X } from 'lucide-react';
import { GameState } from '../types/game';

interface RestartModalProps {
  open: boolean;
  onClose: () => void;
  state: GameState;
  onRecovery: () => void;
  onCareerReset: () => void;
  onFullRestart: () => void;
}

export const RestartModal: React.FC<RestartModalProps> = ({
  open,
  onClose,
  state,
  onRecovery,
  onCareerReset,
  onFullRestart,
}) => {
  const [confirmMode, setConfirmMode] = useState<'recovery' | 'career' | 'full' | null>(null);

  if (!open) return null;

  const handleConfirm = () => {
    if (confirmMode === 'recovery') onRecovery();
    if (confirmMode === 'career') onCareerReset();
    if (confirmMode === 'full') onFullRestart();
    setConfirmMode(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#17152A]/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="restart-modal-title"
    >
      <div className="w-full max-w-2xl bg-[#38204F] p-6 text-[#FFF2D8] pixel-panel-lime">
        <div className="flex items-start justify-between gap-4 border-b-2 border-[#0B0A16] pb-4">
          <div>
            <div className="font-pixel text-[10px] text-[#51DDF2]">
              RECOVERY, PIVOT &amp; RESET
            </div>
            <h2 id="restart-modal-title" className="mt-1 font-display text-xl font-bold">
              Pivot, Recover, or Start Afresh
            </h2>
            <p className="mt-1 text-sm text-[#C8B8FF]">
              Setbacks in Pensiamoci are meant to be navigated, not punished blindly. Choose how you want to respond.
            </p>
          </div>
          <button
            onClick={() => {
              setConfirmMode(null);
              onClose();
            }}
            className="bg-[#FF665E] p-2 text-[#17152A] pixel-btn"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!confirmMode ? (
          <div className="mt-5 space-y-4">
            {/* Option 1: Recovery */}
            <div className="bg-[#17152A] p-4 pixel-panel">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 font-display font-bold text-[#D7FF43]">
                    <ShieldCheck className="h-4 w-4" />
                    <span>1. Recovery (Stabilize Current Life)</span>
                  </div>
                  <p className="mt-1 text-xs sm:text-sm text-[#C8B8FF]">
                    Continue from Day {state.day}, negotiate a 5-day grace window on overdue obligations, rest back to full energy, and receive a $150 community bridge grant if cash is below $140.
                  </p>
                </div>
                <button
                  onClick={() => setConfirmMode('recovery')}
                  className="shrink-0 whitespace-nowrap bg-[#D7FF43] px-4 py-2 font-pixel text-[10px] font-bold text-[#17152A] pixel-btn"
                >
                  RECOVERY
                </button>
              </div>
            </div>

            {/* Option 2: Career Reset */}
            <div className="bg-[#17152A] p-4 pixel-panel">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 font-display font-bold text-[#FF9B42]">
                    <Compass className="h-4 w-4" />
                    <span>2. Career Reset (Change Direction)</span>
                  </div>
                  <p className="mt-1 text-xs sm:text-sm text-[#C8B8FF]">
                    Step out of all current jobs or ventures cleanly (+$120 wrap-up buffer if active) while retaining every learned skill, tool, relationship, and journal entry.
                  </p>
                </div>
                <button
                  onClick={() => setConfirmMode('career')}
                  className="shrink-0 whitespace-nowrap bg-[#FF9B42] px-4 py-2 font-pixel text-[10px] font-bold text-[#17152A] pixel-btn"
                >
                  CAREER RESET
                </button>
              </div>
            </div>

            {/* Option 3: Full Restart */}
            <div className="bg-[#17152A] p-4 pixel-panel">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 font-display font-bold text-[#FF665E]">
                    <RefreshCw className="h-4 w-4" />
                    <span>3. Full Restart (Begin a New Life)</span>
                  </div>
                  <p className="mt-1 text-xs sm:text-sm text-[#C8B8FF]">
                    Resets cash, relationships, assets, skills, and world progress back to Day 1 character creation. Preserves your unlocked Thinking Insights archive only.
                  </p>
                </div>
                <button
                  onClick={() => setConfirmMode('full')}
                  className="shrink-0 whitespace-nowrap bg-[#FF665E] px-4 py-2 font-pixel text-[10px] font-bold text-[#17152A] pixel-btn"
                >
                  FULL RESTART
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-5 bg-[#FFF2D8] p-5 text-[#17152A] pixel-panel">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#FF665E]" />
              <div>
                <h3 className="font-display text-base font-bold">
                  {confirmMode === 'recovery' && 'Confirm Recovery Stabilization?'}
                  {confirmMode === 'career' && 'Confirm Career Reset?'}
                  {confirmMode === 'full' && 'Confirm Full Restart?'}
                </h3>
                <p className="mt-2 text-sm text-[#17152A]/85 leading-relaxed">
                  {confirmMode === 'recovery' &&
                    'Your obligations will shift 5 days forward, energy will reset to 100%, and your journal will note this stabilization step. Nothing is lost.'}
                  {confirmMode === 'career' &&
                    'All current active career commitments and pending applications will close. Your skills, money, tools, and character relationships remain intact.'}
                  {confirmMode === 'full' &&
                    'This permanently clears your current run (Day ' +
                      state.day +
                      ', $' +
                      state.money +
                      ', skills, and relationships) and returns to Character Creation. Only high-level thinking insights carry forward.'}
                </p>
                <div className="mt-5 flex items-center gap-3">
                  <button
                    onClick={handleConfirm}
                    className={`px-4 py-2 font-pixel text-[10px] font-bold pixel-btn ${
                      confirmMode === 'full'
                        ? 'bg-[#FF665E] text-[#17152A]'
                        : 'bg-[#3155F5] text-[#FFF2D8]'
                    }`}
                  >
                    CONFIRM &amp; PROCEED
                  </button>
                  <button
                    onClick={() => setConfirmMode(null)}
                    className="bg-[#38204F] px-4 py-2 font-pixel text-[10px] text-[#FFF2D8] pixel-btn"
                  >
                    BACK
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
