import { GameState } from '../types/game';
import { hydrateGameState } from '../engine/simulation';

const STORAGE_KEY = 'pensiamoci_save_v1';

export interface SaveAdapter {
  save(state: GameState): void;
  load(): GameState | null;
  clear(): void;
  hasSave(): boolean;
}

class LocalStorageSaveAdapter implements SaveAdapter {
  save(state: GameState): void {
    try {
      const payload = JSON.stringify({
        ...state,
        lastSavedAt: new Date().toISOString(),
      });
      localStorage.setItem(STORAGE_KEY, payload);
    } catch (err) {
      console.error('Failed to save game state:', err);
    }
  }

  load(): GameState | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as GameState;
      if (!parsed || !parsed.started || !parsed.player) return null;
      return hydrateGameState(parsed);
    } catch {
      return null;
    }
  }

  clear(): void {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  hasSave(): boolean {
    return this.load() !== null;
  }
}

export const saveAdapter: SaveAdapter = new LocalStorageSaveAdapter();
