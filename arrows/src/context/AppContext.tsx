import React, {
  createContext,
  PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
} from 'react';
import {AppState} from 'react-native';
import {CHAPTER_SIZE, ECONOMY, LIVES_CONFIG} from '../config/game';
import {
  applyDailyCompletion,
  formatLocalDateKey,
  resolveStreakOnDate,
} from '../services/daily';
import {
  addGlobalLivesAt,
  consumeGlobalLifeAt,
  msUntilNextLife,
  refillGlobalLives,
  resolveLivesAt,
} from '../services/lives';
import {iapService} from '../services/iapService';
import {
  createDefaultState,
  storage,
  type PersistedAppState,
} from '../services/storage';

type Action =
  | {type: 'HYDRATE'; payload: PersistedAppState}
  | {type: 'ROLLOVER_DATE'; todayKey: string}
  | {type: 'REFRESH_LIVES'; now: number}
  | {type: 'CONSUME_GLOBAL_LIFE'; now: number}
  | {type: 'GRANT_LIVES'; amount: number; now: number}
  | {type: 'SPEND_COINS_REFILL_LIVES'}
  | {type: 'MARK_DAILY_FAILED'; dateKey: string}
  | {type: 'UNLOCK_DAILY_ATTEMPT'}
  | {
      type: 'COMPLETE_LEVEL';
      level: number;
      stars: 1 | 2 | 3;
      elapsedMs: number;
      moves: number;
    }
  | {
      type: 'COMPLETE_DAILY';
      todayKey: string;
      elapsedMs: number;
      moves: number;
    }
  | {type: 'DOUBLE_DAILY_REWARD'; bonusCoins: number}
  | {type: 'USE_HINT'}
  | {type: 'SPEND_COINS_HINT'}
  | {type: 'GRANT_HINTS'; amount: number}
  | {type: 'RECORD_INTERSTITIAL'; now: number}
  | {type: 'SET_SOUND'; enabled: boolean}
  | {type: 'SET_HAPTICS'; enabled: boolean}
  | {type: 'SET_NOTIFICATIONS'; enabled: boolean}
  | {type: 'MARK_NOTIFICATION_PROMPTED'}
  | {type: 'SET_REMOVE_ADS'; enabled: boolean};

