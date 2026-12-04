import React from 'react';
import { Volume2, VolumeX, X, Download } from 'lucide-react';
import { AudioSettings, GameState } from '../types/game';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  settings: AudioSettings;
  onUpdateSettings: (next: AudioSettings) => void;
  gameState?: GameState | null;
  onClearSave?: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  settings,
  onUpdateSettings,
  gameState,
  onClearSave,
}) => {
  if (!open) return null;

  const handleExportSave = () => {
    if (!gameState) return;
    const blob = new Blob([JSON.stringify(gameState, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pensiamoci-day-${gameState.day}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#17152A]/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="w-full max-w-md bg-[#38204F] p-6 text-[#FFF2D8] pixel-panel-cobalt">
        <div className="flex items-center justify-between border-b-2 border-[#0B0A16] pb-4">
          <div>
            <div className="font-pixel text-[9px] text-[#51DDF2]">AUDIO &amp; SAVE SYSTEM</div>
            <h2 id="settings-modal-title" className="font-display text-lg font-bold">
              Settings &amp; Preferences
            </h2>
          </div>
          <button
            onClick={onClose}
            className="bg-[#FF665E] p-2 text-[#17152A] pixel-btn"
            aria-label="Close settings"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {/* Audio Volume */}
          <div className="bg-[#17152A] p-4 pixel-panel">
            <div className="flex items-center justify-between text-sm">
              <span className="font-bold">Sound Volume</span>
              <span className="font-mono text-xs text-[#D7FF43] tabular-nums">
                {settings.muted ? 'Muted' : `${Math.round(settings.volume * 100)}%`}
              </span>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <button
                onClick={() => onUpdateSettings({ ...settings, muted: !settings.muted })}
                className="bg-[#38204F] p-2 text-[#FFF2D8] pixel-btn"
                aria-label={settings.muted ? 'Unmute audio' : 'Mute audio'}
              >
                {settings.muted ? (
                  <VolumeX className="h-4 w-4 text-[#FF665E]" />
                ) : (
                  <Volume2 className="h-4 w-4 text-[#D7FF43]" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.volume}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    volume: parseFloat(e.target.value),
                    muted: false,
                  })
                }
                aria-label="Master audio volume"
                className="h-2 w-full cursor-pointer accent-[#D7FF43]"
              />
            </div>
          </div>

          {/* Background Music & City Ambience */}
          <label className="flex cursor-pointer items-center justify-between bg-[#17152A] px-4 py-3 pixel-panel">
            <div>
              <div className="text-sm font-bold">Background Music &amp; City Ambience</div>
              <div className="text-xs text-[#C8B8FF]">
                Adaptive lo-fi soundtrack &amp; breeze per city and room
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.ambienceEnabled}
              onChange={(e) =>
                onUpdateSettings({ ...settings, ambienceEnabled: e.target.checked })
              }
              className="h-4 w-4 accent-[#D7FF43]"
            />
          </label>

          {/* Reduced Motion */}
          <label className="flex cursor-pointer items-center justify-between bg-[#17152A] px-4 py-3 pixel-panel">
            <div>
              <div className="text-sm font-bold">Reduced Motion</div>
              <div className="text-xs text-[#C8B8FF]">Disables ambient background drift</div>
            </div>
            <input
              type="checkbox"
              checked={settings.reducedMotion}
              onChange={(e) =>
                onUpdateSettings({ ...settings, reducedMotion: e.target.checked })
              }
              className="h-4 w-4 accent-[#D7FF43]"
            />
          </label>

          {/* Save Data Actions */}
          {(gameState || onClearSave) && (
            <div className="border-t-2 border-[#0B0A16] pt-4">
              <div className="font-pixel text-[10px] text-[#51DDF2]">
                LOCAL SAVE MANAGEMENT
              </div>
              <div className="mt-3 flex flex-wrap gap-3">
                {gameState && (
                  <button
                    onClick={handleExportSave}
                    className="inline-flex items-center gap-2 bg-[#3155F5] px-3.5 py-2 font-pixel text-[10px] font-bold text-[#FFF2D8] pixel-btn"
                  >
                    <Download className="h-3.5 w-3.5" />
                    EXPORT SAVE JSON
                  </button>
                )}
                {onClearSave && (
                  <button
                    onClick={onClearSave}
                    className="bg-[#FF665E] px-3.5 py-2 font-pixel text-[10px] font-bold text-[#17152A] pixel-btn"
                  >
                    ERASE LOCAL SAVE
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
