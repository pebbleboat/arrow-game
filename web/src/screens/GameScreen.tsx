import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  fetchDailyHint,
  fetchDailyLevel,
  fetchHint,
  fetchLevel,
} from '@api/levels';
import {
  calculateStars,
  ECONOMY,
  getDifficulty,
  LIVES_CONFIG,
} from '@config/game';
import {clearAhead, isPathClear, removeArrow} from '@engine/pathfinding';
import type {GameStatus, Level, PlayArrow} from '@engine/types';
import {colors} from '@theme/colors';
import {radii} from '@theme/spacing';
import Board from '../components/game/Board';
import GameTimer from '../components/game/GameTimer';
import LevelCompleteModal from '../components/game/LevelCompleteModal';
import OutOfHeartsSheet from '../components/game/OutOfHeartsSheet';
import {
  AlertIcon,
  ChevronLeftIcon,
  HeartIcon,
  HintIcon,
  RestartIcon,
} from '../components/icons/Icons';
import {AppText, PillButton, ThemedDialog} from '../components/ui';
import {useAppActions, useAppState} from '../context/AppContext';
import type {GameRouteParams, NavActions} from '../navigation/types';
import {adService} from '../services/adService';
import {analytics} from '../services/analytics';
import {feedback} from '../services/feedback';

type GameDialogType =
  | 'leave'
  | 'restartConfirm'
  | 'dailyRestartBlocked'
  | 'noHints'
  | 'adNotReady'
  | null;

