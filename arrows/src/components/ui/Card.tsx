import React from 'react';
import {StyleSheet, View, type StyleProp, type ViewStyle} from 'react-native';
import {colors, radii} from '../../theme';

type Props = {
  children: React.ReactNode;
  deep?: boolean;
  bordered?: boolean;
  largeRadius?: boolean;
  style?: StyleProp<ViewStyle>;
};

export const Card = ({
  children,
  deep = false,
  bordered = false,
  largeRadius = false,
  style,
}: Props) => (
  <View
    style={[
      styles.base,
      {
        backgroundColor: deep ? colors.surfaceDeep : colors.surface,
        borderRadius: largeRadius ? radii.cardLg : radii.card,
        borderWidth: bordered ? 1 : 0,
        borderColor: bordered ? colors.border : 'transparent',
      },
      style,
    ]}>
    {children}
  </View>
);

const styles = StyleSheet.create({
  base: {
    padding: 20,
  },
});
