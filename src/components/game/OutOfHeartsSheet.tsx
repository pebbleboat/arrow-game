import React, {useEffect, useState} from 'react';
import {Modal, StyleSheet, TouchableOpacity, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {LIVES_CONFIG} from '../../config/game';
import {formatLifeCountdown, msUntilNextLife} from '../../services/lives';
import {colors, radii} from '../../theme';
import {HeartIcon} from '../icons/Icons';
import {AppText, PillButton} from '../ui';

type Props = {
  visible: boolean;
  isDaily: boolean;
  remainingArrows: number;
  levelLabel: string;
  globalLives: number;
  livesUpdatedAt: number | null;
  rewardedReady: boolean;
  coins: number;
  onWatchAdRevive: () => void;
  onSpendCoinsRevive: () => void;
  onRestartOrExit: () => void;
};

const OutOfHeartsSheet = ({
  visible,
  isDaily,
  remainingArrows,
  levelLabel,
  globalLives,
  livesUpdatedAt,
  rewardedReady,
  coins,
  onWatchAdRevive,
  onSpendCoinsRevive,
  onRestartOrExit,
}: Props) => {
  const backdropOpacity = useSharedValue(0);
  const translateY = useSharedValue(360);
  const [msLeft, setMsLeft] = useState(() =>
    msUntilNextLife({lives: globalLives, livesUpdatedAt}, Date.now()),
  );

  useEffect(() => {
    if (!visible || isDaily || globalLives >= LIVES_CONFIG.maxLives) {
      return;
    }
    const tick = () =>
      setMsLeft(
        msUntilNextLife({lives: globalLives, livesUpdatedAt}, Date.now()),
      );
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [globalLives, isDaily, livesUpdatedAt, visible]);

  useEffect(() => {
    if (visible) {
      backdropOpacity.value = withTiming(1, {duration: 220});
      translateY.value = withSpring(0, {damping: 18, stiffness: 180});
    } else {
      backdropOpacity.value = withTiming(0, {duration: 180});
      translateY.value = withTiming(360, {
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

  const canAffordRevive = coins >= LIVES_CONFIG.refillCostCoins;
  const canRestartLevel = !isDaily && globalLives > 0;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onRestartOrExit}>
      <View style={styles.root}>
        <Animated.View
          style={[StyleSheet.absoluteFill, styles.backdrop, backdropStyle]}
        />
        <Animated.View style={[styles.sheet, sheetStyle]}>
          <SafeAreaView edges={['bottom']} style={styles.sheetInner}>
            <View style={styles.heartWrap}>
              <HeartIcon size={54} color={colors.danger} filled={false} />
            </View>

            <AppText variant="h1" color={colors.text} style={styles.title}>
              {isDaily ? 'Daily attempt lost' : 'Out of hearts'}
            </AppText>
            <AppText
              variant="body"
              color={colors.textMuted}
              style={styles.subtitle}>
              {isDaily
                ? `You used all 3 attempts (${remainingArrows} ${remainingArrows === 1 ? 'arrow' : 'arrows'} left). Watch a short ad to keep playing!`
                : `You were close. ${remainingArrows} ${remainingArrows === 1 ? 'arrow' : 'arrows'} left on ${levelLabel}.`}
            </AppText>

            {!isDaily ? (
              <View style={styles.livesBadge}>
                <HeartIcon size={14} color={colors.danger} filled />
                <AppText variant="captionBold" color={colors.text}>
                  {globalLives > 0
                    ? `${globalLives}/${LIVES_CONFIG.maxLives} global lives left`
                    : `0/${LIVES_CONFIG.maxLives} lives · Next in ${formatLifeCountdown(msLeft)}`}
                </AppText>
              </View>
            ) : null}

            <View style={styles.buttons}>
              <PillButton
                label={
                  rewardedReady
                    ? isDaily
                      ? 'Watch a short ad · continue'
                      : `Watch a short ad · +${LIVES_CONFIG.adRewardLives} lives & continue`
                    : 'Ad not ready'
                }
                variant="accent"
                height={60}
                disabled={!rewardedReady}
                onPress={onWatchAdRevive}
              />
              {!isDaily ? (
                <PillButton
                  label={`Use ${LIVES_CONFIG.refillCostCoins} coins · refill 5/5 & continue`}
                  variant="outline"
                  height={56}
                  disabled={!canAffordRevive}
                  onPress={onSpendCoinsRevive}
                />
              ) : null}
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={onRestartOrExit}
                style={styles.restartTouch}>
                <AppText variant="buttonSmall" color={colors.textMuted}>
                  {canRestartLevel
                    ? 'Restart level'
                    : isDaily
                      ? 'Leave daily'
                      : 'Back to Home'}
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
    marginBottom: 14,
    lineHeight: 22,
  },
  livesBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surfaceDeep,
    borderRadius: radii.pill(32),
    paddingHorizontal: 14,
    paddingVertical: 7,
    marginBottom: 20,
  },
  buttons: {
    width: '100%',
    gap: 12,
  },
  restartTouch: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default OutOfHeartsSheet;