const GameScreen = ({
  params,
  nav,
}: {
  params: GameRouteParams;
  nav: NavActions;
}) => {
  const isDaily = params.mode === 'daily';
  const levelId = params.mode === 'level' ? params.levelId : 0;
  const dateKey = params.mode === 'daily' ? params.dateKey : '';

  const {state, systemPaused} = useAppState();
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
  const [comboPulseKey, setComboPulseKey] = useState(0);
  const [timerResetKey, setTimerResetKey] = useState(0);
  const [completionMs, setCompletionMs] = useState<number | null>(null);
  const [earnedStars, setEarnedStars] = useState<1 | 2 | 3>(3);
  const [coinsEarned, setCoinsEarned] = useState(0);
  const [dailyDoubled, setDailyDoubled] = useState(false);
  const [dialog, setDialog] = useState<GameDialogType>(null);
  const [rewardedReady, setRewardedReady] = useState(() =>
    adService.isRewardedReady(),
  );

  // Track active play duration excluding YouTube Playables system pause periods.
  const activeMsRef = useRef(0);
  const activeStartRef = useRef<number | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const wonHandledRef = useRef(false);

  const isTimerRunning = status === 'playing' && !systemPaused && dialog === null;

  useEffect(() => {
    if (isTimerRunning) {
      activeStartRef.current = Date.now();
      return () => {
        if (activeStartRef.current !== null) {
          activeMsRef.current += Date.now() - activeStartRef.current;
          activeStartRef.current = null;
        }
      };
    }
    if (activeStartRef.current !== null) {
      activeMsRef.current += Date.now() - activeStartRef.current;
      activeStartRef.current = null;
    }
  }, [isTimerRunning]);

  useEffect(() => adService.subscribeRewardedReady(setRewardedReady), []);

  const initFromLevel = useCallback(
    (lvl: Level) => {
      wonHandledRef.current = false;
      activeMsRef.current = 0;
      activeStartRef.current = Date.now();
      setTimerResetKey(k => k + 1);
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
      nav.goBack();
      return;
    }
    setDialog('leave');
  }, [nav, status]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && dialog === null && status === 'playing') {
        setDialog('leave');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dialog, status]);

  const totalArrows = level?.arrows.length ?? 0;
  const maxHearts = level?.maxHearts ?? 3;
  const difficulty = getDifficulty(totalArrows);
  const levelLabel = isDaily ? 'Daily Puzzle' : `Level ${levelId}`;
  const progressPct = totalArrows > 0 ? removed.length / totalArrows : 0;

  const onTap = useCallback(
    (arrowId: string) => {
      if (status !== 'playing' || systemPaused || !level) {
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
        setArrows(prev =>
          prev.map(a => (a.id === arrowId ? {...a, error: true} : a)),
        );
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
        setComboPulseKey(k => k + 1);
      }
      setExitingIds(prev => [...prev, arrowId]);
    },
    [arrows, bumpingId, combo, exitingIds, level, status, systemPaused],
  );

  const onExitComplete = useCallback((arrowId: string) => {
    setExitingIds(prev => prev.filter(id => id !== arrowId));
    setRemoved(prev => [...prev, arrowId]);
    setArrows(prevArrows => removeArrow(prevArrows, arrowId));
  }, []);

  useEffect(() => {
    if (
      !level ||
      status !== 'playing' ||
      arrows.length > 0 ||
      wonHandledRef.current
    ) {
      return;
    }
    wonHandledRef.current = true;
    const activeTail =
      activeStartRef.current !== null ? Date.now() - activeStartRef.current : 0;
    const elapsed = Math.max(0, activeMsRef.current + activeTail);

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
    mistakes,
    movesCount,
    status,
  ]);

  const onBumpComplete = useCallback((arrowId: string) => {
    setBumpingId(null);
    setArrows(prev =>
      prev.map(a => (a.id === arrowId ? {...a, error: true} : a)),
    );
    setHearts(prevHearts => prevHearts - 1);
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
      adService.showRewarded('hint-reward', () => {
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
  }, []);

  const onWatchAdRevive = useCallback(async () => {
    analytics.log('revive_ad_shown', {level: isDaily ? 0 : levelId});
    const earned = await adService.showRewarded('revive-hearts', () => {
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
      nav.goBack();
      return;
    }
    onRestart();
  }, [isDaily, nav, onRestart, state.lives]);

  const onNext = useCallback(async () => {
    if (isDaily) {
      nav.navigateToDailyStreak();
      return;
    }
    const shown = await adService.showInterstitialIfAllowed({
      completedLevel: levelId,
      isDaily: false,
      removeAds: false,
      levelsSinceLastInterstitial: state.adCounters.levelsSinceLastInterstitial,
      lastInterstitialShownAt: state.adCounters.lastInterstitialShownAt,
      now: Date.now(),
    });
    if (shown) {
      recordInterstitialShown(Date.now());
    }
    nav.replaceWithGame({mode: 'level', levelId: levelId + 1});
  }, [
    isDaily,
    levelId,
    nav,
    recordInterstitialShown,
    state.adCounters.lastInterstitialShownAt,
    state.adCounters.levelsSinceLastInterstitial,
  ]);

  const onDoubleDaily = useCallback(async () => {
    if (dailyDoubled) {
      return;
    }
    await adService.showRewarded('double-daily-coins', () => {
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
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
        }}>
        <AppText variant="h2">Could not load puzzle</AppText>
        <PillButton
          label="Retry"
          onPress={loadBoard}
          style={{marginTop: 16, maxWidth: 200}}
        />
      </div>
    );
  }

  if (!level) {
    return (
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
        }}>
        <AppText variant="body" color={colors.textMuted}>
          Loading {levelLabel}…
        </AppText>
      </div>
    );
  }

  return (
    <div style={{flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden'}}>
      <div style={{padding: '12px 16px 6px'}}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
          <div style={{display: 'flex', flexDirection: 'row', gap: 8}}>
            <button
              type="button"
              onClick={confirmLeave}
              aria-label="Back"
              style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                backgroundColor: colors.surface,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <ChevronLeftIcon size={20} color={colors.text} />
            </button>
            <button
              type="button"
              onClick={onPressTopRestart}
              aria-label="Restart level"
              style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                backgroundColor: colors.surface,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <RestartIcon size={18} color={colors.text} />
            </button>
          </div>

          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              padding: '0 6px',
            }}>
            <AppText variant="buttonSmall" color={colors.text}>
              {isDaily ? 'Daily' : `Level ${levelId}`} · {difficulty}
            </AppText>
            <div style={{display: 'flex', flexDirection: 'row', gap: 6, marginTop: 4}}>
              {Array.from({length: maxHearts}).map((_, i) => (
                <HeartIcon
                  key={i}
                  size={18}
                  color={i < hearts ? colors.danger : colors.border}
                  filled={i < hearts}
                />
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={onPressHint}
            style={{
              minHeight: 48,
              borderRadius: radii.pill(48),
              border: `1.5px solid ${colors.accent}`,
              padding: '0 14px',
              display: 'inline-flex',
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
            }}>
            <HintIcon size={16} color={colors.accent} />
            <AppText variant="captionBold" color={colors.accent}>
              {hintLabel}
            </AppText>
          </button>
        </div>

        <div
          style={{
            height: 6,
            borderRadius: 3,
            backgroundColor: colors.surface,
            marginTop: 12,
            overflow: 'hidden',
          }}>
          <div
            style={{
              height: 6,
              borderRadius: 3,
              backgroundColor: colors.accent,
              width: `${progressPct * 100}%`,
              transition: 'width 260ms ease-out',
            }}
          />
        </div>
      </div>

      <div style={{flex: 1, display: 'flex', minHeight: 0}}>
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
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'row',
          gap: 10,
          padding: '6px 16px 14px',
        }}>
        <div
          style={{
            flex: 1,
            backgroundColor: colors.surface,
            borderRadius: 20,
            padding: '10px 0',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}>
          <AppText variant="caption" color={colors.textMuted}>
            Time
          </AppText>
          <GameTimer running={isTimerRunning} resetKey={timerResetKey} />
        </div>

        <div
          style={{
            flex: 1,
            backgroundColor: colors.surface,
            borderRadius: 20,
            padding: '10px 0',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}>
          <AppText variant="caption" color={colors.textMuted}>
            Moves
          </AppText>
          <AppText variant="stat" color={colors.text}>
            {movesCount}
          </AppText>
        </div>

        <div
          style={{
            flex: 1,
            backgroundColor: colors.surface,
            borderRadius: 20,
            padding: '10px 0',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}>
          <AppText variant="caption" color={colors.textMuted}>
            Combo
          </AppText>
          <div key={comboPulseKey} className={combo >= 2 ? 'combo-pulse' : undefined}>
            <AppText variant="stat" color={colors.accent}>
              x{Math.max(1, combo)}
            </AppText>
          </div>
        </div>
      </div>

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
            isDaily
              ? completionMs
              : state.bestTimeByLevel[levelId] ?? completionMs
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
          nav.goBack();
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
            nav.goBack();
            return;
          }
          onRestart();
        }}
        onDismiss={() => setDialog(null)}
      />

      <ThemedDialog
        visible={dialog === 'dailyRestartBlocked'}
        title="Restart unavailable"
        message="Daily puzzles can't be restarted for free after a mistake. Finish this attempt or continue if you run out of hearts."
        icon={<AlertIcon size={28} color={colors.accent} />}
        primaryLabel="Got it"
        primaryVariant="accent"
        onPrimary={() => setDialog(null)}
      />

      <ThemedDialog
        visible={dialog === 'noHints'}
        title="No hints left"
        message={`Need ${ECONOMY.hintCostCoins} coins to get another hint.`}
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
    </div>
  );
};

export default GameScreen;
