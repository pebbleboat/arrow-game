import React from 'react';
import {Text, TextProps} from 'react-native';
import {colors, MAX_FONT_SCALE, typography} from '../../theme';

export type TextVariant = keyof typeof typography;

type Props = TextProps & {
  variant?: TextVariant;
  color?: string;
};

export const AppText = ({
  variant = 'body',
  color = colors.text,
  style,
  children,
  ...rest
}: Props) => (
  <Text
    maxFontSizeMultiplier={MAX_FONT_SCALE}
    style={[typography[variant], {color}, style]}
    {...rest}>
    {children}
  </Text>
);
