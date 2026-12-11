// TODO: Wire Google Play Billing SKU `remove_ads` via `react-native-iap`
// once in-app products are configured in Google Play Console.
export const REMOVE_ADS_SKU = 'com.pebbleboat.arrows.remove_ads';

export const iapService = {
  async purchaseRemoveAdsStub(
    currentValue: boolean,
  ): Promise<{purchased: boolean}> {
    return {purchased: !currentValue};
  },

  async restoreRemoveAdsStub(
    currentValue: boolean,
  ): Promise<{purchased: boolean}> {
    return {purchased: currentValue};
  },
};
