import React, { useEffect, useState } from 'react';
import { CharacterProfile, CityId, GameState, ScreenId } from '../types/game';
import { LOCATIONS } from '../data/world';
import { LivingCityCanvas } from '../components/LivingCityCanvas';
import { LocationInteriorScene } from '../components/LocationInteriorScene';
import { DialogueScene } from '../components/DialogueScene';

interface CityMapScreenProps {
  state: GameState;
  onTravel: (locationId: string) => void;
  onLocationAction: (actionId: string) => void;
  onBoardIntercityTrain: (targetCity: CityId) => void;
  onInteractCharacter: (
    characterId: string,
    kind: 'talk' | 'advice' | 'collaborate' | 'repair'
  ) => void;
  onCustomDialogueNote: (characterId: string, message: string) => void;
  onNavigate: (screen: ScreenId) => void;
  onCameraChange?: (mode: 'city' | 'interior' | 'dialogue', npcName?: string) => void;
}

export const CityMapScreen: React.FC<CityMapScreenProps> = ({
  state,
  onTravel,
  onLocationAction,
  onBoardIntercityTrain,
  onInteractCharacter,
  onCustomDialogueNote,
  onNavigate,
  onCameraChange,
}) => {
  const [viewingCity, setViewingCity] = useState<CityId>(state.cityId);
  const [cameraMode, setCameraMode] = useState<'city' | 'interior' | 'dialogue'>('city');
  const [activeNpc, setActiveNpc] = useState<CharacterProfile | null>(null);

  useEffect(() => {
    setViewingCity(state.cityId);
  }, [state.cityId]);

  useEffect(() => {
    onCameraChange?.(cameraMode, activeNpc?.name);
  }, [cameraMode, activeNpc, onCameraChange]);

  const currentLoc = LOCATIONS.find((l) => l.id === state.locationId) ?? LOCATIONS[0];

  const handleTakeTrain = () => {
    onBoardIntercityTrain(state.cityId === 'northgate' ? 'meridian' : 'northgate');
  };

  if (cameraMode === 'dialogue' && activeNpc) {
    return (
      <DialogueScene
        state={state}
        character={activeNpc}
        onClose={() => setCameraMode('interior')}
        onInteract={onInteractCharacter}
        onCustomDialogueNote={onCustomDialogueNote}
      />
    );
  }

  if (cameraMode === 'interior') {
    return (
      <LocationInteriorScene
        state={state}
        location={currentLoc}
        onExitToCity={() => setCameraMode('city')}
        onPerformAction={onLocationAction}
        onStartDialogue={(char) => {
          setActiveNpc(char);
          setCameraMode('dialogue');
        }}
        onOpenCareers={() => onNavigate('careers')}
      />
    );
  }

  return (
    <LivingCityCanvas
      state={state}
      viewingCity={viewingCity}
      onSwitchViewingCity={setViewingCity}
      onSelectAndTravel={(locId) => onTravel(locId)}
      onEnterLocation={() => setCameraMode('interior')}
      onTakeIntercityTrain={handleTakeTrain}
    />
  );
};
