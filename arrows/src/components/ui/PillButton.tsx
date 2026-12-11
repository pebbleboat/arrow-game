import React from 'react';
import {
  StyleSheet,
  TouchableOpacity,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import {colors, MIN_TOUCH_TARGET, radii} from '../../theme';
import {AppText} from './AppText';

type Variant = 'accent' | 'primary' | 'surface' | 'outline' | 'ghost' | 'danger';

type Props = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  height?: number;
  disabled?: boolean;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

export const PillButton = ({
  label,
  onPress,
  variant = 'accent',
  height = 56,
  disabled = false,
  icon,
  style,
  accessibilityLabel,
}: Props) => {
  const safeHeight = Math.max(height, MIN_TOUCH_TARGET);
  const bg =
    variant === 'accent'
      ? colors.accent
      : variant === 'danger'
        ? colors.danger
        : variant === 'primary'
          ? colors.primary
          : variant === 'surface'
            ? colors.surface
            : 'transparent';
  const borderColor =
    variant === 'outline'
      ? colors.border
      : variant === 'surface'
        ? colors.border
        : 'transparent';
  const textColor =
    variant === 'accent' || variant === 'danger'
      ? colors.accentText
      : variant === 'ghost'
        ? colors.textMuted
        : colors.text;

  return (
    <TouchableOpacity
      activeOpacity={0.78}
      disabled={disabled}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={[
        styles.base,
        {
          height: safeHeight,
          borderRadius: radii.pill(safeHeight),
          backgroundColor: bg,
          borderColor,
          borderWidth: variant === 'outline' || variant === 'surface' ? 1.5 : 0,
          opacity: disabled ? 0.45 : 1,
        },
        style,
      ]}>
      {icon ? <View style={styles.icon}>{icon}</View> : null}
      <AppText
        variant={safeHeight >= 54 ? 'button' : 'buttonSmall'}
        color={textColor}>
        {label}
      </AppText>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  icon: {
    marginRight: 8,
  },
});
