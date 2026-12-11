import React, {useEffect} from 'react';
import {Modal, StyleSheet, TouchableOpacity, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {ECONOMY} from '../../config/game';
import {colors, radii} from '../../theme';
import {HeartIcon} from '../icons/Icons';
import {AppText, PillButton} from '../ui';

type Props = {
  visible: boolean;
  remainingArrows: number;
  levelLabel: string;
  rewardedReady: boolean;
  coins: number;
  onWatchAdRevive: () => void;
  onSpendCoinsRevive: () => void;
  onRestart: () => void;
};

const OutOfHeartsSheet = ({
  visible,
  remainingArrows,
  levelLabel,
  rewardedReady,
  coins,
  onWatchAdRevive,
  onSpendCoinsRevive,
  onRestart,
}: Props) => {
  const backdropOpacity = useSharedValue(0);
  const translateY = useSharedValue(360);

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

  const canAffordRevive = coins >= ECONOMY.reviveCostCoins;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onRestart}>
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
              Out of hearts
            </AppText>
            <AppText
              variant="body"
              color={colors.textMuted}
              style={styles.subtitle}>
              You were close. {remainingArrows}{' '}
              {remainingArrows === 1 ? 'arrow' : 'arrows'} left on {levelLabel}.
            </AppText>

            <View style={styles.buttons}>
              <PillButton
                label={
                  rewardedReady
                    ? 'Watch a short ad · continue'
                    : 'Ad not ready'
                }
                variant="accent"
                height={60}
                disabled={!rewardedReady}
                onPress={onWatchAdRevive}
              />
              <PillButton
                label={`Use ${ECONOMY.reviveCostCoins} coins · revive`}
                variant="outline"
                height={56}
                disabled={!canAffordRevive}
                onPress={onSpendCoinsRevive}
              />
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={onRestart}
                style={styles.restartTouch}>
                <AppText variant="buttonSmall" color={colors.textMuted}>
                  Restart level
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
