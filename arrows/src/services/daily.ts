import {ECONOMY} from '../config/game';

export type StreakState = {
  streak: number;
  freezes: number;
  lastDailyCompletedDate: string | null;
  lastCheckedDate: string | null;
  freezeUsedOnDate: string | null;
};

export type WeekDayItem = {
  label: string;
  dateKey: string;
  dayNumber: number;
  status: 'done' | 'today' | 'future' | 'missed';
};

const pad2 = (n: number) => String(n).padStart(2, '0');

/** Format a local calendar date as YYYY-MM-DD using the device timezone. */
export function formatLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = pad2(date.getMonth() + 1);
  const d = pad2(date.getDate());
  return `${y}-${m}-${d}`;
}

/** Parse YYYY-MM-DD into a local Date at noon (avoids DST midnight shifts). */
export function parseLocalDateNoon(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

/** Whole calendar days between two local YYYY-MM-DD strings. */
export function diffLocalDays(fromKey: string, toKey: string): number {
  const [fy, fm, fd] = fromKey.split('-').map(Number);
  const [ty, tm, td] = toKey.split('-').map(Number);
  const fromUtc = Date.UTC(fy, (fm || 1) - 1, fd || 1);
  const toUtc = Date.UTC(ty, (tm || 1) - 1, td || 1);
  return Math.round((toUtc - fromUtc) / 86_400_000);
}

/** Shift a YYYY-MM-DD local date key by `deltaDays`. */
export function addLocalDays(dateKey: string, deltaDays: number): string {
  const d = parseLocalDateNoon(dateKey);
  d.setDate(d.getDate() + deltaDays);
  return formatLocalDateKey(d);
}

/** Milliseconds remaining until the next local midnight. */
export function msUntilNextLocalMidnight(now: Date = new Date()): number {
  const next = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    0,
  );
  return Math.max(0, next.getTime() - now.getTime());
}

/** Format milliseconds into HH:MM:SS for the daily puzzle countdown. */
export function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = pad2(Math.floor(totalSec / 3600));
  const mins = pad2(Math.floor((totalSec % 3600) / 60));
  const secs = pad2(totalSec % 60);
  return `${hrs}:${mins}:${secs}`;
}

/**
 * Resolve streak/freeze state when the app opens or rolls into a new local day.
 * Pure function — handles day rollover, 1 missed day with/without freeze,
 * multi-day gaps, and backward clock/timezone shifts without punishing the user.
 */
export function resolveStreakOnDate(
  state: StreakState,
  todayKey: string,
): StreakState {
  if (!state.lastDailyCompletedDate || state.streak <= 0) {
    return {
      ...state,
      streak: 0,
      lastCheckedDate: todayKey,
    };
  }

  // Never punish or double-consume if device clock or timezone moved backwards.
  const daysSinceCompleted = diffLocalDays(
    state.lastDailyCompletedDate,
    todayKey,
  );
  if (daysSinceCompleted <= 1) {
    return {
      ...state,
      lastCheckedDate: todayKey,
    };
  }

  if (state.lastCheckedDate && diffLocalDays(state.lastCheckedDate, todayKey) <= 0) {
    return state;
  }

  // Exactly 1 full calendar day was missed (completed 2 days ago).
  if (daysSinceCompleted === 2) {
    const yesterdayKey = addLocalDays(todayKey, -1);
    if (state.freezeUsedOnDate === yesterdayKey) {
      return {
        ...state,
        lastCheckedDate: todayKey,
      };
    }
    if (state.freezes > 0) {
      return {
        ...state,
        freezes: state.freezes - 1,
        freezeUsedOnDate: yesterdayKey,
        lastCheckedDate: todayKey,
      };
    }
    return {
      ...state,
      streak: 0,
      lastCheckedDate: todayKey,
    };
  }

  // 2+ days missed: streak breaks regardless of single freeze.
  return {
    ...state,
    streak: 0,
    lastCheckedDate: todayKey,
  };
}

/**
 * Apply daily puzzle completion for `todayKey`.
 * Prevents duplicate rewards on the same local date and awards Day 7 bonuses.
 */
export function applyDailyCompletion(
  state: StreakState,
  todayKey: string,
): {
  nextState: StreakState;
  alreadyCompletedToday: boolean;
  coinsEarned: number;
  hintsEarned: number;
  hitDay7Bonus: boolean;
} {
  const resolved = resolveStreakOnDate(state, todayKey);

  if (resolved.lastDailyCompletedDate === todayKey) {
    return {
      nextState: resolved,
      alreadyCompletedToday: true,
      coinsEarned: 0,
      hintsEarned: 0,
      hitDay7Bonus: false,
    };
  }

  const nextStreak = resolved.streak + 1;
  const hitDay7Bonus = nextStreak > 0 && nextStreak % 7 === 0;
  const coinsEarned =
    ECONOMY.dailyRewardCoins + (hitDay7Bonus ? ECONOMY.day7BonusCoins : 0);
  const hintsEarned = hitDay7Bonus ? ECONOMY.day7BonusHints : 0;

  return {
    nextState: {
      ...resolved,
      streak: nextStreak,
      lastDailyCompletedDate: todayKey,
      lastCheckedDate: todayKey,
    },
    alreadyCompletedToday: false,
    coinsEarned,
    hintsEarned,
    hitDay7Bonus,
  };
}

const WEEK_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Build the Mon–Sun row for the Daily Streak screen. */
export function getWeekStreakDays(
  state: StreakState,
  todayKey: string,
): WeekDayItem[] {
  const resolved = resolveStreakOnDate(state, todayKey);
  const todayDate = parseLocalDateNoon(todayKey);
  // JS getDay(): Sun=0, Mon=1..Sat=6 -> convert to Mon=0..Sun=6
  const mondayOffset = (todayDate.getDay() + 6) % 7;
  const mondayKey = addLocalDays(todayKey, -mondayOffset);

  const completedToday = resolved.lastDailyCompletedDate === todayKey;

  return WEEK_LABELS.map((label, idx) => {
    const key = addLocalDays(mondayKey, idx);
    const diffFromToday = diffLocalDays(todayKey, key);
    const dayNumber = idx + 1;

    if (diffFromToday > 0) {
      return {label, dateKey: key, dayNumber, status: 'future'};
    }

    if (diffFromToday === 0) {
      return {
        label,
        dateKey: key,
        dayNumber,
        status: completedToday ? 'done' : 'today',
      };
    }

    // Past day in this week: mark done if covered by active streak or freeze.
    if (resolved.lastDailyCompletedDate && resolved.streak > 0) {
      const daysBackFromLastDone = diffLocalDays(
        key,
        resolved.lastDailyCompletedDate,
      );
      const coveredSpan =
        resolved.streak + (resolved.freezeUsedOnDate ? 1 : 0) - 1;
      if (
        daysBackFromLastDone >= 0 &&
        daysBackFromLastDone <= coveredSpan &&
        key !== resolved.freezeUsedOnDate
      ) {
        return {label, dateKey: key, dayNumber, status: 'done'};
      }
    }

    return {label, dateKey: key, dayNumber, status: 'missed'};
  });
}
