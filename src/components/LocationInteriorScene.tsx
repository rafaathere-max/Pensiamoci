import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  Laptop,
  MessageSquare,
  Sparkles,
  Store,
} from 'lucide-react';
import { CharacterProfile, CityLocation, GameState, LocationAction } from '../types/game';
import { ASSETS, CITIES } from '../data/world';
import { CHARACTERS } from '../data/characters';
import { CAREER_OPPORTUNITIES } from '../data/careers';
import { PixelSprite } from './PixelSprite';
import { soundEngine } from '../audio/soundEngine';

interface LocationInteriorSceneProps {
  state: GameState;
  location: CityLocation;
  onExitToCity: () => void;
  onPerformAction: (actionId: string) => void;
  onStartDialogue: (character: CharacterProfile) => void;
  onOpenCareers: () => void;
}

interface FloatingDelta {
  id: number;
  text: string;
  tone: 'lime' | 'cyan' | 'tangerine' | 'coral';
}

export const LocationInteriorScene: React.FC<LocationInteriorSceneProps> = ({
  state,
  location,
  onExitToCity,
  onPerformAction,
  onStartDialogue,
  onOpenCareers,
}) => {
  const [playerX, setPlayerX] = useState(22);
  const [playerAnim, setPlayerAnim] = useState<'idle' | 'walk' | 'interact'>('idle');
  const [playerDir, setPlayerDir] = useState<'left' | 'right'>('right');
  const [selectedActionId, setSelectedActionId] = useState<string>(
    location.actions[0]?.id ?? ''
  );
  const [popups, setPopups] = useState<FloatingDelta[]>([]);
  const moteCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    setSelectedActionId(location.actions[0]?.id ?? '');
  }, [location.id]);

  // Subtle warm interior dust motes / café light shimmer
  useEffect(() => {
    if (state.settings.reducedMotion) return;
    const canvas = moteCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motes = Array.from({ length: 18 }, (_, i) => ({
      x: ((i * 59) % 100) / 100,
      y: ((i * 37) % 100) / 100,
      speedY: 0.00025 + (i % 3) * 0.00012,
      phase: i * 0.9,
      size: i % 3 === 0 ? 3 : 2,
    }));

    let rafId = 0;
    const render = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      const t = Date.now() * 0.0014;
      ctx.fillStyle = '#FFF2D8';

      for (const m of motes) {
        m.y -= m.speedY;
        if (m.y < 0) m.y = 1;
        const alpha = 0.14 + (Math.sin(t + m.phase) + 1) * 0.12;
        ctx.globalAlpha = alpha;
        ctx.fillRect(
          Math.round((m.x + Math.sin(t + m.phase) * 0.006) * w),
          Math.round(m.y * h),
          m.size,
          m.size
        );
      }
      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [location.id, state.settings.reducedMotion]);

  const city = CITIES[location.cityId];
  const localNpcs = CHARACTERS.filter((c) => location.characterIds.includes(c.id));
  const localOpps = CAREER_OPPORTUNITIES.filter((o) => o.locationId === location.id);

  const interiorSrc =
    location.interiorImage ?? '/src/assets/images/pixel_interior_scene_1796329304066.jpg';

  const activeAction =
    location.actions.find((a) => a.id === selectedActionId) ?? location.actions[0];

  const emitPopupsForAction = (act: LocationAction) => {
    const entries: { text: string; tone: FloatingDelta['tone'] }[] = [];
    if (act.moneyGain) entries.push({ text: `+$${act.moneyGain}`, tone: 'lime' });
    else if (act.moneyCost > 0) entries.push({ text: `-$${act.moneyCost}`, tone: 'tangerine' });

    if (act.energyCost < 0) entries.push({ text: `+${Math.abs(act.energyCost)} EN`, tone: 'cyan' });
    else if (act.energyCost > 0) entries.push({ text: `-${act.energyCost} EN`, tone: 'coral' });

    if (act.skillId) entries.push({ text: '+38 XP', tone: 'lime' });
    else if (act.effectType === 'investigate') entries.push({ text: '+INSIGHT', tone: 'cyan' });

    entries.slice(0, 2).forEach((e, idx) => {
      const id = Date.now() + idx;
      window.setTimeout(() => {
        setPopups((prev) => [...prev, { id, ...e }]);
        window.setTimeout(() => {
          setPopups((prev) => prev.filter((p) => p.id !== id));
        }, 1350);
      }, idx * 140);
    });
  };

  const walkAndTrigger = (
    targetX: number,
    callback: () => void,
    act?: LocationAction
  ) => {
    setPlayerDir(targetX < playerX ? 'left' : 'right');
    setPlayerAnim('walk');
    setPlayerX(Math.max(10, Math.min(88, targetX)));
    soundEngine.playFootstep();
    window.setTimeout(() => {
      setPlayerAnim('interact');
      callback();
      if (act) emitPopupsForAction(act);
      window.setTimeout(() => setPlayerAnim('idle'), 350);
    }, 300);
  };

  const roomOverlayClass =
    location.id === 'md_foundry'
      ? 'bg-[#3155F5]/18 mix-blend-multiply'
      : location.id === 'ng_training'
      ? 'bg-[#51DDF2]/10 mix-blend-multiply'
      : location.id === 'md_industrial'
      ? 'bg-[#FF9B42]/12 mix-blend-multiply'
      : location.cityId === 'meridian'
      ? 'bg-[#17152A]/16'
      : 'bg-[#38204F]/10';

  const ownedLinkedAsset =
    location.linkedAssetId && state.assets.includes(location.linkedAssetId)
      ? ASSETS[location.linkedAssetId]
      : null;

  const activeOwned = Boolean(
    activeAction?.assetId && state.assets.includes(activeAction.assetId)
  );
  const activeIdx = Math.max(
    0,
    location.actions.findIndex((a) => a.id === activeAction?.id)
  );
  const activeStationX = activeAction?.propX ?? 20 + ((activeIdx * 22) % 60);

  return (
    <div className="space-y-3">
      {/* Top Location Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#38204F] px-4 py-3 pixel-panel">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              soundEngine.playTravel();
              onExitToCity();
            }}
            className="inline-flex items-center gap-1.5 bg-[#17152A] px-3 py-1.5 font-pixel text-[11px] text-[#D7FF43] pixel-btn whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            EXIT TO {city.name.toUpperCase()}
          </button>
          <div>
            <div className="font-pixel text-[10px] text-[#51DDF2]">
              {location.district.toUpperCase()} · CLICK ROOM PROPS OR PEOPLE
            </div>
            <h1 className="font-display text-lg sm:text-xl font-bold text-[#FFF2D8]">
              {location.name}
            </h1>
          </div>
        </div>

        <span className="text-xs text-[#C8B8FF] max-w-md">{location.purpose}</span>
      </div>

      {/* Main Playable Pixel Room Stage + Unified Bottom Game Inspector */}
      <div className="overflow-hidden bg-[#17152A] pixel-panel">
        <div className="relative h-[380px] sm:h-[470px] w-full overflow-hidden">
          <img
            src={interiorSrc}
            alt={`${location.name} pixel interior`}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover pixelated select-none"
          />
          <div className={`pointer-events-none absolute inset-0 ${roomOverlayClass}`} />
          <div className="pixel-stage-vignette pointer-events-none absolute inset-0" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#17152A]/95 via-[#17152A]/40 to-transparent" />

          {!state.settings.reducedMotion && (
            <canvas
              ref={moteCanvasRef}
              width={960}
              height={470}
              className="pointer-events-none absolute inset-0 h-full w-full"
            />
          )}

          {/* Top-left Leads & Owned Asset In-Room Visual Progression */}
          <div className="absolute inset-x-4 top-3 z-20 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {localOpps.length > 0 && (
                <button
                  onClick={onOpenCareers}
                  className="inline-flex items-center gap-1.5 bg-[#FF9B42] px-3 py-1.5 font-pixel text-[10px] font-bold text-[#17152A] pixel-btn whitespace-nowrap"
                >
                  <Briefcase className="h-3.5 w-3.5" />
                  OPPORTUNITIES ({localOpps.length})
                </button>
              )}

              {ownedLinkedAsset && (
                <span className="inline-flex items-center gap-1.5 bg-[#D7FF43] px-2.5 py-1.5 font-pixel text-[9px] font-bold text-[#17152A] border border-[#0B0A16]">
                  {ownedLinkedAsset.id === 'refurbished_laptop' ? (
                    <Laptop className="h-3.5 w-3.5" />
                  ) : ownedLinkedAsset.id === 'market_permit' ? (
                    <Store className="h-3.5 w-3.5" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  )}
                  ACTIVE HERE: {ownedLinkedAsset.name.toUpperCase()}
                </span>
              )}
            </div>

            {location.ambientRumor && (
              <div className="hidden md:flex items-center gap-1.5 bg-[#17152A]/92 px-3 py-1.5 text-[11px] text-[#FFF2D8] pixel-panel max-w-sm">
                <Sparkles className="h-3.5 w-3.5 text-[#D7FF43] shrink-0" />
                <span className="truncate">{location.ambientRumor}</span>
              </div>
            )}
          </div>

          {/* Directly Clickable In-Room Prop Hotspots */}
          {location.actions.map((act, idx) => {
            const owned = Boolean(act.assetId && state.assets.includes(act.assetId));
            const px = act.propX ?? 20 + ((idx * 24) % 60);
            const py = act.propY ?? 60;
            const isSelected = activeAction?.id === act.id;
            const badgeLabel = act.propLabel ?? act.label.split('(')[0].trim();

            return (
              <button
                key={act.id}
                onClick={() => {
                  setSelectedActionId(act.id);
                  if (!owned) {
                    walkAndTrigger(px, () => onPerformAction(act.id), act);
                  }
                }}
                onMouseEnter={() => setSelectedActionId(act.id)}
                style={{ left: `${px}%`, top: `${py}%` }}
                className={`group absolute z-10 -translate-x-1/2 -translate-y-1/2 px-2.5 py-1.5 text-left transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-[#D7FF43] ${
                  owned
                    ? 'bg-[#38204F]/92 text-[#C8B8FF] border-2 border-[#0B0A16] opacity-80'
                    : isSelected
                    ? 'scale-110 bg-[#D7FF43] text-[#17152A] pixel-panel-lime'
                    : 'bg-[#17152A]/92 text-[#FFF2D8] pixel-btn hover:bg-[#D7FF43] hover:text-[#17152A]'
                }`}
                title={act.description}
              >
                <div className="flex items-center gap-1.5 whitespace-nowrap">
                  <Sparkles
                    className={`h-3 w-3 shrink-0 ${
                      owned
                        ? 'text-[#C8B8FF]'
                        : isSelected
                        ? 'text-[#17152A]'
                        : 'text-[#51DDF2] group-hover:text-[#17152A]'
                    }`}
                  />
                  <span className="font-pixel text-[9px] font-bold">
                    {owned ? `${badgeLabel} ✓` : badgeLabel}
                  </span>
                </div>
                {!owned && (
                  <div className="mt-0.5 flex items-center justify-between gap-2 font-mono text-[9px] opacity-85 tabular-nums">
                    <span>
                      {act.moneyGain
                        ? `+$${act.moneyGain}`
                        : act.moneyCost > 0
                        ? `-$${act.moneyCost}`
                        : 'Free'}
                    </span>
                    <span>{act.timeMinutes}m</span>
                  </div>
                )}
              </button>
            );
          })}

          {/* NPCs Standing in the Room with Context Speech Hints */}
          {localNpcs.map((npc, idx) => {
            const npcX = 62 + idx * 16;
            const npcState = state.characters[npc.id];
            const hint = npcState?.strained
              ? 'Tense · talk?'
              : (npcState?.trust ?? 0) >= 30
              ? 'Ready to collab!'
              : !npcState?.met
              ? 'Say hello'
              : 'Ask perspective';

            return (
              <button
                key={npc.id}
                onClick={() => walkAndTrigger(npcX - 10, () => onStartDialogue(npc))}
                style={{ left: `${npcX}%`, bottom: '18px' }}
                className="group absolute z-20 -translate-x-1/2 flex flex-col items-center focus-visible:outline-2 focus-visible:outline-[#D7FF43]"
              >
                <div className="mb-1 flex items-center gap-1 bg-[#FFF2D8] px-2 py-0.5 text-[10px] font-bold text-[#17152A] pixel-btn group-hover:bg-[#D7FF43] whitespace-nowrap">
                  <MessageSquare className="h-3 w-3 text-[#3155F5]" />
                  <span className="font-pixel text-[9px]">
                    {npc.name.split(' ')[0].toUpperCase()}
                  </span>
                  <span className="hidden sm:inline font-sans text-[9px] text-[#38204F] font-semibold">
                    · {hint}
                  </span>
                  {npcState?.strained && <span className="text-[#FF665E]">!</span>}
                </div>
                <PixelSprite
                  avatar={npc.avatar}
                  npcId={npc.id}
                  size={66}
                  anim="idle"
                  direction="left"
                />
              </button>
            );
          })}

          {/* Animated Player Sprite Walking Inside + Floating Stat Popups */}
          <div
            style={{ left: `${playerX}%`, bottom: '16px' }}
            className="pointer-events-none absolute z-30 -translate-x-1/2 transition-all duration-300 ease-out"
          >
            {popups.map((pop, i) => (
              <div
                key={pop.id}
                style={{ top: `${-18 - i * 18}px`, left: '50%' }}
                className={`animate-float-delta absolute whitespace-nowrap px-2 py-0.5 font-mono text-[11px] font-bold border border-[#0B0A16] shadow-[2px_2px_0_#0B0A16] ${
                  pop.tone === 'lime'
                    ? 'bg-[#D7FF43] text-[#17152A]'
                    : pop.tone === 'cyan'
                    ? 'bg-[#51DDF2] text-[#17152A]'
                    : pop.tone === 'tangerine'
                    ? 'bg-[#FF9B42] text-[#17152A]'
                    : 'bg-[#FF665E] text-[#17152A]'
                }`}
              >
                {pop.text}
              </div>
            ))}
            <div className="mb-1 text-center font-pixel text-[9px] text-[#D7FF43] bg-[#17152A]/90 px-1.5 py-0.5 border border-[#0B0A16]">
              {state.player.name}
            </div>
            <PixelSprite
              avatar={state.player.avatar}
              size={68}
              anim={playerAnim}
              direction={playerDir}
            />
          </div>
        </div>

        {/* Unified In-Game Station Console (replaces bulky redundant bottom cards) */}
        <div className="border-t-2 border-[#0B0A16] bg-[#38204F]/75 p-4">
          {/* Compact 1-Row Quick Station Tabs */}
          <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-[#C8B8FF]/15">
            {location.actions.map((act) => {
              const owned = Boolean(act.assetId && state.assets.includes(act.assetId));
              const isSelected = activeAction?.id === act.id;
              return (
                <button
                  key={act.id}
                  onClick={() => {
                    soundEngine.playClick();
                    setSelectedActionId(act.id);
                  }}
                  className={`min-h-[40px] px-3 py-2 text-xs font-bold transition-colors pixel-btn whitespace-nowrap ${
                    isSelected
                      ? 'bg-[#D7FF43] text-[#17152A]'
                      : owned
                      ? 'bg-[#17152A]/60 text-[#C8B8FF] opacity-75'
                      : 'bg-[#17152A] text-[#FFF2D8] hover:bg-[#3155F5]'
                  }`}
                >
                  {act.propLabel ?? act.label.split('(')[0].trim()}
                  {owned ? ' ✓' : ''}
                </button>
              );
            })}
          </div>

          {/* Active Station Inspector Row */}
          {activeAction && (
            <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums text-[#C8B8FF]">
                  <span className="font-pixel text-[10px] text-[#51DDF2]">
                    {(activeAction.propLabel ?? activeAction.effectType.replace('_', ' ')).toUpperCase()}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{activeAction.timeMinutes}m</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {activeAction.energyCost < 0
                      ? `+${Math.abs(activeAction.energyCost)} EN`
                      : `-${activeAction.energyCost} EN`}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      activeAction.moneyGain
                        ? 'font-bold text-[#D7FF43]'
                        : activeAction.moneyCost > 0
                        ? 'font-bold text-[#FF9B42]'
                        : 'text-[#51DDF2]'
                    }
                  >
                    {activeAction.moneyGain
                      ? `+$${activeAction.moneyGain}`
                      : activeAction.moneyCost > 0
                      ? `-$${activeAction.moneyCost}`
                      : 'Free'}
                  </span>
                </div>
                <h2 className="mt-1 font-display text-base sm:text-lg font-bold text-[#FFF2D8]">
                  {activeAction.label}
                </h2>
                <p className="mt-0.5 text-xs text-[#C8B8FF] leading-relaxed">
                  {activeAction.description}
                </p>
              </div>

              <button
                onClick={() =>
                  walkAndTrigger(
                    activeStationX,
                    () => onPerformAction(activeAction.id),
                    activeAction
                  )
                }
                disabled={activeOwned}
                className={`inline-flex shrink-0 items-center justify-center gap-2 px-5 py-3 font-pixel text-[11px] font-bold pixel-btn whitespace-nowrap ${
                  activeOwned
                    ? 'bg-[#17152A] text-[#C8B8FF] opacity-65 cursor-default'
                    : 'bg-[#3155F5] text-[#FFF2D8] hover:bg-[#D7FF43] hover:text-[#17152A]'
                }`}
              >
                <Sparkles className="h-4 w-4" />
                {activeOwned ? 'ALREADY OWNED' : 'DO THIS NOW'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
