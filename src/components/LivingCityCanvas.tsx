import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  DoorOpen,
  MapPin,
  Sparkles,
  Train,
  Users,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { CityId, CityLocation, GameState } from '../types/game';
import { CITIES, LOCATIONS } from '../data/world';
import { CHARACTERS } from '../data/characters';
import { CAREER_OPPORTUNITIES } from '../data/careers';
import { SITUATIONS } from '../data/situations';
import { PixelSprite, SpriteAnimState, SpriteDirection } from './PixelSprite';
import { soundEngine } from '../audio/soundEngine';

interface LivingCityCanvasProps {
  state: GameState;
  viewingCity: CityId;
  onSwitchViewingCity: (city: CityId) => void;
  onSelectAndTravel: (locationId: string) => void;
  onEnterLocation: (locationId: string) => void;
  onTakeIntercityTrain: () => void;
}

interface PathFollower {
  id: number;
  routeIndex: number;
  segmentIdx: number;
  progress: number;
  speed: number;
  forward: boolean;
  color: string;
  isVehicle?: boolean;
}

// Explicit street/avenue & rail waypoints matched to city map corridors
const CITY_ROUTES: Record<CityId, { x: number; y: number }[][]> = {
  northgate: [
    [
      { x: 16, y: 47 },
      { x: 30, y: 66 },
      { x: 57, y: 53 },
      { x: 75, y: 36 },
    ],
    [
      { x: 18, y: 44 },
      { x: 33, y: 31 },
      { x: 54, y: 21 },
      { x: 58, y: 48 },
    ],
    [
      { x: 24, y: 69 },
      { x: 42, y: 63 },
      { x: 57, y: 52 },
      { x: 34, y: 33 },
    ],
  ],
  meridian: [
    [
      { x: 14, y: 41 },
      { x: 34, y: 53 },
      { x: 55, y: 48 },
      { x: 84, y: 47 },
    ],
    [
      { x: 52, y: 24 },
      { x: 55, y: 46 },
      { x: 53, y: 74 },
      { x: 34, y: 56 },
    ],
    [
      { x: 33, y: 55 },
      { x: 53, y: 74 },
      { x: 82, y: 50 },
    ],
  ],
};

const RAIL_CORRIDOR: Record<CityId, { x: number; y: number }[]> = {
  northgate: [
    { x: 8, y: 28 },
    { x: 42, y: 30 },
    { x: 77, y: 33 },
    { x: 94, y: 35 },
  ],
  meridian: [
    { x: 8, y: 45 },
    { x: 38, y: 45 },
    { x: 56, y: 46 },
    { x: 94, y: 44 },
  ],
};

