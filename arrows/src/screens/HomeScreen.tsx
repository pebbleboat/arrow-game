import React, {memo, useEffect, useState} from 'react';
import {StyleSheet, TouchableOpacity, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import Svg, {Path} from 'react-native-svg';
import AdBanner from '../../app/ads/AdBanner';
import {LIVES_CONFIG} from '../config/game';
import {useAppState} from '../context/AppContext';
import type {RootStackParamList} from '../navigation/types';
import {
  formatCountdown,
  formatLocalDateKey,
  msUntilNextLocalMidnight,
} from '../services/daily';
import {colors, radii} from '../theme';
import OutOfLivesSheet from '../components/game/OutOfLivesSheet';
import {ArrowLogoIcon, CoinIcon, FlameIcon} from '../components/icons/Icons';
import {AppText, Card, LivesPill, PillButton} from '../components/ui';

const DailyCountdown = memo(({completedToday}: {completedToday: boolean}) => {
  const [msLeft, setMsLeft] = useState(() => msUntilNextLocalMidnight());

  useEffect(() => {
    const id = setInterval(() => {
      setMsLeft(msUntilNextLocalMidnight());
    }, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <AppText variant="caption" color={colors.textMuted}>
      {completedToday
        ? `Next puzzle in ${formatCountdown(msLeft)}`
        : `New one in ${formatCountdown(msLeft)}`}
    </AppText>
  );
});

const DecorativeArrows = memo(() => (
  <View style={styles.decorLayer} pointerEvents="none">
    <Svg width="100%" height={200} viewBox="0 0 360 200" fill="none">
      <Path
        d="M36 168V94H78M78 94L64 80M78 94L64 108"
        stroke={colors.surface}
        strokeWidth={5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M140 165H204M204 165L190 151M204 165L190 179"
        stroke={colors.surface}
        strokeWidth={5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M278 86H316V154M316 154L302 140M316 154L330 140"
        stroke={colors.surface}
        strokeWidth={5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  </View>
));

const HomeScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {state} = useAppState();
  const todayKey = formatLocalDateKey();
  const completedToday = state.streak.lastDailyCompletedDate === todayKey;
  const dailyLocked = state.dailyFailedDate === todayKey;
  const [sheetState, setSheetState] = useState<{
    mode: 'lives' | 'dailyLocked';
    pendingTarget?: 'level' | 'daily';
  } | null>(null);

  const handlePlayLevel = () => {
    if (state.lives <= 0) {
      setSheetState({mode: 'lives', pendingTarget: 'level'});
      return;
    }
    navigation.navigate('Game', {
      mode: 'level',
      levelId: state.currentLevel,
    });
  };

  const handlePlayDaily = () => {
    if (completedToday) {
      navigation.navigate('DailyStreak');
      return;
    }
    if (dailyLocked) {
      setSheetState({mode: 'dailyLocked', pendingTarget: 'daily'});
      return;
    }
    navigation.navigate('Game', {
      mode: 'daily',
      dateKey: todayKey,
    });
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <View style={styles.container}>
        <DecorativeArrows />

        <View style={styles.topRow}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => navigation.navigate('DailyStreak')}
            style={styles.pillChip}>
            <FlameIcon size={16} color={colors.accent} />
            <AppText variant="captionBold" color={colors.text}>
              {state.streak.streak}d streak
            </AppText>
          </TouchableOpacity>

          <LivesPill
            lives={state.lives}
            livesUpdatedAt={state.livesUpdatedAt}
            onPress={() => {
              if (state.lives < LIVES_CONFIG.maxLives) {
                setSheetState({mode: 'lives'});
              }
            }}
          />

          <View style={styles.pillChip}>
            <CoinIcon size={16} color={colors.accent} />
            <AppText variant="captionBold" color={colors.text}>
              {state.coins}
            </AppText>
          </View>
        </View>

        <View style={styles.hero}>
          <View style={styles.logoRow}>
            <View style={styles.logoIcon}>
              <ArrowLogoIcon size={34} color={colors.accent} />
            </View>
            <AppText variant="logo" color={colors.text}>
              Arrows
            </AppText>
          </View>

          <AppText
            variant="h3"
            color={colors.accent}
            style={styles.levelLabel}>
            Level {state.currentLevel}
          </AppText>
          <AppText
            variant="body"
            color={colors.textMuted}
            style={styles.tagline}>
            Clear every arrow without a collision
          </AppText>
        </View>

        <View style={styles.bottomSection}>
          <PillButton
            label="Play"
            variant="accent"
            height={68}
            onPress={handlePlayLevel}
          />

          <Card style={styles.dailyCard}>
            <View style={styles.dailyLeft}>
              <AppText variant="h3" color={colors.text}>
                Daily puzzle
              </AppText>
              <DailyCountdown completedToday={completedToday} />
            </View>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handlePlayDaily}
              style={styles.dailyBtn}>
              <AppText variant="buttonSmall" color={colors.accent}>
                {completedToday ? 'Done' : dailyLocked ? 'Ad retry' : 'Start'}
              </AppText>
            </TouchableOpacity>
          </Card>

          {!state.removeAds ? (
            <View style={styles.bannerWrap}>
              <AdBanner />
            </View>
          ) : null}
        </View>
      </View>

      <OutOfLivesSheet
        visible={Boolean(sheetState)}
        mode={sheetState?.mode ?? 'lives'}
        onClose={() => setSheetState(null)}
        onUnlocked={() => {
          const target = sheetState?.pendingTarget;
          setSheetState(null);
          if (target === 'level') {
            navigation.navigate('Game', {
              mode: 'level',
              levelId: state.currentLevel,
            });
          } else if (target === 'daily') {
            navigation.navigate('Game', {
              mode: 'daily',
              dateKey: todayKey,
            });
          }
        }}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 12,
    justifyContent: 'space-between',
  },
  decorLayer: {
    position: 'absolute',
    top: 72,
    left: 0,
    right: 0,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  pillChip: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  hero: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoIcon: {
    marginTop: 2,
  },
  levelLabel: {
    marginTop: 10,
  },
  tagline: {
    marginTop: 6,
    textAlign: 'center',
  },
  bottomSection: {
    gap: 14,
  },
  dailyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 18,
  },
  dailyLeft: {
    flex: 1,
    gap: 3,
    paddingRight: 12,
  },
  dailyBtn: {
    minWidth: 88,
    height: 48,
    borderRadius: radii.pill(48),
    borderWidth: 1.5,
    borderColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  bannerWrap: {
    marginTop: 2,
  },
});

export default HomeScreen;
