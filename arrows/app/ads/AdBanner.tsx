import React, {useEffect, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {BannerAd, BannerAdSize} from 'react-native-google-mobile-ads';
import {useAds} from './AdsContext';
import {AD_UNIT_IDS} from './config';

const BANNER_RETRY_MS = 15000;
const MAX_RETRIES = 3;

const AdBanner = () => {
  const {adsReady} = useAds();
  const [failed, setFailed] = useState(false);
  const [retries, setRetries] = useState(0);

  useEffect(() => {
    if (!failed || retries >= MAX_RETRIES) {
      return;
    }
    const timer = setTimeout(() => {
      setFailed(false);
    }, BANNER_RETRY_MS);
    return () => clearTimeout(timer);
  }, [failed, retries]);

  if (!adsReady || failed) {
    return null;
  }

  return (
    <View style={styles.container}>
      <BannerAd
        unitId={AD_UNIT_IDS.banner}
        size={BannerAdSize.BANNER}
        onAdLoaded={() => setRetries(0)}
        onAdFailedToLoad={() => {
          setRetries(prev => prev + 1);
          setFailed(true);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
  },
});

export default AdBanner;
