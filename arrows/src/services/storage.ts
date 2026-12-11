import AsyncStorage from '@react-native-async-storage/async-storage';
import {ECONOMY, LIVES_CONFIG} from '../config/game';
import {localstorageKeys} from '../../app/utils/localstorageKeys';
import type {StreakState} from './daily';

export const STORAGE_VERSION = 2;
const STORAGE_KEY = 'arrows_persisted_state_v1';

export type PersistedSettings = {
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  notificationsEnabled: boolean;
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
  notificationPrompted: boolean;
  removeAds: boolean;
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
      notificationsEnabled: false,
    },
    notificationPrompted: false,
    removeAds: false,
    adCounters: {
      levelsSinceLastInterstitial: 0,
      lastInterstitialShownAt: null,
    },
    claimedChapterRewards: [],
  };
}

/**
 * Pure migration helper so existing players upgrading from v1.0.x keep their
 * saved `currentLevel` and future schema bumps can migrate cleanly.
 */
export function migratePersistedState(
  raw: unknown,
  legacyCurrentLevelRaw: string | null,
): PersistedAppState {
  const legacyParsed = Number(legacyCurrentLevelRaw);
  const legacyLevel =
    legacyCurrentLevelRaw && Number.isFinite(legacyParsed) && legacyParsed >= 1
      ? Math.floor(legacyParsed)
      : 1;

  if (!raw || typeof raw !== 'object') {
    return createDefaultState(legacyLevel);
  }

  const parsed = raw as Partial<PersistedAppState>;
  const base = createDefaultState(legacyLevel);
  const mergedLevel = Math.max(
    legacyLevel,
    Number(parsed.currentLevel) || 1,
    1,
  );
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
      ...base.settings,
      ...(parsed.settings ?? {}),
    },
    adCounters: {
      ...base.adCounters,
      ...(parsed.adCounters ?? {}),
    },
  };
}

export const storage = {
  async load(): Promise<PersistedAppState> {
    try {
      const [rawJson, legacyLevel] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEY),
        AsyncStorage.getItem(localstorageKeys.CURRENT_LEVEL),
      ]);
      const parsed = rawJson ? (JSON.parse(rawJson) as unknown) : null;
      return migratePersistedState(parsed, legacyLevel);
    } catch {
      return createDefaultState(1);
    }
  },

  async save(state: PersistedAppState): Promise<void> {
    try {
      await Promise.all([
        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)),
        AsyncStorage.setItem(
          localstorageKeys.CURRENT_LEVEL,
          String(state.currentLevel),
        ),
      ]);
    } catch {
      // Ignore transient storage write errors.
    }
  },
};
