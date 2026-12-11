import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {BackHandler, StyleSheet, TouchableOpacity, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {
  fetchDailyHint,
  fetchDailyLevel,
  fetchHint,
  fetchLevel,
} from '../../app/api/levels';
import {
  clearAhead,
  isPathClear,
  removeArrow,
} from '../../app/game/engine/pathfinding';
import type {
  GameStatus,
  Level,
  PlayArrow,
} from '../../app/game/engine/types';
import Board from '../components/game/Board';
import GameTimer from '../components/game/GameTimer';
import LevelCompleteModal from '../components/game/LevelCompleteModal';
import OutOfHeartsSheet from '../components/game/OutOfHeartsSheet';
import {
  AlertIcon,
  BellIcon,
  ChevronLeftIcon,
  HeartIcon,
  HintIcon,
  RestartIcon,
} from '../components/icons/Icons';
import {AppText, PillButton, ThemedDialog} from '../components/ui';
import {
  calculateStars,
  ECONOMY,
  getDifficulty,
  LIVES_CONFIG,
  NOTIFICATION_CONFIG,
} from '../config/game';
import {useAppActions, useAppState} from '../context/AppContext';
import type {RootStackParamList} from '../navigation/types';
import {adService} from '../services/adService';
import {analytics} from '../services/analytics';
import {feedback} from '../services/feedback';
import {notificationsService} from '../services/notifications';
import {colors, radii} from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Game'>;
type GameDialogType =
  | 'leave'
  | 'restartConfirm'
  | 'dailyRestartBlocked'
  | 'notify'
  | 'noHints'
  | 'adNotReady'
  | null;

const GameScreen = ({navigation, route}: Props) => {
  const params = route.params;
  const isDaily = params.mode === 'daily';
  const levelId = params.mode === 'level' ? params.levelId : 0;
  const dateKey = params.mode === 'daily' ? params.dateKey : '';

  const {state} = useAppState();
  const {
    completeLevel,
    completeDaily,
    doubleDailyReward,
    consumeHintInventory,
    spendCoinsForHint,
    spendCoinsForLivesRefill,
    consumeGlobalLife,
    grantLives,
    markDailyFailed,
    unlockDailyAttempt,
    recordInterstitialShown,
    setNotificationsEnabled,
    markNotificationPrompted,
  } = useAppActions();

  const [level, setLevel] = useState<Level | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [arrows, setArrows] = useState<PlayArrow[]>([]);
  const [hearts, setHearts] = useState(3);
  const [status, setStatus] = useState<GameStatus>('playing');
  const [exitingIds, setExitingIds] = useState<string[]>([]);
  const [hintId, setHintId] = useState<string | null>(null);
  const [removed, setRemoved] = useState<string[]>([]);
  const [bumpingId, setBumpingId] = useState<string | null>(null);
  const [bumpDistance, setBumpDistance] = useState(0);
  const [movesCount, setMovesCount] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [combo, setCombo] = useState(0);
  const [startTimestamp, setStartTimestamp] = useState(() => Date.now());
  const [completionMs, setCompletionMs] = useState<number | null>(null);
  const [earnedStars, setEarnedStars] = useState<1 | 2 | 3>(3);
  const [coinsEarned, setCoinsEarned] = useState(0);
  const [dailyDoubled, setDailyDoubled] = useState(false);
  const [dialog, setDialog] = useState<GameDialogType>(null);
  const [rewardedReady, setRewardedReady] = useState(() =>
    adService.isRewardedReady(),
  );

  const progressWidth = useSharedValue(0);
  const [trackW, setTrackW] = useState(0);
  const comboScale = useSharedValue(1);
  const startRef = useRef(Date.now());
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    return adService.subscribeRewardedReady(setRewardedReady);
  }, []);

    const initFromLevel = useCallback(
    (lvl: Level) => {
      const now = Date.now();
      wonHandledRef.current = false;
      startRef.current = now;
      setStartTimestamp(now);
      setArrows(lvl.arrows);
      setHearts(lvl.maxHearts ?? 3);
      setStatus('playing');
      setExitingIds([]);
      setHintId(null);
      setRemoved([]);
      setBumpingId(null);
      setBumpDistance(0);
      setMovesCount(0);
      setMistakes(0);
      setHintsUsed(0);
      setCombo(0);
      setCompletionMs(null);
      setDailyDoubled(false);

      if (isDaily) {
        analytics.log('daily_started', {dateKey});
      } else {
        analytics.log('level_start', {level: levelId});
      }
    },
    [dateKey, isDaily, levelId],
  );

  const loadBoard = useCallback(async () => {
    try {
      setLoadError(false);
      const data = isDaily
        ? await fetchDailyLevel(dateKey)
        : await fetchLevel(levelId);
      setLevel(data);
      initFromLevel(data);
    } catch {
      setLoadError(true);
    }
  }, [dateKey, initFromLevel, isDaily, levelId]);

  useEffect(() => {
    loadBoard();
  }, [loadBoard]);

  const confirmLeave = useCallback(() => {
    if (status !== 'playing') {
      navigation.goBack();
      return true;
    }
    setDialog('leave');
    return true;
  }, [navigation, status]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', confirmLeave);
    return () => sub.remove();
  }, [confirmLeave]);

  const totalArrows = level?.arrows.length ?? 0;
  const maxHearts = level?.maxHearts ?? 3;
  const difficulty = getDifficulty(totalArrows);
  const levelLabel = isDaily ? 'Daily Puzzle' : `Level ${levelId}`;

  useEffect(() => {
    const pct = totalArrows > 0 ? removed.length / totalArrows : 0;
    progressWidth.value = withTiming(trackW * pct, {duration: 280});
  }, [progressWidth, removed.length, totalArrows, trackW]);

  const progressStyle = useAnimatedStyle(() => ({
    width: progressWidth.value,
  }));

  const comboAnimStyle = useAnimatedStyle(() => ({
    transform: [{scale: comboScale.value}],
  }));

  const triggerComboPulse = useCallback(() => {
    comboScale.value = withSequence(
      withSpring(1.22, {damping: 8, stiffness: 260}),
      withSpring(1, {damping: 12, stiffness: 200}),
    );
  }, [comboScale]);

  const onTap = useCallback(
    (arrowId: string) => {
      if (status !== 'playing' || !level) {
        return;
      }
      if (exitingIds.includes(arrowId) || bumpingId === arrowId) {
        return;
      }
      const arrow = arrows.find(a => a.id === arrowId);
      if (!arrow) {
        return;
      }

      setMovesCount(prev => prev + 1);

      if (!isPathClear(arrow, arrows, level.rows, level.cols, exitingIds)) {
        feedback.playWrong(
          stateRef.current.settings.soundEnabled,
          stateRef.current.settings.hapticsEnabled,
        );
        setCombo(0);
        setMistakes(prev => prev + 1);
        setBumpDistance(
          clearAhead(arrow, arrows, level.rows, level.cols, exitingIds),
        );
        setBumpingId(arrowId);
        return;
      }

      const nextCombo = combo + 1;
      feedback.playClear(
        nextCombo,
        stateRef.current.settings.soundEnabled,
        stateRef.current.settings.hapticsEnabled,
      );
      setCombo(nextCombo);
      if (nextCombo >= 2) {
        triggerComboPulse();
      }
      setExitingIds(prev => [...prev, arrowId]);
    },
    [arrows, bumpingId, combo, exitingIds, level, status, triggerComboPulse],
  );

  const wonHandledRef = useRef(false);

  const onExitComplete = useCallback((arrowId: string) => {
    setExitingIds(prev => prev.filter(id => id !== arrowId));
    setRemoved(prev => [...prev, arrowId]);
    setArrows(prevArrows => removeArrow(prevArrows, arrowId));
  }, []);

  useEffect(() => {
    if (!level || status !== 'playing' || arrows.length > 0 || wonHandledRef.current) {
      return;
    }
    wonHandledRef.current = true;
    const elapsed = Date.now() - startRef.current;
    const stars = calculateStars({
      difficulty,
      elapsedMs: elapsed,
      mistakes,
      hintsUsed,
    });
    setCompletionMs(elapsed);
    setEarnedStars(stars);
    setStatus('won');
    feedback.playWin(
      stateRef.current.settings.soundEnabled,
      stateRef.current.settings.hapticsEnabled,
    );

    if (isDaily) {
      const wasDoneToday =
        stateRef.current.streak.lastDailyCompletedDate === dateKey;
      completeDaily(dateKey, elapsed, movesCount);
      setCoinsEarned(wasDoneToday ? 0 : ECONOMY.dailyRewardCoins);
      notificationsService.syncAfterDailyCompletion(
        stateRef.current.settings.notificationsEnabled,
      );
      analytics.log('daily_completed', {
        dateKey,
        timeMs: elapsed,
        stars,
      });
      if (!wasDoneToday) {
        analytics.log('streak_updated', {
          streak: stateRef.current.streak.streak + 1,
        });
      }
    } else {
      completeLevel(levelId, stars, elapsed, movesCount);
      setCoinsEarned(ECONOMY.levelCoinsByStars[stars]);
      analytics.log('level_complete', {
        level: levelId,
        timeMs: elapsed,
        stars,
        mistakes,
        hints: hintsUsed,
      });
    }

    const completedAfterWin = stateRef.current.completedLevelsCount + (isDaily ? 0 : 1);
    if (
      !stateRef.current.notificationPrompted &&
      (isDaily ||
        completedAfterWin >= NOTIFICATION_CONFIG.promptAfterCompletedLevels)
    ) {
      markNotificationPrompted();
      setTimeout(() => {
        setDialog('notify');
      }, 650);
    }
  }, [
    arrows.length,
    completeDaily,
    completeLevel,
    dateKey,
    difficulty,
    hintsUsed,
    isDaily,
    level,
    levelId,
    markNotificationPrompted,
    mistakes,
    movesCount,
    setNotificationsEnabled,
    status,
  ]);

  const onBumpComplete = useCallback((arrowId: string) => {
    setBumpingId(null);
    setArrows(prev =>
      prev.map(a => (a.id === arrowId ? {...a, error: true} : a)),
    );
    setHearts(prevHearts => prevHearts - 1);
    setTimeout(() => {
      setArrows(prev =>
        prev.map(a => (a.id === arrowId ? {...a, error: false} : a)),
      );
    }, 600);
  }, []);

  useEffect(() => {
    if (status === 'playing' && hearts <= 0) {
      setStatus('lost');
      if (isDaily) {
        markDailyFailed(dateKey);
      } else {
        consumeGlobalLife();
      }
      analytics.log('level_fail', {
        level: isDaily ? 0 : levelId,
        remaining: arrows.length,
      });
    }
  }, [
    arrows.length,
    consumeGlobalLife,
    dateKey,
    hearts,
    isDaily,
    levelId,
    markDailyFailed,
    status,
  ]);

  const revealHint = useCallback(async () => {
    if (!level) {
      return;
    }
    setHintsUsed(prev => prev + 1);
    analytics.log('hint_used', {level: isDaily ? 0 : levelId});
    try {
      const id = isDaily
        ? await fetchDailyHint(dateKey, removed)
        : await fetchHint(levelId, removed);
      if (id) {
        setHintId(id);
        setTimeout(() => setHintId(null), 1400);
        return;
      }
    } catch {
      // Fall back to scanning current board.
    }
    const solvable = arrows.find(a =>
      isPathClear(a, arrows, level.rows, level.cols, exitingIds),
    );
    if (solvable) {
      setHintId(solvable.id);
      setTimeout(() => setHintId(null), 1400);
    }
  }, [arrows, dateKey, exitingIds, isDaily, level, levelId, removed]);

  const onPressHint = useCallback(() => {
    if (status !== 'playing' || bumpingId || !level) {
      return;
    }
    if (consumeHintInventory()) {
      revealHint();
      return;
    }
    if (rewardedReady) {
      adService.showRewarded(() => {
        revealHint();
      });
      return;
    }
    if (spendCoinsForHint()) {
      revealHint();
      return;
    }
    setDialog('noHints');
  }, [
    bumpingId,
    consumeHintInventory,
    level,
    revealHint,
    rewardedReady,
    spendCoinsForHint,
    status,
  ]);

  const revivePlayer = useCallback(() => {
    setHearts(1);
    setStatus('playing');
    setArrows(prev => prev.map(a => (a.error ? {...a, error: false} : a)));
  }, []);

  const onWatchAdRevive = useCallback(async () => {
    analytics.log('revive_ad_shown', {level: isDaily ? 0 : levelId});
    const earned = await adService.showRewarded(() => {
      analytics.log('revive_ad_completed', {level: isDaily ? 0 : levelId});
      if (isDaily) {
        unlockDailyAttempt();
      } else {
        grantLives(LIVES_CONFIG.adRewardLives);
      }
      revivePlayer();
    });
    if (!earned) {
      setDialog('adNotReady');
    }
  }, [grantLives, isDaily, levelId, revivePlayer, unlockDailyAttempt]);

  const onSpendCoinsRevive = useCallback(() => {
    if (spendCoinsForLivesRefill()) {
      revivePlayer();
    }
  }, [revivePlayer, spendCoinsForLivesRefill]);

  const onRestart = useCallback(() => {
    if (level) {
      initFromLevel(level);
    }
  }, [initFromLevel, level]);

  const onPressTopRestart = useCallback(() => {
    if (status !== 'playing' || mistakes === 0) {
      onRestart();
      return;
    }
    if (isDaily) {
      setDialog('dailyRestartBlocked');
      return;
    }
    setDialog('restartConfirm');
  }, [isDaily, mistakes, onRestart, status]);

  const onRestartOrExit = useCallback(() => {
    if (isDaily || state.lives <= 0) {
      navigation.goBack();
      return;
    }
    onRestart();
  }, [isDaily, navigation, onRestart, state.lives]);

  const onNext = useCallback(async () => {
    if (isDaily) {
      navigation.navigate('DailyStreak');
      return;
    }
    const shown = await adService.showInterstitialIfAllowed({
      completedLevel: levelId,
      isDaily: false,
      removeAds: state.removeAds,
      levelsSinceLastInterstitial: state.adCounters.levelsSinceLastInterstitial,
      lastInterstitialShownAt: state.adCounters.lastInterstitialShownAt,
      now: Date.now(),
    });
    if (shown) {
      recordInterstitialShown(Date.now());
    }
    navigation.replace('Game', {mode: 'level', levelId: levelId + 1});
  }, [
    isDaily,
    levelId,
    navigation,
    recordInterstitialShown,
    state.adCounters.lastInterstitialShownAt,
    state.adCounters.levelsSinceLastInterstitial,
    state.removeAds,
  ]);

  const onDoubleDaily = useCallback(async () => {
    if (dailyDoubled) {
      return;
    }
    await adService.showRewarded(() => {
      doubleDailyReward(ECONOMY.dailyRewardCoins);
      setCoinsEarned(prev => prev + ECONOMY.dailyRewardCoins);
      setDailyDoubled(true);
    });
  }, [dailyDoubled, doubleDailyReward]);

  const onShare = useCallback(() => {
    analytics.log('share_tapped', {level: isDaily ? 0 : levelId});
  }, [isDaily, levelId]);

  const hintLabel = useMemo(() => {
    if (state.hints > 0) {
      return `Hint · ${state.hints}`;
    }
    if (rewardedReady) {
      return 'Hint · Ad';
    }
    return `Hint · ${ECONOMY.hintCostCoins}`;
  }, [rewardedReady, state.hints]);

  if (loadError) {
    return (
      <SafeAreaView style={styles.centerRoot}>
        <AppText variant="h2">Could not load puzzle</AppText>
        <PillButton label="Retry" onPress={loadBoard} style={styles.retryBtn} />
      </SafeAreaView>
    );
  }

  if (!level) {
    return (
      <SafeAreaView style={styles.centerRoot}>
        <AppText variant="body" color={colors.textMuted}>
          Loading {levelLabel}…
        </AppText>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        <View style={styles.topBar}>
          <View style={styles.leftActions}>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={confirmLeave}
              accessibilityLabel="Back"
              style={styles.circleBtn}>
              <ChevronLeftIcon size={20} color={colors.text} />
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={onPressTopRestart}
              accessibilityLabel="Restart level"
              style={styles.circleBtn}>
              <RestartIcon size={18} color={colors.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.centerInfo}>
            <AppText variant="buttonSmall" color={colors.text}>
              {isDaily ? 'Daily' : `Level ${levelId}`} · {difficulty}
            </AppText>
            <View style={styles.heartsRow}>
              {Array.from({length: maxHearts}).map((_, i) => (
                <HeartIcon
                  key={i}
                  size={18}
                  color={i < hearts ? colors.danger : colors.border}
                  filled={i < hearts}
                />
              ))}
            </View>
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={onPressHint}
            style={styles.hintPill}>
            <HintIcon size={16} color={colors.accent} />
            <AppText variant="captionBold" color={colors.accent}>
              {hintLabel}
            </AppText>
          </TouchableOpacity>
        </View>

        <View
          style={styles.progressTrack}
          onLayout={e => setTrackW(e.nativeEvent.layout.width)}>
          <Animated.View style={[styles.progressFill, progressStyle]} />
        </View>
      </View>

      <View style={styles.boardWrap}>
        <Board
          key={isDaily ? `daily-${dateKey}` : `level-${levelId}`}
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

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <AppText variant="caption" color={colors.textMuted}>
            Time
          </AppText>
          <GameTimer
            running={status === 'playing'}
            startTimestamp={startTimestamp}
          />
        </View>

        <View style={styles.statCard}>
          <AppText variant="caption" color={colors.textMuted}>
            Moves
          </AppText>
          <AppText variant="stat" color={colors.text}>
            {movesCount}
          </AppText>
        </View>

        <View style={styles.statCard}>
          <AppText variant="caption" color={colors.textMuted}>
            Combo
          </AppText>
          <Animated.View style={comboAnimStyle}>
            <AppText variant="stat" color={colors.accent}>
              x{Math.max(1, combo)}
            </AppText>
          </Animated.View>
        </View>
      </View>

      <OutOfHeartsSheet
        visible={status === 'lost'}
        isDaily={isDaily}
        remainingArrows={arrows.length}
        levelLabel={levelLabel}
        globalLives={state.lives}
        livesUpdatedAt={state.livesUpdatedAt}
        rewardedReady={rewardedReady}
        coins={state.coins}
        onWatchAdRevive={onWatchAdRevive}
        onSpendCoinsRevive={onSpendCoinsRevive}
        onRestartOrExit={onRestartOrExit}
      />

      {status === 'won' && completionMs !== null ? (
        <LevelCompleteModal
          visible
          titleLabel={`${levelLabel} · ${difficulty}`}
          stars={earnedStars}
          elapsedMs={completionMs}
          bestTimeMs={
            isDaily ? completionMs : state.bestTimeByLevel[levelId] ?? completionMs
          }
          coinsEarned={coinsEarned}
          streakDays={state.streak.streak}
          primaryLabel={isDaily ? 'View Streak' : 'Next Level'}
          onPrimary={onNext}
          onReplay={onRestart}
          onShare={onShare}
          canDoubleDaily={isDaily && !dailyDoubled && rewardedReady}
          onDoubleDaily={onDoubleDaily}
        />
      ) : null}

      <ThemedDialog
        visible={dialog === 'leave'}
        title={isDaily && mistakes > 0 ? 'Leave daily puzzle?' : 'Leave puzzle?'}
        message={
          mistakes === 0
            ? 'Your progress on this board will be lost.'
            : isDaily
              ? "You've already used a heart on today's Daily puzzle. Leaving now ends today's free attempt."
              : "You've already lost a heart on this board. Leaving now costs 1 life."
        }
        icon={<AlertIcon size={28} color={colors.danger} />}
        secondaryLabel="Stay"
        secondaryVariant="outline"
        onSecondary={() => setDialog(null)}
        primaryLabel="Leave"
        primaryVariant="danger"
        onPrimary={() => {
          setDialog(null);
          if (mistakes > 0) {
            if (isDaily) {
              markDailyFailed(dateKey);
            } else {
              consumeGlobalLife();
            }
          }
          navigation.goBack();
        }}
        onDismiss={() => setDialog(null)}
      />

      <ThemedDialog
        visible={dialog === 'restartConfirm'}
        title="Restart level?"
        message="You've already lost a heart on this board. Restarting costs 1 life."
        icon={<AlertIcon size={28} color={colors.danger} />}
        secondaryLabel="Cancel"
        secondaryVariant="outline"
        onSecondary={() => setDialog(null)}
        primaryLabel="Restart"
        primaryVariant="danger"
        onPrimary={() => {
          setDialog(null);
          consumeGlobalLife();
          if (stateRef.current.lives <= 1) {
            navigation.goBack();
            return;
          }
          onRestart();
        }}
        onDismiss={() => setDialog(null)}
      />

      <ThemedDialog
        visible={dialog === 'dailyRestartBlocked'}
        title="Restart unavailable"
        message="Daily puzzles can't be restarted for free after a mistake. Finish this attempt or continue with an ad if you run out of hearts."
        icon={<AlertIcon size={28} color={colors.accent} />}
        primaryLabel="Got it"
        primaryVariant="accent"
        onPrimary={() => setDialog(null)}
      />

      <ThemedDialog
        visible={dialog === 'notify'}
        title="Daily streak reminder"
        message="Get one gentle reminder before midnight if you have not played today?"
        icon={<BellIcon size={28} color={colors.accent} />}
        secondaryLabel="Not now"
        secondaryVariant="outline"
        onSecondary={() => {
          setDialog(null);
          analytics.log('notification_opt_in', {granted: false});
        }}
        primaryLabel="Enable"
        primaryVariant="accent"
        onPrimary={async () => {
          setDialog(null);
          const granted = await notificationsService.enableDailyReminder(
            isDaily,
          );
          setNotificationsEnabled(granted);
          analytics.log('notification_opt_in', {granted});
        }}
        onDismiss={() => {
          setDialog(null);
          analytics.log('notification_opt_in', {granted: false});
        }}
      />

      <ThemedDialog
        visible={dialog === 'noHints'}
        title="No hints left"
        message={`Need ${ECONOMY.hintCostCoins} coins or a rewarded ad to get another hint.`}
        icon={<HintIcon size={28} color={colors.accent} />}
        primaryLabel="Got it"
        primaryVariant="accent"
        onPrimary={() => setDialog(null)}
      />

      <ThemedDialog
        visible={dialog === 'adNotReady'}
        title="Ad not ready"
        message="Please try again in a moment."
        icon={<AlertIcon size={28} color={colors.primaryLight} />}
        primaryLabel="OK"
        primaryVariant="accent"
        onPrimary={() => setDialog(null)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  centerRoot: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  retryBtn: {
    marginTop: 16,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 6,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  leftActions: {
    flexDirection: 'row',
    gap: 8,
  },
  circleBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerInfo: {
    alignItems: 'center',
    flex: 1,
    paddingHorizontal: 6,
  },
  heartsRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 4,
  },
  hintPill: {
    minHeight: 48,
    borderRadius: radii.pill(48),
    borderWidth: 1.5,
    borderColor: colors.accent,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.surface,
    marginTop: 12,
    overflow: 'hidden',
  },
  progressFill: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.accent,
  },
  boardWrap: {
    flex: 1,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 14,
    paddingTop: 6,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 20,
    paddingVertical: 10,
    alignItems: 'center',
  },
});

export default GameScreen;
