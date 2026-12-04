import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Compass } from 'lucide-react';
import { AvatarConfig } from '../types/game';
import { BACKGROUND_PRESETS } from '../data/world';
import { SKILLS } from '../data/skills';
import { PixelSprite } from '../components/PixelSprite';

interface OnboardingScreenProps {
  onBackToTitle: () => void;
  onComplete: (params: {
    name: string;
    backgroundId: string;
    interests: string[];
    ambitionNote: string;
    avatar: AvatarConfig;
  }) => void;
}

const SKIN_TONES = ['#F1D4C2', '#E8C5B0', '#D4A181', '#B97E58', '#8C5639', '#6F422B'];
const HAIR_COLORS = ['#191716', '#4A3728', '#756658', '#A86E3B', '#C8B8FF'];
const HAIR_STYLES: AvatarConfig['hairStyle'][] = ['short', 'wavy', 'curls', 'bob', 'buzz', 'tied'];
const OUTFIT_COLORS = ['#3155F5', '#FF665E', '#FF9B42', '#38204F', '#2E6E65', '#2B303A'];

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({
  onBackToTitle,
  onComplete,
}) => {
  const [step, setStep] = useState(1);
  const [name, setName] = useState('Jordan');
  const [avatar, setAvatar] = useState<AvatarConfig>({
    skinTone: '#D4A181',
    hairStyle: 'wavy',
    hairColor: '#2C2623',
    outfitColor: '#3155F5',
    glasses: false,
    scarfOrCollar: 'collar',
  });
  const [backgroundId, setBackgroundId] = useState(BACKGROUND_PRESETS[0].id);
  const [previewAnim, setPreviewAnim] = useState<'idle' | 'walk'>('idle');

  const selectedBg =
    BACKGROUND_PRESETS.find((b) => b.id === backgroundId) ?? BACKGROUND_PRESETS[0];

  return (
    <div className="min-h-screen bg-[#17152A] text-[#FFF2D8]">
      <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8 lg:py-12">
        {/* Progress Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#38204F] pb-5">
          <div>
            <button
              onClick={onBackToTitle}
              className="inline-flex items-center gap-1.5 font-pixel text-[11px] text-[#C8B8FF] hover:text-[#D7FF43]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              TITLE
            </button>
            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Begin With an Open Horizon
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {[1, 2, 3].map((num) => (
              <button
                key={num}
                onClick={() => num < step && setStep(num)}
                disabled={num > step}
                className={`flex h-9 w-9 items-center justify-center font-pixel text-xs pixel-btn ${
                  step === num
                    ? 'bg-[#D7FF43] text-[#17152A]'
                    : num < step
                    ? 'bg-[#3155F5] text-[#FFF2D8]'
                    : 'bg-[#38204F] text-[#C8B8FF]'
                }`}
              >
                {num < step ? <Check className="h-4 w-4" /> : num}
              </button>
            ))}
          </div>
        </div>

        {/* Step 1: Sprite Appearance & Name */}
        {step === 1 && (
          <div className="mt-8 grid gap-6 lg:grid-cols-12 items-start">
            <div className="lg:col-span-5 space-y-4">
              <div className="overflow-hidden bg-[#38204F] pixel-panel">
                <div className="relative h-48 overflow-hidden">
                  <img
                    src="/src/assets/images/pixel_interior_scene_1796329304066.jpg"
                    alt="Northgate studio lounge"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover pixelated"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#17152A] via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-4 flex items-end gap-4">
                    <div className="bg-[#17152A]/90 p-2 pixel-panel-lime">
                      <PixelSprite avatar={avatar} size={76} anim={previewAnim} />
                    </div>
                    <div className="pb-1">
                      <div className="font-pixel text-[10px] text-[#51DDF2]">PLAYER SPRITE</div>
                      <div className="font-display text-xl font-bold text-[#FFF2D8]">
                        {name.trim() || 'Jordan'}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between bg-[#17152A] px-4 py-3 text-xs">
                  <span className="text-[#C8B8FF]">Preview Animation</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewAnim('idle')}
                      className={`px-2.5 py-1 font-pixel text-[10px] pixel-btn ${
                        previewAnim === 'idle' ? 'bg-[#D7FF43] text-[#17152A]' : 'bg-[#38204F] text-[#FFF2D8]'
                      }`}
                    >
                      IDLE
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewAnim('walk')}
                      className={`px-2.5 py-1 font-pixel text-[10px] pixel-btn ${
                        previewAnim === 'walk' ? 'bg-[#D7FF43] text-[#17152A]' : 'bg-[#38204F] text-[#FFF2D8]'
                      }`}
                    >
                      WALK
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-5 bg-[#38204F]/65 p-6 pixel-panel">
              <div>
                <label htmlFor="char-name" className="block font-pixel text-xs text-[#D7FF43]">
                  CHARACTER NAME
                </label>
                <input
                  id="char-name"
                  type="text"
                  maxLength={28}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-2 w-full border-2 border-[#0B0A16] bg-[#17152A] px-4 py-2.5 text-base text-[#FFF2D8] focus:border-[#D7FF43] focus:outline-none"
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <span className="block font-pixel text-[11px] text-[#C8B8FF]">SKIN TONE</span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {SKIN_TONES.map((tone) => (
                      <button
                        key={tone}
                        type="button"
                        onClick={() => setAvatar({ ...avatar, skinTone: tone })}
                        className={`h-8 w-8 pixel-btn ${
                          avatar.skinTone === tone ? 'ring-2 ring-[#D7FF43]' : ''
                        }`}
                        style={{ backgroundColor: tone }}
                        aria-label={`Skin tone ${tone}`}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block font-pixel text-[11px] text-[#C8B8FF]">HAIR COLOR</span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {HAIR_COLORS.map((hc) => (
                      <button
                        key={hc}
                        type="button"
                        onClick={() => setAvatar({ ...avatar, hairColor: hc })}
                        className={`h-8 w-8 pixel-btn ${
                          avatar.hairColor === hc ? 'ring-2 ring-[#D7FF43]' : ''
                        }`}
                        style={{ backgroundColor: hc }}
                        aria-label={`Hair color ${hc}`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <span className="block font-pixel text-[11px] text-[#C8B8FF]">HAIR STYLE</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {HAIR_STYLES.map((style) => (
                    <button
                      key={style}
                      type="button"
                      onClick={() => setAvatar({ ...avatar, hairStyle: style })}
                      className={`px-3 py-1.5 font-pixel text-[10px] uppercase pixel-btn ${
                        avatar.hairStyle === style
                          ? 'bg-[#D7FF43] text-[#17152A]'
                          : 'bg-[#17152A] text-[#C8B8FF]'
                      }`}
                    >
                      {style}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <span className="block font-pixel text-[11px] text-[#C8B8FF]">JACKET COLOR</span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {OUTFIT_COLORS.map((oc) => (
                      <button
                        key={oc}
                        type="button"
                        onClick={() => setAvatar({ ...avatar, outfitColor: oc })}
                        className={`h-8 w-8 pixel-btn ${
                          avatar.outfitColor === oc ? 'ring-2 ring-[#D7FF43]' : ''
                        }`}
                        style={{ backgroundColor: oc }}
                        aria-label={`Jacket color ${oc}`}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block font-pixel text-[11px] text-[#C8B8FF]">ACCESSORIES</span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {(['collar', 'scarf', 'hoodie'] as const).map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setAvatar({ ...avatar, scarfOrCollar: item })}
                        className={`px-3 py-1.5 font-pixel text-[10px] uppercase pixel-btn ${
                          avatar.scarfOrCollar === item
                            ? 'bg-[#51DDF2] text-[#17152A]'
                            : 'bg-[#17152A] text-[#C8B8FF]'
                        }`}
                      >
                        {item}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setAvatar({ ...avatar, glasses: !avatar.glasses })}
                      className={`px-3 py-1.5 font-pixel text-[10px] pixel-btn ${
                        avatar.glasses
                          ? 'bg-[#FF9B42] text-[#17152A]'
                          : 'bg-[#17152A] text-[#C8B8FF]'
                      }`}
                    >
                      GLASSES: {avatar.glasses ? 'ON' : 'OFF'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Background */}
        {step === 2 && (
          <div className="mt-8 space-y-5">
            <div>
              <h2 className="font-display text-2xl font-bold">Choose Your Starting Footing</h2>
              <p className="mt-1 text-sm text-[#C8B8FF]">
                Sets your starting cash and early habits—never locks your future path.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {BACKGROUND_PRESETS.map((bg) => {
                const active = backgroundId === bg.id;
                return (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => setBackgroundId(bg.id)}
                    className={`p-5 text-left transition-colors ${
                      active
                        ? 'bg-[#3155F5] text-[#FFF2D8] pixel-panel-lime'
                        : 'bg-[#38204F]/65 text-[#FFF2D8] pixel-panel hover:bg-[#38204F]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-display text-lg font-bold">{bg.title}</div>
                        <div className="mt-0.5 text-xs text-[#51DDF2]">{bg.subtitle}</div>
                      </div>
                      <span className="bg-[#17152A] px-2.5 py-1 font-mono text-sm font-bold text-[#D7FF43] tabular-nums">
                        ${bg.startingMoney}
                      </span>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-[#FFF2D8]/85">
                      {bg.description}
                    </p>
                    <div className="mt-4 border-t border-white/15 pt-3 text-xs text-[#FFF2D8]/90">
                      {bg.housingType} (${bg.weeklyRent}/wk) ·{' '}
                      {Object.keys(bg.startingSkills)
                        .map((k) => SKILLS[k as keyof typeof SKILLS].name)
                        .join(', ')}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 3: World Arrival — No Fixed Ambition */}
        {step === 3 && (
          <div className="mt-8 bg-[#FFF2D8] p-6 sm:p-8 text-[#17152A] pixel-panel">
            <div className="grid gap-8 md:grid-cols-12 items-center">
              <div className="md:col-span-4 flex flex-col items-center text-center">
                <div className="bg-[#17152A] p-4 pixel-panel">
                  <PixelSprite avatar={avatar} size={96} anim="idle" />
                </div>
                <h2 className="mt-4 font-display text-2xl font-bold">{name.trim() || 'Jordan'}</h2>
                <div className="mt-1 font-pixel text-[11px] text-[#3155F5]">
                  {selectedBg.title.toUpperCase()}
                </div>
              </div>

              <div className="md:col-span-8 space-y-4">
                <div className="inline-flex items-center gap-2 bg-[#17152A] px-3 py-1 font-pixel text-[10px] text-[#D7FF43]">
                  <Compass className="h-3.5 w-3.5" />
                  NO PREDEFINED CAREER OR SCRIPT
                </div>
                <h3 className="font-display text-2xl font-bold">
                  Stepping Into Northgate
                </h3>
                <p className="text-sm leading-relaxed text-[#17152A]/85">
                  You arrive on Canal Row with <strong className="font-mono tabular-nums">${selectedBg.startingMoney}</strong> and zero fixed goals assigned upfront. Walk Northgate, meet locals, test small experiments, or hop the train to Meridian—as you explore, your <strong>Possibility Board</strong> will organically surface sparks you can adopt, reshape, combine, or set aside anytime.
                </p>

                <div className="grid gap-3 sm:grid-cols-3 pt-2 text-xs">
                  <div className="bg-[#17152A] p-3 text-[#FFF2D8] pixel-panel">
                    <div className="text-[#C8B8FF]">Cash</div>
                    <div className="mt-1 font-mono text-lg font-bold text-[#D7FF43] tabular-nums">
                      ${selectedBg.startingMoney}
                    </div>
                  </div>
                  <div className="bg-[#17152A] p-3 text-[#FFF2D8] pixel-panel">
                    <div className="text-[#C8B8FF]">Weekly Rent</div>
                    <div className="mt-1 font-mono text-lg font-bold text-[#FF9B42] tabular-nums">
                      ${selectedBg.weeklyRent}/wk
                    </div>
                  </div>
                  <div className="bg-[#17152A] p-3 text-[#FFF2D8] pixel-panel">
                    <div className="text-[#C8B8FF]">Possibility Board</div>
                    <div className="mt-1 font-mono text-sm font-bold text-[#51DDF2]">
                      Open Horizon
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Footer Controls */}
        <div className="mt-8 flex items-center justify-between">
          <button
            type="button"
            onClick={() => (step === 1 ? onBackToTitle() : setStep(step - 1))}
            className="inline-flex items-center gap-2 bg-[#38204F] px-4 py-2.5 font-pixel text-xs text-[#FFF2D8] pixel-btn"
          >
            <ArrowLeft className="h-4 w-4" />
            {step === 1 ? 'TITLE' : 'BACK'}
          </button>

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep(step + 1)}
              className="inline-flex items-center gap-2 bg-[#3155F5] px-5 py-2.5 font-pixel text-xs font-bold text-[#FFF2D8] pixel-btn"
            >
              NEXT
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                onComplete({
                  name: name.trim() || 'Jordan',
                  backgroundId,
                  interests: [],
                  ambitionNote: '',
                  avatar,
                })
              }
              className="inline-flex items-center gap-2 bg-[#D7FF43] px-6 py-3 font-pixel text-xs font-bold text-[#17152A] pixel-btn"
            >
              ENTER NORTHGATE
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
