import React from 'react';
import { Compass, HelpCircle, Play, X } from 'lucide-react';
import { GameState, ScreenId } from '../types/game';
import { CITIES, LOCATIONS } from '../data/world';
import { formatTime } from '../engine/simulation';

interface WhatsHappeningModalProps {
  open: boolean;
  onClose: () => void;
  state: GameState;
  activeScreen: ScreenId;
  mapCameraMode: 'city' | 'interior' | 'dialogue';
  activeNpcName?: string;
  onResumeMeridianTutorial?: () => void;
}

interface ScreenHelpCopy {
  heading: string;
  plainSummary: string;
  whatYouSee: string[];
  whatYouCanDo: string;
}

function getScreenExplanation(
  state: GameState,
  activeScreen: ScreenId,
  mapCameraMode: 'city' | 'interior' | 'dialogue',
  activeNpcName?: string
): ScreenHelpCopy {
  const city = CITIES[state.cityId];
  const loc = LOCATIONS.find((l) => l.id === state.locationId) ?? LOCATIONS[0];

  if (activeScreen === 'map') {
    if (mapCameraMode === 'dialogue') {
      return {
        heading: `Talking with ${activeNpcName ?? 'a Local Resident'}`,
        plainSummary: `You are having a direct conversation inside ${loc.name} in ${city.name}. Residents remember what you do and say across days.`,
        whatYouSee: [
          'The top badge shows how much this person trusts you right now (0–100) or whether tension needs repair.',
          'The Warm Paper box shows what they are saying, referencing past memories if you have met before.',
          'Response buttons trade small amounts of cash or time to build trust, get perspective, or run a paid micro-collaboration (at Trust 30+).',
          'The bottom text box lets you type your own remark so they remember it in future meetings.',
        ],
        whatYouCanDo:
          'Pick a conversation option, send a custom note, or click Leave Conversation to step back inside the building.',
      };
    }

    if (mapCameraMode === 'interior') {
      return {
        heading: `Inside ${loc.name} (${city.name})`,
        plainSummary: `You stepped inside ${loc.name}. This view shows the people currently here and the practical actions available in this space.`,
        whatYouSee: [
          'Clickable station cards let you rest, eat, study, buy equipment/permits, take short shifts, or board the intercity rail.',
          'Each action lists its exact Clock time, Energy cost (or gain), and Cash cost/payout before you commit.',
          'Character sprites on the floor are locals you can walk over and talk to.',
          'If a Noticeboard button appears, this building has career or venture leads tied to it.',
        ],
        whatYouCanDo:
          'Trigger an action card, click a resident to talk, or exit back out to the isometric city map.',
      };
    }

    return {
      heading: `${city.name} World Map`,
      plainSummary: `You are looking at the interactive map of ${city.name}. Your character sprite stands at ${loc.name}.`,
      whatYouSee: [
        'Pinned labels mark each landmark in the city, along with how many locals are currently inside.',
        'The top-left toggle switches your camera view between Northgate (lower cost, community roots) and Meridian (higher cost, larger market).',
        'You can walk around using arrow/WASD keys, the D-pad, or click any landmark card at the bottom to travel there.',
        'When standing at a landmark, the bright lime Enter button steps inside that building.',
      ],
      whatYouCanDo:
        'Click any location to travel there, Enter your current building, or preview/travel across the bay to the other city.',
    };
  }

  switch (activeScreen) {
    case 'decisions':
      return {
        heading: 'Decision Crossroads (Challenges)',
        plainSummary:
          'This screen holds active situations triggered by your location, finances, skills, or city events. There is no single secret "correct" choice.',
        whatYouSee: [
          'Left column lists your active situations plus optional questions to help you look at the bottleneck from different angles.',
          'The Warm Paper brief lays out what is happening, hard constraints, and resources you can combine.',
          'Possible Approaches are ready-made options showing exact Hours, Energy, Cash, and Risk before you choose.',
          'The dark Invent Your Own Strategy box lets you type any custom plan—checked fairly against your real cash, energy, skills, and gear.',
        ],
        whatYouCanDo:
          'Read the facts, optionally jot down a hypothesis, then either select an approach or write and test your own strategy.',
      };

    case 'possibilities':
      return {
        heading: 'Possibility Board (Exploration-Driven Ambitions)',
        plainSummary:
          'You never start Pensiamoci locked into a fixed career or life goal. Curiosities appear naturally as you walk buildings, meet neighbors, practice skills, and solve dilemmas.',
        whatYouSee: [
          'Curiosity Compass reflects what themes your actual choices have leaned toward—never a quiz.',
          'On Your Board tracks sparks, growing interests, active directions, and personal ambitions alongside real-world milestones.',
          'Suggested Leads offers non-forced directions surfaced by your recent explorations—adopt or ignore them freely.',
          'Realized Outcomes honors diverse ways to succeed: ventures, expertise, civic solutions, creative work, or financial independence.',
        ],
        whatYouCanDo:
          'Promote a curiosity into an ambition, combine two directions into a hybrid path, pause/drop goals with zero penalty, or write your own personal goal.',
      };

    case 'skills':
      return {
        heading: 'Skill Centre',
        plainSummary:
          'Here you practice 12 practical abilities. Higher skill levels unlock careers, strengthen outcomes, and make custom plans more reliable.',
        whatYouSee: [
          'Left cards show each skill’s level (Lv.0–5), current XP bar, and total hours practiced.',
          'Some intermediate/advanced skills show a lock icon if they require Lv.1 in a prerequisite skill first.',
          'Right panel shows 4 ways to learn: Free Independent Study, Paid Seminar (+65 XP), Project Drill (+55 XP), or Mentorship (requires 25+ trust with that skill’s mentor).',
        ],
        whatYouCanDo:
          'Select any skill on the left and pick a learning pathway that fits your budget and energy.',
      };

    case 'careers':
      return {
        heading: 'Career & Opportunity Board',
        plainSummary:
          'Browse employment, freelancing, entrepreneurship, business ownership, and independent projects across both cities.',
        whatYouSee: [
          'Active Commitments at the top show roles or ventures you already started, with Run Work Session and Step Away buttons.',
          'Each opportunity card lists required skills, required equipment/permits, startup cash (if any), and pay per session.',
          'If you miss a requirement, the orange Missing line tells you exactly what to build first.',
        ],
        whatYouCanDo:
          'Run work sessions on active paths to earn income, start new paths, or step away cleanly whenever you want to pivot.',
      };

    case 'inventory':
      return {
        heading: 'Inventory & Financial Ledger',
        plainSummary:
          'Your clear snapshot of liquid cash, tools/permits you own, upcoming bills, and learned skills.',
        whatYouSee: [
          'Owned Equipment & Credentials show items you bought and the mechanical benefits they give you.',
          'Available in the World lists useful gear you have not bought yet and can acquire inside city buildings.',
          'Financial Obligations tracks recurring rent or bills, due day, and late fees (+$45 if overdue).',
        ],
        whatYouCanDo:
          'Settle due obligations before their due day or check which gear you want to save up for next.',
      };

    case 'relationships':
      return {
        heading: 'People & Network',
        plainSummary:
          'A directory of all 12 named residents across Northgate and Meridian, how much they trust you, and what they remember.',
        whatYouSee: [
          'Trust scores (0–100) unlock mentorships at 25+ and paid micro-collaborations at 30+.',
          'Interaction Memory lists past conversations, collaborations, and any notes you wrote to them.',
          'If a relationship becomes Strained, a red Repair button appears so you can mend it.',
        ],
        whatYouCanDo:
          'Click Open Encounter Scene to speak face-to-face or use direct interaction buttons on the right.',
      };

    case 'thinking':
      return {
        heading: 'Thinking Profile',
        plainSummary:
          'A descriptive summary of the choices and experiments you have actually made—never a grade or IQ score.',
        whatYouSee: [
          'From Thought to Evidence counts ideas proposed, attempted, completed, positive outcomes, and lessons noted.',
          'Ten Reasoning Capacities reflect which skills and approaches your real actions practiced.',
          'Evidence From Your Decisions lists specific past moves alongside outcomes.',
        ],
        whatYouCanDo:
          'Review patterns in how you solve constraints over time.',
      };

    case 'journal':
      return {
        heading: 'Field Journal',
        plainSummary:
          'Your automatic logbook of arrivals, career moves, setbacks, and decisions—plus space for your own notes.',
        whatYouSee: [
          'Category filter tabs sort entries by Decision, Turning Point, Discovery, Success, Setback, or Reflection.',
          'Every major choice or city change automatically adds a dated entry.',
        ],
        whatYouCanDo:
          'Read past days or record a personal reflection on the right to boost Reflection capacity.',
      };

    case 'dashboard':
    default:
      return {
        heading: 'City Briefing & Signals',
        plainSummary:
          'A high-level summary of city news/events, domain reputation, and upcoming bills.',
        whatYouSee: [
          'City Signals show scheduled events, market shifts, and world consequences.',
          'Upcoming Obligations lets you settle rent or bills immediately.',
          'Domain Reputation tracks how Civic, Tech, Commerce, Corporate, and Creative circles view your work.',
        ],
        whatYouCanDo:
          'Review unread alerts, pay due bills, or click Return to City World.',
      };
  }
}