function reducer(state: PersistedAppState, action: Action): PersistedAppState {
  switch (action.type) {
    case 'HYDRATE':
      return action.payload;

    case 'ROLLOVER_DATE': {
      const nextStreak = resolveStreakOnDate(state.streak, action.todayKey);
      const nextLives = resolveLivesAt(
        {lives: state.lives, livesUpdatedAt: state.livesUpdatedAt},
        Date.now(),
      );
      if (
        nextStreak === state.streak &&
        nextLives.lives === state.lives &&
        nextLives.livesUpdatedAt === state.livesUpdatedAt
      ) {
        return state;
      }
      return {
        ...state,
        streak: nextStreak,
        ...nextLives,
      };
    }

    case 'REFRESH_LIVES': {
      const nextLives = resolveLivesAt(
        {lives: state.lives, livesUpdatedAt: state.livesUpdatedAt},
        action.now,
      );
      if (
        nextLives.lives === state.lives &&
        nextLives.livesUpdatedAt === state.livesUpdatedAt
      ) {
        return state;
      }
      return {...state, ...nextLives};
    }

    case 'CONSUME_GLOBAL_LIFE': {
      const nextLives = consumeGlobalLifeAt(
        {lives: state.lives, livesUpdatedAt: state.livesUpdatedAt},
        action.now,
      );
      return {...state, ...nextLives};
    }

    case 'GRANT_LIVES': {
      const nextLives = addGlobalLivesAt(
        {lives: state.lives, livesUpdatedAt: state.livesUpdatedAt},
        action.amount,
        action.now,
      );
      return {...state, ...nextLives};
    }

    case 'SPEND_COINS_REFILL_LIVES': {
      if (state.coins < LIVES_CONFIG.refillCostCoins) {
        return state;
      }
      return {
        ...state,
        coins: state.coins - LIVES_CONFIG.refillCostCoins,
        ...refillGlobalLives(),
      };
    }

    case 'MARK_DAILY_FAILED':
      return {
        ...state,
        dailyFailedDate: action.dateKey,
      };

    case 'UNLOCK_DAILY_ATTEMPT':
      return {
        ...state,
        dailyFailedDate: null,
      };

    case 'COMPLETE_LEVEL': {
      const prevStars = state.starsByLevel[action.level] ?? 0;
      const bestStars = Math.max(prevStars, action.stars) as 1 | 2 | 3;
      const prevBestTime = state.bestTimeByLevel[action.level];
      const bestTime =
        prevBestTime === undefined
          ? action.elapsedMs
          : Math.min(prevBestTime, action.elapsedMs);

      const nextLevel = action.level + 1;
      const highestUnlockedLevel = Math.max(
        state.highestUnlockedLevel,
        nextLevel,
      );
      const currentLevel = Math.max(state.currentLevel, nextLevel);

      let coinsEarned = ECONOMY.levelCoinsByStars[action.stars];
      const completedChapterIdx = Math.floor((action.level - 1) / CHAPTER_SIZE);
      let claimedChapterRewards = state.claimedChapterRewards;
      if (
        action.level % CHAPTER_SIZE === 0 &&
        !claimedChapterRewards.includes(completedChapterIdx)
      ) {
        coinsEarned += ECONOMY.chapterUnlockRewardCoins;
        claimedChapterRewards = [...claimedChapterRewards, completedChapterIdx];
      }

      return {
        ...state,
        currentLevel,
        highestUnlockedLevel,
        starsByLevel: {
          ...state.starsByLevel,
          [action.level]: bestStars,
        },
        bestTimeByLevel: {
          ...state.bestTimeByLevel,
          [action.level]: bestTime,
        },
        completedLevelsCount: state.completedLevelsCount + 1,
        totalMoves: state.totalMoves + action.moves,
        coins: state.coins + coinsEarned,
        claimedChapterRewards,
        adCounters: {
          ...state.adCounters,
          levelsSinceLastInterstitial:
            state.adCounters.levelsSinceLastInterstitial + 1,
        },
      };
    }

    case 'COMPLETE_DAILY': {
      const {nextState, alreadyCompletedToday, coinsEarned, hintsEarned} =
        applyDailyCompletion(state.streak, action.todayKey);

      const dailyCompletedDates = state.dailyCompletedDates.includes(
        action.todayKey,
      )
        ? state.dailyCompletedDates
        : [...state.dailyCompletedDates, action.todayKey];

      if (alreadyCompletedToday) {
        return {
          ...state,
          streak: nextState,
          totalMoves: state.totalMoves + action.moves,
          dailyCompletedDates,
          dailyFailedDate: null,
        };
      }

      return {
        ...state,
        streak: nextState,
        coins: state.coins + coinsEarned,
        hints: state.hints + hintsEarned,
        totalMoves: state.totalMoves + action.moves,
        dailyCompletedDates,
        dailyFailedDate: null,
      };
    }

    case 'DOUBLE_DAILY_REWARD':
      return {
        ...state,
        coins: state.coins + action.bonusCoins,
      };

    case 'USE_HINT':
      return {
        ...state,
        hints: Math.max(0, state.hints - 1),
      };

    case 'SPEND_COINS_HINT':
      if (state.coins < ECONOMY.hintCostCoins) {
        return state;
      }
      return {
        ...state,
        coins: state.coins - ECONOMY.hintCostCoins,
      };

    case 'GRANT_HINTS':
      return {
        ...state,
        hints: state.hints + action.amount,
      };

    case 'RECORD_INTERSTITIAL':
      return {
        ...state,
        adCounters: {
          levelsSinceLastInterstitial: 0,
          lastInterstitialShownAt: action.now,
        },
      };

    case 'SET_SOUND':
      return {
        ...state,
        settings: {...state.settings, soundEnabled: action.enabled},
      };

    case 'SET_HAPTICS':
      return {
        ...state,
        settings: {...state.settings, hapticsEnabled: action.enabled},
      };

    case 'SET_NOTIFICATIONS':
      return {
        ...state,
        settings: {...state.settings, notificationsEnabled: action.enabled},
      };

    case 'MARK_NOTIFICATION_PROMPTED':
      return {
        ...state,
        notificationPrompted: true,
      };

    case 'SET_REMOVE_ADS':
      return {
        ...state,
        removeAds: action.enabled,
      };

    default:
      return state;
  }
}

