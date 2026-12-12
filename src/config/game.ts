export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export const CHAPTER_SIZE = 24;

export const CHAPTER_NAMES = [
  'Warm-up',
  'Crossroads',
  'Labyrinth',
  'Prism',
  'Zenith',
  'Infinity',
] as const;

export function getChapterMeta(chapterIndex: number) {
  const name =
    CHAPTER_NAMES[chapterIndex] ?? `Sector ${chapterIndex + 1}`;
  const startLevel = chapterIndex * CHAPTER_SIZE + 1;
  const endLevel = (chapterIndex + 1) * CHAPTER_SIZE;
  return {
    index: chapterIndex,
    name,
    title: `Chapter ${chapterIndex + 1}`,
    startLevel,
    endLevel,
  };
}

export function getDifficulty(totalArrows: number): Difficulty {
  if (totalArrows <= 3) {
    return 'Easy';
  }
  if (totalArrows <= 8) {
    return 'Medium';
  }
  return 'Hard';
}

export const STAR_THRESHOLDS: Record<
  Difficulty,
  {
    threeStarMs: number;
    twoStarMs: number;
  }
> = {
  Easy: {
    threeStarMs: 12_000,
    twoStarMs: 25_000,
  },
  Medium: {
    threeStarMs: 30_000,
    twoStarMs: 60_000,
  },
  Hard: {
    threeStarMs: 65_000,
    twoStarMs: 120_000,
  },
};

/** Pure star rating calculation (1 to 3 stars) based on time, mistakes, and hints. */
export function calculateStars(params: {
  difficulty: Difficulty;
  elapsedMs: number;
  mistakes: number;
  hintsUsed: number;
}): 1 | 2 | 3 {
  const {difficulty, elapsedMs, mistakes, hintsUsed} = params;
  const thresholds = STAR_THRESHOLDS[difficulty];

  if (
    mistakes === 0 &&
    hintsUsed === 0 &&
    elapsedMs <= thresholds.threeStarMs
  ) {
    return 3;
  }

  if (mistakes <= 1 && hintsUsed <= 1 && elapsedMs <= thresholds.twoStarMs) {
    return 2;
  }

  return 1;
}

export const ECONOMY = {
  initialCoins: 100,
  initialHints: 2,
  initialFreezes: 1,
  levelCoinsByStars: {
    1: 15,
    2: 25,
    3: 35,
  } as Record<1 | 2 | 3, number>,
  hintCostCoins: 25,
  reviveCostCoins: 50,
  dailyRewardCoins: 40,
  day7BonusCoins: 100,
  day7BonusHints: 3,
  chapterUnlockRewardCoins: 100,
} as const;

export const LIVES_CONFIG = {
  maxLives: 5,
  regenIntervalMs: 5 * 60 * 1000,
  adRewardLives: 2,
  refillCostCoins: ECONOMY.reviveCostCoins,
} as const;

export const AD_FREQUENCY = {
  minLevelForInterstitial: 6,
  completedLevelsInterval: 3,
  cooldownMs: 90_000,
} as const;

export const NOTIFICATION_CONFIG = {
  promptAfterCompletedLevels: 3,
  reminderLeadHoursBeforeMidnight: 3,
} as const;