export const WhatsHappeningModal: React.FC<WhatsHappeningModalProps> = ({
  open,
  onClose,
  state,
  activeScreen,
  mapCameraMode,
  activeNpcName,
  onResumeMeridianTutorial,
}) => {
  if (!open) return null;

  const info = getScreenExplanation(state, activeScreen, mapCameraMode, activeNpcName);
  const city = CITIES[state.cityId];
  const loc = LOCATIONS.find((l) => l.id === state.locationId);
  const canReopenTutorial =
    state.cityId === 'meridian' || Boolean(state.meridianTutorial?.started);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#17152A]/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="whats-happening-title"
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto bg-[#FFF2D8] p-5 sm:p-6 text-[#17152A] pixel-panel-lime">
        <div className="flex items-start justify-between gap-3 border-b-2 border-[#17152A] pb-3">
          <div>
            <div className="inline-flex items-center gap-1.5 font-pixel text-[10px] text-[#3155F5]">
              <HelpCircle className="h-3.5 w-3.5" />
              PLAIN-LANGUAGE SCREEN GUIDE
            </div>
            <h2 id="whats-happening-title" className="mt-1 font-display text-xl font-bold">
              {info.heading}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="bg-[#FF665E] p-2 text-[#17152A] pixel-btn"
            aria-label="Close guide"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <p className="text-sm sm:text-base leading-relaxed font-medium text-[#17152A]">
            {info.plainSummary}
          </p>

          {/* Current World Snapshot */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 bg-[#17152A] p-3 text-[#FFF2D8] font-mono text-xs tabular-nums">
            <div>
              <div className="font-pixel text-[8px] text-[#C8B8FF]">CASH</div>
              <div className="mt-0.5 font-bold text-[#D7FF43]">${state.money}</div>
            </div>
            <div>
              <div className="font-pixel text-[8px] text-[#C8B8FF]">CLOCK</div>
              <div className="mt-0.5 font-bold text-[#51DDF2]">
                D{state.day} · {formatTime(state.minuteOfDay)}
              </div>
            </div>
            <div>
              <div className="font-pixel text-[8px] text-[#C8B8FF]">ENERGY</div>
              <div className="mt-0.5 font-bold text-[#FF9B42]">{state.energy}%</div>
            </div>
            <div>
              <div className="font-pixel text-[8px] text-[#C8B8FF]">LOCATION</div>
              <div className="mt-0.5 font-bold truncate" title={`${city.name} · ${loc?.name ?? ''}`}>
                {city.name}
              </div>
            </div>
          </div>

          {/* What's on this screen */}
          <div className="border-2 border-[#17152A] bg-white p-4 space-y-2">
            <div className="font-pixel text-[10px] text-[#3155F5]">
              WHAT IS ON THIS SCREEN
            </div>
            <ul className="space-y-1.5 text-xs sm:text-sm text-[#17152A]/85 leading-relaxed">
              {info.whatYouSee.map((item) => (
                <li key={item}>· {item}</li>
              ))}
            </ul>
          </div>

          <div className="bg-[#38204F] p-3.5 text-xs sm:text-sm text-[#FFF2D8] pixel-panel">
            <span className="font-pixel text-[9px] text-[#D7FF43]">NEXT STEP: </span>
            {info.whatYouCanDo}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            {canReopenTutorial && onResumeMeridianTutorial ? (
              <button
                onClick={() => {
                  onResumeMeridianTutorial();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 bg-[#3155F5] px-3.5 py-2 font-pixel text-[10px] font-bold text-[#FFF2D8] pixel-btn"
              >
                {state.meridianTutorial?.step === 'completed' ? (
                  <Compass className="h-3.5 w-3.5" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                {state.meridianTutorial?.step === 'completed'
                  ? 'REPLAY MERIDIAN GUIDE'
                  : 'OPEN MERIDIAN GUIDE'}
              </button>
            ) : (
              <span />
            )}

            <button
              onClick={onClose}
              className="bg-[#D7FF43] px-4 py-2 font-pixel text-[10px] font-bold text-[#17152A] pixel-btn"
            >
              GOT IT
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
