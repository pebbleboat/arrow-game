import React, {useMemo, useState} from 'react';
import {ScrollView, StyleSheet, TouchableOpacity, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import OutOfLivesSheet from '../components/game/OutOfLivesSheet';
import {
  CheckIcon,
  ChevronLeftIcon,
  FlameIcon,
  GiftIcon,
} from '../components/icons/Icons';
import {AppText, Card, PillButton} from '../components/ui';
import {ECONOMY} from '../config/game';
import {useAppState} from '../context/AppContext';
import type {RootStackParamList} from '../navigation/types';
import {formatLocalDateKey, getWeekStreakDays} from '../services/daily';
import {colors} from '../theme';

const DailyStreakScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {state} = useAppState();
  const todayKey = formatLocalDateKey();
  const completedToday = state.streak.lastDailyCompletedDate === todayKey;
  const dailyLocked = state.dailyFailedDate === todayKey && !completedToday;
  const [showDailyUnlock, setShowDailyUnlock] = useState(false);

  const weekDays = useMemo(
    () => getWeekStreakDays(state.streak, todayKey),
    [state.streak, todayKey],
  );

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.topBar}>
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => navigation.goBack()}
          accessibilityLabel="Back"
          style={styles.backBtn}>
          <ChevronLeftIcon size={20} color={colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <FlameIcon size={72} color={colors.accent} />
          <AppText variant="statHero" color={colors.text} style={styles.days}>
            {state.streak.streak} {state.streak.streak === 1 ? 'day' : 'days'}
          </AppText>
          <AppText variant="body" color={colors.textMuted}>
            {completedToday
              ? 'Today is complete! Come back tomorrow'
              : 'Play today to keep your streak alive'}
          </AppText>
        </View>

        <View style={styles.weekRow}>
          {weekDays.map(day => {
            const isDone = day.status === 'done';
            const isToday = day.status === 'today';
            return (
              <View key={day.dateKey} style={styles.dayCol}>
                <AppText variant="caption" color={colors.textMuted}>
                  {day.label}
                </AppText>
                <View
                  style={[
                    styles.dayCircle,
                    isDone
                      ? styles.dayDone
                      : isToday
                        ? styles.dayToday
                        : styles.dayMuted,
                  ]}>
                  {isDone ? (
                    <CheckIcon size={18} color={colors.accentText} />
                  ) : (
                    <AppText
                      variant="captionBold"
                      color={isToday ? colors.text : colors.textMuted}>
                      {day.dayNumber}
                    </AppText>
                  )}
                </View>
              </View>
            );
          })}
        </View>

        <View style={styles.cards}>
          <Card style={styles.rewardCard}>
            <View style={styles.rewardText}>
              <AppText variant="caption" color={colors.textMuted}>
                Day 7 reward
              </AppText>
              <AppText variant="h3" color={colors.text} style={styles.rewardVal}>
                {ECONOMY.day7BonusCoins} coins + {ECONOMY.day7BonusHints} hints
              </AppText>
            </View>
            <GiftIcon size={34} color={colors.accent} />
          </Card>

          <Card style={styles.freezeCard}>
            <AppText variant="body" color={colors.textMuted}>
              Streak freeze: {state.streak.freezes} owned. It protects one
              missed day.
            </AppText>
          </Card>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <PillButton
          label={
            completedToday
              ? 'Play daily again'
              : dailyLocked
                ? 'Watch ad · unlock daily'
                : "Play today's puzzle"
          }
          variant="accent"
          height={60}
          onPress={() => {
            if (dailyLocked) {
              setShowDailyUnlock(true);
              return;
            }
            navigation.navigate('Game', {mode: 'daily', dateKey: todayKey});
          }}
        />
      </View>

      <OutOfLivesSheet
        visible={showDailyUnlock}
        mode="dailyLocked"
        onClose={() => setShowDailyUnlock(false)}
        onUnlocked={() => {
          setShowDailyUnlock(false);
          navigation.navigate('Game', {mode: 'daily', dateKey: todayKey});
        }}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  topBar: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  backBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
  },
  hero: {
    alignItems: 'center',
    marginBottom: 28,
  },
  days: {
    marginTop: 12,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 28,
  },
  dayCol: {
    alignItems: 'center',
    gap: 8,
  },
  dayCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayDone: {
    backgroundColor: colors.accent,
  },
  dayToday: {
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.text,
  },
  dayMuted: {
    backgroundColor: colors.surface,
  },
  cards: {
    gap: 12,
  },
  rewardCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rewardText: {
    flex: 1,
    paddingRight: 12,
  },
  rewardVal: {
    marginTop: 4,
  },
  freezeCard: {
    paddingVertical: 16,
  },
  footer: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    paddingTop: 8,
  },
});

export default DailyStreakScreen;
