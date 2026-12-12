import React, {useMemo, useState} from 'react';
import {
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import OutOfLivesSheet from '../components/game/OutOfLivesSheet';
import {ChevronLeftIcon, StarIcon} from '../components/icons/Icons';
import {AppText, Card, LivesPill} from '../components/ui';
import {CHAPTER_SIZE, ECONOMY, getChapterMeta, LIVES_CONFIG} from '../config/game';
import {useAppState} from '../context/AppContext';
import type {RootStackParamList} from '../navigation/types';
import {colors} from '../theme';

const LevelsScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {state} = useAppState();
  const {width: screenWidth} = useWindowDimensions();

  const currentChapterIdx = Math.floor(
    (state.highestUnlockedLevel - 1) / CHAPTER_SIZE,
  );
  const [chapterIndex, setChapterIndex] = useState(currentChapterIdx);
  const [livesSheetLevel, setLivesSheetLevel] = useState<number | null>(null);
  const [showLivesSheet, setShowLivesSheet] = useState(false);

  const meta = getChapterMeta(chapterIndex);
  const maxChapterStars = CHAPTER_SIZE * 3;

  const levels = useMemo(
    () =>
      Array.from({length: CHAPTER_SIZE}, (_, i) => meta.startLevel + i),
    [meta.startLevel],
  );

  const earnedStars = useMemo(
    () =>
      levels.reduce(
        (sum, lvl) => sum + (state.starsByLevel[lvl] ?? 0),
        0,
      ),
    [levels, state.starsByLevel],
  );

  // Keep 4 columns fitting 360dp phones comfortably while preserving ~72dp nodes.
  const horizontalPad = 20;
  const colGap = 10;
  const nodeSize = Math.min(
    72,
    Math.floor((screenWidth - horizontalPad * 2 - colGap * 3) / 4),
  );
  const progressPct = Math.min(1, earnedStars / maxChapterStars);

  return (
    <SafeAreaView edges={['top']} style={styles.root}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity
            activeOpacity={0.75}
            disabled={chapterIndex === 0}
            onPress={() => setChapterIndex(idx => Math.max(0, idx - 1))}
            accessibilityLabel="Previous chapter"
            style={[
              styles.navCircle,
              chapterIndex === 0 && styles.navDisabled,
            ]}>
            <ChevronLeftIcon size={20} color={colors.text} />
          </TouchableOpacity>

          <View style={styles.headerTitleWrap}>
            <AppText variant="h2" color={colors.text}>
              {meta.title}
            </AppText>
            <AppText variant="caption" color={colors.textMuted}>
              {meta.name} · {earnedStars} of {maxChapterStars} stars
            </AppText>
          </View>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => setChapterIndex(idx => idx + 1)}
            accessibilityLabel="Next chapter"
            style={styles.navCircle}>
            <View style={styles.chevronFlip}>
              <ChevronLeftIcon size={20} color={colors.text} />
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.progressRow}>
          <View style={styles.progressTrack}>
            <View
              style={[styles.progressFill, {width: `${progressPct * 100}%`}]}
            />
          </View>
          <LivesPill
            lives={state.lives}
            livesUpdatedAt={state.livesUpdatedAt}
            onPress={() => {
              if (state.lives < LIVES_CONFIG.maxLives) {
                setLivesSheetLevel(null);
                setShowLivesSheet(true);
              }
            }}
          />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {paddingHorizontal: horizontalPad},
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={[styles.grid, {gap: colGap}]}>
          {levels.map(lvl => {
            const unlocked = lvl <= state.highestUnlockedLevel;
            const isCurrent = lvl === state.currentLevel;
            const stars = state.starsByLevel[lvl] ?? 0;
            const completed = stars > 0;

            return (
              <TouchableOpacity
                key={lvl}
                activeOpacity={0.8}
                disabled={!unlocked}
                onPress={() => {
                  if (state.lives <= 0) {
                    setLivesSheetLevel(lvl);
                    setShowLivesSheet(true);
                    return;
                  }
                  navigation.navigate('Game', {mode: 'level', levelId: lvl});
                }}
                style={[
                  styles.node,
                  {
                    width: nodeSize,
                    height: nodeSize,
                    borderRadius: nodeSize / 2,
                    backgroundColor: isCurrent
                      ? colors.primary
                      : unlocked
                        ? colors.surface
                        : colors.surfaceDeep,
                    borderWidth: isCurrent ? 3 : 0,
                    borderColor: isCurrent ? colors.accent : 'transparent',
                  },
                ]}>
                <AppText
                  variant="h3"
                  color={unlocked ? colors.text : colors.lockedText}>
                  {lvl}
                </AppText>
                {completed ? (
                  <View style={styles.nodeStars}>
                    {[1, 2, 3].map(idx => (
                      <StarIcon
                        key={idx}
                        size={10}
                        color={stars >= idx ? colors.accent : colors.border}
                        filled={stars >= idx}
                      />
                    ))}
                  </View>
                ) : null}
              </TouchableOpacity>
            );
          })}
        </View>

        <Card style={styles.footerCard}>
          <AppText variant="bodyBold" color={colors.text}>
            Chapter {chapterIndex + 2} unlocks at level {meta.endLevel + 1}
          </AppText>
          <AppText
            variant="caption"
            color={colors.textMuted}
            style={styles.footerSub}>
            Reward: {ECONOMY.chapterUnlockRewardCoins} coins on chapter clear
          </AppText>
        </Card>
      </ScrollView>

      <OutOfLivesSheet
        visible={showLivesSheet}
        mode="lives"
        onClose={() => {
          setShowLivesSheet(false);
          setLivesSheetLevel(null);
        }}
        onUnlocked={() => {
          const lvl = livesSheetLevel;
          setShowLivesSheet(false);
          setLivesSheetLevel(null);
          if (lvl !== null) {
            navigation.navigate('Game', {mode: 'level', levelId: lvl});
          }
        }}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 14,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  navCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navDisabled: {
    opacity: 0.35,
  },
  chevronFlip: {
    transform: [{rotate: '180deg'}],
  },
  headerTitleWrap: {
    flex: 1,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 12,
  },
  progressTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  progressFill: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.accent,
  },
  scrollContent: {
    paddingTop: 6,
    paddingBottom: 24,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  node: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  nodeStars: {
    flexDirection: 'row',
    gap: 2,
    marginTop: 2,
  },
  footerCard: {
    marginTop: 20,
    paddingVertical: 16,
    paddingHorizontal: 18,
  },
  footerSub: {
    marginTop: 4,
  },
});

export default LevelsScreen;
