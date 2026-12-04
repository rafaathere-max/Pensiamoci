import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, BookOpen, Play, Settings, X } from 'lucide-react';
import { GameState } from '../types/game';

interface TitleScreenProps {
  existingSave: GameState | null;
  reducedMotion: boolean;
  onNewGame: () => void;
  onContinue: () => void;
  onOpenSettings: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  existingSave,
  reducedMotion,
  onNewGame,
  onContinue,
  onOpenSettings,
}) => {
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const emberCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Subtle floating twilight city embers & warm air motes over the pixel skyline
  useEffect(() => {
    if (reducedMotion) return;
    const canvas = emberCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motes = Array.from({ length: 28 }, (_, i) => ({
      x: ((i * 73) % 100) / 100,
      y: ((i * 41) % 100) / 100,
      speedY: 0.0004 + (i % 5) * 0.00018,
      driftX: ((i % 3) - 1) * 0.0002,
      size: i % 4 === 0 ? 3 : 2,
      color: i % 3 === 0 ? '#D7FF43' : i % 2 === 0 ? '#FF9B42' : '#51DDF2',
      phase: i * 0.7,
    }));

    let rafId = 0;
    const render = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      const t = Date.now() * 0.0015;

      for (const m of motes) {
        m.y -= m.speedY;
        m.x += m.driftX + Math.sin(t + m.phase) * 0.00015;
        if (m.y < -0.02) m.y = 1.02;
        if (m.x < -0.02) m.x = 1.02;
        if (m.x > 1.02) m.x = -0.02;

        const alpha = 0.25 + (Math.sin(t * 2 + m.phase) + 1) * 0.24;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = m.color;
        ctx.fillRect(Math.round(m.x * w), Math.round(m.y * h), m.size, m.size);
      }
      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [reducedMotion]);

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#17152A] text-[#FFF2D8]">
      {/* Pixel-Art City Panorama Background */}
      <div className="absolute inset-0 overflow-hidden">
        <img
          src="/src/assets/images/pixel_title_skyline_1796329302103.jpg"
          alt="Pixel-art twilight skyline of Northgate and Meridian"
          referrerPolicy="no-referrer"
          className={`h-full w-full object-cover object-center pixelated ${
            reducedMotion ? '' : 'animate-city-drift'
          }`}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#17152A]/95 via-[#17152A]/62 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#17152A] via-transparent to-[#17152A]/45" />
        <div className="pixel-stage-vignette pointer-events-none absolute inset-0" />
        {!reducedMotion && (
          <canvas
            ref={emberCanvasRef}
            width={960}
            height={540}
            className="pointer-events-none absolute inset-0 h-full w-full"
          />
        )}
      </div>

      {/* Main Content */}
      <div className="relative z-10 mx-auto flex min-h-screen max-w-6xl flex-col justify-between px-6 py-8 sm:px-12 lg:py-12">
        <div className="flex items-center justify-between text-xs text-[#C8B8FF]">
          <span className="font-pixel text-[11px] tracking-wider text-[#51DDF2]">
            NORTHGATE · MERIDIAN · OPEN-WORLD LIFE &amp; THINKING SIM
          </span>
        </div>

        <div className="my-auto max-w-xl py-8">
          <h1 className="font-display text-5xl font-bold tracking-tight text-[#FFF2D8] sm:text-7xl drop-shadow-[4px_4px_0_#0B0A16]">
            PENSIAMOCI
          </h1>
          <p className="mt-2 font-pixel text-sm sm:text-base text-[#D7FF43] drop-shadow-[2px_2px_0_#0B0A16]">
            &ldquo;Let&rsquo;s think about it.&rdquo;
          </p>

          <div className="relative mt-6 max-w-lg bg-[#17152A]/92 p-5 sm:p-6 pixel-panel">
            {/* Subtle pixel corner rivets */}
            <span className="pointer-events-none absolute left-1.5 top-1.5 h-1.5 w-1.5 bg-[#51DDF2]" />
            <span className="pointer-events-none absolute right-1.5 top-1.5 h-1.5 w-1.5 bg-[#51DDF2]" />
            <span className="pointer-events-none absolute bottom-1.5 left-1.5 h-1.5 w-1.5 bg-[#51DDF2]" />
            <span className="pointer-events-none absolute bottom-1.5 right-1.5 h-1.5 w-1.5 bg-[#51DDF2]" />
            <p className="text-sm sm:text-base leading-relaxed text-[#FFF2D8]">
              Think beyond the obvious. Walk two living pixel cities, talk with locals who remember your choices, master practical skills, and invent your own third-door way forward.
            </p>
          </div>

          {/* Primary Actions */}
          <div className="mt-7 flex flex-col gap-3 sm:max-w-xs">
            {existingSave && (
              <button
                onClick={onContinue}
                className="group flex items-center justify-between bg-[#D7FF43] px-5 py-3.5 text-left text-[#17152A] pixel-btn"
              >
                <div>
                  <div className="font-pixel text-sm font-bold">CONTINUE</div>
                  <div className="mt-0.5 font-mono text-xs text-[#17152A]/85 tabular-nums">
                    {existingSave.player.name} · Day {existingSave.day} · ${existingSave.money}
                  </div>
                </div>
                <Play className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-0.5" />
              </button>
            )}

            <button
              onClick={onNewGame}
              className={`group flex items-center justify-between px-5 py-3.5 pixel-btn ${
                existingSave
                  ? 'bg-[#3155F5] text-[#FFF2D8]'
                  : 'bg-[#D7FF43] text-[#17152A]'
              }`}
            >
              <span className="font-pixel text-sm font-bold">NEW GAME</span>
              <ArrowRight className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-0.5" />
            </button>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setShowHowToPlay(true)}
                className="flex items-center justify-center gap-2 bg-[#38204F] px-4 py-2.5 text-xs font-semibold text-[#FFF2D8] pixel-btn hover:bg-[#3155F5] whitespace-nowrap"
              >
                <BookOpen className="h-4 w-4 text-[#51DDF2]" />
                <span>How to Play</span>
              </button>
              <button
                onClick={onOpenSettings}
                className="flex items-center justify-center gap-2 bg-[#38204F] px-4 py-2.5 text-xs font-semibold text-[#FFF2D8] pixel-btn hover:bg-[#3155F5] whitespace-nowrap"
              >
                <Settings className="h-4 w-4 text-[#C8B8FF]" />
                <span>Settings</span>
              </button>
            </div>
          </div>
        </div>

        <div className="font-pixel text-[11px] text-[#C8B8FF]/90">
          WHEN EVERYTHING GOES WRONG, WHAT ELSE CAN YOU DO?
        </div>
      </div>

      {/* How to Play Modal */}
      {showHowToPlay && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#17152A]/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="how-to-play-title"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto bg-[#FFF2D8] p-6 text-[#17152A] pixel-panel">
            <div className="flex items-center justify-between border-b-2 border-[#17152A] pb-4">
              <h2 id="how-to-play-title" className="font-display text-2xl font-bold">
                How Pensiamoci Works
              </h2>
              <button
                onClick={() => setShowHowToPlay(false)}
                className="bg-[#FF665E] p-1.5 text-[#17152A] pixel-btn"
                aria-label="Close How to Play"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-4 text-sm leading-relaxed">
              <div>
                <h3 className="font-display text-base font-bold text-[#3155F5]">
                  1. Explore a Living World
                </h3>
                <p className="mt-1">
                  Start in <strong>Northgate</strong>, walk or tap across districts, and step inside buildings to meet people, inspect noticeboards, study, or take shifts. Ride the regional train to <strong>Meridian</strong> whenever you want bigger opportunities.
                </p>
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-[#3155F5]">
                  2. Time, Money &amp; Energy Are Real
                </h3>
                <p className="mt-1">
                  Travel, work, and conversations consume real hours and energy. Rent recurs weekly. Rest overnight to advance the day and surface new city events.
                </p>
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-[#3155F5]">
                  3. Third-Door Decisions
                </h3>
                <p className="mt-1">
                  When challenges appear, test direct approaches, iterative fixes, or write your own custom plan in natural language. Neither conventional nor unconventional ideas are automatically best—context decides.
                </p>
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-[#3155F5]">
                  4. Bounce Back Anytime
                </h3>
                <p className="mt-1">
                  Use Recovery stabilization, Career Reset, or your Thinking Dashboard evidence whenever a plan breaks down.
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setShowHowToPlay(false)}
                className="bg-[#3155F5] px-5 py-2.5 font-pixel text-xs font-bold text-[#FFF2D8] pixel-btn"
              >
                READY TO PLAY
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
