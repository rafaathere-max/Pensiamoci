import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Briefcase,
  Compass,
  GitBranch,
  HelpCircle,
  Home,
  Lightbulb,
  MapPin,
  Menu,
  Moon,
  Package,
  RotateCcw,
  Settings,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { GameState, ScreenId } from '../types/game';
import { CITIES, LOCATIONS } from '../data/world';
import { formatTime, getTimeOfDayLabel } from '../engine/simulation';
import { soundEngine } from '../audio/soundEngine';

interface ShellLayoutProps {
  state: GameState;
  activeScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  onSleep: () => void;
  onToggleMute: () => void;
  onOpenSettings: () => void;
  onOpenRestart: () => void;
  onOpenWhatsHappening: () => void;
  onBackToTitle: () => void;
  toast: { text: string; tone: 'success' | 'info' | 'warning' } | null;
  tutorialSlot?: React.ReactNode;
  children: React.ReactNode;
}

const CORE_NAV: { id: ScreenId; label: string }[] = [
  { id: 'map', label: 'City' },
  { id: 'decisions', label: 'Decisions' },
  { id: 'possibilities', label: 'Possibilities' },
  { id: 'careers', label: 'Work' },
  { id: 'skills', label: 'Skills' },
  { id: 'dashboard', label: 'Briefing' },
];

const SECONDARY_MENU: {
  id: ScreenId;
  label: string;
  sub: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}[] = [
  { id: 'relationships', label: 'People', sub: 'Residents & trust history', icon: Users, accent: 'text-[#C8B8FF]' },
  { id: 'inventory', label: 'Ledger & Gear', sub: 'Cash, bills & owned tools', icon: Package, accent: 'text-[#D7FF43]' },
  { id: 'journal', label: 'Field Journal', sub: 'Chronological notes & story', icon: BookOpen, accent: 'text-[#FFF2D8]' },
  { id: 'thinking', label: 'Thinking Profile', sub: 'Reasoning patterns & evidence', icon: Lightbulb, accent: 'text-[#51DDF2]' },
];

