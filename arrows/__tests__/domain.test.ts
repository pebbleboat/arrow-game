jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}));

import {generateDailyLevel} from '../app/game/engine/generator';
import {calculateStars, ECONOMY} from '../src/config/game';
import {shouldShowInterstitial} from '../src/services/adFrequency';
import {
  applyDailyCompletion,
  diffLocalDays,
  formatLocalDateKey,
  getWeekStreakDays,
  resolveStreakOnDate,
  type StreakState,
} from '../src/services/daily';
import {migratePersistedState} from '../src/services/storage';

describe('star calculation', () => {
  test('awards 3 stars on fast clean clear, 2 on minor slip, 1 otherwise', () => {
    expect(
      calculateStars({
        difficulty: 'Easy',
        elapsedMs: 9000,
        mistakes: 0,
        hintsUsed: 0,
      }),
    ).toBe(3);

    expect(
      calculateStars({
        difficulty: 'Medium',
        elapsedMs: 28000,
        mistakes: 0,
        hintsUsed: 0,
      }),
    ).toBe(3);

    expect(
      calculateStars({
        difficulty: 'Hard',
        elapsedMs: 90000,
        mistakes: 1,
        hintsUsed: 1,
      }),
    ).toBe(2);

    expect(
      calculateStars({
        difficulty: 'Easy',
        elapsedMs: 18000,
        mistakes: 1,
        hintsUsed: 0,
      }),
    ).toBe(2);

    expect(
      calculateStars({
        difficulty: 'Easy',
        elapsedMs: 40000,
        mistakes: 2,
        hintsUsed: 1,
      }),
    ).toBe(1);
  });
});

describe('daily puzzle and streak logic', () => {
  test('daily puzzle is deterministic by YYYY-MM-DD', () => {
    const a = generateDailyLevel('2026-12-11');
    const b = generateDailyLevel('2026-12-11');
    const c = generateDailyLevel('2026-12-12');
    expect(a).toEqual(b);
    expect(a.arrows.length).toBeGreaterThan(0);
    expect(a.arrows).not.toEqual(c.arrows);
  });

  test('formatLocalDateKey and diffLocalDays handle local rollovers', () => {
    const key = formatLocalDateKey(new Date(2026, 11, 11, 23, 59, 0));
    expect(key).toBe('2026-12-11');
    expect(diffLocalDays('2026-12-10', '2026-12-11')).toBe(1);
    expect(diffLocalDays('2026-12-10', '2026-12-12')).toBe(2);
  });

  test('consecutive daily completions increment streak and award Day 7 bonus', () => {
    let streak: StreakState = {
      streak: 0,
      freezes: 1,
      lastDailyCompletedDate: null,
      lastCheckedDate: null,
      freezeUsedOnDate: null,
    };

    for (let day = 1; day <= 6; day++) {
      const res = applyDailyCompletion(streak, `2026-12-0${day}`);
      streak = res.nextState;
      expect(res.coinsEarned).toBe(ECONOMY.dailyRewardCoins);
      expect(res.hintsEarned).toBe(0);
    }

    // Duplicate completion same day yields no extra reward.
    const dup = applyDailyCompletion(streak, '2026-12-06');
    expect(dup.alreadyCompletedToday).toBe(true);
    expect(dup.coinsEarned).toBe(0);

    // Day 7 triggers Day 7 reward!
    const day7 = applyDailyCompletion(streak, '2026-12-07');
    expect(day7.nextState.streak).toBe(7);
    expect(day7.hitDay7Bonus).toBe(true);
    expect(day7.coinsEarned).toBe(
      ECONOMY.dailyRewardCoins + ECONOMY.day7BonusCoins,
    );
    expect(day7.hintsEarned).toBe(ECONOMY.day7BonusHints);
  });

  test('missed 1 day consumes freeze if owned, breaks streak without freeze', () => {
    const withFreeze: StreakState = {
      streak: 4,
      freezes: 1,
      lastDailyCompletedDate: '2026-12-08',
      lastCheckedDate: '2026-12-08',
      freezeUsedOnDate: null,
    };
    const protectedState = resolveStreakOnDate(withFreeze, '2026-12-10');
    expect(protectedState.streak).toBe(4);
    expect(protectedState.freezes).toBe(0);
    expect(protectedState.freezeUsedOnDate).toBe('2026-12-09');

    // Re-checking same day doesn't consume anything else.
    const recheck = resolveStreakOnDate(protectedState, '2026-12-10');
    expect(recheck.streak).toBe(4);

    // Missing another day without freeze breaks streak.
    const broken = resolveStreakOnDate(protectedState, '2026-12-12');
    expect(broken.streak).toBe(0);
  });

  test('backward clock or timezone change never breaks streak', () => {
    const state: StreakState = {
      streak: 5,
      freezes: 1,
      lastDailyCompletedDate: '2026-12-11',
      lastCheckedDate: '2026-12-11',
      freezeUsedOnDate: null,
    };
    const shiftedBack = resolveStreakOnDate(state, '2026-12-10');
    expect(shiftedBack.streak).toBe(5);
    expect(shiftedBack.freezes).toBe(1);
  });

  test('getWeekStreakDays builds Mon-Sun statuses accurately', () => {
    const state: StreakState = {
      streak: 3,
      freezes: 1,
      lastDailyCompletedDate: '2026-12-11', // Friday
      lastCheckedDate: '2026-12-11',
      freezeUsedOnDate: null,
    };
    const week = getWeekStreakDays(state, '2026-12-12'); // Saturday
    expect(week).toHaveLength(7);
    expect(week[0].label).toBe('Mon');
    expect(week[4].status).toBe('done'); // Fri
    expect(week[5].status).toBe('today'); // Sat
    expect(week[6].status).toBe('future'); // Sun
  });
});

describe('interstitial ad frequency', () => {
  test('enforces level >= 6, interval >= 3, cooldown >= 90s, and removeAds', () => {
    const base = {
      completedLevel: 6,
      isDaily: false,
      removeAds: false,
      levelsSinceLastInterstitial: 2,
      lastInterstitialShownAt: 100_000,
      now: 200_000,
    };

    expect(shouldShowInterstitial(base)).toBe(true);
    expect(shouldShowInterstitial({...base, completedLevel: 5})).toBe(false);
    expect(
      shouldShowInterstitial({...base, levelsSinceLastInterstitial: 1}),
    ).toBe(false);
    expect(shouldShowInterstitial({...base, now: 189_999})).toBe(false);
    expect(shouldShowInterstitial({...base, removeAds: true})).toBe(false);
    expect(shouldShowInterstitial({...base, isDaily: true})).toBe(false);
  });
});

describe('storage migration', () => {
  test('preserves legacy currentLevel for existing Play Store players', () => {
    const migrated = migratePersistedState(null, '12');
    expect(migrated.version).toBe(1);
    expect(migrated.currentLevel).toBe(12);
    expect(migrated.highestUnlockedLevel).toBe(12);
    expect(migrated.coins).toBe(ECONOMY.initialCoins);
  });
});
