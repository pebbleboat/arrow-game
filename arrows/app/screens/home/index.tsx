import React from 'react';
import {View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import AdBanner from '../../ads/AdBanner';
import Button from '../../shared/buttons';
import Heading from '../../shared/Heading';
import {SvgArrowUp} from '../../svgs';
import ScreenNames from '../../utils/ScreenNames';
import tw from '../../utils/tailwind';
import useHook from './useHook';

type RootStackParamList = {
  [ScreenNames.HOME]: undefined;
  [ScreenNames.LEVEL]: {levelId: number};
};

type Props = NativeStackScreenProps<
  RootStackParamList,
  typeof ScreenNames.HOME
>;

const Home = ({navigation}: Props) => {
  const {currentLevel, onPlay} = useHook(navigation);

  return (
    <SafeAreaView edges={['bottom']} style={tw`flex-1 bg-white`}>
      <View style={tw`flex-1 justify-center items-center p-6`}>
        <View style={tw`flex-row items-center mb-2`}>
          <SvgArrowUp
            width={28}
            height={28}
            color={tw.color('primary')}
            style={{transform: [{rotate: '-45deg'}]}}
          />
          <Heading size="3xl" type="bold">
            rrows
          </Heading>
        </View>
        <Heading size="lg" type="medium" className="text-[#6C7FD8] mb-16">
          Level {currentLevel}
        </Heading>
        <Button
          action={onPlay}
          btnName="Play"
          variant="primary"
          className="w-4/5 rounded-full h-14 bg-[#6C7FD8] border-[#6C7FD8]"
          styleBtnName="text-base font-semibold text-white"
        />
      </View>
      <AdBanner />
    </SafeAreaView>
  );
};

export default Home;