export const LivingCityCanvas: React.FC<LivingCityCanvasProps> = ({
  state,
  viewingCity,
  onSwitchViewingCity,
  onSelectAndTravel,
  onEnterLocation,
  onTakeIntercityTrain,
}) => {
  const cityInfo = CITIES[viewingCity];
  const cityLocations = useMemo(
    () => LOCATIONS.filter((l) => l.cityId === viewingCity),
    [viewingCity]
  );

  const currentLoc =
    LOCATIONS.find((l) => l.id === state.locationId) ?? cityLocations[0];
  const [selectedLocId, setSelectedLocId] = useState<string>(state.locationId);
  const [hoveredLocId, setHoveredLocId] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [weatherMode, setWeatherMode] = useState<'clear' | 'breeze' | 'mist'>('clear');
  const [nearbyLocId, setNearbyLocId] = useState<string | null>(
    currentLoc.cityId === viewingCity ? currentLoc.id : null
  );

  const [spritePos, setSpritePos] = useState<{ x: number; y: number }>({
    x: currentLoc.mapX,
    y: currentLoc.mapY + 4,
  });
  const [spriteAnim, setSpriteAnim] = useState<SpriteAnimState>('idle');
  const [spriteDir, setSpriteDir] = useState<SpriteDirection>('down');

  const activeSituationsInCity = useMemo(() => {
    return SITUATIONS.filter(
      (s) =>
        state.activeSituationIds.includes(s.id) &&
        (s.cityId === viewingCity || s.cityId === 'any')
    );
  }, [state.activeSituationIds, viewingCity]);

  const highlightHubLocId = useMemo(() => {
    if (activeSituationsInCity.length === 0) return null;
    if (viewingCity === 'northgate') return 'ng_cafe';
    return 'md_station';
  }, [activeSituationsInCity.length, viewingCity]);

  useEffect(() => {
    const target = LOCATIONS.find((l) => l.id === state.locationId);
    if (target && target.cityId === viewingCity) {
      setSelectedLocId(target.id);
      setNearbyLocId(target.id);
      setSpriteAnim('walk');
      setSpriteDir(target.mapX < spritePos.x ? 'left' : 'right');
      setSpritePos({ x: target.mapX, y: target.mapY + 4 });
      const t = window.setTimeout(() => setSpriteAnim('idle'), 520);
      return () => window.clearTimeout(t);
    }
    setNearbyLocId(null);
    return undefined;
  }, [state.locationId, viewingCity]);

  const timeTint = useMemo(() => {
    const m = state.minuteOfDay;
    if (m < 420) return 'bg-[#17152A]/40';
    if (m < 720) return 'bg-[#51DDF2]/5';
    if (m < 1050) return 'bg-transparent';
    if (m < 1260) return 'bg-[#38204F]/25';
    return 'bg-[#17152A]/45';
  }, [state.minuteOfDay]);

  useEffect(() => {
    if (state.day % 4 === 0) setWeatherMode('mist');
    else if (state.day % 2 === 0) setWeatherMode('breeze');
    else setWeatherMode('clear');
  }, [state.day]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    if (state.settings.reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette = ['#D7FF43', '#51DDF2', '#FF9B42', '#FFF2D8', '#C8B8FF', '#FF665E'];
    const routes = CITY_ROUTES[viewingCity];
    const railWaypoints = RAIL_CORRIDOR[viewingCity];

    const entities: PathFollower[] = Array.from({ length: 11 }, (_, i) => ({
      id: i,
      routeIndex: i % routes.length,
      segmentIdx: i % (routes[i % routes.length].length - 1),
      progress: ((i * 29) % 100) / 100,
      speed: 0.0022 + (i % 4) * 0.0005,
      forward: i % 2 === 0,
      color: palette[i % palette.length],
    }));

    entities.push({
      id: 99,
      routeIndex: 0,
      segmentIdx: 0,
      progress: 0.1,
      speed: 0.0055,
      forward: true,
      color: viewingCity === 'northgate' ? '#FF9B42' : '#51DDF2',
      isVehicle: true,
    });

    let rafId = 0;
    const render = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      for (const ent of entities) {
        const pts = ent.isVehicle ? railWaypoints : routes[ent.routeIndex];
        const maxSeg = pts.length - 1;

        if (ent.forward) {
          ent.progress += ent.speed;
          if (ent.progress >= 1) {
            ent.progress = 0;
            if (ent.segmentIdx < maxSeg - 1) {
              ent.segmentIdx += 1;
            } else if (ent.isVehicle) {
              ent.segmentIdx = 0;
            } else {
              ent.forward = false;
              ent.progress = 1;
            }
          }
        } else {
          ent.progress -= ent.speed;
          if (ent.progress <= 0) {
            ent.progress = 1;
            if (ent.segmentIdx > 0) {
              ent.segmentIdx -= 1;
            } else {
              ent.forward = true;
              ent.progress = 0;
            }
          }
        }

        const pA = pts[ent.segmentIdx];
        const pB = pts[Math.min(maxSeg, ent.segmentIdx + 1)];
        const xPct = pA.x + (pB.x - pA.x) * ent.progress;
        const yPct = pA.y + (pB.y - pA.y) * ent.progress;

        const px = Math.round((xPct / 100) * w);
        const py = Math.round((yPct / 100) * h);

        if (ent.isVehicle) {
          ctx.fillStyle = '#0B0A16';
          ctx.fillRect(px - 14, py - 5, 28, 10);
          ctx.fillStyle = ent.color;
          ctx.fillRect(px - 13, py - 4, 26, 8);
          ctx.fillStyle = '#FFF2D8';
          ctx.fillRect(px - 9, py - 2, 5, 3);
          ctx.fillRect(px - 1, py - 2, 5, 3);
          ctx.fillRect(px + 7, py - 2, 4, 3);
        } else {
          ctx.fillStyle = '#0B0A16';
          ctx.fillRect(px - 2, py - 5, 5, 8);
          ctx.fillStyle = ent.color;
          ctx.fillRect(px - 1, py - 4, 3, 5);
        }
      }

      if (weatherMode !== 'clear') {
        const now = Date.now() / 40;
        ctx.fillStyle =
          weatherMode === 'mist'
            ? 'rgba(81,221,242,0.24)'
            : 'rgba(215,255,67,0.18)';
        for (let i = 0; i < 14; i++) {
          const rx = (i * 97 + now * 1.3) % w;
          const ry = (i * 53 + now * (weatherMode === 'mist' ? 2.0 : 0.6)) % h;
          ctx.fillRect(
            Math.round(rx),
            Math.round(ry),
            2,
            weatherMode === 'mist' ? 4 : 2
          );
        }
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [viewingCity, weatherMode, state.settings.reducedMotion]);

  const moveSpriteStep = (dx: number, dy: number) => {
    setSpriteAnim('walk');
    if (dx < 0) setSpriteDir('left');
    else if (dx > 0) setSpriteDir('right');
    else if (dy < 0) setSpriteDir('up');
    else setSpriteDir('down');

    soundEngine.playFootstep();

    setSpritePos((prev) => {
      const nx = Math.max(8, Math.min(92, prev.x + dx));
      const ny = Math.max(12, Math.min(88, prev.y + dy));
      let closest: CityLocation | null = null;
      let minDist = 11.5;
      for (const loc of cityLocations) {
        const dist = Math.hypot(loc.mapX - nx, loc.mapY - ny);
        if (dist < minDist) {
          minDist = dist;
          closest = loc;
        }
      }
      if (closest) {
        setSelectedLocId(closest.id);
        setNearbyLocId(closest.id);
      } else {
        setNearbyLocId(null);
      }
      return { x: nx, y: ny };
    });

    window.setTimeout(() => setSpriteAnim('idle'), 240);
  };

  const selectedLoc =
    cityLocations.find((l) => l.id === selectedLocId) ?? cityLocations[0];
  const isPlayerInViewingCity = state.cityId === viewingCity;
  const isAtSelected = state.locationId === selectedLoc.id;
  const isNearSelected = nearbyLocId === selectedLoc.id;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') moveSpriteStep(-3.5, 0);
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') moveSpriteStep(3.5, 0);
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') moveSpriteStep(0, -3.5);
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') moveSpriteStep(0, 3.5);
      if ((e.key === 'Enter' || e.key === 'e' || e.key === 'E') && isPlayerInViewingCity) {
        if (isAtSelected) {
          onEnterLocation(selectedLoc.id);
        } else {
          onSelectAndTravel(selectedLoc.id);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cityLocations, isPlayerInViewingCity, isAtSelected, selectedLoc.id]);

  const charsAtSelected = CHARACTERS.filter((c) =>
    selectedLoc.characterIds.includes(c.id)
  );
  const oppsAtSelected = CAREER_OPPORTUNITIES.filter(
    (o) => o.locationId === selectedLoc.id
  );

  const hasPass = state.assets.includes('transit_card');
  const rawFare = selectedLoc.transitCost + state.modifiers.transitSurcharge;
  const fare = hasPass ? Math.ceil(rawFare * 0.5) : rawFare;

  return (
    <div className="relative flex flex-col gap-3">
      {/* World Stage Container */}
      <div className="relative h-[64vh] min-h-[440px] sm:h-[75vh] w-full overflow-hidden bg-[#17152A] pixel-panel">
        <div
          className="relative h-full w-full transition-transform duration-300 ease-out"
          style={{
            transform: `scale(${zoom})`,
            transformOrigin: `${spritePos.x}% ${spritePos.y}%`,
          }}
        >
          <img
            src={cityInfo.mapImage}
            alt={`${cityInfo.name} interactive pixel-art city`}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover pixelated select-none"
          />

          <div
            className={`pointer-events-none absolute inset-0 transition-colors duration-700 ${timeTint}`}
          />
          <div className="pixel-stage-vignette pointer-events-none absolute inset-0" />

          <canvas
            ref={canvasRef}
            width={960}
            height={540}
            className="pointer-events-none absolute inset-0 h-full w-full"
          />

          {/* Compact Non-Obstructive Beacon Map Pins */}
          {cityLocations.map((loc) => {
            const isHere = state.locationId === loc.id;
            const isSelected = selectedLoc.id === loc.id;
            const isHovered = hoveredLocId === loc.id;
            const npcCount = loc.characterIds.length;
            const ownsLinked = Boolean(loc.linkedAssetId && state.assets.includes(loc.linkedAssetId));
            const hasSignal = highlightHubLocId === loc.id;
            const showExpandedLabel = isSelected || isHere || isHovered;

            return (
              <button
                key={loc.id}
                onClick={() => {
                  soundEngine.playClick();
                  setSelectedLocId(loc.id);
                }}
                onMouseEnter={() => setHoveredLocId(loc.id)}
                onMouseLeave={() => setHoveredLocId(null)}
                style={{ left: `${loc.mapX}%`, top: `${loc.mapY}%` }}
                aria-label={`${loc.name} (${loc.district})`}
                className={`group absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center focus-visible:outline-2 focus-visible:outline-[#D7FF43] ${
                  isSelected || isHovered ? 'z-20' : 'z-10'
                }`}
              >
                {/* Signal or Owned Gear Flag */}
                {(hasSignal || ownsLinked) && (
                  <div className="mb-1 flex items-center gap-1 whitespace-nowrap">
                    {hasSignal && (
                      <span className="bg-[#FF9B42] px-1.5 py-0.5 font-pixel text-[8px] font-bold text-[#17152A] border border-[#0B0A16] shadow-[2px_2px_0_#0B0A16]">
                        ! SIGNAL
                      </span>
                    )}
                    {ownsLinked && (
                      <span className="bg-[#D7FF43] px-1.5 py-0.5 font-pixel text-[8px] font-bold text-[#17152A] border border-[#0B0A16] shadow-[2px_2px_0_#0B0A16]">
                        ★ GEAR
                      </span>
                    )}
                  </div>
                )}

                {/* Crisp Tactile Pixel Beacon Pin (leaves building art visible!) */}
                <span
                  className={`flex h-7 w-7 items-center justify-center border-2 border-[#0B0A16] shadow-[2px_2px_0_#0B0A16] transition-transform duration-150 ${
                    isSelected
                      ? 'scale-115 bg-[#D7FF43] text-[#17152A]'
                      : isHere
                      ? 'bg-[#FF9B42] text-[#17152A]'
                      : 'bg-[#17152A]/90 text-[#51DDF2] group-hover:scale-110 group-hover:bg-[#3155F5] group-hover:text-[#FFF2D8]'
                  }`}
                >
                  <MapPin className="h-3.5 w-3.5" />
                </span>

                {/* Compact Location Tag */}
                <span
                  className={`mt-1 whitespace-nowrap px-1.5 py-0.5 font-pixel text-[9px] leading-none border border-[#0B0A16] shadow-[2px_2px_0_#0B0A16] transition-opacity ${
                    showExpandedLabel
                      ? 'bg-[#17152A]/95 text-[#FFF2D8] opacity-100'
                      : 'bg-[#17152A]/80 text-[#C8B8FF] opacity-90'
                  }`}
                >
                  {loc.name.split(' ').slice(0, 2).join(' ')}
                  {npcCount > 0 ? ` · ${npcCount}` : ''}
                </span>
              </button>
            );
          })}

          {/* Animated Player Pixel Sprite in the City */}
          {isPlayerInViewingCity && (
            <div
              style={{ left: `${spritePos.x}%`, top: `${spritePos.y}%` }}
              className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2 transition-all duration-500 ease-out"
            >
              <div className="flex flex-col items-center">
                {isNearSelected && (
                  <div className="mb-0.5 bg-[#D7FF43] px-1.5 py-0.5 font-pixel text-[8px] font-bold text-[#17152A] border border-[#0B0A16] shadow-[2px_2px_0_#0B0A16] whitespace-nowrap">
                    {isAtSelected ? '[E] ENTER' : '[E] TRAVEL'}
                  </div>
                )}
                <div className="mb-0.5 bg-[#17152A]/90 px-1.5 py-0.5 font-pixel text-[9px] text-[#D7FF43] border border-[#0B0A16]">
                  {state.player.name}
                </div>
                <PixelSprite
                  avatar={state.player.avatar}
                  size={48}
                  anim={spriteAnim}
                  direction={spriteDir}
                />
              </div>
            </div>
          )}
        </div>

        {/* Top-Left City Switcher */}
        <div className="absolute left-3 top-3 z-30 flex items-center gap-2.5">
          <div className="inline-flex bg-[#17152A]/95 p-1 pixel-panel">
            {(['northgate', 'meridian'] as CityId[]).map((cid) => (
              <button
                key={cid}
                onClick={() => {
                  soundEngine.playClick();
                  onSwitchViewingCity(cid);
                  const first = LOCATIONS.find((l) => l.cityId === cid);
                  if (first) setSelectedLocId(first.id);
                }}
                className={`px-3 py-1.5 font-pixel text-[10px] sm:text-[11px] transition-colors whitespace-nowrap ${
                  viewingCity === cid
                    ? 'bg-[#D7FF43] text-[#17152A]'
                    : 'text-[#C8B8FF] hover:text-[#FFF2D8]'
                }`}
              >
                {CITIES[cid].name.toUpperCase()}
                {state.cityId === cid ? ' ★' : ''}
              </button>
            ))}
          </div>

          <span className="hidden sm:inline-block bg-[#17152A]/75 px-2.5 py-1 text-[11px] font-mono text-[#C8B8FF]">
            {weatherMode === 'mist'
              ? 'Harbor Mist'
              : weatherMode === 'breeze'
              ? 'Evening Breeze'
              : 'Clear Sky'}
          </span>
        </div>

        {/* Top-Right Map Zoom */}
        <div className="absolute right-3 top-3 z-30 flex items-center gap-1.5">
          <button
            onClick={() => setZoom((z) => Math.max(1, Number((z - 0.2).toFixed(2))))}
            className="bg-[#17152A]/92 p-2 text-[#FFF2D8] pixel-btn hover:bg-[#3155F5]"
            aria-label="Zoom out map"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.2).toFixed(2))))}
            className="bg-[#17152A]/92 p-2 text-[#FFF2D8] pixel-btn hover:bg-[#3155F5]"
            aria-label="Zoom in map"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
        </div>

        {/* Subtle Bottom-Left Walk Controls (Touch/Mouse Friendly) */}
        {isPlayerInViewingCity && (
          <div className="absolute bottom-3 left-3 z-30 hidden md:grid grid-cols-3 gap-0.5 bg-[#17152A]/78 p-1 border border-[#0B0A16]">
            <div />
            <button
              onClick={() => moveSpriteStep(0, -4)}
              className="p-1.5 text-[#C8B8FF] hover:bg-[#3155F5] hover:text-[#FFF2D8]"
              aria-label="Walk North"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
            <div />
            <button
              onClick={() => moveSpriteStep(-4, 0)}
              className="p-1.5 text-[#C8B8FF] hover:bg-[#3155F5] hover:text-[#FFF2D8]"
              aria-label="Walk West"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => moveSpriteStep(0, 4)}
              className="p-1.5 text-[#C8B8FF] hover:bg-[#3155F5] hover:text-[#FFF2D8]"
              aria-label="Walk South"
            >
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => moveSpriteStep(4, 0)}
              className="p-1.5 text-[#C8B8FF] hover:bg-[#3155F5] hover:text-[#FFF2D8]"
              aria-label="Walk East"
            >
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Sleek Floating Location Inspector Over World */}
        <div className="absolute bottom-3 right-3 left-3 sm:left-auto sm:w-[372px] z-30 bg-[#17152A]/94 p-3.5 pixel-panel-lime">
          <div className="min-w-0">
            <div className="font-mono text-[11px] text-[#51DDF2]">
              {cityInfo.name} · {selectedLoc.district}
              {isAtSelected ? ' · You are outside' : ''}
            </div>
            <h2 className="mt-0.5 font-display text-base sm:text-lg font-bold text-[#FFF2D8] truncate">
              {selectedLoc.name}
            </h2>
            <p className="mt-0.5 text-xs text-[#C8B8FF] line-clamp-2">
              {selectedLoc.purpose}
            </p>
            {selectedLoc.ambientRumor && (
              <p className="mt-1.5 flex items-start gap-1.5 text-[11px] text-[#FFF2D8]/90">
                <Sparkles className="h-3.5 w-3.5 text-[#D7FF43] shrink-0 mt-0.5" />
                <span className="line-clamp-2">{selectedLoc.ambientRumor}</span>
              </p>
            )}
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#C8B8FF]/15 pt-2.5">
            <div className="flex items-center gap-2 text-[11px] text-[#C8B8FF] tabular-nums">
              {charsAtSelected.length > 0 && (
                <span className="inline-flex items-center gap-1 text-[#51DDF2]">
                  <Users className="h-3.5 w-3.5" />
                  {charsAtSelected.map((c) => c.name.split(' ')[0]).join(', ')}
                </span>
              )}
              {oppsAtSelected.length > 0 && (
                <span className="font-mono text-[#FF9B42]">
                  {charsAtSelected.length > 0 ? '· ' : ''}
                  {oppsAtSelected.length} lead{oppsAtSelected.length > 1 ? 's' : ''}
                </span>
              )}
            </div>

            {isPlayerInViewingCity ? (
              isAtSelected ? (
                <button
                  onClick={() => onEnterLocation(selectedLoc.id)}
                  className="inline-flex items-center gap-1.5 bg-[#D7FF43] px-3.5 py-2 font-pixel text-[10px] font-bold text-[#17152A] pixel-btn whitespace-nowrap"
                >
                  <DoorOpen className="h-3.5 w-3.5" />
                  STEP INSIDE
                </button>
              ) : (
                <button
                  onClick={() => onSelectAndTravel(selectedLoc.id)}
                  className="inline-flex items-center gap-1.5 bg-[#3155F5] px-3.5 py-2 font-pixel text-[10px] font-bold text-[#FFF2D8] pixel-btn whitespace-nowrap tabular-nums"
                >
                  GO HERE · {selectedLoc.travelMinutesFromHub}M · ${fare}
                </button>
              )
            ) : (
              <button
                onClick={onTakeIntercityTrain}
                className="inline-flex items-center gap-1.5 bg-[#FF9B42] px-3.5 py-2 font-pixel text-[10px] font-bold text-[#17152A] pixel-btn whitespace-nowrap tabular-nums"
              >
                <Train className="h-3.5 w-3.5" />
                RAIL TO {cityInfo.name.toUpperCase()} ($45)
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Quiet District Quick-Jump Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <span className="hidden sm:inline text-[11px] font-mono text-[#C8B8FF] shrink-0 mr-1">
          Districts:
        </span>
        {cityLocations.map((loc) => {
          const isHere = state.locationId === loc.id;
          const isSelected = selectedLoc.id === loc.id;
          return (
            <button
              key={loc.id}
              onClick={() => {
                soundEngine.playClick();
                setSelectedLocId(loc.id);
              }}
              className={`shrink-0 px-3 py-1.5 text-left text-xs transition-colors border border-[#0B0A16] whitespace-nowrap ${
                isSelected
                  ? 'bg-[#3155F5] text-[#FFF2D8] font-bold'
                  : isHere
                  ? 'bg-[#38204F] text-[#D7FF43] font-semibold'
                  : 'bg-[#17152A] text-[#C8B8FF] hover:text-[#FFF2D8]'
              }`}
            >
              {loc.name}
              {isHere ? ' · Here' : ''}
            </button>
          );
        })}
      </div>
    </div>
  );
};
