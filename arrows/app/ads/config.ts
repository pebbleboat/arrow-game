import {TestIds} from 'react-native-google-mobile-ads';

const PROD_AD_UNIT_IDS = {
  banner: 'ca-app-pub-6660535855779654/7950706734',
  interstitial: 'ca-app-pub-6660535855779654/2698380059',
  rewarded: 'ca-app-pub-6660535855779654/4784266152',
};

export const AD_UNIT_IDS = __DEV__
  ? {
      banner: TestIds.BANNER,
      interstitial: TestIds.INTERSTITIAL,
      rewarded: TestIds.REWARDED,
    }
  : PROD_AD_UNIT_IDS;

export const INTERSTITIAL_EVERY_N_LEVELS = 3;
export const FREE_HINTS_PER_LEVEL = 1;
