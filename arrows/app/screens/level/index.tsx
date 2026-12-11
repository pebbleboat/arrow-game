import React, {useEffect, useState} from 'react';
import {TouchableOpacity, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import AdBanner from '../../ads/AdBanner';
import Button from '../../shared/buttons';
import Heading from '../../shared/Heading';
import Loader from '../../shared/Loader';
import {SvgChevronLeft, SvgHeart, SvgHint, SvgRestart} from '../../svgs';
import ScreenNames from '../../utils/ScreenNames';
import tw from '../../utils/tailwind';
import Board from './Board';
import LevelCompleteOverlay from './LevelCompleteOverlay';
import useHook from './useHook';

type RootStackParamList = {
  [ScreenNames.HOME]: undefined;
  [ScreenNames.LEVEL]: {levelId: number};
};

type Props = NativeStackScreenProps<
  RootStackParamList,
  typeof ScreenNames.LEVEL
>;

const ERROR_COLOR = '#EF4444';
const ACCENT = '#6C7FD8';
const ACCENT_BG = '#EEF0FB';

const AnimatedProgress = ({progress}: {progress: number}) => {
  const [trackW, setTrackW] = useState(0);
  const fillW = useSharedValue(0);

  useEffect(() => {
    fillW.value = withTiming((trackW * progress) / 100, {duration: 320});
  }, [progress, trackW, fillW]);

  const style = useAnimatedStyle(() => ({
    width: fillW.value,
  }));

  return (
    <View
      style={tw`h-1.5 bg-[${ACCENT_BG}] rounded-full mt-4 overflow-hidden`}
      onLayout={e => setTrackW(e.nativeEvent.layout.width)}>
      <Animated.View style={[tw`h-1.5 bg-[#6C7FD8] rounded-full`, style]} />
    </View>
  );
};

const Level = ({navigation, route}: Props) => {
  const levelId = route.params?.levelId ?? 1;
  const {
    level,
    isLoading,
    isError,
    refetch,
    arrows,
    hearts,
    maxHearts,
    status,
    exitingIds,
    hintId,
    bumpingId,
    bumpDistance,
    completionMs,
    difficulty,
    totalArrows,
    clearedCount,
    hintRequiresAd,
    hintAdReady,
    canReviveWithAd,
    onTap,
    onExitComplete,
    onBumpComplete,
    onRestart,
    onHint,
    onRevive,
    onNext,
    onHome,
  } = useHook(navigation, levelId);

  if (isLoading || (!level && !isError)) {
    return (
      <View style={tw`flex-1 bg-white items-center justify-center`}>
        <Loader size={40} color={ACCENT} />
        <Heading size="sm" type="medium" className={`text-[${ACCENT}] mt-3`}>
          Loading level {levelId}…
        </Heading>
      </View>
    );
  }

  if (isError || !level) {
    return (
      <View style={tw`flex-1 bg-white items-center justify-center px-8 gap-y-4`}>
        <Heading size="lg" type="semibold" color="secondary">
          Couldn't load level
        </Heading>
        <Heading size="sm" type="medium" className="text-center text-gray-500">
          Something went wrong while loading this level.
        </Heading>
        <Button action={() => refetch()} btnName="Retry" variant="primary" />
        <Button action={onHome} btnName="Home" variant="outlined" />
      </View>
    );
  }

  const progress = totalArrows > 0 ? (clearedCount / totalArrows) * 100 : 0;

  return (
    <View style={tw`flex-1 bg-white`}>
      <View style={tw`px-4 pt-14 pb-2`}>
        <View style={tw`flex-row items-center`}>
          <View style={tw`flex-row gap-x-2`}>
            <TouchableOpacity
              onPress={onHome}
              style={tw`w-10 h-10 rounded-full bg-[${ACCENT_BG}] items-center justify-center`}>
              <SvgChevronLeft width={20} height={20} color={ACCENT} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onRestart}
              style={tw`w-10 h-10 rounded-full bg-[${ACCENT_BG}] items-center justify-center`}>
              <SvgRestart width={18} height={18} color={ACCENT} />
            </TouchableOpacity>
          </View>

          <View style={tw`flex-1 items-center`}>
            <Heading size="sm" type="bold" className={`text-[${ACCENT}]`}>
              {difficulty}
            </Heading>
            <View style={tw`flex-row gap-x-1 mt-1`}>
              {Array.from({length: maxHearts}).map((_, i) => (
                <SvgHeart
                  key={i}
                  width={20}
                  height={20}
                  color={i < hearts ? ERROR_COLOR : '#D0D5DD'}
                  style={{opacity: i < hearts ? 1 : 0.5}}
                />
              ))}
            </View>
          </View>

          <TouchableOpacity
            onPress={onHint}
            style={tw.style(
              `flex-row items-center gap-x-1 bg-[${ACCENT_BG}] px-3 py-2 rounded-full`,
              hintRequiresAd && !hintAdReady && 'opacity-50',
            )}>
            <SvgHint width={16} height={16} color={ACCENT} />
            <Heading size="sm" type="semibold" className={`text-[${ACCENT}]`}>
              {hintRequiresAd ? 'Hint · Ad' : 'Hint'}
            </Heading>
          </TouchableOpacity>
        </View>

        <AnimatedProgress progress={progress} />
      </View>

      <View style={tw`flex-1`}>
        <Board
          key={levelId}
          rows={level.rows}
          cols={level.cols}
          arrows={arrows}
          exitingIds={exitingIds}
          hintId={hintId}
          bumpingId={bumpingId}
          bumpDistance={bumpDistance}
          onTap={onTap}
          onExitComplete={onExitComplete}
          onBumpComplete={onBumpComplete}
        />
      </View>

      {status === 'playing' && (
        <SafeAreaView edges={['bottom']} style={tw`bg-white pt-2`}>
          <AdBanner />
        </SafeAreaView>
      )}

      {status === 'won' && completionMs !== null && (
        <LevelCompleteOverlay
          visible
          levelId={levelId}
          elapsedMs={completionMs}
          onReplay={onRestart}
          onNext={onNext}
        />
      )}

      {status === 'lost' && (
        <SafeAreaView edges={['bottom']} style={tw`gap-y-3 px-4 pb-8`}>
          <Heading size="lg" type="semibold" color="secondary">
            Out of hearts
          </Heading>
          {canReviveWithAd && (
            <Button
              action={onRevive}
              btnName="Watch Ad (+1 Heart)"
              variant="brand"
            />
          )}
          <Button action={onRestart} btnName="Try Again" variant="primary" />
          <Button action={onHome} btnName="Home" variant="outlined" />
        </SafeAreaView>
      )}
    </View>
  );
};

export default Level;
