import React, { FC, PropsWithChildren } from 'react';
import { Text } from 'react-native';
import tw from '../utils/tailwind';
export interface IHeading {
  size?: 'xs' | 'sm' | 'base' | 'lg' | 'xl' | '2xl' | '3xl';
  type?: 'light' | 'normal' | 'medium' | 'semibold' | 'bold' | 'black';
  color?: 'primary' | 'secondary' | 'tertiary' | 'brand' | 'white' | 'black';
  className?: string;
}
const Heading: FC<PropsWithChildren<IHeading>> = ({
  children,
  size,
  type,
  color = 'primary',
  className,
  ...rest
}) => {
  return (
    <Text
      style={tw.style(`text-${size} font-${type} text-${color}`, className)}
      {...rest}
    >
      {children}
    </Text>
  );
};

export default Heading;
