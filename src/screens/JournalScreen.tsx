import React, { useState } from 'react';
import { BookOpen, PenLine, X } from 'lucide-react';
import { GameState, JournalEntry } from '../types/game';
import { CITIES } from '../data/world';

interface JournalScreenProps {
  state: GameState;
  onAddReflection: (title: string, body: string) => void;
}

const CATEGORIES: ('All' | JournalEntry['category'])[] = [
  'All',
  'Decision',
  'Turning Point',
  'Discovery',
  'Success',
  'Setback',
  'Reflection',
];

export const JournalScreen: React.FC<JournalScreenProps> = ({
  state,
  onAddReflection,
}) => {
  const [filter, setFilter] = useState<'All' | JournalEntry['category']>('All');
  const [composerOpen, setComposerOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');

  const filtered = state.journal.filter(
    (entry) => filter === 'All' || entry.category === filter
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    onAddReflection(title.trim() || `Day ${state.day} Reflection`, body.trim());
    setTitle('');
    setBody('');
    setComposerOpen(false);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Calm Unboxed Header */}
      <div className="flex flex-col gap-3 border-b border-[#C8B8FF]/15 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-xs font-mono text-[#51DDF2]">
            Chronological Notebook · {state.journal.length} Recorded Moment
            {state.journal.length === 1 ? '' : 's'}
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#FFF2D8]">
            Personal Journal
          </h1>
        </div>

        <button
          onClick={() => setComposerOpen((o) => !o)}
          className="inline-flex items-center gap-1.5 bg-[#D7FF43] px-4 py-2 font-pixel text-[10px] font-bold text-[#17152A] pixel-btn self-start sm:self-auto whitespace-nowrap"
        >
          {composerOpen ? <X className="h-3.5 w-3.5" /> : <PenLine className="h-3.5 w-3.5" />}
          {composerOpen ? 'CLOSE NOTE' : 'WRITE A NOTE'}
        </button>
      </div>

      {/* Progressive Disclosure Note Composer */}
      {composerOpen && (
        <form
          onSubmit={handleSubmit}
          className="bg-[#38204F] p-5 text-[#FFF2D8] pixel-panel-lime space-y-3"
        >
          <div className="font-display text-base font-bold text-[#D7FF43]">
            Add a Personal Reflection
          </div>
          <p className="text-xs text-[#C8B8FF]">
            Note what surprised you, what assumption failed, or what small test you want to run next.
          </p>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Entry heading (optional)"
            className="w-full border-2 border-[#0B0A16] bg-[#FFF2D8] px-3.5 py-2 text-sm text-[#17152A] placeholder:text-[#17152A]/45 focus:outline-none"
          />
          <textarea
            rows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="What changed in how you see your situation?"
            className="w-full border-2 border-[#0B0A16] bg-[#FFF2D8] px-3.5 py-2 text-sm text-[#17152A] placeholder:text-[#17152A]/45 focus:outline-none"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              className="bg-[#D7FF43] px-5 py-2 font-pixel text-[10px] font-bold text-[#17152A] pixel-btn"
            >
              SAVE TO JOURNAL
            </button>
          </div>
        </form>
      )}

      {/* Filter Row */}
      <div className="flex flex-wrap gap-1.5">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`px-3 py-1.5 text-xs font-bold pixel-btn whitespace-nowrap ${
              filter === cat
                ? 'bg-[#3155F5] text-[#FFF2D8]'
                : 'bg-[#17152A] text-[#C8B8FF] hover:text-[#FFF2D8]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Serene Warm Paper Notebook */}
      <div className="bg-[#FFF2D8] p-5 sm:p-7 text-[#17152A] pixel-panel">
        <div className="flex items-center justify-between border-b-2 border-[#17152A] pb-3.5">
          <div className="flex items-center gap-2 font-display text-lg font-bold">
            <BookOpen className="h-5 w-5 text-[#3155F5]" />
            <span>Field Ledger — {state.player.name}</span>
          </div>
          <span className="font-mono text-xs text-[#38204F] tabular-nums">
            {filtered.length} entr{filtered.length === 1 ? 'y' : 'ies'}
          </span>
        </div>

        <div className="mt-5 divide-y-2 divide-[#17152A]/15">
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#17152A]/70">
              No entries in this category yet.
            </p>
          ) : (
            filtered.map((entry) => (
              <article key={entry.id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#38204F] font-mono tabular-nums">
                  <span>
                    Day {entry.day} · {entry.timeFormatted} · {CITIES[entry.cityId].name}
                  </span>
                  <span className="font-semibold text-[#3155F5]">{entry.category}</span>
                </div>
                <h2 className="mt-1 font-display text-base font-bold text-[#17152A]">
                  {entry.title}
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-[#17152A]/85">
                  {entry.body}
                </p>
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
