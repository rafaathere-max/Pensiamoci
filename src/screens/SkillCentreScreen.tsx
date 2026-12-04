import React, { useState } from 'react';
import { BookOpen, GraduationCap, Hammer, Lock, UserCheck } from 'lucide-react';
import { GameState, LearningMode, SkillId } from '../types/game';
import { SKILL_ORDER, SKILLS } from '../data/skills';
import { CHARACTERS } from '../data/characters';
import { PixelSprite } from '../components/PixelSprite';

interface SkillCentreScreenProps {
  state: GameState;
  onStudySkill: (skillId: SkillId, mode: LearningMode) => void;
}

export const SkillCentreScreen: React.FC<SkillCentreScreenProps> = ({
  state,
  onStudySkill,
}) => {
  const [selectedSkillId, setSelectedSkillId] = useState<SkillId>('problem_solving');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [detailTab, setDetailTab] = useState<'train' | 'uses'>('train');

  const categories = ['All', ...Array.from(new Set(SKILL_ORDER.map((id) => SKILLS[id].category)))];
  const filteredIds = SKILL_ORDER.filter(
    (id) => categoryFilter === 'All' || SKILLS[id].category === categoryFilter
  );

  const selectedDef = SKILLS[selectedSkillId];
  const selectedProg = state.skills[selectedSkillId];
  const mentor = CHARACTERS.find((c) => c.id === selectedDef.mentorId);
  const mentorTrust = mentor ? state.characters[mentor.id]?.trust ?? 0 : 0;

  const missingPrereqs = selectedDef.prerequisites.filter(
    (pid) => state.skills[pid].level < 1
  );
  const locked = missingPrereqs.length > 0 && selectedProg.level === 0;

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Calm Unboxed Header & Category Switch */}
      <div className="flex flex-col gap-3 border-b border-[#C8B8FF]/15 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-xs font-mono text-[#51DDF2]">
            Skill Lab · Unlock Jobs, Reliability &amp; Creative Options
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#FFF2D8]">
            Skill Centre
          </h1>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs font-bold pixel-btn whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-[#D7FF43] text-[#17152A]'
                  : 'bg-[#38204F] text-[#C8B8FF] hover:text-[#FFF2D8]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Master-Detail Split */}
      <div className="grid gap-5 lg:grid-cols-12 items-start">
        {/* Left: Compact Scannable Skill Nodes */}
        <div className="lg:col-span-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
          {filteredIds.map((id) => {
            const def = SKILLS[id];
            const prog = state.skills[id];
            const isSelected = selectedSkillId === id;
            const prereqsMissing = def.prerequisites.some((p) => state.skills[p].level < 1);
            const isLocked = prereqsMissing && prog.level === 0;

            return (
              <button
                key={id}
                onClick={() => setSelectedSkillId(id)}
                className={`p-3.5 text-left transition-colors ${
                  isSelected
                    ? 'bg-[#3155F5] text-[#FFF2D8] pixel-panel-lime'
                    : 'bg-[#17152A] text-[#FFF2D8] hover:bg-[#38204F]/75 pixel-panel'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11px] text-[#C8B8FF] truncate">
                      {def.category} · {def.difficulty}
                    </div>
                    <h2 className="mt-0.5 font-display text-sm font-bold truncate">
                      {def.name}
                    </h2>
                  </div>

                  <div className="flex items-center gap-1 font-mono text-xs font-bold text-[#D7FF43] tabular-nums shrink-0">
                    {isLocked && <Lock className="h-3.5 w-3.5 text-[#FF9B42]" />}
                    <span>Lv.{prog.level}/5</span>
                  </div>
                </div>

                <div className="mt-2.5 h-1.5 w-full bg-[#38204F] border border-[#0B0A16]">
                  <div
                    className={`h-full transition-all ${
                      prog.level >= 5 ? 'bg-[#D7FF43]' : 'bg-[#51DDF2]'
                    }`}
                    style={{
                      width: `${prog.level >= 5 ? 100 : Math.max(4, prog.xp)}%`,
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: Single Focused Skill Detail Card with Progressive Sub-Tabs */}
        <aside className="lg:col-span-7 bg-[#FFF2D8] p-5 sm:p-6 text-[#17152A] pixel-panel space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="font-mono text-xs text-[#38204F] tabular-nums">
                {selectedDef.category} · {selectedDef.difficulty} · {selectedProg.hoursInvested} hrs practiced
              </div>
              <h2 className="mt-1 font-display text-2xl font-bold text-[#17152A]">
                {selectedDef.name}
              </h2>
            </div>

            <span className="bg-[#17152A] px-3 py-1.5 font-mono text-xs font-bold text-[#D7FF43] tabular-nums">
              {selectedProg.level >= 5
                ? 'MASTERED (LV.5)'
                : `LV.${selectedProg.level}/5 · ${selectedProg.xp}% XP`}
            </span>
          </div>

          <p className="text-sm leading-relaxed text-[#17152A]/85">
            {selectedDef.description}
          </p>

          {selectedDef.prerequisites.length > 0 && (
            <div className="border-2 border-[#17152A] bg-[#FF9B42]/20 p-3 text-xs">
              <span className="font-bold">Requires first: </span>
              <span>
                {selectedDef.prerequisites
                  .map((p) => `${SKILLS[p].name} Lv.1 (now Lv.${state.skills[p].level})`)
                  .join(', ')}
              </span>
            </div>
          )}

          {/* Clean Internal Tab Switch */}
          <div className="flex gap-2 border-y border-[#17152A]/15 py-2.5">
            <button
              onClick={() => setDetailTab('train')}
              className={`px-3.5 py-2 text-xs font-bold pixel-btn whitespace-nowrap ${
                detailTab === 'train'
                  ? 'bg-[#3155F5] text-[#FFF2D8]'
                  : 'bg-white text-[#17152A]'
              }`}
            >
              Ways to Practice (4)
            </button>
            <button
              onClick={() => setDetailTab('uses')}
              className={`px-3.5 py-2 text-xs font-bold pixel-btn whitespace-nowrap ${
                detailTab === 'uses'
                  ? 'bg-[#17152A] text-[#D7FF43]'
                  : 'bg-white text-[#17152A]'
              }`}
            >
              Where It Helps &amp; Mentor
            </button>
          </div>

          {detailTab === 'train' && (
            <div className="space-y-2.5">
              <button
                onClick={() => onStudySkill(selectedSkillId, 'self_study')}
                disabled={locked || selectedProg.level >= 5}
                className="flex w-full items-center justify-between bg-[#17152A] px-4 py-3 text-left text-[#FFF2D8] pixel-btn hover:bg-[#3155F5] disabled:opacity-45"
              >
                <div className="flex items-center gap-3">
                  <BookOpen className="h-4 w-4 text-[#51DDF2] shrink-0" />
                  <div>
                    <div className="text-xs font-bold">Independent Study</div>
                    <div className="text-[11px] text-[#C8B8FF]">
                      {selectedDef.resources[0]} · 2.5 hrs · -16 EN
                    </div>
                  </div>
                </div>
                <span className="font-pixel text-[10px] text-[#D7FF43] tabular-nums">FREE</span>
              </button>

              <button
                onClick={() => onStudySkill(selectedSkillId, 'course')}
                disabled={locked || selectedProg.level >= 5}
                className="flex w-full items-center justify-between bg-[#17152A] px-4 py-3 text-left text-[#FFF2D8] pixel-btn hover:bg-[#3155F5] disabled:opacity-45"
              >
                <div className="flex items-center gap-3">
                  <GraduationCap className="h-4 w-4 text-[#FF9B42] shrink-0" />
                  <div>
                    <div className="text-xs font-bold">Structured Seminar</div>
                    <div className="text-[11px] text-[#C8B8FF]">
                      +65 XP · 3.5 hrs · -24 EN
                    </div>
                  </div>
                </div>
                <span className="font-mono text-xs font-bold text-[#FF9B42] tabular-nums">
                  ${selectedDef.courseCost}
                </span>
              </button>

              <button
                onClick={() => onStudySkill(selectedSkillId, 'project')}
                disabled={locked || selectedProg.level >= 5}
                className="flex w-full items-center justify-between bg-[#17152A] px-4 py-3 text-left text-[#FFF2D8] pixel-btn hover:bg-[#3155F5] disabled:opacity-45"
              >
                <div className="flex items-center gap-3">
                  <Hammer className="h-4 w-4 text-[#D7FF43] shrink-0" />
                  <div>
                    <div className="text-xs font-bold">Practical Project Drill</div>
                    <div className="text-[11px] text-[#C8B8FF]">
                      +55 XP &amp; Experimentation · 3 hrs · -22 EN
                    </div>
                  </div>
                </div>
                <span className="font-mono text-xs font-bold text-[#FFF2D8] tabular-nums">
                  $12
                </span>
              </button>

              <button
                onClick={() => onStudySkill(selectedSkillId, 'mentorship')}
                disabled={locked || selectedProg.level >= 5}
                className="flex w-full items-center justify-between bg-[#17152A] px-4 py-3 text-left text-[#FFF2D8] pixel-btn hover:bg-[#3155F5] disabled:opacity-45"
              >
                <div className="flex items-center gap-3">
                  <UserCheck className="h-4 w-4 text-[#51DDF2] shrink-0" />
                  <div>
                    <div className="text-xs font-bold">
                      Mentorship with {mentor?.name ?? 'Mentor'}
                    </div>
                    <div className="text-[11px] text-[#C8B8FF]">
                      Needs 25+ Trust (now {mentorTrust}) · +70 XP · 2 hrs
                    </div>
                  </div>
                </div>
                <span className="font-mono text-xs font-bold text-[#D7FF43] tabular-nums">
                  $15
                </span>
              </button>
            </div>
          )}

          {detailTab === 'uses' && (
            <div className="space-y-4 text-xs">
              <div>
                <div className="font-pixel text-[10px] font-bold text-[#3155F5]">
                  WORLD APPLICATIONS
                </div>
                <ul className="mt-1.5 space-y-1 text-[#17152A]/85">
                  {selectedDef.worldApplications.map((app) => (
                    <li key={app}>· {app}</li>
                  ))}
                </ul>
              </div>

              <div>
                <div className="font-pixel text-[10px] font-bold text-[#3155F5]">
                  PRACTICAL EXERCISE
                </div>
                <p className="mt-1 text-[#17152A]/85 leading-relaxed">
                  {selectedDef.practicalExercise}
                </p>
              </div>

              {mentor && (
                <div className="flex items-center gap-3 border-2 border-[#17152A] bg-white p-3">
                  <div className="bg-[#38204F] p-1 pixel-panel shrink-0">
                    <PixelSprite
                      avatar={mentor.avatar}
                      npcId={mentor.id}
                      size={40}
                      anim="idle"
                    />
                  </div>
                  <div>
                    <div className="font-bold text-[#17152A]">Mentor: {mentor.name}</div>
                    <div className="text-[#38204F] tabular-nums">
                      {mentor.role} · Current Trust {mentorTrust}/100 (25+ unlocks mentorship)
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
