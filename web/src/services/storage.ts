import {ECONOMY, LIVES_CONFIG} from '@config/game';
import type {StreakState} from '@shared-services/daily';
import {
  isPlayablesEnv,
  loadPlayablesData,
  savePlayablesData,
} from './ytPlayables';

export const STORAGE_VERSION = 2;
const LOCAL_STORAGE_KEY = 'vectra_playables_state_v1';

export type PersistedSettings = {
  soundEnabled: boolean;
  hapticsEnabled: boolean;
};

export type AdCounters = {
  levelsSinceLastInterstitial: number;
  lastInterstitialShownAt: number | null;
};

export type PersistedAppState = {
  version: number;
  currentLevel: number;
  highestUnlockedLevel: number;
  starsByLevel: Record<number, 1 | 2 | 3>;
  bestTimeByLevel: Record<number, number>;
  completedLevelsCount: number;
  totalMoves: number;
  coins: number;
  hints: number;
  lives: number;
  livesUpdatedAt: number | null;
  streak: StreakState;
  dailyCompletedDates: string[];
  dailyFailedDate: string | null;
  settings: PersistedSettings;
  adCounters: AdCounters;
  claimedChapterRewards: number[];
};

export function createDefaultState(initialLevel = 1): PersistedAppState {
  const safeLevel = Math.max(1, Math.floor(initialLevel) || 1);
  return {
    version: STORAGE_VERSION,
    currentLevel: safeLevel,
    highestUnlockedLevel: safeLevel,
    starsByLevel: {},
    bestTimeByLevel: {},
    completedLevelsCount: Math.max(0, safeLevel - 1),
    totalMoves: 0,
    coins: ECONOMY.initialCoins,
    hints: ECONOMY.initialHints,
    lives: LIVES_CONFIG.maxLives,
    livesUpdatedAt: null,
    streak: {
      streak: 0,
      freezes: ECONOMY.initialFreezes,
      lastDailyCompletedDate: null,
      lastCheckedDate: null,
      freezeUsedOnDate: null,
    },
    dailyCompletedDates: [],
    dailyFailedDate: null,
    settings: {
      soundEnabled: true,
      hapticsEnabled: true,
    },
    adCounters: {
      levelsSinceLastInterstitial: 0,
      lastInterstitialShownAt: null,
    },
    claimedChapterRewards: [],
  };
}

export function migratePersistedState(raw: unknown): PersistedAppState {
  if (!raw || typeof raw !== 'object') {
    return createDefaultState(1);
  }

  const parsed = raw as Partial<PersistedAppState>;
  const base = createDefaultState(1);
  const mergedLevel = Math.max(1, Number(parsed.currentLevel) || 1);
  const mergedUnlocked = Math.max(
    mergedLevel,
    Number(parsed.highestUnlockedLevel) || 1,
  );
  const parsedLives =
    typeof parsed.lives === 'number' && Number.isFinite(parsed.lives)
      ? Math.max(0, Math.min(LIVES_CONFIG.maxLives, Math.floor(parsed.lives)))
      : LIVES_CONFIG.maxLives;
  const parsedLivesUpdatedAt =
    parsedLives < LIVES_CONFIG.maxLives &&
    typeof parsed.livesUpdatedAt === 'number' &&
    Number.isFinite(parsed.livesUpdatedAt)
      ? parsed.livesUpdatedAt
      : null;

  return {
    ...base,
    ...parsed,
    version: STORAGE_VERSION,
    currentLevel: mergedLevel,
    highestUnlockedLevel: mergedUnlocked,
    lives: parsedLives,
    livesUpdatedAt: parsedLivesUpdatedAt,
    dailyFailedDate:
      typeof parsed.dailyFailedDate === 'string' ? parsed.dailyFailedDate : null,
    starsByLevel: parsed.starsByLevel ?? base.starsByLevel,
    bestTimeByLevel: parsed.bestTimeByLevel ?? base.bestTimeByLevel,
    dailyCompletedDates: Array.isArray(parsed.dailyCompletedDates)
      ? parsed.dailyCompletedDates
      : base.dailyCompletedDates,
    claimedChapterRewards: Array.isArray(parsed.claimedChapterRewards)
      ? parsed.claimedChapterRewards
      : base.claimedChapterRewards,
    streak: {
      ...base.streak,
      ...(parsed.streak ?? {}),
    },
    settings: {
      soundEnabled: parsed.settings?.soundEnabled ?? base.settings.soundEnabled,
      hapticsEnabled:
        parsed.settings?.hapticsEnabled ?? base.settings.hapticsEnabled,
    },
    adCounters: {
      ...base.adCounters,
      ...(parsed.adCounters ?? {}),
    },
  };
}

function readLocalStorage(): string | null {
  try {
    return window.localStorage.getItem(LOCAL_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeLocalStorage(json: string): void {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, json);
  } catch {
    // Ignore storage quota or private browsing errors.
  }
}

export const storage = {
  async load(): Promise<PersistedAppState> {
    try {
      const cloudRaw = await loadPlayablesData();
      const rawJson = cloudRaw ?? (!isPlayablesEnv() ? readLocalStorage() : null);
      const parsed = rawJson ? (JSON.parse(rawJson) as unknown) : null;
      return migratePersistedState(parsed);
    } catch {
      return createDefaultState(1);
    }
  },

  async save(state: PersistedAppState): Promise<void> {
    try {
      const serialized = JSON.stringify(state);
      await savePlayablesData(serialized);
      if (!isPlayablesEnv()) {
        writeLocalStorage(serialized);
      }
    } catch {
      // Ignore transient storage write errors.
    }
  },
};
