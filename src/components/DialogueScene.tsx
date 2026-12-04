import React, { useEffect, useState } from 'react';
import { ArrowLeft, Coffee, Handshake, MessageSquare, Send, Wrench } from 'lucide-react';
import { CharacterProfile, GameState } from '../types/game';
import { CITIES, LOCATIONS } from '../data/world';
import { SKILLS } from '../data/skills';
import { PixelSprite } from './PixelSprite';
import { soundEngine } from '../audio/soundEngine';

interface DialogueSceneProps {
  state: GameState;
  character: CharacterProfile;
  onClose: () => void;
  onInteract: (
    characterId: string,
    kind: 'talk' | 'advice' | 'collaborate' | 'repair'
  ) => void;
  onCustomDialogueNote: (characterId: string, message: string) => void;
}

function getStandingLabel(trust: number, strained: boolean) {
  if (strained) return { label: 'STRAINED', color: 'bg-[#FF665E] text-[#17152A]' };
  if (trust >= 45) return { label: 'TRUSTED ALLY', color: 'bg-[#D7FF43] text-[#17152A]' };
  if (trust >= 25) return { label: 'WARM RAPPORT', color: 'bg-[#51DDF2] text-[#17152A]' };
  if (trust >= 10) return { label: 'ACQUAINTED', color: 'bg-[#C8B8FF] text-[#17152A]' };
  return { label: 'RESERVED', color: 'bg-[#38204F] text-[#FFF2D8]' };
}