type AppActions = {
  completeLevel: (
    level: number,
    stars: 1 | 2 | 3,
    elapsedMs: number,
    moves: number,
  ) => void;
  completeDaily: (todayKey: string, elapsedMs: number, moves: number) => void;
  doubleDailyReward: (bonusCoins: number) => void;
  consumeHintInventory: () => boolean;
  spendCoinsForHint: () => boolean;
  spendCoinsForRevive: () => boolean;
  consumeGlobalLife: () => void;
  grantLives: (amount: number) => void;
  spendCoinsForLivesRefill: () => boolean;
  markDailyFailed: (dateKey: string) => void;
  unlockDailyAttempt: () => void;
  refreshLives: () => void;
  grantHints: (amount: number) => void;
  recordInterstitialShown: (now?: number) => void;
  setSoundEnabled: (enabled: boolean) => void;
  setHapticsEnabled: (enabled: boolean) => void;
  setNotificationsEnabled: (enabled: boolean) => void;
  markNotificationPrompted: () => void;
  setRemoveAds: (enabled: boolean) => void;
};

type AppStateContextValue = {
  hydrated: boolean;
  state: PersistedAppState;
};

const AppStateContext = createContext<AppStateContextValue>({
  hydrated: false,
  state: createDefaultState(1),
});

const AppActionsContext = createContext<AppActions | null>(null);

export const useAppState = () => useContext(AppStateContext);

export const useAppActions = () => {
  const ctx = useContext(AppActionsContext);
  if (!ctx) {
    throw new Error('useAppActions must be used within AppProvider');
  }
  return ctx;
};

