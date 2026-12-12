import {TurboModuleRegistry} from 'react-native';
import {
  deepLinkToSubscriptions,
  endConnection,
  fetchProducts,
  finishTransaction,
  getAvailablePurchases,
  getUserFriendlyErrorMessage,
  initConnection,
  isUserCancelledError,
  purchaseErrorListener,
  purchaseUpdatedListener,
  requestPurchase,
  type EventSubscription,
  type Product,
  type ProductSubscription,
  type Purchase,
  type PurchaseError,
} from 'react-native-iap';
import {analytics} from './analytics';

export const REMOVE_ADS_MONTHLY_SKU = 'remove_ads_monthly';
export const REMOVE_ADS_LIFETIME_SKU = 'remove_ads_lifetime';

export type RemoveAdsPlan = 'monthly' | 'lifetime';

export type IapCatalog = {
  monthlyPrice: string;
  lifetimePrice: string;
  monthlyOfferToken: string | null;
  storeReady: boolean;
};

type EntitlementListener = (owned: boolean, plan: RemoveAdsPlan | null) => void;
export type PurchaseAttemptOutcome =
  | {status: 'success'; plan: RemoveAdsPlan}
  | {status: 'cancelled'}
  | {status: 'error'; message: string};
type PurchaseResultCallback = (outcome: PurchaseAttemptOutcome) => void;

const DEFAULT_CATALOG: IapCatalog = {
  monthlyPrice: '₹100',
  lifetimePrice: '₹500',
  monthlyOfferToken: null,
  storeReady: false,
};

let connected = false;
let purchaseSub: EventSubscription | null = null;
let errorSub: EventSubscription | null = null;
let cachedCatalog: IapCatalog = {...DEFAULT_CATALOG};
let entitlementListener: EntitlementListener | null = null;
let pendingResultCallback: PurchaseResultCallback | null = null;

function isTargetSku(productId: string | undefined): productId is string {
  return (
    productId === REMOVE_ADS_MONTHLY_SKU ||
    productId === REMOVE_ADS_LIFETIME_SKU
  );
}

function planForSku(productId: string): RemoveAdsPlan {
  return productId === REMOVE_ADS_MONTHLY_SKU ? 'monthly' : 'lifetime';
}

function isPurchaseEntitled(purchase: Purchase): boolean {
  if (!isTargetSku(purchase.productId)) {
    return false;
  }
  if (purchase.purchaseState !== 'purchased') {
    return false;
  }
  if ('isSuspendedAndroid' in purchase && purchase.isSuspendedAndroid) {
    return false;
  }
  return true;
}

async function acknowledgeIfNeeded(purchase: Purchase): Promise<void> {
  const alreadyAck =
    'isAcknowledgedAndroid' in purchase && purchase.isAcknowledgedAndroid;
  if (alreadyAck) {
    return;
  }
  try {
    await finishTransaction({purchase, isConsumable: false});
  } catch (err) {
    if (__DEV__) {
      console.warn('[iap] finishTransaction failed:', err);
    }
  }
}

function isNitroAvailable(): boolean {
  return Boolean(
    (globalThis as {NitroModulesProxy?: unknown}).NitroModulesProxy ||
      TurboModuleRegistry.get('NitroModules'),
  );
}

async function ensureConnected(): Promise<boolean> {
  if (connected) {
    return true;
  }
  if (!isNitroAvailable()) {
    return false;
  }
  try {
    const ok = await initConnection();
    connected = Boolean(ok);
    return connected;
  } catch (err) {
    if (__DEV__) {
      console.warn('[iap] initConnection failed:', err);
    }
    connected = false;
    return false;
  }
}

function attachListeners(): void {
  if (!isNitroAvailable()) {
    return;
  }
  if (!purchaseSub) {
    purchaseSub = purchaseUpdatedListener(async purchase => {
      if (!isPurchaseEntitled(purchase)) {
        return;
      }
      await acknowledgeIfNeeded(purchase);
      const plan = planForSku(purchase.productId);
      analytics.log('iap_purchase_success', {sku: purchase.productId, plan});
      entitlementListener?.(true, plan);
      pendingResultCallback?.({status: 'success', plan});
      pendingResultCallback = null;
    });
  }

  if (!errorSub) {
    errorSub = purchaseErrorListener((error: PurchaseError) => {
      const cancelled = isUserCancelledError(error);
      if (cancelled) {
        pendingResultCallback?.({status: 'cancelled'});
        pendingResultCallback = null;
        return;
      }
      const message =
        getUserFriendlyErrorMessage(error) ||
        error.message ||
        'Purchase could not be completed.';
      analytics.log('iap_purchase_error', {
        code: error.code,
        message: error.message,
      });
      pendingResultCallback?.({status: 'error', message});
      pendingResultCallback = null;
    });
  }
}

