import React, {useEffect} from 'react';
import {Modal, Pressable, StyleSheet, View} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {colors, radii} from '../../theme';
import {AppText} from './AppText';
import {PillButton} from './PillButton';

type ButtonVariant = 'accent' | 'primary' | 'surface' | 'outline' | 'danger';

export type ThemedDialogProps = {
  visible: boolean;
  title: string;
  message: string;
  icon?: React.ReactNode;
  iconBgColor?: string;
  primaryLabel: string;
  primaryVariant?: ButtonVariant;
  onPrimary: () => void;
  secondaryLabel?: string;
  secondaryVariant?: ButtonVariant;
  onSecondary?: () => void;
  onDismiss?: () => void;
};

/** Dark-themed confirmation and alert modal matching the Arrows design system. */
export const ThemedDialog = ({
  visible,
  title,
  message,
  icon,
  iconBgColor = colors.surfaceDeep,
  primaryLabel,
  primaryVariant = 'accent',
  onPrimary,
  secondaryLabel,
  secondaryVariant = 'outline',
  onSecondary,
  onDismiss,
}: ThemedDialogProps) => {
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.92);

  useEffect(() => {
    if (visible) {
      opacity.value = withTiming(1, {duration: 180});
      scale.value = withSpring(1, {damping: 18, stiffness: 220});
    } else {
      opacity.value = withTiming(0, {duration: 140});
      scale.value = withTiming(0.92, {
        duration: 140,
        easing: Easing.in(Easing.cubic),
      });
    }
  }, [opacity, scale, visible]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  const cardStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{scale: scale.value}],
  }));

  if (!visible) {
    return null;
  }

  const handleClose = onDismiss ?? onSecondary ?? onPrimary;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleClose}>
      <View style={styles.root}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, backdropStyle]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
        </Animated.View>

        <Animated.View style={[styles.card, cardStyle]}>
          {icon ? (
            <View style={[styles.iconBadge, {backgroundColor: iconBgColor}]}>
              {icon}
            </View>
          ) : null}

          <AppText variant="h2" color={colors.text} style={styles.title}>
            {title}
          </AppText>
          <AppText variant="body" color={colors.textMuted} style={styles.message}>
            {message}
          </AppText>

          <View style={styles.actionsRow}>
            {secondaryLabel ? (
              <PillButton
                label={secondaryLabel}
                variant={secondaryVariant}
                height={50}
                onPress={onSecondary ?? handleClose}
                style={styles.actionBtn}
              />
            ) : null}
            <PillButton
              label={primaryLabel}
              variant={primaryVariant}
              height={50}
              onPress={onPrimary}
              style={styles.actionBtn}
            />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  backdrop: {
    backgroundColor: colors.overlay,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.surface,
    borderRadius: radii.cardLg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 24,
    paddingTop: 26,
    paddingBottom: 22,
    alignItems: 'center',
  },
  iconBadge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    textAlign: 'center',
  },
  message: {
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 22,
    lineHeight: 22,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  actionBtn: {
    flex: 1,
    paddingHorizontal: 14,
  },
});
