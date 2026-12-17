import {
  shouldShowInterstitial,
  type InterstitialCheckInput,
} from '@shared-services/adFrequency';
import {getYtGame} from './ytPlayables';

type ReadyListener = (ready: boolean) => void;

class PlayablesAdService {
  private rewardListeners = new Set<ReadyListener>();

  isRewardedReady(): boolean {
    const sdk = getYtGame();
    return Boolean(sdk?.ads?.requestRewardedAd);
  }

  subscribeRewardedReady(listener: ReadyListener): () => void {
    this.rewardListeners.add(listener);
    listener(this.isRewardedReady());
    return () => {
      this.rewardListeners.delete(listener);
    };
  }

  async showInterstitialIfAllowed(
    input: InterstitialCheckInput,
  ): Promise<boolean> {
    if (!shouldShowInterstitial(input)) {
      return false;
    }
    const request = getYtGame()?.ads?.requestInterstitialAd;
    if (!request) {
      return false;
    }
    try {
      await request();
      return true;
    } catch {
      return false;
    }
  }

  async showRewarded(
    rewardId: string,
    onReward?: () => void,
  ): Promise<boolean> {
    const request = getYtGame()?.ads?.requestRewardedAd;
    if (!request) {
      return false;
    }
    try {
      await request(rewardId);
      onReward?.();
      return true;
    } catch {
      return false;
    }
  }
}

export const adService = new PlayablesAdService();
