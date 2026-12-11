import React, {useState} from 'react';
import {ScrollView, StyleSheet, Switch, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {
  BellIcon,
  HapticIcon,
  ShieldIcon,
  SoundIcon,
} from '../components/icons/Icons';
import {AppText, Card, PillButton, ThemedDialog} from '../components/ui';
import {useAppActions, useAppState} from '../context/AppContext';
import {analytics} from '../services/analytics';
import {iapService} from '../services/iapService';
import {notificationsService} from '../services/notifications';
import {colors} from '../theme';

const SettingsScreen = () => {
  const {state} = useAppState();
  const [dialog, setDialog] = useState<{
    title: string;
    message: string;
    kind: 'bell' | 'shield';
  } | null>(null);
  const {
    setSoundEnabled,
    setHapticsEnabled,
    setNotificationsEnabled,
    setRemoveAds,
  } = useAppActions();

  const onToggleNotifications = async (enabled: boolean) => {
    if (enabled) {
      const granted = await notificationsService.enableDailyReminder(false);
      setNotificationsEnabled(granted);
      analytics.log('notification_opt_in', {granted});
      if (!granted) {
        setDialog({
          title: 'Permission needed',
          message:
            'Enable notifications in Android Settings to receive daily streak reminders.',
          kind: 'bell',
        });
      }
      return;
    }
    await notificationsService.disableDailyReminder();
    setNotificationsEnabled(false);
    analytics.log('notification_opt_in', {granted: false});
  };

  const onToggleRemoveAds = async () => {
    const res = await iapService.purchaseRemoveAdsStub(state.removeAds);
    setRemoveAds(res.purchased);
    setDialog({
      title: res.purchased
        ? 'Remove Ads Enabled (Stub)'
        : 'Remove Ads Disabled (Stub)',
      message:
        'Interstitial ads are disabled when active; optional rewarded ads remain available.',
      kind: 'shield',
    });
  };

  return (
    <SafeAreaView edges={['top']} style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <AppText variant="h1" color={colors.text} style={styles.title}>
          Settings
        </AppText>
        <AppText variant="body" color={colors.textMuted} style={styles.sub}>
          Audio, haptics, reminders, and purchases
        </AppText>

        <Card style={styles.group}>
          <View style={styles.row}>
            <View style={styles.rowLeft}>
              <SoundIcon size={22} color={colors.text} />
              <View style={styles.rowText}>
                <AppText variant="bodyBold" color={colors.text}>
                  Sound effects
                </AppText>
                <AppText variant="caption" color={colors.textMuted}>
                  Arrow clear, combo pitch, and win chimes
                </AppText>
              </View>
            </View>
            <Switch
              value={state.settings.soundEnabled}
              onValueChange={setSoundEnabled}
              trackColor={{false: colors.border, true: colors.accent}}
              thumbColor={colors.text}
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.row}>
            <View style={styles.rowLeft}>
              <HapticIcon size={22} color={colors.text} />
              <View style={styles.rowText}>
                <AppText variant="bodyBold" color={colors.text}>
                  Haptic feedback
                </AppText>
                <AppText variant="caption" color={colors.textMuted}>
                  Tactile tap on clear and blocked moves
                </AppText>
              </View>
            </View>
            <Switch
              value={state.settings.hapticsEnabled}
              onValueChange={setHapticsEnabled}
              trackColor={{false: colors.border, true: colors.accent}}
              thumbColor={colors.text}
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.row}>
            <View style={styles.rowLeft}>
              <BellIcon size={22} color={colors.text} />
              <View style={styles.rowText}>
                <AppText variant="bodyBold" color={colors.text}>
                  Daily streak reminder
                </AppText>
                <AppText variant="caption" color={colors.textMuted}>
                  One reminder a day before your streak expires
                </AppText>
              </View>
            </View>
            <Switch
              value={state.settings.notificationsEnabled}
              onValueChange={onToggleNotifications}
              trackColor={{false: colors.border, true: colors.accent}}
              thumbColor={colors.text}
            />
          </View>
        </Card>

        <Card style={styles.iapCard}>
          <View style={styles.iapHeader}>
            <ShieldIcon size={24} color={colors.accent} />
            <View style={styles.iapText}>
              <AppText variant="h3" color={colors.text}>
                Remove interstitial ads
              </AppText>
              <AppText variant="caption" color={colors.textMuted}>
                Keeps optional rewarded hints and revives available.
              </AppText>
            </View>
          </View>
          <PillButton
            label={
              state.removeAds
                ? 'Ads Removed (Stub Active)'
                : 'Remove Ads · Placeholder'
            }
            variant={state.removeAds ? 'surface' : 'accent'}
            height={52}
            onPress={onToggleRemoveAds}
            style={styles.iapBtn}
          />
        </Card>

        <AppText
          variant="caption"
          color={colors.lockedText}
          style={styles.version}>
          Vectra · v1.0.7
        </AppText>
      </ScrollView>

      <ThemedDialog
        visible={Boolean(dialog)}
        title={dialog?.title ?? ''}
        message={dialog?.message ?? ''}
        icon={
          dialog?.kind === 'bell' ? (
            <BellIcon size={28} color={colors.accent} />
          ) : (
            <ShieldIcon size={28} color={colors.accent} />
          )
        }
        primaryLabel="Got it"
        primaryVariant="accent"
        onPrimary={() => setDialog(null)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 28,
  },
  title: {
    marginBottom: 4,
  },
  sub: {
    marginBottom: 20,
  },
  group: {
    gap: 16,
  },
  row: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rowText: {
    flex: 1,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    opacity: 0.45,
  },
  iapCard: {
    marginTop: 16,
    gap: 16,
  },
  iapHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iapText: {
    flex: 1,
    gap: 2,
  },
  iapBtn: {
    width: '100%',
  },
  version: {
    textAlign: 'center',
    marginTop: 28,
  },
});

export default SettingsScreen;
