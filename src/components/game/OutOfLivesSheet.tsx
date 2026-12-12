import React, {useEffect, useState} from 'react';
import {Modal, Pressable, StyleSheet, TouchableOpacity, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {LIVES_CONFIG} from '../../config/game';
import {useAppActions, useAppState} from '../../context/AppContext';
import {adService} from '../../services/adService';
import {analytics} from '../../services/analytics';
import {formatLifeCountdown, msUntilNextLife} from '../../services/lives';
import {colors, radii} from '../../theme';
import {HeartIcon} from '../icons/Icons';
import {AppText, PillButton} from '../ui';

type Props = {
  visible: boolean;
  mode: 'lives' | 'dailyLocked';
  onClose: () => void;
  onUnlocked?: () => void;
};

/**
 * Bottom sheet displayed on Home, Levels, or DailyStreak when the player is out of
 * global lives or when today's Daily Puzzle attempt was lost and requires an ad to retry.
 */
const OutOfLivesSheet = ({visible, mode, onClose, onUnlocked}: Props) => {
  const {state} = useAppState();
  const {
    grantLives,
    spendCoinsForLivesRefill,
    unlockDailyAttempt,
    refreshLives,
  } = useAppActions();

  const [rewardedReady, setRewardedReady] = useState(() =>
    adService.isRewardedReady(),
  );
  const [msLeft, setMsLeft] = useState(() =>
    msUntilNextLife(
      {lives: state.lives, livesUpdatedAt: state.livesUpdatedAt},
      Date.now(),
    ),
  );

  const backdropOpacity = useSharedValue(0);
  const translateY = useSharedValue(380);

  useEffect(() => {
    return adService.subscribeRewardedReady(setRewardedReady);
  }, []);

  useEffect(() => {
    if (!visible || mode !== 'lives' || state.lives >= LIVES_CONFIG.maxLives) {
      return;
    }
    const tick = () => {
      const remaining = msUntilNextLife(
        {lives: state.lives, livesUpdatedAt: state.livesUpdatedAt},
        Date.now(),
      );
      setMsLeft(remaining);
      if (remaining === 0) {
        refreshLives();
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [mode, refreshLives, state.lives, state.livesUpdatedAt, visible]);

  useEffect(() => {
    if (visible) {
      backdropOpacity.value = withTiming(1, {duration: 220});
      translateY.value = withSpring(0, {damping: 18, stiffness: 180});
    } else {
      backdropOpacity.value = withTiming(0, {duration: 180});
      translateY.value = withTiming(380, {
        duration: 180,
        easing: Easing.in(Easing.cubic),
      });
    }
  }, [backdropOpacity, translateY, visible]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{translateY: translateY.value}],
  }));

  if (!visible) {
    return null;
  }

  const isDailyLocked = mode === 'dailyLocked';
  const canAffordRefill = state.coins >= LIVES_CONFIG.refillCostCoins;
  const isFullLives = state.lives >= LIVES_CONFIG.maxLives;

  const handleWatchAd = async () => {
    analytics.log('revive_ad_shown', {source: mode});
    const earned = await adService.showRewarded(() => {
      analytics.log('revive_ad_completed', {source: mode});
      if (isDailyLocked) {
        unlockDailyAttempt();
      } else {
        grantLives(LIVES_CONFIG.adRewardLives);
      }
      onClose();
      onUnlocked?.();
    });
    if (!earned) {
      adService.preloadRewarded();
    }
  };

  const handleCoinRefill = () => {
    if (spendCoinsForLivesRefill()) {
      onClose();
      onUnlocked?.();
    }
  };

  const subtitle = isDailyLocked
    ? "You used all 3 attempts on today's puzzle. Watch a short ad to unlock another try."
    : isFullLives
      ? `You have ${state.lives}/${LIVES_CONFIG.maxLives} lives ready to play.`
      : `You have ${state.lives}/${LIVES_CONFIG.maxLives} lives. Next life in ${formatLifeCountdown(msLeft)}.`;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}>
      <View style={styles.root}>
        <Animated.View
          style={[StyleSheet.absoluteFill, styles.backdrop, backdropStyle]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        </Animated.View>

        <Animated.View style={[styles.sheet, sheetStyle]}>
          <SafeAreaView edges={['bottom']} style={styles.sheetInner}>
            <View style={styles.heartWrap}>
              <HeartIcon size={54} color={colors.danger} filled={isFullLives} />
            </View>

            <AppText variant="h1" color={colors.text} style={styles.title}>
              {isDailyLocked
                ? 'Daily attempt lost'
                : state.lives === 0
                  ? 'Out of lives'
                  : 'Refill lives'}
            </AppText>
            <AppText
              variant="body"
              color={colors.textMuted}
              style={styles.subtitle}>
              {subtitle}
            </AppText>

            <View style={styles.buttons}>
              {!isFullLives || isDailyLocked ? (
                <PillButton
                  label={
                    rewardedReady
                      ? isDailyLocked
                        ? 'Watch a short ad · unlock daily'
                        : `Watch a short ad · +${LIVES_CONFIG.adRewardLives} lives`
                      : 'Ad not ready'
                  }
                  variant="accent"
                  height={60}
                  disabled={!rewardedReady}
                  onPress={handleWatchAd}
                />
              ) : null}

              {!isDailyLocked && !isFullLives ? (
                <PillButton
                  label={`Use ${LIVES_CONFIG.refillCostCoins} coins · full 5/5 refill`}
                  variant="outline"
                  height={56}
                  disabled={!canAffordRefill}
                  onPress={handleCoinRefill}
                />
              ) : null}

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={onClose}
                style={styles.closeTouch}>
                <AppText variant="buttonSmall" color={colors.textMuted}>
                  Close
                </AppText>
              </TouchableOpacity>
            </View>
          </SafeAreaView>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    backgroundColor: colors.overlay,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.cardLg,
    borderTopRightRadius: radii.cardLg,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  sheetInner: {
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 20,
    alignItems: 'center',
  },
  heartWrap: {
    marginBottom: 14,
  },
  title: {
    textAlign: 'center',
  },
  subtitle: {
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 24,
    lineHeight: 22,
  },
  buttons: {
    width: '100%',
    gap: 12,
  },
  closeTouch: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default OutOfLivesSheet;
