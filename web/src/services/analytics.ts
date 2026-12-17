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
  | 'share_tapped';

export type AnalyticsParams = Record<
  string,
  string | number | boolean | null | undefined
>;

export const analytics = {
  log(event: AnalyticsEventName, params?: AnalyticsParams): void {
    if (import.meta.env.DEV) {
      console.log(`[analytics] ${event}`, params ?? {});
    }
  },
};
