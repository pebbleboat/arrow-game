import { View } from 'react-native';
import Divider from '.';
import tw from '../../utils/tailwind';
import Heading, { IHeading } from '../Heading';
import { PropsWithChildren } from 'react';

const DividerWithText = ({
  className,
  textProps,
}: {
  className?: string;
  textProps: PropsWithChildren<IHeading>;
}) => {
  return (
    <View style={tw.style('flex-row items-center justify-between', className)}>
      <Divider variant="tertiary" className='w-[40%]'/>
      <Heading {...textProps}>{textProps.children}</Heading>
      <Divider variant="tertiary" className='w-[40%]'/>
    </View>
  );
};

export default DividerWithText;
