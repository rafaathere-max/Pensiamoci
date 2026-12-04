import { useCallback, useEffect, useState } from 'react';
import {
  AmbitionStage,
  AudioSettings,
  AvatarConfig,
  CityId,
  CuriosityThreadId,
  GameState,
  LearningMode,
  MeridianTutorialStep,
  OutcomeCategory,
  ScreenId,
  SituationDefinition,
  SkillId,
  SuggestedAction,
} from './types/game';
import {
  addCustomMilestoneToItem,
  addCustomPossibility,
  adoptPossibilityTemplate,
  applyCareerReset,
  applyRestartRecovery,
  boardIntercityTrain,
  combinePossibilities,
  createInitialGameState,
  dismissPossibilityTemplate,
  executeCareerSession,
  hydrateGameState,
  interactWithCharacter,
  payObligation,
  performLocationAction,
  performTutorialMeterAction,
  pursueCareerOpportunity,
  recordCustomDialogueCuriosity,
  removeOrAbandonPossibility,
  resolveCustomDecision,
  resolveSuggestedDecision,
  ShiftTactic,
  sleepAndAdvanceDay,
  stepDownCareer,
  studySkill,
  toggleCustomMilestone,
  travelToLocation,
  updatePossibilityReflection,
  updatePossibilityStage,
} from './engine/simulation';
import { CHARACTERS } from './data/characters';
import { CustomEvaluationResult } from './engine/decisionEvaluator';
import { saveAdapter } from './utils/storage';
import { soundEngine } from './audio/soundEngine';
import { ShellLayout } from './components/ShellLayout';
import { RestartModal } from './components/RestartModal';
import { SettingsModal } from './components/SettingsModal';
import { MeridianTutorialGuide } from './components/MeridianTutorialGuide';
import { WhatsHappeningModal } from './components/WhatsHappeningModal';
import { DayRecapData, DayRecapModal } from './components/DayRecapModal';
import { TitleScreen } from './screens/TitleScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { DashboardScreen } from './screens/DashboardScreen';
import { CityMapScreen } from './screens/CityMapScreen';
import { PossibilityBoardScreen } from './screens/PossibilityBoardScreen';
import { SkillCentreScreen } from './screens/SkillCentreScreen';
import { CareersScreen } from './screens/CareersScreen';
import { DecisionCentreScreen } from './screens/DecisionCentreScreen';
import { InventoryScreen } from './screens/InventoryScreen';
import { RelationshipsScreen } from './screens/RelationshipsScreen';
import { ThinkingDashboardScreen } from './screens/ThinkingDashboardScreen';
import { JournalScreen } from './screens/JournalScreen';

const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  muted: false,
  volume: 0.45,
  ambienceEnabled: true,
  reducedMotion: false,
};

