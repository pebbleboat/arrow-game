import {
  AdEventType,
  InterstitialAd,
  RewardedAd,
  RewardedAdEventType,
} from 'react-native-google-mobile-ads';
import {AD_UNIT_IDS} from '../../app/ads/config';
import {
  shouldShowInterstitial,
  type InterstitialCheckInput,
} from './adFrequency';

type ReadyListener = (ready: boolean) => void;

class AdService {
  private adsEnabled = false;
  private interstitial: InterstitialAd | null = null;
  private interstitialLoaded = false;
  private interstitialLoading = false;
  private interstitialUnsub: (() => void) | null = null;

  private rewarded: RewardedAd | null = null;
  private rewardedLoaded = false;
  private rewardedLoading = false;
  private rewardedUnsub: (() => void) | null = null;
  private rewardListeners = new Set<ReadyListener>();

  setAdsReady(ready: boolean) {
    this.adsEnabled = ready;
    if (ready) {
      this.preloadInterstitial();
      this.preloadRewarded();
    }
  }

  subscribeRewardedReady(listener: ReadyListener): () => void {
    this.rewardListeners.add(listener);
    listener(this.rewardedLoaded);
    return () => {
      this.rewardListeners.delete(listener);
    };
  }

  private notifyRewardedReady() {
    this.rewardListeners.forEach(fn => fn(this.rewardedLoaded));
  }

  isRewardedReady(): boolean {
    return this.adsEnabled && this.rewardedLoaded;
  }

  preloadInterstitial() {
    if (!this.adsEnabled || this.interstitialLoaded || this.interstitialLoading) {
      return;
    }
    this.interstitialUnsub?.();
    const ad = InterstitialAd.createForAdRequest(AD_UNIT_IDS.interstitial);
    this.interstitial = ad;
    this.interstitialLoading = true;
    this.interstitialLoaded = false;

    const unsubLoaded = ad.addAdEventListener(AdEventType.LOADED, () => {
      this.interstitialLoading = false;
      this.interstitialLoaded = true;
    });
    const unsubError = ad.addAdEventListener(AdEventType.ERROR, () => {
      this.interstitialLoading = false;
      this.interstitialLoaded = false;
    });
    const unsubClosed = ad.addAdEventListener(AdEventType.CLOSED, () => {
      this.interstitialLoaded = false;
      this.preloadInterstitial();
    });

    this.interstitialUnsub = () => {
      unsubLoaded();
      unsubError();
      unsubClosed();
    };
    ad.load();
  }

  /**
   * Show an interstitial only when frequency rules allow and an ad is loaded.
   * Resolves with `true` if shown, `false` otherwise; never throws or blocks.
   */
  showInterstitialIfAllowed(input: InterstitialCheckInput): Promise<boolean> {
    if (!this.adsEnabled || !shouldShowInterstitial(input)) {
      return Promise.resolve(false);
    }
    if (!this.interstitial || !this.interstitialLoaded) {
      this.preloadInterstitial();
      return Promise.resolve(false);
    }

    const ad = this.interstitial;
    return new Promise(resolve => {
      let settled = false;
      const finish = (shown: boolean) => {
        if (!settled) {
          settled = true;
          unsubClosed();
          unsubError();
          resolve(shown);
        }
      };

      const unsubClosed = ad.addAdEventListener(AdEventType.CLOSED, () =>
        finish(true),
      );
      const unsubError = ad.addAdEventListener(AdEventType.ERROR, () =>
        finish(false),
      );

      this.interstitialLoaded = false;
      ad.show().catch(() => finish(false));
    });
  }

  preloadRewarded() {
    if (!this.adsEnabled || this.rewardedLoaded || this.rewardedLoading) {
      return;
    }
    this.rewardedUnsub?.();
    const ad = RewardedAd.createForAdRequest(AD_UNIT_IDS.rewarded);
    this.rewarded = ad;
    this.rewardedLoading = true;
    this.rewardedLoaded = false;
    this.notifyRewardedReady();

    const unsubLoaded = ad.addAdEventListener(
      RewardedAdEventType.LOADED,
      () => {
        this.rewardedLoading = false;
        this.rewardedLoaded = true;
        this.notifyRewardedReady();
      },
    );
    const unsubError = ad.addAdEventListener(AdEventType.ERROR, () => {
      this.rewardedLoading = false;
      this.rewardedLoaded = false;
      this.notifyRewardedReady();
    });
    const unsubClosed = ad.addAdEventListener(AdEventType.CLOSED, () => {
      this.rewardedLoaded = false;
      this.notifyRewardedReady();
      this.preloadRewarded();
    });

    this.rewardedUnsub = () => {
      unsubLoaded();
      unsubError();
      unsubClosed();
    };
    ad.load();
  }

  /**
   * Show a rewarded ad and invoke `onReward` only if the user earned the reward.
   * Resolves with whether the reward was granted.
   */
  showRewarded(onReward?: () => void): Promise<boolean> {
    if (!this.adsEnabled || !this.rewarded || !this.rewardedLoaded) {
      this.preloadRewarded();
      return Promise.resolve(false);
    }

    const ad = this.rewarded;
    return new Promise(resolve => {
      let earned = false;
      let settled = false;
      const finish = () => {
        if (!settled) {
          settled = true;
          unsubEarned();
          unsubClosed();
          unsubError();
          if (earned) {
            onReward?.();
          }
          resolve(earned);
        }
      };

      const unsubEarned = ad.addAdEventListener(
        RewardedAdEventType.EARNED_REWARD,
        () => {
          earned = true;
        },
      );
      const unsubClosed = ad.addAdEventListener(AdEventType.CLOSED, finish);
      const unsubError = ad.addAdEventListener(AdEventType.ERROR, finish);

      this.rewardedLoaded = false;
      this.notifyRewardedReady();
      ad.show().catch(finish);
    });
  }
}

export const adService = new AdService();
