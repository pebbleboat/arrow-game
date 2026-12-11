import notifee, {
  AndroidImportance,
  AuthorizationStatus,
  RepeatFrequency,
  TriggerType,
} from '@notifee/react-native';
import {NOTIFICATION_CONFIG} from '../config/game';

const CHANNEL_ID = 'daily_streak';
const TRIGGER_ID = 'daily_streak_reminder';

async function ensureChannel() {
  await notifee.createChannel({
    id: CHANNEL_ID,
    name: 'Daily Streak Reminders',
    importance: AndroidImportance.DEFAULT,
  });
}

function nextReminderTimestamp(skipToday: boolean): number {
  const now = new Date();
  const hour = 24 - NOTIFICATION_CONFIG.reminderLeadHoursBeforeMidnight;
  const target = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + (skipToday ? 1 : 0),
    hour,
    0,
    0,
    0,
  );
  if (target.getTime() <= now.getTime()) {
    target.setDate(target.getDate() + 1);
  }
  return target.getTime();
}

export const notificationsService = {
  async enableDailyReminder(skipToday = false): Promise<boolean> {
    try {
      const settings = await notifee.requestPermission();
      if (settings.authorizationStatus < AuthorizationStatus.AUTHORIZED) {
        return false;
      }
      await ensureChannel();
      await notifee.createTriggerNotification(
        {
          id: TRIGGER_ID,
          title: 'Keep your Arrows streak alive!',
          body: "Today's daily puzzle is ready before midnight.",
          android: {
            channelId: CHANNEL_ID,
            pressAction: {id: 'default'},
          },
        },
        {
          type: TriggerType.TIMESTAMP,
          timestamp: nextReminderTimestamp(skipToday),
          repeatFrequency: RepeatFrequency.DAILY,
        },
      );
      return true;
    } catch {
      return false;
    }
  },

  async disableDailyReminder(): Promise<void> {
    try {
      await notifee.cancelTriggerNotification(TRIGGER_ID);
    } catch {
      // Ignore cancellation errors.
    }
  },

  async syncAfterDailyCompletion(enabled: boolean): Promise<void> {
    if (!enabled) {
      return;
    }
    await this.enableDailyReminder(true);
  },
};