export const iapService = {
  /** Initialize billing connection + listeners once at app startup. */
  async initialize(onEntitlement: EntitlementListener): Promise<void> {
    entitlementListener = onEntitlement;
    attachListeners();
    await ensureConnected();
  },

  dispose(): void {
    purchaseSub?.remove();
    purchaseSub = null;
    errorSub?.remove();
    errorSub = null;
    entitlementListener = null;
    pendingResultCallback = null;
    if (connected) {
      connected = false;
      endConnection().catch(() => {});
    }
  },

  getCachedCatalog(): IapCatalog {
    return cachedCatalog;
  },

  /** Fetch localized Google Play pricing & Android subscription offer tokens. */
  async loadCatalog(): Promise<IapCatalog> {
    const ok = await ensureConnected();
    if (!ok) {
      return cachedCatalog;
    }

    let lifetimePrice = DEFAULT_CATALOG.lifetimePrice;
    let monthlyPrice = DEFAULT_CATALOG.monthlyPrice;
    let monthlyOfferToken: string | null = null;
    let foundAny = false;

    try {
      const inAppResult = await fetchProducts({
        skus: [REMOVE_ADS_LIFETIME_SKU],
        type: 'in-app',
      });
      const lifetime = (inAppResult as Product[] | null)?.find(
        p => p.id === REMOVE_ADS_LIFETIME_SKU,
      );
      if (lifetime?.displayPrice) {
        lifetimePrice = lifetime.displayPrice;
        foundAny = true;
      }
    } catch (err) {
      if (__DEV__) {
        console.warn('[iap] fetchProducts in-app failed:', err);
      }
    }

    try {
      const subsResult = await fetchProducts({
        skus: [REMOVE_ADS_MONTHLY_SKU],
        type: 'subs',
      });
      const monthly = (subsResult as ProductSubscription[] | null)?.find(
        s => s.id === REMOVE_ADS_MONTHLY_SKU,
      );
      if (monthly) {
        const offers =
          'subscriptionOffers' in monthly ? monthly.subscriptionOffers : null;
        const firstOffer = offers?.[0];
        if (firstOffer?.displayPrice || monthly.displayPrice) {
          monthlyPrice = firstOffer?.displayPrice || monthly.displayPrice;
          foundAny = true;
        }
        if (firstOffer && 'offerTokenAndroid' in firstOffer) {
          monthlyOfferToken = firstOffer.offerTokenAndroid ?? null;
        }
      }
    } catch (err) {
      if (__DEV__) {
        console.warn('[iap] fetchProducts subs failed:', err);
      }
    }

    cachedCatalog = {
      monthlyPrice,
      lifetimePrice,
      monthlyOfferToken,
      storeReady: foundAny,
    };
    return cachedCatalog;
  },

  /** Query Google Play for active subscriptions or non-consumable lifetime ownership. */
  async syncEntitlements(): Promise<{
    removeAds: boolean;
    activePlan: RemoveAdsPlan | null;
    verifiedWithStore: boolean;
  }> {
    const ok = await ensureConnected();
    if (!ok) {
      return {removeAds: false, activePlan: null, verifiedWithStore: false};
    }

    try {
      const purchases = await getAvailablePurchases({
        includeSuspendedAndroid: false,
      });
      const entitled = purchases.filter(isPurchaseEntitled);
      await Promise.all(entitled.map(acknowledgeIfNeeded));

      const hasLifetime = entitled.some(
        p => p.productId === REMOVE_ADS_LIFETIME_SKU,
      );
      const hasMonthly = entitled.some(
        p => p.productId === REMOVE_ADS_MONTHLY_SKU,
      );
      const activePlan: RemoveAdsPlan | null = hasLifetime
        ? 'lifetime'
        : hasMonthly
          ? 'monthly'
          : null;
      return {
        removeAds: activePlan !== null,
        activePlan,
        verifiedWithStore: true,
      };
    } catch (err) {
      if (__DEV__) {
        console.warn('[iap] getAvailablePurchases failed:', err);
      }
      return {removeAds: false, activePlan: null, verifiedWithStore: false};
    }
  },

  /** Trigger the native Google Play Billing sheet for the chosen plan. */
  async purchasePlan(
    plan: RemoveAdsPlan,
    onResult: PurchaseResultCallback,
  ): Promise<void> {
    attachListeners();
    const ok = await ensureConnected();
    if (!ok) {
      onResult({
        status: 'error',
        message: 'Google Play Billing is unavailable on this device right now.',
      });
      return;
    }

    const catalog = cachedCatalog.storeReady
      ? cachedCatalog
      : await this.loadCatalog();

    pendingResultCallback = onResult;

    try {
      if (plan === 'lifetime') {
        await requestPurchase({
          type: 'in-app',
          request: {
            google: {
              skus: [REMOVE_ADS_LIFETIME_SKU],
            },
          },
        });
        return;
      }

      if (!catalog.monthlyOfferToken) {
        pendingResultCallback = null;
        onResult({
          status: 'error',
          message: `Subscription "${REMOVE_ADS_MONTHLY_SKU}" is not active on Google Play Console yet.`,
        });
        return;
      }

      await requestPurchase({
        type: 'subs',
        request: {
          google: {
            skus: [REMOVE_ADS_MONTHLY_SKU],
            subscriptionOffers: [
              {
                sku: REMOVE_ADS_MONTHLY_SKU,
                offerToken: catalog.monthlyOfferToken,
              },
            ],
          },
        },
      });
    } catch (err) {
      pendingResultCallback = null;
      if (isUserCancelledError(err)) {
        onResult({status: 'cancelled'});
        return;
      }
      onResult({
        status: 'error',
        message:
          getUserFriendlyErrorMessage(
            err as Parameters<typeof getUserFriendlyErrorMessage>[0],
          ) ||
          'Could not start Google Play checkout. Make sure the SKU is live on Play Console.',
      });
    }
  },

  async openManageSubscriptions(): Promise<void> {
    if (!isNitroAvailable()) {
      return;
    }
    try {
      await deepLinkToSubscriptions({
        skuAndroid: REMOVE_ADS_MONTHLY_SKU,
        packageNameAndroid: 'com.pebbleboat.arrows',
      });
    } catch {
      // Ignore if Play Store deep link unavailable in emulator.
    }
  },
};
