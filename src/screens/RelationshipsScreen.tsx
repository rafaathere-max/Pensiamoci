import React, { useState } from 'react';
import { Coffee, Handshake, MessageCircle, MessageSquare, Wrench } from 'lucide-react';
import { CityId, GameState } from '../types/game';
import { CHARACTERS } from '../data/characters';
import { CITIES, LOCATIONS } from '../data/world';
import { SKILLS } from '../data/skills';
import { PixelSprite } from '../components/PixelSprite';
import { DialogueScene } from '../components/DialogueScene';

interface RelationshipsScreenProps {
  state: GameState;
  onInteract: (
    characterId: string,
    kind: 'talk' | 'advice' | 'collaborate' | 'repair'
  ) => void;
  onCustomDialogueNote?: (characterId: string, message: string) => void;
}

function getTrustBadge(trust: number, strained: boolean): { text: string; color: string } {
  if (strained) return { text: 'Strained', color: 'text-[#FF665E]' };
  if (trust >= 45) return { text: 'Trusted Ally', color: 'text-[#D7FF43]' };
  if (trust >= 25) return { text: 'Warm Rapport', color: 'text-[#51DDF2]' };
  if (trust >= 10) return { text: 'Acquainted', color: 'text-[#C8B8FF]' };
  return { text: 'Reserved', color: 'text-[#C8B8FF]/80' };
}

