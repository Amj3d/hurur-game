import { EndingId, GameSettings, SaveData } from '../types/game';

const STORAGE_KEY = 'the_last_elevator_save_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 0.78,
  ambienceVolume: 0.65,
  sfxVolume: 0.85,
  muted: false,
  lookSensitivity: 1.0,
  invertY: false,
  quality: 'auto',
  showGuideHints: true,
};

export function createDefaultSave(): SaveData {
  return {
    hasActiveRun: false,
    currentDay: 1,
    score: 0,
    bestScore: 0,
    lives: 3,
    mistakes: 0,
    danger: 0,
    streak: 0,
    bestStreak: 0,
    correctDecisions: 0,
    anomaliesCaught: 0,
    anomaliesMissed: 0,
    falseRejects: 0,
    discoveredAnomalies: [],
    unlockedEndings: [],
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function loadSave(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const defaults = createDefaultSave();
    return {
      ...defaults,
      ...parsed,
      discoveredAnomalies: Array.isArray(parsed.discoveredAnomalies)
        ? parsed.discoveredAnomalies
        : [],
      unlockedEndings: Array.isArray(parsed.unlockedEndings)
        ? (parsed.unlockedEndings as EndingId[])
        : [],
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    return createDefaultSave();
  }
}

export function persistSave(data: SaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private browsing failures.
  }
}

export function resetRunKeepSettings(existing: SaveData): SaveData {
  const next: SaveData = {
    ...existing,
    hasActiveRun: false,
    currentDay: 1,
    score: 0,
    lives: 3,
    mistakes: 0,
    danger: 0,
    streak: 0,
    correctDecisions: 0,
    anomaliesCaught: 0,
    anomaliesMissed: 0,
    falseRejects: 0,
  };
  persistSave(next);
  return next;
}

export function wipeAllData(): SaveData {
  const fresh = createDefaultSave();
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
  return fresh;
}
