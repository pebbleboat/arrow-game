import React, {useEffect, useMemo} from 'react';
import {Modal, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Button from '../../shared/buttons';
import Heading from '../../shared/Heading';
import {height, width} from '../../utils/constants';
import tw from '../../utils/tailwind';

const COLORS = [
  '#FFB82D',
  '#6C7FD8',
  '#EF4444',
  '#10B981',
  '#F472B6',
  '#22303E',
  '#FBF31C',
  '#38BDF8',
];

const formatElapsed = (ms: number) => {
  const totalSec = Math.floor(ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  if (min > 0) {
    return `${min}:${sec.toString().padStart(2, '0')}`;
  }
  const tenths = Math.floor((ms % 1000) / 100);
  return `${sec}.${tenths}s`;
};

type ParticleSpec = {
  id: number;
  color: string;
  angle: number;
  speed: number;
  size: number;
  delay: number;
  shape: 'rect' | 'circle';
  originX: number;
  originY: number;
  drift: number;
};

const ConfettiParticle = ({
  color,
  angle,
  speed,
  size,
  delay,
  shape,
  originX,
  originY,
  drift,
}: Omit<ParticleSpec, 'id'>) => {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      delay,
      withTiming(1, {
        duration: 1800 + Math.random() * 900,
        easing: Easing.out(Easing.cubic),
      }),
    );
  }, [delay, progress]);

  const style = useAnimatedStyle(() => {
    const p = progress.value;
    const burst = Math.min(p * 2.8, 1);
    const x = Math.cos(angle) * speed * burst + drift * p;
    const y =
      Math.sin(angle) * speed * burst * 0.65 + p * p * height * 0.55 + p * 40;
    return {
      transform: [
        {translateX: x},
        {translateY: y},
        {rotate: `${p * (180 + Math.abs(drift) * 4)}deg`},
        {scale: 1 - p * 0.25},
      ],
      opacity: Math.max(0, 1 - p * 0.85),
    };
  });

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: originX,
          top: originY,
          width: size,
          height: shape === 'rect' ? size * 0.55 : size,
          backgroundColor: color,
          borderRadius: shape === 'circle' ? size / 2 : 2,
        },
        style,
      ]}
    />
  );
};

const ConfettiBurst = () => {
  const particles = useMemo<ParticleSpec[]>(() => {
    const cx = width / 2;
    const cy = height * 0.38;
    return Array.from({length: 56}, (_, i) => {
      const fromTop = i % 3 === 0;
      return {
        id: i,
        color: COLORS[i % COLORS.length],
        angle: fromTop
          ? -Math.PI / 2 + (Math.random() - 0.5) * 0.8
          : Math.random() * Math.PI * 2,
        speed: 60 + Math.random() * 140,
        size: 5 + Math.random() * 9,
        delay: fromTop ? 200 + Math.random() * 400 : Math.random() * 180,
        shape: Math.random() > 0.45 ? 'rect' : 'circle',
        originX: fromTop ? Math.random() * width : cx + (Math.random() - 0.5) * 24,
        originY: fromTop ? -20 : cy,
        drift: (Math.random() - 0.5) * 60,
      };
    });
  }, []);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {particles.map(p => (
        <ConfettiParticle key={p.id} {...p} />
      ))}
    </View>
  );
};

type Props = {
  visible: boolean;
  levelId: number;
  elapsedMs: number;
  onReplay: () => void;
  onNext: () => void;
};

const LevelCompleteOverlay = ({
  visible,
  levelId,
  elapsedMs,
  onReplay,
  onNext,
}: Props) => {
  const cardScale = useSharedValue(0.88);
  const cardOpacity = useSharedValue(0);

  useEffect(() => {
    if (!visible) {
      cardScale.value = 0.88;
      cardOpacity.value = 0;
      return;
    }
    cardOpacity.value = withTiming(1, {duration: 220});
    cardScale.value = withSpring(1, {damping: 14, stiffness: 160});
  }, [visible, cardOpacity, cardScale]);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: cardOpacity.value,
    transform: [{scale: cardScale.value}],
  }));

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
      <View style={styles.overlay}>
        <ConfettiBurst />

        <SafeAreaView style={styles.safeArea}>
          <Animated.View
            style={[tw`flex-1 w-full items-center justify-center px-8`, cardStyle]}>
            <Text style={styles.emoji}>🎉</Text>
            <Heading size="2xl" type="bold" className="text-brand mt-3 text-center">
              Level Complete!
            </Heading>
            <Heading size="sm" type="medium" className="text-gray-500 mt-1">
              Level {levelId}
            </Heading>

            <View
              style={tw`mt-8 w-full max-w-sm items-center bg-[#EEF0FB] rounded-2xl px-8 py-6`}>
              <Heading size="sm" type="medium" className="text-gray-500">
                Time taken
              </Heading>
              <Heading size="3xl" type="bold" className="text-[#6C7FD8] mt-2">
                {formatElapsed(elapsedMs)}
              </Heading>
            </View>

            <View style={tw`w-full max-w-sm gap-y-3 mt-10`}>
              <Button
                action={onNext}
                btnName="Next Level"
                variant="brand"
                className="h-14 rounded-xl"
                styleBtnName="text-base font-semibold"
              />
              <Button
                action={onReplay}
                btnName="Play Again"
                variant="outlined"
                className="h-14 rounded-xl"
                styleBtnName="text-base font-semibold"
              />
            </View>
          </Animated.View>
        </SafeAreaView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  safeArea: {
    flex: 1,
  },
  emoji: {
    fontSize: 72,
    lineHeight: 80,
  },
});

export default LevelCompleteOverlay;