export const RelationshipsScreen: React.FC<RelationshipsScreenProps> = ({
  state,
  onInteract,
  onCustomDialogueNote,
}) => {
  const [cityFilter, setCityFilter] = useState<CityId | 'all'>('all');
  const [selectedId, setSelectedId] = useState<string>(CHARACTERS[0].id);
  const [detailTab, setDetailTab] = useState<'actions' | 'memory'>('actions');
  const [inDialogue, setInDialogue] = useState(false);

  const visibleChars = CHARACTERS.filter(
    (c) => cityFilter === 'all' || c.cityId === cityFilter
  );
  const selectedProfile =
    CHARACTERS.find((c) => c.id === selectedId) ?? visibleChars[0] ?? CHARACTERS[0];
  const selectedState = state.characters[selectedProfile.id];
  const locName =
    LOCATIONS.find((l) => l.id === selectedProfile.locationId)?.name ?? '';
  const trustInfo = getTrustBadge(selectedState.trust, selectedState.strained);

  if (inDialogue) {
    return (
      <DialogueScene
        state={state}
        character={selectedProfile}
        onClose={() => setInDialogue(false)}
        onInteract={onInteract}
        onCustomDialogueNote={onCustomDialogueNote ?? (() => {})}
      />
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Calm Unboxed Header */}
      <div className="flex flex-col gap-3 border-b border-[#C8B8FF]/15 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-xs font-mono text-[#C8B8FF]">
            Local Network · Trust &amp; Shared Memory
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#FFF2D8]">
            People of Northgate &amp; Meridian
          </h1>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['all', 'northgate', 'meridian'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setCityFilter(f)}
              className={`px-3.5 py-1.5 text-xs font-bold pixel-btn whitespace-nowrap ${
                cityFilter === f
                  ? 'bg-[#D7FF43] text-[#17152A]'
                  : 'bg-[#38204F] text-[#C8B8FF] hover:text-[#FFF2D8]'
              }`}
            >
              {f === 'all' ? 'All Cities' : CITIES[f].name}
            </button>
          ))}
        </div>
      </div>

      {/* Master-Detail Resident Split */}
      <div className="grid gap-5 lg:grid-cols-12 items-start">
        {/* Left: Compact Resident List */}
        <div className="lg:col-span-5 space-y-2">
          {visibleChars.map((char) => {
            const cState = state.characters[char.id];
            const status = getTrustBadge(cState.trust, cState.strained);
            const active = selectedProfile.id === char.id;
            return (
              <button
                key={char.id}
                onClick={() => setSelectedId(char.id)}
                className={`flex w-full items-center gap-3 p-3 text-left transition-colors ${
                  active
                    ? 'bg-[#3155F5] text-[#FFF2D8] pixel-panel-lime'
                    : 'bg-[#17152A] text-[#FFF2D8] hover:bg-[#38204F]/80 pixel-panel'
                }`}
              >
                <div className="bg-[#38204F] p-1 pixel-panel shrink-0">
                  <PixelSprite
                    avatar={char.avatar}
                    npcId={char.id}
                    size={42}
                    anim={active ? 'interact' : 'idle'}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-display text-sm font-bold truncate">
                      {char.name}
                    </div>
                    <span className="font-mono text-xs font-bold text-[#D7FF43] tabular-nums shrink-0">
                      {cState.trust}/100
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs text-[#C8B8FF] truncate">
                    {char.role} · {CITIES[char.cityId].name} ·{' '}
                    <span className={status.color}>{status.text}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: Single Focused Resident Inspector */}
        <aside className="lg:col-span-7 bg-[#FFF2D8] p-5 sm:p-6 text-[#17152A] pixel-panel space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="bg-[#38204F] p-2 pixel-panel-lime shrink-0">
                <PixelSprite
                  avatar={selectedProfile.avatar}
                  npcId={selectedProfile.id}
                  size={68}
                  anim="interact"
                />
              </div>
              <div>
                <div className="font-mono text-xs text-[#38204F] tabular-nums">
                  {CITIES[selectedProfile.cityId].name} · {locName} · Trust {selectedState.trust}/100 ({trustInfo.text})
                </div>
                <h2 className="mt-1 font-display text-2xl font-bold text-[#17152A]">
                  {selectedProfile.name}
                </h2>
                <div className="text-xs font-semibold text-[#3155F5]">
                  {selectedProfile.role}
                </div>
              </div>
            </div>

            <button
              onClick={() => setInDialogue(true)}
              className="inline-flex items-center gap-2 bg-[#D7FF43] px-4 py-2.5 font-pixel text-[10px] font-bold text-[#17152A] pixel-btn whitespace-nowrap"
            >
              <MessageCircle className="h-4 w-4" />
              TALK FACE-TO-FACE
            </button>
          </div>

          <p className="text-sm leading-relaxed text-[#17152A]/85">
            {selectedProfile.bio}
          </p>

          {/* Clean Sub-Tabs Inside Card */}
          <div className="flex gap-2 border-y border-[#17152A]/15 py-2.5">
            <button
              onClick={() => setDetailTab('actions')}
              className={`px-3.5 py-2 text-xs font-bold pixel-btn whitespace-nowrap ${
                detailTab === 'actions'
                  ? 'bg-[#3155F5] text-[#FFF2D8]'
                  : 'bg-white text-[#17152A]'
              }`}
            >
              Actions &amp; Leads
            </button>
            <button
              onClick={() => setDetailTab('memory')}
              className={`px-3.5 py-2 text-xs font-bold pixel-btn whitespace-nowrap ${
                detailTab === 'memory'
                  ? 'bg-[#17152A] text-[#D7FF43]'
                  : 'bg-white text-[#17152A]'
              }`}
            >
              Shared Memory ({selectedState.memories.length})
            </button>
          </div>

          {detailTab === 'actions' && (
            <div className="space-y-4">
              <div className="border-2 border-[#17152A] bg-white p-3.5 text-xs space-y-1.5">
                <div>
                  <span className="font-bold text-[#3155F5]">How they work: </span>
                  <span>{selectedProfile.personality}</span>
                </div>
                <div>
                  <span className="font-bold text-[#38204F]">Can help with: </span>
                  <span>{selectedProfile.opportunityNote}</span>
                </div>
                {selectedProfile.mentorshipSkill && (
                  <div>
                    <span className="font-bold text-[#C65102]">Mentors: </span>
                    <span>
                      {SKILLS[selectedProfile.mentorshipSkill].name} (unlocks at Trust 25+)
                    </span>
                  </div>
                )}
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <button
                  onClick={() => onInteract(selectedProfile.id, 'talk')}
                  className="flex items-center justify-between bg-[#17152A] px-3.5 py-3 text-left text-[#FFF2D8] pixel-btn hover:bg-[#3155F5]"
                >
                  <span className="flex items-center gap-2 text-xs font-bold">
                    <Coffee className="h-4 w-4 text-[#FF9B42]" />
                    Coffee Catch-Up
                  </span>
                  <span className="font-mono text-[11px] text-[#D7FF43] tabular-nums">
                    $6 · +7 Trust
                  </span>
                </button>

                <button
                  onClick={() => onInteract(selectedProfile.id, 'advice')}
                  className="flex items-center justify-between bg-[#17152A] px-3.5 py-3 text-left text-[#FFF2D8] pixel-btn hover:bg-[#3155F5]"
                >
                  <span className="flex items-center gap-2 text-xs font-bold">
                    <MessageSquare className="h-4 w-4 text-[#51DDF2]" />
                    Candid Advice
                  </span>
                  <span className="font-mono text-[11px] text-[#51DDF2] tabular-nums">
                    Free · +5 Trust
                  </span>
                </button>

                <button
                  onClick={() => onInteract(selectedProfile.id, 'collaborate')}
                  className="flex items-center justify-between bg-[#17152A] px-3.5 py-3 text-left text-[#FFF2D8] pixel-btn hover:bg-[#3155F5]"
                >
                  <span className="flex items-center gap-2 text-xs font-bold">
                    <Handshake className="h-4 w-4 text-[#D7FF43]" />
                    Micro-Collab
                  </span>
                  <span className="font-mono text-[11px] text-[#D7FF43] tabular-nums">
                    30+ Trust · +$50
                  </span>
                </button>

                {selectedState.strained && (
                  <button
                    onClick={() => onInteract(selectedProfile.id, 'repair')}
                    className="flex items-center justify-between bg-[#FF665E] px-3.5 py-3 text-left text-[#17152A] pixel-btn"
                  >
                    <span className="flex items-center gap-2 text-xs font-bold">
                      <Wrench className="h-4 w-4" />
                      Repair Trust
                    </span>
                    <span className="font-mono text-[11px] font-bold tabular-nums">
                      $12 · +16 Trust
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}

          {detailTab === 'memory' && (
            <div>
              {selectedState.memories.length === 0 ? (
                <p className="py-4 text-sm text-[#17152A]/75">
                  No shared history yet. Catch up over coffee or open a face-to-face conversation to start building memory.
                </p>
              ) : (
                <ul className="space-y-2 max-h-72 overflow-y-auto text-xs">
                  {selectedState.memories.map((m, i) => (
                    <li
                      key={`${m.day}_${i}`}
                      className="border-2 border-[#17152A] bg-white p-3 text-[#17152A]"
                    >
                      <span className="font-mono font-bold text-[#3155F5] tabular-nums">
                        Day {m.day}:{' '}
                      </span>
                      {m.summary}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
