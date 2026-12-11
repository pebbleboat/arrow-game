import React, {
  createContext,
  PropsWithChildren,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {AppState} from 'react-native';
import mobileAds, {
  AdsConsent,
  AdsConsentStatus,
} from 'react-native-google-mobile-ads';
import {adService} from '../../src/services/adService';

type AdsContextValue = {
  adsReady: boolean;
};

const AdsContext = createContext<AdsContextValue>({adsReady: false});

export const useAds = () => useContext(AdsContext);

const RETRY_DELAYS_MS = [350, 1200, 3000];

/**
 * Gathers UMP consent before initializing Google Mobile Ads. Initializes
 * immediately if cached consent already allows ads, retries on early
 * `null-activity` races (common under New Architecture) and foreground resume,
 * and falls back cleanly if UMP itself errors outside EEA.
 */
export const AdsProvider = ({children}: PropsWithChildren) => {
  const [adsReady, setAdsReady] = useState(false);
  const readyRef = useRef(false);
  const inFlightRef = useRef(false);

  useEffect(() => {
    let active = true;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let retryIndex = 0;

    const markReady = async () => {
      if (readyRef.current) {
        return;
      }
      await mobileAds().initialize();
      adService.setAdsReady(true);
      if (active) {
        readyRef.current = true;
        setAdsReady(true);
      }
    };

    const scheduleRetry = () => {
      if (!active || readyRef.current || retryIndex >= RETRY_DELAYS_MS.length) {
        return;
      }
      const delay = RETRY_DELAYS_MS[retryIndex++];
      retryTimer = setTimeout(() => {
        initAds();
      }, delay);
    };

    const initAds = async () => {
      if (!active || inFlightRef.current) {
        return;
      }
      inFlightRef.current = true;
      try {
        // Fast-path: if consent was already granted/not-required on a previous
        // launch, initialize ads right away while refreshing consent in UMP.
        const cachedInfo = await AdsConsent.getConsentInfo();
        if (active && cachedInfo.canRequestAds) {
          await markReady();
        }

        const consentInfo = await AdsConsent.gatherConsent();
        if (!active) {
          return;
        }
        if (consentInfo.canRequestAds) {
          await markReady();
        }
      } catch {
        try {
          const fallbackInfo = await AdsConsent.getConsentInfo();
          if (active && fallbackInfo.canRequestAds) {
            await markReady();
            return;
          }
          if (
            active &&
            retryIndex >= RETRY_DELAYS_MS.length &&
            fallbackInfo.status !== AdsConsentStatus.REQUIRED
          ) {
            await markReady();
            return;
          }
        } catch {
          // Ignore and retry below.
        }
        scheduleRetry();
      } finally {
        inFlightRef.current = false;
      }
    };

    initAds();

    const sub = AppState.addEventListener('change', state => {
      if (state === 'active' && !readyRef.current) {
        retryIndex = 0;
        initAds();
      }
    });

    return () => {
      active = false;
      if (retryTimer) {
        clearTimeout(retryTimer);
      }
      sub.remove();
    };
  }, []);

  return (
    <AdsContext.Provider value={{adsReady}}>{children}</AdsContext.Provider>
  );
};