export const ShellLayout: React.FC<ShellLayoutProps> = ({
  state,
  activeScreen,
  onNavigate,
  onSleep,
  onToggleMute,
  onOpenSettings,
  onOpenRestart,
  onOpenWhatsHappening,
  onBackToTitle,
  toast,
  tutorialSlot,
  children,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [moneyDeltaPop, setMoneyDeltaPop] = useState<number | null>(null);
  const [energyDeltaPop, setEnergyDeltaPop] = useState<number | null>(null);
  const prevMetersRef = React.useRef({ money: state.money, energy: state.energy });

  React.useEffect(() => {
    const prev = prevMetersRef.current;
    const dm = state.money - prev.money;
    const de = state.energy - prev.energy;
    prevMetersRef.current = { money: state.money, energy: state.energy };

    if (dm !== 0) {
      setMoneyDeltaPop(dm);
      const t = window.setTimeout(() => setMoneyDeltaPop(null), 1350);
      if (de !== 0) {
        setEnergyDeltaPop(de);
        const te = window.setTimeout(() => setEnergyDeltaPop(null), 1350);
        return () => {
          window.clearTimeout(t);
          window.clearTimeout(te);
        };
      }
      return () => window.clearTimeout(t);
    }
    if (de !== 0) {
      setEnergyDeltaPop(de);
      const te = window.setTimeout(() => setEnergyDeltaPop(null), 1350);
      return () => window.clearTimeout(te);
    }
    return undefined;
  }, [state.money, state.energy]);

  const currentLocation = LOCATIONS.find((l) => l.id === state.locationId);
  const currentCity = CITIES[state.cityId];
  const activeSituationCount = state.activeSituationIds.length;
  const unreadNotifs = state.notifications.filter((n) => !n.read).length;
  const boardActiveCount = (state.ambitionState?.items ?? []).filter(
    (i) => i.stage !== 'paused' && i.stage !== 'realized'
  ).length;
  const realizedCount = (state.ambitionState?.realizedOutcomes ?? []).length;

  const nextObligation = useMemo(() => {
    if (state.obligations.length === 0) return null;
    return [...state.obligations].sort((a, b) => a.dueDay - b.dueDay)[0];
  }, [state.obligations]);

  // Plain-language orientation line so every screen feels grounded in what is happening now
  const orientationLine = useMemo(() => {
    const rentNote = nextObligation
      ? nextObligation.overdue
        ? `${nextObligation.title} is overdue ($${nextObligation.amountDue + 45})`
        : `${nextObligation.title} ($${nextObligation.amountDue}) due in ${Math.max(0, nextObligation.dueDay - state.day)}d`
      : 'No urgent bills due';

    switch (activeScreen) {
      case 'map':
        return `In ${currentCity.name} at ${currentLocation?.name ?? 'district'} · ${
          activeSituationCount > 0
            ? `${activeSituationCount} dilemma${activeSituationCount > 1 ? 's' : ''} ready in Decisions`
            : 'Explore buildings, meet locals, or uncover new sparks'
        } · ${rentNote}`;
      case 'decisions':
        return `Third-Door Crossroads · Read clues first, compare options, or write your own plan using real cash ($${state.money}) and energy (${state.energy}%).`;
      case 'possibilities':
        return `Possibility Board · ${boardActiveCount} active spark${
          boardActiveCount === 1 ? '' : 's'
        }/direction${boardActiveCount === 1 ? '' : 's'} · ${realizedCount} realized outcome${
          realizedCount === 1 ? '' : 's'
        } · Shape, combine, pause, or invent your own path anytime.`;
      case 'careers':
        return `Work & Ventures · Active routes: ${state.activeCareers.length} · Pick a listing on the left to inspect requirements, or run a shift to earn cash.`;
      case 'skills':
        return `Skill Lab · Choose one practical skill on the left to see how it helps in the world and practice it using time, energy, or mentors.`;
      case 'dashboard':
        return `Day ${state.day} Briefing · A plain snapshot of your cash runway, discovered paths, and suggested next moves.`;
      case 'relationships':
        return `Local Network · ${currentCity.name} and neighbor contacts remember how you show up. Build trust to unlock candid tips and collaborations.`;
      case 'inventory':
        return `Ledger & Gear · Liquid cash $${state.money} · ${state.assets.length} owned tool${state.assets.length === 1 ? '' : 's'} · ${rentNote}.`;
      case 'thinking':
        return `Thinking Profile · Tracks how you frame problems, test ideas, and learn from outcomes—never a pass/fail score.`;
      case 'journal':
        return `Field Journal · Automatic timeline of your choices, discoveries, turning points, and personal notes.`;
      default:
        return `${currentCity.name} · Day ${state.day}`;
    }
  }, [
    activeScreen,
    currentCity.name,
    currentLocation?.name,
    activeSituationCount,
    boardActiveCount,
    realizedCount,
    nextObligation,
    state.day,
    state.money,
    state.energy,
    state.activeCareers.length,
    state.assets.length,
  ]);

  const navigateAndClose = (id: ScreenId) => {
    setMenuOpen(false);
    onNavigate(id);
  };

  return (
    <div className="min-h-screen bg-[#17152A] text-[#FFF2D8] flex flex-col">
      {/* Clean Single-Row Game Header */}
      <header className="sticky top-0 z-40 border-b-2 border-[#0B0A16] bg-[#17152A]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-3 py-2.5 sm:px-6">
          {/* Zone 1: Brand + Core Loop Nav */}
          <div className="flex items-center gap-6 min-w-0">
            <button
              onClick={() => navigateAndClose('map')}
              className="bg-[#3155F5] px-2.5 py-1.5 font-pixel text-[10px] sm:text-[11px] font-bold text-[#FFF2D8] pixel-btn whitespace-nowrap shrink-0"
              title="Return to City World"
            >
              PENSIAMOCI
            </button>

            <nav aria-label="Primary game views" className="hidden md:flex items-center gap-4 lg:gap-5">
              {CORE_NAV.map((item) => {
                const active = activeScreen === item.id;
                const badge =
                  item.id === 'decisions' && activeSituationCount > 0
                    ? ` · ${activeSituationCount}`
                    : item.id === 'possibilities' && boardActiveCount > 0
                    ? ` · ${boardActiveCount}`
                    : item.id === 'dashboard' && unreadNotifs > 0
                    ? ` · ${unreadNotifs}`
                    : '';
                return (
                  <button
                    key={item.id}
                    onClick={() => navigateAndClose(item.id)}
                    className={`relative py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'text-[#D7FF43]'
                        : 'text-[#C8B8FF] hover:text-[#FFF2D8]'
                    }`}
                  >
                    <span>
                      {item.label}
                      {badge && (
                        <span className="font-mono text-[#FF9B42] tabular-nums">{badge}</span>
                      )}
                    </span>
                    {active && (
                      <span className="absolute inset-x-0 -bottom-1 h-0.5 bg-[#D7FF43]" />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Zone 2: Core Meters */}
          <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
            <div className="relative bg-[#38204F] px-2.5 py-1 pixel-panel whitespace-nowrap">
              <span className={state.money < 150 ? 'font-bold text-[#FF665E]' : 'font-bold text-[#D7FF43]'}>
                ${state.money}
              </span>
              {moneyDeltaPop !== null && (
                <span
                  key={`m-${state.money}`}
                  className={`animate-float-delta pointer-events-none absolute -bottom-5 left-1/2 z-50 px-1.5 py-0.5 text-[10px] font-bold border border-[#0B0A16] ${
                    moneyDeltaPop > 0
                      ? 'bg-[#D7FF43] text-[#17152A]'
                      : 'bg-[#FF665E] text-[#17152A]'
                  }`}
                >
                  {moneyDeltaPop > 0 ? `+$${moneyDeltaPop}` : `-$${Math.abs(moneyDeltaPop)}`}
                </span>
              )}
            </div>

            <div className="hidden sm:flex items-center gap-1.5 bg-[#38204F] px-2.5 py-1 pixel-panel whitespace-nowrap">
              <span className="text-[#C8B8FF]">D{state.day}</span>
              <span className="text-[#FFF2D8]">{formatTime(state.minuteOfDay)}</span>
              <span className="hidden xl:inline text-[11px] text-[#51DDF2]">
                {getTimeOfDayLabel(state.minuteOfDay)}
              </span>
            </div>

            <div className="relative flex items-center gap-1.5 bg-[#38204F] px-2.5 py-1 pixel-panel whitespace-nowrap">
              <span className="font-pixel text-[10px] text-[#FF9B42]">EN</span>
              <div className="hidden lg:block h-2 w-10 bg-[#17152A] border border-[#0B0A16]">
                <div
                  className="h-full bg-[#FF9B42] transition-all"
                  style={{ width: `${Math.max(0, Math.min(100, state.energy))}%` }}
                />
              </div>
              <span className="text-xs font-bold text-[#FFF2D8]">{state.energy}%</span>
              {energyDeltaPop !== null && (
                <span
                  key={`e-${state.energy}`}
                  className={`animate-float-delta pointer-events-none absolute -bottom-5 left-1/2 z-50 px-1.5 py-0.5 text-[10px] font-bold border border-[#0B0A16] ${
                    energyDeltaPop > 0
                      ? 'bg-[#51DDF2] text-[#17152A]'
                      : 'bg-[#FF9B42] text-[#17152A]'
                  }`}
                >
                  {energyDeltaPop > 0 ? `+${energyDeltaPop}%` : `${energyDeltaPop}%`}
                </span>
              )}
            </div>
          </div>

          {/* Zone 3: Persistent Plain-Language Guide + Rest + Menu */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => {
                soundEngine.playClick();
                onOpenWhatsHappening();
              }}
              className="inline-flex items-center gap-1 bg-[#51DDF2] px-2.5 py-1.5 text-[11px] font-bold text-[#17152A] pixel-btn whitespace-nowrap shrink-0 hover:bg-[#FFF2D8]"
              title="Plain-language explanation of the current screen"
            >
              <HelpCircle className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">What&rsquo;s happening?</span>
              <span className="sm:hidden">Help</span>
            </button>

            <button
              onClick={onSleep}
              className="hidden sm:inline-flex items-center gap-1 bg-[#38204F] px-2.5 py-1.5 font-pixel text-[10px] text-[#51DDF2] pixel-btn hover:bg-[#3155F5] hover:text-[#FFF2D8] whitespace-nowrap"
              title="Rest overnight until 09:00 tomorrow"
            >
              <Moon className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">REST</span>
            </button>

            <button
              onClick={onToggleMute}
              className="hidden sm:inline-flex bg-[#38204F] p-1.5 text-[#FFF2D8] pixel-btn hover:bg-[#3155F5]"
              aria-label={state.settings.muted ? 'Unmute Sound' : 'Mute Sound'}
            >
              {state.settings.muted ? (
                <VolumeX className="h-4 w-4 text-[#FF665E]" />
              ) : (
                <Volume2 className="h-4 w-4 text-[#D7FF43]" />
              )}
            </button>

            <button
              onClick={() => {
                soundEngine.playMenuOpen();
                setMenuOpen((o) => !o);
              }}
              className="inline-flex items-center gap-1.5 bg-[#D7FF43] px-2.5 sm:px-3 py-1.5 font-pixel text-[10px] sm:text-[11px] font-bold text-[#17152A] pixel-btn whitespace-nowrap"
            >
              {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              <span className="hidden sm:inline">MORE</span>
            </button>
          </div>
        </div>

        {/* Calm 1-Line Contextual Orientation Bar */}
        <div className="border-t border-[#0B0A16] bg-[#38204F]/45 px-3 py-1.5 sm:px-6">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 text-[11px] text-[#C8B8FF]">
            <p className="truncate">{orientationLine}</p>
            {activeScreen !== 'decisions' && activeSituationCount > 0 && (
              <button
                onClick={() => navigateAndClose('decisions')}
                className="shrink-0 font-pixel text-[9px] text-[#FF9B42] hover:text-[#D7FF43] whitespace-nowrap"
              >
                OPEN CHALLENGE →
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main World / Active Scene Stage */}
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-3 py-4 sm:px-6 sm:py-5 pb-20 sm:pb-8">
        {toast && (
          <div
            role="status"
            className={`mb-4 px-4 py-2.5 text-xs sm:text-sm font-medium pixel-panel ${
              toast.tone === 'success'
                ? 'bg-[#D7FF43] text-[#17152A]'
                : toast.tone === 'warning'
                ? 'bg-[#FF665E] text-[#17152A]'
                : 'bg-[#3155F5] text-[#FFF2D8]'
            }`}
          >
            {toast.text}
          </div>
        )}

        {tutorialSlot}

        {children}
      </main>

      {/* Compact Mobile Bottom Quick Dock */}
      <nav
        aria-label="Quick game controls"
        className="fixed bottom-0 left-0 right-0 z-30 flex md:hidden items-center justify-around border-t-2 border-[#0B0A16] bg-[#17152A]/95 px-1 py-1.5"
      >
        {[
          { id: 'map' as ScreenId, label: 'City', icon: MapPin },
          { id: 'decisions' as ScreenId, label: 'Decide', icon: Compass },
          { id: 'possibilities' as ScreenId, label: 'Paths', icon: Sparkles },
          { id: 'careers' as ScreenId, label: 'Work', icon: Briefcase },
          { id: 'skills' as ScreenId, label: 'Skills', icon: GitBranch },
          { id: 'dashboard' as ScreenId, label: 'Brief', icon: Home },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeScreen === item.id;
          return (
            <button
              key={item.id}
              onClick={() => navigateAndClose(item.id)}
              className={`flex flex-col items-center gap-0.5 px-1.5 py-1 font-pixel text-[8px] ${
                active ? 'text-[#D7FF43]' : 'text-[#C8B8FF]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Organized Secondary Menu Overlay */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#17152A]/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="More Screens & Tools"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto bg-[#38204F] p-5 sm:p-6 pixel-panel-lime">
            <div className="flex items-center justify-between border-b-2 border-[#0B0A16] pb-3">
              <div>
                <div className="font-pixel text-[10px] text-[#51DDF2]">
                  {state.player.name.toUpperCase()} · DAY {state.day} · {currentCity.name.toUpperCase()}
                </div>
                <h2 className="font-display text-2xl font-bold text-[#FFF2D8]">
                  Records, People &amp; Options
                </h2>
              </div>
              <button
                onClick={() => setMenuOpen(false)}
                className="bg-[#FF665E] p-2 text-[#17152A] pixel-btn"
                aria-label="Close Menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Section 1: Core Loop Shortcuts */}
            <div className="mt-4">
              <div className="font-pixel text-[9px] text-[#C8B8FF]">CORE ACTIONS</div>
              <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-2">
                {CORE_NAV.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => navigateAndClose(item.id)}
                    className={`px-3 py-2 text-xs font-bold pixel-btn whitespace-nowrap ${
                      activeScreen === item.id
                        ? 'bg-[#D7FF43] text-[#17152A]'
                        : 'bg-[#17152A] text-[#FFF2D8] hover:bg-[#3155F5]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Section 2: Reference & Story Screens */}
            <div className="mt-5">
              <div className="font-pixel text-[9px] text-[#C8B8FF]">PEOPLE, GEAR &amp; NOTES</div>
              <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
                {SECONDARY_MENU.map((item) => {
                  const Icon = item.icon;
                  const active = activeScreen === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => navigateAndClose(item.id)}
                      className={`flex items-center gap-3 p-3.5 text-left pixel-btn ${
                        active
                          ? 'bg-[#3155F5] text-[#FFF2D8]'
                          : 'bg-[#17152A] text-[#FFF2D8] hover:bg-[#3155F5]/80'
                      }`}
                    >
                      <Icon className={`h-5 w-5 shrink-0 ${item.accent}`} />
                      <div>
                        <div className="font-display text-sm font-bold">{item.label}</div>
                        <div className="text-[11px] text-[#C8B8FF]">{item.sub}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#0B0A16] pt-4">
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onSleep();
                  }}
                  className="inline-flex items-center gap-1.5 bg-[#3155F5] px-3.5 py-2 font-pixel text-[10px] text-[#FFF2D8] pixel-btn"
                >
                  <Moon className="h-3.5 w-3.5" />
                  REST OVERNIGHT
                </button>
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenRestart();
                  }}
                  className="inline-flex items-center gap-1.5 bg-[#FF9B42] px-3.5 py-2 font-pixel text-[10px] font-bold text-[#17152A] pixel-btn"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  RECOVERY / RESET
                </button>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenSettings();
                  }}
                  className="inline-flex items-center gap-1.5 bg-[#17152A] px-3.5 py-2 font-pixel text-[10px] text-[#FFF2D8] pixel-btn"
                >
                  <Settings className="h-3.5 w-3.5" />
                  SETTINGS
                </button>
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onBackToTitle();
                  }}
                  className="bg-[#17152A] px-3.5 py-2 font-pixel text-[10px] text-[#C8B8FF] pixel-btn"
                >
                  TITLE
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
