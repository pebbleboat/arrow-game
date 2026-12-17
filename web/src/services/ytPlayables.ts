export interface YTGameSDK {
  IN_PLAYABLES_ENV?: boolean;
  SDK_VERSION?: string;
  game: {
    firstFrameReady: () => void;
    gameReady: () => void;
    saveData: (data: string) => Promise<void>;
    loadData: () => Promise<string>;
  };
  engagement: {
    sendScore: (score: {value: number}) => Promise<void>;
  };
  system: {
    isAudioEnabled: () => boolean;
    onAudioEnabledChange: (cb: (isAudioEnabled: boolean) => void) => () => void;
    onPause: (cb: () => void) => () => void;
    onResume: (cb: () => void) => () => void;
  };
  ads?: {
    requestInterstitialAd?: () => Promise<unknown>;
    requestRewardedAd?: (rewardId?: string) => Promise<unknown>;
  };
}

declare global {
  interface Window {
    ytgame?: YTGameSDK;
  }
}

let firstFrameSent = false;
let gameReadySent = false;
let cloudDataLoaded = false;

export function getYtGame(): YTGameSDK | undefined {
  return typeof window !== 'undefined' ? window.ytgame : undefined;
}

export function isPlayablesEnv(): boolean {
  const sdk = getYtGame();
  return Boolean(sdk && sdk.IN_PLAYABLES_ENV);
}

export function notifyFirstFrameReady(): void {
  if (firstFrameSent) {
    return;
  }
  firstFrameSent = true;
  try {
    getYtGame()?.game?.firstFrameReady();
  } catch {
    // Ignore when running outside YouTube Playables container.
  }
}

export function notifyGameReady(): void {
  if (gameReadySent) {
    return;
  }
  gameReadySent = true;
  try {
    getYtGame()?.game?.gameReady();
  } catch {
    // Ignore when running outside YouTube Playables container.
  }
}

export async function loadPlayablesData(): Promise<string | null> {
  const sdk = getYtGame();
  if (!sdk?.game?.loadData) {
    cloudDataLoaded = true;
    return null;
  }
  try {
    const raw = await sdk.game.loadData();
    cloudDataLoaded = true;
    return raw || null;
  } catch {
    cloudDataLoaded = true;
    return null;
  }
}

export async function savePlayablesData(serialized: string): Promise<void> {
  const sdk = getYtGame();
  if (!sdk?.game?.saveData || !cloudDataLoaded) {
    return;
  }
  try {
    await sdk.game.saveData(serialized);
  } catch {
    // Ignore transient cloud save errors.
  }
}

export async function submitPlayablesScore(value: number): Promise<void> {
  const sdk = getYtGame();
  if (!sdk?.engagement?.sendScore) {
    return;
  }
  const intScore = Math.max(0, Math.floor(value));
  try {
    await sdk.engagement.sendScore({value: intScore});
  } catch {
    // Ignore if score submission is unsupported in local/preview mode.
  }
}

export function getSystemAudioEnabled(): boolean {
  const sdk = getYtGame();
  if (!sdk?.system?.isAudioEnabled) {
    return true;
  }
  try {
    return sdk.system.isAudioEnabled();
  } catch {
    return true;
  }
}

export function subscribeSystemAudio(
  cb: (enabled: boolean) => void,
): () => void {
  const sdk = getYtGame();
  if (!sdk?.system?.onAudioEnabledChange) {
    return () => {};
  }
  try {
    return sdk.system.onAudioEnabledChange(cb) || (() => {});
  } catch {
    return () => {};
  }
}

export function subscribeSystemLifecycle(
  onPause: () => void,
  onResume: () => void,
): () => void {
  const sdk = getYtGame();
  const unsubs: Array<() => void> = [];
  try {
    if (sdk?.system?.onPause) {
      const unsub = sdk.system.onPause(onPause);
      if (typeof unsub === 'function') {
        unsubs.push(unsub);
      }
    }
    if (sdk?.system?.onResume) {
      const unsub = sdk.system.onResume(onResume);
      if (typeof unsub === 'function') {
        unsubs.push(unsub);
      }
    }
  } catch {
    // Ignore if lifecycle listeners are unavailable.
  }
  return () => {
    unsubs.forEach(fn => {
      try {
        fn();
      } catch {
        // Ignore cleanup errors.
      }
    });
  };
}
