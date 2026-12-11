import React, {useCallback, useEffect, useMemo, useRef} from 'react';
import {Modal, StyleSheet, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {height, width} from '../../../app/utils/constants';
import {colors} from '../../theme';
import {ShareIcon, StarIcon} from '../icons/Icons';
import {AppText, Card, PillButton} from '../ui';
import {ShareCard, shareScoreCard, type ShareCardRef} from './ShareCard';

const CONFETTI_COLORS = [
  colors.accent,
  colors.primary,
  colors.danger,
  colors.success,
  colors.text,
];

const formatSeconds = (ms: number) => `${(ms / 1000).toFixed(1)}s`;

const ConfettiPiece = ({
  startX,
  delay,
  duration,
  size,
  color,
  drift,
}: {
  startX: number;
  delay: number;
  duration: number;
  size: number;
  color: string;
  drift: number;
}) => {
  const y = useSharedValue(-30);
  const x = useSharedValue(startX);
  const opacity = useSharedValue(0);

  useEffect(() => {
    opacity.value = withDelay(delay, withTiming(0.85, {duration: 180}));
    y.value = withDelay(
      delay,
      withTiming(height * 0.72, {
        duration,
        easing: Easing.out(Easing.quad),
      }),
    );
    x.value = withDelay(
      delay,
      withTiming(startX + drift, {duration, easing: Easing.inOut(Easing.sin)}),
    );
    opacity.value = withDelay(
      delay + duration * 0.65,
      withTiming(0, {duration: duration * 0.35}),
    );
  }, [delay, drift, duration, opacity, startX, x, y]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{translateX: x.value}, {translateY: y.value}],
  }));

  return (
    <Animated.View
      style={[
        styles.confettiDot,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        },
        style,
      ]}
    />
  );
};

const AnimatedStar = ({
  earned,
  index,
  isCenter,
}: {
  earned: boolean;
  index: number;
  isCenter: boolean;
}) => {
  const scale = useSharedValue(0.3);
  const opacity = useSharedValue(0);

  useEffect(() => {
    const delay = 140 + index * 180;
    opacity.value = withDelay(delay, withTiming(1, {duration: 160}));
    scale.value = withDelay(
      delay,
      withSpring(1, {damping: 10, stiffness: 180}),
    );
  }, [index, opacity, scale]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{scale: scale.value}],
  }));

  return (
    <Animated.View
      style={[isCenter ? styles.centerStarWrap : styles.sideStarWrap, animStyle]}>
      <StarIcon
        size={isCenter ? 60 : 48}
        color={earned ? colors.accent : colors.border}
        filled={earned}
      />
    </Animated.View>
  );
};

type Props = {
  visible: boolean;
  titleLabel: string;
  stars: 1 | 2 | 3;
  elapsedMs: number;
  bestTimeMs?: number;
  coinsEarned: number;
  streakDays: number;
  primaryLabel?: string;
  onPrimary: () => void;
  onReplay: () => void;
  onShare: () => void;
  canDoubleDaily?: boolean;
  onDoubleDaily?: () => void;
};

