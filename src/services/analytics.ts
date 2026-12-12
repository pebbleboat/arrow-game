export type AnalyticsEventName =
  | 'level_start'
  | 'level_complete'
  | 'level_fail'
  | 'hint_used'
  | 'revive_ad_shown'
  | 'revive_ad_completed'
  | 'daily_started'
  | 'daily_completed'
  | 'streak_updated'
  | 'share_tapped'
  | 'notification_opt_in'
  | 'iap_purchase_success'
  | 'iap_purchase_error';

export type AnalyticsParams = Record<
  string,
  string | number | boolean | null | undefined
>;

/**
 * Thin analytics wrapper. Ready to forward into `@react-native-firebase/analytics`
 * if Firebase is configured later; logs cleanly in dev builds today.
 */
export const analytics = {
  log(event: AnalyticsEventName, params?: AnalyticsParams) {
    if (__DEV__) {
      console.log(`[analytics] ${event}`, params ?? {});
    }
  },
};