export const DialogueScene: React.FC<DialogueSceneProps> = ({
  state,
  character,
  onClose,
  onInteract,
  onCustomDialogueNote,
}) => {
  const [customLine, setCustomLine] = useState('');
  const [localReply, setLocalReply] = useState<string | null>(null);

  const cState = state.characters[character.id];
  const loc = LOCATIONS.find((l) => l.id === character.locationId);
  const city = CITIES[character.cityId];
  const standing = getStandingLabel(cState.trust, cState.strained);
  const latestMemory = cState.memories[0];
  const backdropImage =
    loc?.interiorImage ?? '/src/assets/images/pixel_interior_scene_1796329304066.jpg';

  // Dynamic contextual opening line based on trust, memory, and world state
  const openingDialogue = (() => {
    if (localReply) return localReply;
    if (cState.strained) {
      return `Look, ${state.player.name}—things felt tense after how our last exchange went. If you want to clear the air properly, I am listening.`;
    }
    if (latestMemory) {
      return `Good to see you again at ${loc?.name ?? city.name}, ${state.player.name}. I still remember Day ${latestMemory.day}—"${latestMemory.summary}" How are your plans shaping up?`;
    }
    if (cState.trust >= 20) {
      return `Welcome back, ${state.player.name}. ${character.opportunityNote} What are you testing right now?`;
    }
    return `You caught me between tasks here at ${loc?.name ?? city.name}. I am ${character.name}—${character.role.toLowerCase()}. What brings you by today?`;
  })();

  // Smooth JRPG typewriter reveal (click box to reveal immediately; instant if reducedMotion)
  const [revealedChars, setRevealedChars] = useState<number>(
    state.settings.reducedMotion ? openingDialogue.length : 0
  );

  useEffect(() => {
    if (state.settings.reducedMotion) {
      setRevealedChars(openingDialogue.length);
      return;
    }
    setRevealedChars(0);
    const id = window.setInterval(() => {
      setRevealedChars((prev) => {
        if (prev >= openingDialogue.length) {
          window.clearInterval(id);
          return prev;
        }
        return prev + 2;
      });
    }, 18);
    return () => window.clearInterval(id);
  }, [openingDialogue, state.settings.reducedMotion]);

  const isTyping = revealedChars < openingDialogue.length;
  const shownDialogue = openingDialogue.slice(0, revealedChars);

  const handleAction = (kind: 'talk' | 'advice' | 'collaborate' | 'repair') => {
    soundEngine.playDialogueBlip();
    onInteract(character.id, kind);
    if (kind === 'talk') {
      setLocalReply(
        `Honest conversation helps—most people rush straight to pitching before understanding how ${city.name} actually works.`
      );
    } else if (kind === 'advice') {
      setLocalReply(
        `My candid take: watch what people actually spend money or time avoiding, not just what they say on paper. ${
          character.mentorshipSkill
            ? `Keep practicing ${SKILLS[character.mentorshipSkill].name}.`
            : ''
        }`
      );
    } else if (kind === 'collaborate') {
      setLocalReply(
        `That trial worked cleanly. Having someone dependable in ${city.name} makes future referrals easy.`
      );
    } else if (kind === 'repair') {
      setLocalReply(
        `Thank you for addressing it straight-on instead of disappearing. We can move forward on clean footing.`
      );
    }
  };

  const handleSendCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customLine.trim();
    if (!trimmed) return;
    soundEngine.playDialogueBlip();
    onCustomDialogueNote(character.id, trimmed);
    setLocalReply(
      `"${trimmed}" — That gives me real context on how you think, ${state.player.name}. I will keep that in mind next time our paths cross.`
    );
    setCustomLine('');
  };

  return (
    <div className="space-y-4">
      <button
        onClick={onClose}
        className="inline-flex items-center gap-1.5 bg-[#38204F] px-3.5 py-2 font-pixel text-[11px] text-[#FFF2D8] pixel-btn"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        LEAVE CONVERSATION
      </button>

      {/* Narrative Encounter Composition */}
      <div className="relative overflow-hidden bg-[#17152A] pixel-panel">
        {/* Venue-Authentic Atmospheric Backdrop */}
        <div className="relative h-60 sm:h-72 w-full overflow-hidden">
          <img
            src={backdropImage}
            alt={loc?.name ?? city.name}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover pixelated opacity-80"
          />
          <div className="pixel-stage-vignette pointer-events-none absolute inset-0" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#17152A] via-[#17152A]/25 to-[#17152A]/55" />

          {/* Top Relationship Context Strip */}
          <div className="absolute left-4 right-4 top-4 flex flex-wrap items-center justify-between gap-2">
            <span className="bg-[#17152A]/90 px-3 py-1 font-pixel text-[10px] text-[#51DDF2] pixel-panel">
              {city.name.toUpperCase()} · {loc?.name.toUpperCase()}
            </span>
            <span className={`px-3 py-1 font-pixel text-[10px] font-bold pixel-panel tabular-nums ${standing.color}`}>
              {standing.label} · TRUST {cState.trust}/100
            </span>
          </div>

          {/* Expressive Character & Player Encounter Stage */}
          <div className="absolute inset-x-6 bottom-3 flex items-end justify-between">
            <div className="hidden sm:flex flex-col items-center">
              <PixelSprite
                avatar={state.player.avatar}
                size={96}
                anim="idle"
                direction="right"
              />
              <span className="mt-1 bg-[#17152A]/95 px-2.5 py-0.5 font-pixel text-[9px] text-[#D7FF43] border border-[#0B0A16]">
                {state.player.name}
              </span>
            </div>

            <div className="flex items-end gap-4 mx-auto sm:mx-0">
              <div className="text-right hidden md:block pb-3">
                <div className="font-display text-2xl font-bold text-[#FFF2D8] drop-shadow-[2px_2px_0_#0B0A16]">
                  {character.name}
                </div>
                <div className="text-xs font-medium text-[#C8B8FF] drop-shadow-[1px_1px_0_#0B0A16]">
                  {character.role}
                </div>
              </div>
              <div className="bg-[#38204F]/90 p-2.5 pixel-panel-lime">
                <PixelSprite
                  avatar={character.avatar}
                  npcId={character.id}
                  size={112}
                  anim={isTyping ? 'interact' : 'idle'}
                  direction="left"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Warm Paper Dialogue Box */}
        <div
          onClick={() => {
            if (isTyping) setRevealedChars(openingDialogue.length);
          }}
          className="relative bg-[#FFF2D8] p-5 sm:p-6 text-[#17152A] border-t-2 border-[#0B0A16]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-display text-lg font-bold text-[#3155F5]">
                {character.name}
              </span>
              <span className="ml-2 text-xs font-medium text-[#17152A]/70">
                {character.role}
              </span>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-mono text-[#38204F]">
              {isTyping && (
                <span className="font-pixel text-[9px] text-[#3155F5]">TAP BOX TO SKIP</span>
              )}
              {latestMemory && <span>Remembers Day {latestMemory.day}</span>}
            </div>
          </div>

          <p className="mt-3 min-h-[3.5rem] text-base sm:text-lg leading-relaxed font-medium text-[#17152A]">
            &ldquo;{shownDialogue}&rdquo;
            {isTyping && (
              <span className="ml-0.5 inline-block h-4 w-2 bg-[#3155F5] align-middle" />
            )}
          </p>

          <p className="mt-2 text-xs text-[#17152A]/70">
            {character.personality} · {character.opportunityNote}
          </p>

          {/* Response Choices */}
          <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
            <button
              onClick={() => handleAction('talk')}
              className="flex items-center justify-between bg-[#3155F5] px-4 py-3 text-left text-[#FFF2D8] pixel-btn"
            >
              <span className="flex items-center gap-2 text-xs font-bold">
                <Coffee className="h-4 w-4 text-[#D7FF43]" />
                Catch Up Over Coffee
              </span>
              <span className="font-mono text-[11px] tabular-nums">$6 · +7 Trust</span>
            </button>

            <button
              onClick={() => handleAction('advice')}
              className="flex items-center justify-between bg-[#38204F] px-4 py-3 text-left text-[#FFF2D8] pixel-btn"
            >
              <span className="flex items-center gap-2 text-xs font-bold">
                <MessageSquare className="h-4 w-4 text-[#51DDF2]" />
                Ask Grounded Perspective
              </span>
              <span className="font-mono text-[11px] tabular-nums">Free · +5 Trust</span>
            </button>

            <button
              onClick={() => handleAction('collaborate')}
              className="flex items-center justify-between bg-[#D7FF43] px-4 py-3 text-left text-[#17152A] pixel-btn"
            >
              <span className="flex items-center gap-2 text-xs font-bold">
                <Handshake className="h-4 w-4" />
                Propose Micro-Collaboration
              </span>
              <span className="font-mono text-[11px] tabular-nums">Trust 30+ · +$50</span>
            </button>

            {cState.strained && (
              <button
                onClick={() => handleAction('repair')}
                className="flex items-center justify-between bg-[#FF665E] px-4 py-3 text-left text-[#17152A] pixel-btn"
              >
                <span className="flex items-center gap-2 text-xs font-bold">
                  <Wrench className="h-4 w-4" />
                  Repair Strained Trust
                </span>
                <span className="font-mono text-[11px] tabular-nums">$12 · +16 Trust</span>
              </button>
            )}
          </div>

          {/* Optional Free-Text Dialogue Response */}
          <form onSubmit={handleSendCustom} className="mt-4 flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={customLine}
              onChange={(e) => setCustomLine(e.target.value)}
              placeholder={`Say something specific to ${character.name.split(' ')[0]} (saved to their memory)...`}
              className="flex-1 border-2 border-[#17152A] bg-white px-3.5 py-2.5 text-sm text-[#17152A] placeholder:text-[#17152A]/45 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 bg-[#17152A] px-4 py-2.5 font-pixel text-[11px] font-bold text-[#D7FF43] pixel-btn"
            >
              <Send className="h-3.5 w-3.5" />
              SPEAK
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
