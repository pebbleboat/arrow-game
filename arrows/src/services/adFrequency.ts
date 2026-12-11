import {AD_FREQUENCY} from '../config/game';

export type InterstitialCheckInput = {
  completedLevel: number;
  isDaily: boolean;
  removeAds: boolean;
  levelsSinceLastInterstitial: number;
  lastInterstitialShownAt: number | null;
  now: number;
};

/**
 * Pure check for whether an interstitial may show after completing a level:
 * - disabled if removeAds is purchased or on a daily puzzle
 * - never before level 6
 * - every 3rd completed level since the previous interstitial
 * - at least 90 seconds between interstitials
 */
export function shouldShowInterstitial(input: InterstitialCheckInput): boolean {
  const {
    completedLevel,
    isDaily,
    removeAds,
    levelsSinceLastInterstitial,
    lastInterstitialShownAt,
    now,
  } = input;

  if (removeAds || isDaily) {
    return false;
  }

  if (completedLevel < AD_FREQUENCY.minLevelForInterstitial) {
    return false;
  }

  if (levelsSinceLastInterstitial + 1 < AD_FREQUENCY.completedLevelsInterval) {
    return false;
  }

  if (
    lastInterstitialShownAt !== null &&
    now - lastInterstitialShownAt < AD_FREQUENCY.cooldownMs
  ) {
    return false;
  }

  return true;
}