export default function App() {
  const [savedGame, setSavedGame] = useState<GameState | null>(() => saveAdapter.load());
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [screen, setScreen] = useState<ScreenId>('title');
  const [globalSettings, setGlobalSettings] = useState<AudioSettings>(
    () => saveAdapter.load()?.settings ?? DEFAULT_AUDIO_SETTINGS
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [restartOpen, setRestartOpen] = useState(false);
  const [whatsHappeningOpen, setWhatsHappeningOpen] = useState(false);
  const [dayRecap, setDayRecap] = useState<DayRecapData | null>(null);
  const [mapCameraMode, setMapCameraMode] = useState<'city' | 'interior' | 'dialogue'>('city');
  const [activeNpcName, setActiveNpcName] = useState<string | undefined>(undefined);
  const [toast, setToast] = useState<{
    text: string;
    tone: 'success' | 'info' | 'warning';
  } | null>(null);

  const handleMapCameraChange = useCallback(
    (mode: 'city' | 'interior' | 'dialogue', npcName?: string) => {
      setMapCameraMode(mode);
      setActiveNpcName(npcName);
    },
    []
  );

  // Auto-unlock procedural soundtrack & ambience on first user gesture anywhere
  useEffect(() => {
    const unlock = () => {
      soundEngine.unlockFromGesture();
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // Sync adaptive music theme with current screen, city, and room/interior focus
  useEffect(() => {
    const theme =
      screen === 'title' || screen === 'onboarding' || !gameState
        ? 'title'
        : gameState.cityId;
    const isInterior =
      screen === 'map'
        ? mapCameraMode === 'interior' || mapCameraMode === 'dialogue'
        : screen === 'decisions' || screen === 'journal' || screen === 'skills';
    soundEngine.setSceneContext(theme, isInterior);
  }, [screen, gameState?.cityId, mapCameraMode, gameState]);

  // Persist automatically whenever active gameState changes
  useEffect(() => {
    if (gameState) {
      saveAdapter.save(gameState);
      setSavedGame(gameState);
      soundEngine.updateSettings(gameState.settings);
    } else {
      soundEngine.updateSettings(globalSettings);
    }
  }, [gameState, globalSettings]);

  const showToast = (text: string, tone: 'success' | 'info' | 'warning' = 'info') => {
    setToast({ text, tone });
  };

  const handleNavigate = (nextScreen: ScreenId) => {
    soundEngine.playClick();
    if (nextScreen === 'journal') soundEngine.playPageTurn();
    setScreen(nextScreen);
    setToast(null);
  };

  const handleUpdateSettings = (next: AudioSettings) => {
    setGlobalSettings(next);
    if (gameState) {
      setGameState({ ...gameState, settings: next });
    }
    soundEngine.updateSettings(next);
  };

  const handleStartOnboarding = () => {
    soundEngine.playClick();
    soundEngine.startAmbience();
    setScreen('onboarding');
  };

  const handleContinue = () => {
    const loaded = saveAdapter.load();
    if (!loaded) return;
    let ready = hydrateGameState(loaded);
    if (ready.cityId === 'meridian' && !ready.meridianTutorial?.started) {
      const nextActive =
        !ready.modifiers.completedSituations.includes('sit_meridian_first_week') &&
        !ready.activeSituationIds.includes('sit_meridian_first_week')
          ? ['sit_meridian_first_week', ...ready.activeSituationIds]
          : ready.activeSituationIds;
      ready = {
        ...ready,
        activeSituationIds: nextActive,
        meridianTutorial: {
          started: true,
          active: true,
          step: 'welcome_city',
          hasTestedMeters: false,
        },
      };
    }
    soundEngine.playDiscovery();
    soundEngine.startAmbience();
    setGameState(ready);
    setGlobalSettings(ready.settings);
    setScreen('map');
  };

  const handleCompleteOnboarding = (params: {
    name: string;
    backgroundId: string;
    interests: string[];
    ambitionNote: string;
    avatar: AvatarConfig;
  }) => {
    const retainedInsights = savedGame?.modifiers.unlockedArchiveInsights ?? [];
    const pastRestartCount = savedGame?.modifiers.pastRestartCount ?? 0;
    const fresh = createInitialGameState({
      ...params,
      retainedInsights,
      pastRestartCount,
    });
    fresh.settings = globalSettings;
    setGameState(fresh);
    soundEngine.playDiscovery();
    soundEngine.startAmbience();
    setScreen('map');
    showToast(`Welcome to Northgate, ${fresh.player.name}. Walk around or click a landmark to begin.`, 'success');
  };

  // In-game handlers
  const handleSleep = () => {
    if (!gameState) return;
    const prevNotifIds = new Set(gameState.notifications.map((n) => n.id));
    const moneyBefore = gameState.money;
    const prevDay = gameState.day;
    const res = sleepAndAdvanceDay(gameState);
    const nextState = res.state;
    const newNotifications = nextState.notifications.filter((n) => !prevNotifIds.has(n.id));
    const livingCost = nextState.cityId === 'meridian' ? 18 : 11;

    setGameState(nextState);
    soundEngine.playDiscovery();
    setDayRecap({
      previousDay: prevDay,
      newDay: nextState.day,
      moneyBefore,
      moneyAfter: nextState.money,
      livingCost,
      restoredEnergy: nextState.energy,
      newNotifications,
    });
  };

  const handleTravel = (locId: string) => {
    if (!gameState) return;
    const res = travelToLocation(gameState, locId);
    setGameState(res.state);
    if (res.ok) {
      soundEngine.playTravel();
      showToast(res.message, 'info');
    } else {
      soundEngine.playWarning();
      showToast(res.message, 'warning');
    }
  };

  const handleLocationAction = (actionId: string) => {
    if (!gameState) return;
    const res = performLocationAction(gameState, actionId);
    setGameState(res.state);
    if (res.ok) {
      if (actionId === 'ng_rail_meridian' || actionId === 'md_return_ng') {
        soundEngine.playTravel();
      } else {
        soundEngine.playSuccess();
      }
      showToast(res.message, res.feedbackType);
    } else {
      soundEngine.playWarning();
      showToast(res.message, 'warning');
    }
  };

  const handleBoardIntercityTrain = (targetCity: CityId) => {
    if (!gameState) return;
    const res = boardIntercityTrain(gameState, targetCity);
    setGameState(res.state);
    if (res.ok) {
      soundEngine.playTravel();
      showToast(res.message, 'success');
    } else {
      soundEngine.playWarning();
      showToast(res.message, 'warning');
    }
  };

  const handleStudySkill = (skillId: SkillId, mode: LearningMode) => {
    if (!gameState) return;
    const res = studySkill(gameState, skillId, mode);
    setGameState(res.state);
    if (res.ok) {
      soundEngine.playSuccess();
      showToast(res.message, 'success');
    } else {
      soundEngine.playWarning();
      showToast(res.message, 'warning');
    }
  };

  const handlePursueCareer = (opportunityId: string) => {
    if (!gameState) return;
    const res = pursueCareerOpportunity(gameState, opportunityId);
    setGameState(res.state);
    if (res.ok) {
      soundEngine.playDiscovery();
      showToast(res.message, 'success');
    } else {
      soundEngine.playWarning();
      showToast(res.message, 'warning');
    }
  };

  const handleExecuteSession = (opportunityId: string, tactic?: ShiftTactic) => {
    if (!gameState) return;
    const res = executeCareerSession(gameState, opportunityId, tactic);
    setGameState(res.state);
    if (res.ok) {
      soundEngine.playSuccess();
      showToast(res.message, 'success');
    } else {
      soundEngine.playWarning();
      showToast(res.message, 'warning');
    }
  };

  const handleStepDownCareer = (opportunityId: string) => {
    if (!gameState) return;
    const next = stepDownCareer(gameState, opportunityId);
    setGameState(next);
    soundEngine.playClick();
    showToast('Stepped away cleanly from active commitment.', 'info');
  };

  const handleResolveSuggested = (
    situation: SituationDefinition,
    action: SuggestedAction,
    lessonText: string
  ) => {
    if (!gameState) return;
    const res = resolveSuggestedDecision(gameState, situation, action, lessonText);
    setGameState(res.state);
    if (res.ok) {
      soundEngine.playSuccess();
      showToast(res.message, 'success');
    } else {
      soundEngine.playWarning();
      showToast(res.message, 'warning');
    }
  };

  const handleResolveCustom = (
    situation: SituationDefinition,
    proposalText: string,
    lessonText: string
  ): CustomEvaluationResult => {
    if (!gameState) {
      throw new Error('No active game state');
    }
    const res = resolveCustomDecision(gameState, situation, proposalText, lessonText);
    setGameState(res.state);
    if (res.evaluation.feasible) {
      if (res.evaluation.success) {
        soundEngine.playSuccess();
        showToast(res.evaluation.outcomeNarrative, 'success');
      } else {
        soundEngine.playWarning();
        showToast(res.evaluation.outcomeNarrative, 'info');
      }
    } else {
      soundEngine.playWarning();
    }
    return res.evaluation;
  };

  const handlePayObligation = (obligationId: string) => {
    if (!gameState) return;
    const res = payObligation(gameState, obligationId);
    setGameState(res.state);
    if (res.ok) {
      soundEngine.playSuccess();
      showToast(res.message, 'success');
    } else {
      soundEngine.playWarning();
      showToast(res.message, 'warning');
    }
  };

  const handleInteractCharacter = (
    characterId: string,
    kind: 'talk' | 'advice' | 'collaborate' | 'repair'
  ) => {
    if (!gameState) return;
    const res = interactWithCharacter(gameState, characterId, kind);
    setGameState(res.state);
    if (res.ok) {
      soundEngine.playSuccess();
      showToast(res.message, 'success');
    } else {
      soundEngine.playWarning();
      showToast(res.message, 'warning');
    }
  };

  const handleCustomDialogueNote = (characterId: string, message: string) => {
    if (!gameState) return;
    const existing = gameState.characters[characterId];
    if (!existing) return;

    const updatedCharacters = {
      ...gameState.characters,
      [characterId]: {
        ...existing,
        trust: Math.min(100, existing.trust + 1),
        lastInteractionDay: gameState.day,
        memories: [
          {
            day: gameState.day,
            summary: `You shared: "${message}"`,
            sentiment: 'positive' as const,
          },
          ...existing.memories.slice(0, 11),
        ],
      },
    };

    const profile = CHARACTERS.find((c) => c.id === characterId);
    const updatedState = {
      ...gameState,
      characters: updatedCharacters,
      thinking: {
        ...gameState.thinking,
        dimensions: {
          ...gameState.thinking.dimensions,
          reflection: Math.min(100, gameState.thinking.dimensions.reflection + 1),
        },
      },
    };
    setGameState(
      profile ? recordCustomDialogueCuriosity(updatedState, profile.domain) : updatedState
    );
    showToast('Your note was remembered in conversation.', 'info');
  };

  const handleAddReflection = (title: string, body: string) => {
    if (!gameState) return;
    const next: GameState = {
      ...gameState,
      journal: [
        {
          id: `j_ref_${Date.now()}`,
          day: gameState.day,
          timeFormatted: `${Math.floor(gameState.minuteOfDay / 60)
            .toString()
            .padStart(2, '0')}:${(gameState.minuteOfDay % 60)
            .toString()
            .padStart(2, '0')}`,
          cityId: gameState.cityId,
          category: 'Reflection',
          title,
          body,
        },
        ...gameState.journal,
      ],
      thinking: {
        ...gameState.thinking,
        lessonsIdentified: gameState.thinking.lessonsIdentified + 1,
        dimensions: {
          ...gameState.thinking.dimensions,
          reflection: Math.min(100, gameState.thinking.dimensions.reflection + 4),
        },
      },
    };
    setGameState(next);
    soundEngine.playPageTurn();
    showToast('Reflection saved to your journal (+Reflection).', 'success');
  };

  const handleRecovery = () => {
    if (!gameState) return;
    const next = applyRestartRecovery(gameState);
    setGameState(next);
    soundEngine.playDiscovery();
    showToast('Recovery stabilization applied. Obligations shifted 5 days forward.', 'success');
  };

  const handleCareerReset = () => {
    if (!gameState) return;
    const next = applyCareerReset(gameState);
    setGameState(next);
    soundEngine.playDiscovery();
    showToast('Career Reset completed. Skills, assets, and relationships preserved.', 'info');
  };

  const handleFullRestart = () => {
    const insight = gameState
      ? `Previous run reached Day ${gameState.day} with ${gameState.decisions.length} recorded decisions.`
      : '';
    const updatedInsights = insight
      ? [...(savedGame?.modifiers.unlockedArchiveInsights ?? []), insight]
      : savedGame?.modifiers.unlockedArchiveInsights ?? [];
    if (savedGame) {
      setSavedGame({
        ...savedGame,
        modifiers: {
          ...savedGame.modifiers,
          unlockedArchiveInsights: updatedInsights,
          pastRestartCount: savedGame.modifiers.pastRestartCount + 1,
        },
      });
    }
    saveAdapter.clear();
    setGameState(null);
    setScreen('onboarding');
    soundEngine.playPageTurn();
  };

  const handleClearSave = () => {
    saveAdapter.clear();
    setSavedGame(null);
    setGameState(null);
    setSettingsOpen(false);
    setScreen('title');
  };

  const handleTutorialSetStep = (step: MeridianTutorialStep) => {
    if (!gameState) return;
    soundEngine.playClick();
    setGameState({
      ...gameState,
      meridianTutorial: {
        ...(gameState.meridianTutorial ?? {
          started: true,
          active: true,
          step: 'welcome_city',
          hasTestedMeters: false,
        }),
        started: true,
        active: true,
        step,
      },
    });
  };

  const handleTutorialToggleActive = (active: boolean) => {
    if (!gameState || !gameState.meridianTutorial) return;
    soundEngine.playClick();
    setGameState({
      ...gameState,
      meridianTutorial: {
        ...gameState.meridianTutorial,
        active,
      },
    });
  };

  const handleTutorialFinish = () => {
    if (!gameState || !gameState.meridianTutorial) return;
    soundEngine.playSuccess();
    setGameState({
      ...gameState,
      meridianTutorial: {
        ...gameState.meridianTutorial,
        active: false,
        step: 'completed',
      },
    });
  };

  const handleTutorialTestMeterAction = (
    kind: 'espresso' | 'rest_bench' | 'transit_board'
  ) => {
    if (!gameState) return;
    const res = performTutorialMeterAction(gameState, kind);
    setGameState(res.state);
    if (res.ok) {
      soundEngine.playSuccess();
      showToast(res.summary, 'info');
    } else {
      soundEngine.playWarning();
      showToast(res.summary, 'warning');
    }
  };

  const handleResumeMeridianTutorial = () => {
    if (!gameState) return;
    const current = gameState.meridianTutorial;
    const restartFromTop = !current || current.step === 'completed';
    const ensuredSituations =
      !gameState.modifiers.completedSituations.includes('sit_meridian_first_week') &&
      !gameState.activeSituationIds.includes('sit_meridian_first_week')
        ? ['sit_meridian_first_week', ...gameState.activeSituationIds]
        : gameState.activeSituationIds;

    setGameState({
      ...gameState,
      activeSituationIds: ensuredSituations,
      meridianTutorial: restartFromTop
        ? {
            started: true,
            active: true,
            step: 'welcome_city',
            hasTestedMeters: false,
          }
        : {
            ...current,
            started: true,
            active: true,
          },
    });
  };

  return (
    <>
      {screen === 'title' && (
        <TitleScreen
          existingSave={savedGame}
          reducedMotion={globalSettings.reducedMotion}
          onNewGame={handleStartOnboarding}
          onContinue={handleContinue}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {screen === 'onboarding' && (
        <OnboardingScreen
          onBackToTitle={() => setScreen('title')}
          onComplete={handleCompleteOnboarding}
        />
      )}

      {screen !== 'title' && screen !== 'onboarding' && gameState && (
        <ShellLayout
          state={gameState}
          activeScreen={screen}
          onNavigate={handleNavigate}
          onSleep={handleSleep}
          onToggleMute={() =>
            handleUpdateSettings({
              ...gameState.settings,
              muted: !gameState.settings.muted,
            })
          }
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenRestart={() => setRestartOpen(true)}
          onOpenWhatsHappening={() => setWhatsHappeningOpen(true)}
          onBackToTitle={() => {
            soundEngine.playClick();
            setScreen('title');
          }}
          toast={toast}
          tutorialSlot={
            <MeridianTutorialGuide
              state={gameState}
              activeScreen={screen}
              onSetStep={handleTutorialSetStep}
              onToggleActive={handleTutorialToggleActive}
              onFinishTutorial={handleTutorialFinish}
              onTestMeterAction={handleTutorialTestMeterAction}
              onNavigate={handleNavigate}
            />
          }
        >
          {screen === 'dashboard' && (
            <DashboardScreen
              state={gameState}
              onNavigate={handleNavigate}
              onLocationAction={handleLocationAction}
              onMarkNotificationsRead={() =>
                setGameState({
                  ...gameState,
                  notifications: gameState.notifications.map((n) => ({
                    ...n,
                    read: true,
                  })),
                })
              }
              onPayObligation={handlePayObligation}
            />
          )}

          {screen === 'map' && (
            <CityMapScreen
              state={gameState}
              onTravel={handleTravel}
              onLocationAction={handleLocationAction}
              onBoardIntercityTrain={handleBoardIntercityTrain}
              onInteractCharacter={handleInteractCharacter}
              onCustomDialogueNote={handleCustomDialogueNote}
              onNavigate={handleNavigate}
              onCameraChange={handleMapCameraChange}
            />
          )}

          {screen === 'possibilities' && (
            <PossibilityBoardScreen
              state={gameState}
              onAdoptTemplate={(templateId, stage) => {
                setGameState(adoptPossibilityTemplate(gameState, templateId, stage));
                soundEngine.playDiscovery();
                showToast('Added direction to your Possibility Board.', 'success');
              }}
              onDismissTemplate={(templateId) => {
                setGameState(dismissPossibilityTemplate(gameState, templateId));
                soundEngine.playClick();
                showToast('Hidden from suggestions for now.', 'info');
              }}
              onUpdateStage={(itemId, nextStage: AmbitionStage) => {
                setGameState(updatePossibilityStage(gameState, itemId, nextStage));
                if (nextStage === 'realized' || nextStage === 'ambition') {
                  soundEngine.playSuccess();
                } else {
                  soundEngine.playClick();
                }
                showToast(
                  nextStage === 'realized'
                    ? 'Milestone marked realized!'
                    : nextStage === 'paused'
                    ? 'Direction set aside—rediscover anytime.'
                    : `Updated direction stage to ${nextStage}.`,
                  nextStage === 'realized' ? 'success' : 'info'
                );
              }}
              onRemoveItem={(itemId) => {
                setGameState(removeOrAbandonPossibility(gameState, itemId));
                soundEngine.playClick();
                showToast('Removed from board without penalty.', 'info');
              }}
              onAddCustom={(params: {
                title: string;
                summary: string;
                outcomeCategory: OutcomeCategory;
                thread?: CuriosityThreadId;
                milestones: string[];
              }) => {
                setGameState(addCustomPossibility(gameState, params));
                soundEngine.playDiscovery();
                showToast(`Pinned personal goal: "${params.title}".`, 'success');
              }}
              onToggleMilestone={(itemId, milestoneId) => {
                setGameState(toggleCustomMilestone(gameState, itemId, milestoneId));
                soundEngine.playSuccess();
              }}
              onAddMilestone={(itemId, label) => {
                setGameState(addCustomMilestoneToItem(gameState, itemId, label));
                soundEngine.playClick();
              }}
              onCombine={(idA, idB, title, summary, outcomeCategory) => {
                setGameState(
                  combinePossibilities(gameState, idA, idB, title, summary, outcomeCategory)
                );
                soundEngine.playDiscovery();
                showToast('Synthesized a new personal ambition from both paths!', 'success');
              }}
              onSaveReflection={(itemId, note) => {
                setGameState(updatePossibilityReflection(gameState, itemId, note));
                soundEngine.playPageTurn();
                showToast('Saved personal note.', 'info');
              }}
              onNavigate={handleNavigate}
            />
          )}

          {screen === 'skills' && (
            <SkillCentreScreen state={gameState} onStudySkill={handleStudySkill} />
          )}

          {screen === 'careers' && (
            <CareersScreen
              state={gameState}
              onPursue={handlePursueCareer}
              onExecuteSession={handleExecuteSession}
              onStepDown={handleStepDownCareer}
            />
          )}

          {screen === 'decisions' && (
            <DecisionCentreScreen
              state={gameState}
              onResolveSuggested={handleResolveSuggested}
              onResolveCustom={handleResolveCustom}
            />
          )}

          {screen === 'inventory' && (
            <InventoryScreen
              state={gameState}
              onPayObligation={handlePayObligation}
            />
          )}

          {screen === 'relationships' && (
            <RelationshipsScreen
              state={gameState}
              onInteract={handleInteractCharacter}
              onCustomDialogueNote={handleCustomDialogueNote}
            />
          )}

          {screen === 'thinking' && <ThinkingDashboardScreen state={gameState} />}

          {screen === 'journal' && (
            <JournalScreen
              state={gameState}
              onAddReflection={handleAddReflection}
            />
          )}
        </ShellLayout>
      )}

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={gameState?.settings ?? globalSettings}
        onUpdateSettings={handleUpdateSettings}
        gameState={gameState}
        onClearSave={savedGame ? handleClearSave : undefined}
      />

      {gameState && (
        <RestartModal
          open={restartOpen}
          onClose={() => setRestartOpen(false)}
          state={gameState}
          onRecovery={handleRecovery}
          onCareerReset={handleCareerReset}
          onFullRestart={handleFullRestart}
        />
      )}

      {gameState && (
        <WhatsHappeningModal
          open={whatsHappeningOpen}
          onClose={() => setWhatsHappeningOpen(false)}
          state={gameState}
          activeScreen={screen}
          mapCameraMode={mapCameraMode}
          activeNpcName={activeNpcName}
          onResumeMeridianTutorial={handleResumeMeridianTutorial}
        />
      )}

      {gameState && (
        <DayRecapModal
          recap={dayRecap}
          state={gameState}
          onClose={() => setDayRecap(null)}
          onOpenDecisions={() => handleNavigate('decisions')}
        />
      )}
    </>
  );
}