export const AppProvider = ({children}: PropsWithChildren) => {
  const [state, dispatch] = useReducer(reducer, undefined, () =>
    createDefaultState(1),
  );
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    storage.load().then(loaded => {
      if (!active) {
        return;
      }
      const todayKey = formatLocalDateKey();
      const nextLives = resolveLivesAt(
        {lives: loaded.lives, livesUpdatedAt: loaded.livesUpdatedAt},
        Date.now(),
      );
      const rolled = {
        ...loaded,
        streak: resolveStreakOnDate(loaded.streak, todayKey),
        ...nextLives,
      };
      dispatch({type: 'HYDRATE', payload: rolled});
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) {
      return;
    }
    storage.save(state);
  }, [hydrated, state]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', nextState => {
      if (nextState === 'active') {
        dispatch({type: 'ROLLOVER_DATE', todayKey: formatLocalDateKey()});
      }
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!hydrated) {
      return;
    }
    let mounted = true;
    iapService
      .initialize(owned => {
        if (mounted) {
          dispatch({type: 'SET_REMOVE_ADS', enabled: owned});
        }
      })
      .then(() => iapService.syncEntitlements())
      .then(res => {
        if (mounted && res.verifiedWithStore) {
          dispatch({type: 'SET_REMOVE_ADS', enabled: res.removeAds});
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
      iapService.dispose();
    };
  }, [hydrated]);

  useEffect(() => {
    if (!hydrated || state.lives >= LIVES_CONFIG.maxLives) {
      return;
    }
    const waitMs = msUntilNextLife(
      {lives: state.lives, livesUpdatedAt: state.livesUpdatedAt},
      Date.now(),
    );
    const timer = setTimeout(() => {
      dispatch({type: 'REFRESH_LIVES', now: Date.now()});
    }, Math.max(250, waitMs + 50));
    return () => clearTimeout(timer);
  }, [hydrated, state.lives, state.livesUpdatedAt]);

  const stateRef = React.useRef(state);
  stateRef.current = state;

  const completeLevel = useCallback(
    (level: number, stars: 1 | 2 | 3, elapsedMs: number, moves: number) => {
      dispatch({type: 'COMPLETE_LEVEL', level, stars, elapsedMs, moves});
    },
    [],
  );

  const completeDaily = useCallback(
    (todayKey: string, elapsedMs: number, moves: number) => {
      dispatch({type: 'COMPLETE_DAILY', todayKey, elapsedMs, moves});
    },
    [],
  );

  const doubleDailyReward = useCallback((bonusCoins: number) => {
    dispatch({type: 'DOUBLE_DAILY_REWARD', bonusCoins});
  }, []);

  const consumeHintInventory = useCallback(() => {
    if (stateRef.current.hints <= 0) {
      return false;
    }
    dispatch({type: 'USE_HINT'});
    return true;
  }, []);

  const spendCoinsForHint = useCallback(() => {
    if (stateRef.current.coins < ECONOMY.hintCostCoins) {
      return false;
    }
    dispatch({type: 'SPEND_COINS_HINT'});
    return true;
  }, []);

  const spendCoinsForRevive = useCallback(() => {
    if (stateRef.current.coins < LIVES_CONFIG.refillCostCoins) {
      return false;
    }
    dispatch({type: 'SPEND_COINS_REFILL_LIVES'});
    return true;
  }, []);

  const consumeGlobalLife = useCallback(() => {
    dispatch({type: 'CONSUME_GLOBAL_LIFE', now: Date.now()});
  }, []);

  const grantLives = useCallback((amount: number) => {
    dispatch({type: 'GRANT_LIVES', amount, now: Date.now()});
  }, []);

  const spendCoinsForLivesRefill = useCallback(() => {
    if (stateRef.current.coins < LIVES_CONFIG.refillCostCoins) {
      return false;
    }
    dispatch({type: 'SPEND_COINS_REFILL_LIVES'});
    return true;
  }, []);

  const markDailyFailed = useCallback((dateKey: string) => {
    dispatch({type: 'MARK_DAILY_FAILED', dateKey});
  }, []);

  const unlockDailyAttempt = useCallback(() => {
    dispatch({type: 'UNLOCK_DAILY_ATTEMPT'});
  }, []);

  const refreshLives = useCallback(() => {
    dispatch({type: 'REFRESH_LIVES', now: Date.now()});
  }, []);

  const grantHints = useCallback((amount: number) => {
    dispatch({type: 'GRANT_HINTS', amount});
  }, []);

  const recordInterstitialShown = useCallback((now: number = Date.now()) => {
    dispatch({type: 'RECORD_INTERSTITIAL', now});
  }, []);

  const setSoundEnabled = useCallback((enabled: boolean) => {
    dispatch({type: 'SET_SOUND', enabled});
  }, []);

  const setHapticsEnabled = useCallback((enabled: boolean) => {
    dispatch({type: 'SET_HAPTICS', enabled});
  }, []);

  const setNotificationsEnabled = useCallback((enabled: boolean) => {
    dispatch({type: 'SET_NOTIFICATIONS', enabled});
  }, []);

  const markNotificationPrompted = useCallback(() => {
    dispatch({type: 'MARK_NOTIFICATION_PROMPTED'});
  }, []);

  const setRemoveAds = useCallback((enabled: boolean) => {
    dispatch({type: 'SET_REMOVE_ADS', enabled});
  }, []);

  const actions = useMemo<AppActions>(
    () => ({
      completeLevel,
      completeDaily,
      doubleDailyReward,
      consumeHintInventory,
      spendCoinsForHint,
      spendCoinsForRevive,
      consumeGlobalLife,
      grantLives,
      spendCoinsForLivesRefill,
      markDailyFailed,
      unlockDailyAttempt,
      refreshLives,
      grantHints,
      recordInterstitialShown,
      setSoundEnabled,
      setHapticsEnabled,
      setNotificationsEnabled,
      markNotificationPrompted,
      setRemoveAds,
    }),
    [
      completeDaily,
      completeLevel,
      consumeGlobalLife,
      consumeHintInventory,
      doubleDailyReward,
      grantHints,
      grantLives,
      markDailyFailed,
      markNotificationPrompted,
      recordInterstitialShown,
      refreshLives,
      setHapticsEnabled,
      setNotificationsEnabled,
      setRemoveAds,
      setSoundEnabled,
      spendCoinsForHint,
      spendCoinsForLivesRefill,
      spendCoinsForRevive,
      unlockDailyAttempt,
    ],
  );

  const stateValue = useMemo(
    () => ({hydrated, state}),
    [hydrated, state],
  );

  return (
    <AppStateContext.Provider value={stateValue}>
      <AppActionsContext.Provider value={actions}>
        {children}
      </AppActionsContext.Provider>
    </AppStateContext.Provider>
  );
};