const LevelCompleteModal = ({
  visible,
  titleLabel,
  stars,
  elapsedMs,
  bestTimeMs,
  coinsEarned,
  streakDays,
  primaryLabel = 'Next Level',
  onPrimary,
  onReplay,
  onShare,
  canDoubleDaily = false,
  onDoubleDaily,
}: Props) => {
  const shareRef = useRef<ShareCardRef>(null);

  const handleSharePress = useCallback(() => {
    onShare();
    const message = `Cleared ${titleLabel} in ${formatSeconds(elapsedMs)} with ${stars} star${stars === 1 ? '' : 's'} in Arrows!`;
    shareScoreCard(shareRef, message);
  }, [elapsedMs, onShare, stars, titleLabel]);

  const confetti = useMemo(
    () =>
      Array.from({length: 14}, (_, i) => ({
        id: i,
        startX: ((i + 0.5) / 14) * width,
        delay: (i % 5) * 90,
        duration: 1600 + (i % 4) * 260,
        size: 7 + (i % 3) * 3,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        drift: (i % 2 === 0 ? 1 : -1) * (18 + (i % 4) * 10),
      })),
    [],
  );

  if (!visible) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      animationType="fade"
      statusBarTranslucent
      presentationStyle="fullScreen"
      onRequestClose={onReplay}>
      <View style={styles.root}>
        <ShareCard
          ref={shareRef}
          titleLabel={titleLabel}
          stars={stars}
          elapsedMs={elapsedMs}
          streakDays={streakDays}
        />
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          {confetti.map(p => (
            <ConfettiPiece key={p.id} {...p} />
          ))}
        </View>

        <SafeAreaView style={styles.safe}>
          <View style={styles.content}>
            <View style={styles.starsRow}>
              <AnimatedStar earned={stars >= 1} index={0} isCenter={false} />
              <AnimatedStar earned={stars >= 2} index={1} isCenter />
              <AnimatedStar earned={stars >= 3} index={2} isCenter={false} />
            </View>

            <AppText variant="h1" color={colors.accent} style={styles.heading}>
              Level Complete!
            </AppText>
            <AppText
              variant="body"
              color={colors.textMuted}
              style={styles.subtitle}>
              {titleLabel}
            </AppText>

            <Card style={styles.timeCard}>
              <AppText variant="caption" color={colors.textMuted}>
                Time taken
              </AppText>
              <AppText
                variant="statHero"
                color={colors.primaryLight}
                style={styles.timeValue}>
                {formatSeconds(elapsedMs)}
              </AppText>
              <View style={styles.bestBadge}>
                <AppText variant="captionBold" color={colors.text}>
                  Best: {formatSeconds(bestTimeMs ?? elapsedMs)}
                </AppText>
              </View>
            </Card>

            <View style={styles.smallCardsRow}>
              <Card style={styles.smallCard}>
                <AppText variant="caption" color={colors.textMuted}>
                  Coins
                </AppText>
                <AppText
                  variant="h2"
                  color={colors.accent}
                  style={styles.smallValue}>
                  +{coinsEarned}
                </AppText>
              </Card>
              <Card style={styles.smallCard}>
                <AppText variant="caption" color={colors.textMuted}>
                  Streak
                </AppText>
                <View style={styles.streakRow}>
                  <AppText
                    variant="h2"
                    color={colors.text}
                    style={styles.smallValue}>
                    {streakDays} {streakDays === 1 ? 'day' : 'days'}
                  </AppText>
                  <View style={styles.streakDot} />
                </View>
              </Card>
            </View>

            {canDoubleDaily && onDoubleDaily ? (
              <PillButton
                label="Watch ad · 2x daily coins"
                variant="outline"
                height={48}
                onPress={onDoubleDaily}
                style={styles.doubleBtn}
              />
            ) : null}

            <View style={styles.actions}>
              <PillButton
                label={primaryLabel}
                variant="accent"
                height={60}
                onPress={onPrimary}
              />
              <View style={styles.secondaryRow}>
                <PillButton
                  label="Play Again"
                  variant="surface"
                  height={52}
                  onPress={onReplay}
                  style={styles.secondaryBtn}
                />
                <PillButton
                  label="Share"
                  variant="surface"
                  height={52}
                  icon={<ShareIcon size={17} color={colors.text} />}
                  onPress={handleSharePress}
                  style={styles.secondaryBtn}
                />
              </View>
            </View>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  safe: {
    flex: 1,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  confettiDot: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    marginBottom: 16,
    gap: 14,
  },
  sideStarWrap: {
    marginBottom: 2,
  },
  centerStarWrap: {
    marginBottom: 12,
  },
  heading: {
    textAlign: 'center',
  },
  subtitle: {
    marginTop: 4,
    marginBottom: 24,
  },
  timeCard: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: 22,
  },
  timeValue: {
    marginTop: 6,
  },
  bestBadge: {
    marginTop: 10,
    backgroundColor: colors.surfaceDeep,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 14,
  },
  smallCardsRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 12,
    marginTop: 12,
  },
  smallCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 16,
  },
  smallValue: {
    marginTop: 4,
  },
  streakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  streakDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.success,
    marginTop: 4,
  },
  doubleBtn: {
    width: '100%',
    marginTop: 14,
  },
  actions: {
    width: '100%',
    marginTop: 28,
    gap: 12,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: 12,
  },
  secondaryBtn: {
    flex: 1,
  },
});

export default LevelCompleteModal;
