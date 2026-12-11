import AsyncStorage from '@react-native-async-storage/async-storage';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useQuery} from '@tanstack/react-query';
import {useCallback, useEffect, useRef, useState} from 'react';
import {
  useInterstitialAd,
  useRewardedAd,
} from 'react-native-google-mobile-ads';
import {useAds} from '../../ads/AdsContext';
import {
  AD_UNIT_IDS,
  FREE_HINTS_PER_LEVEL,
  INTERSTITIAL_EVERY_N_LEVELS,
} from '../../ads/config';
import {fetchHint, fetchLevel} from '../../api/levels';
import {clearAhead, isPathClear, removeArrow} from '../../game/engine/pathfinding';
import {GameStatus, Level, PlayArrow} from '../../game/engine/types';
import {localstorageKeys} from '../../utils/localstorageKeys';
import ScreenNames from '../../utils/ScreenNames';

type RootStackParamList = {
  [ScreenNames.HOME]: undefined;
  [ScreenNames.LEVEL]: {levelId: number};
};

type RewardAction = 'revive' | 'hint';

const useHook = (
  navigation: NativeStackNavigationProp<
    RootStackParamList,
    typeof ScreenNames.LEVEL
  >,
  levelId: number,
) => {
  const {adsReady} = useAds();
  const {
    data: level,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['level', levelId],
    queryFn: () => fetchLevel(levelId),
  });

  const [arrows, setArrows] = useState<PlayArrow[]>([]);
  const [hearts, setHearts] = useState(3);
  const [status, setStatus] = useState<GameStatus>('playing');
  const [exitingIds, setExitingIds] = useState<string[]>([]);
  const [hintId, setHintId] = useState<string | null>(null);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [removed, setRemoved] = useState<string[]>([]);
  const [bumpingId, setBumpingId] = useState<string | null>(null);
  const [bumpDistance, setBumpDistance] = useState(0);
  const [completionMs, setCompletionMs] = useState<number | null>(null);
  const levelStartRef = useRef(Date.now());
  const pendingRewardRef = useRef<RewardAction | null>(null);
  const pendingNextRef = useRef(false);

  const rewardedAd = useRewardedAd({
    adUnitId: AD_UNIT_IDS.rewarded,
    autoLoad: adsReady,
  });

  const shouldShowInterstitial =
    adsReady && levelId % INTERSTITIAL_EVERY_N_LEVELS === 0;
  const interstitialAd = useInterstitialAd({
    adUnitId: AD_UNIT_IDS.interstitial,
    autoLoad: shouldShowInterstitial,
  });

  const maxHearts = level?.maxHearts ?? 3;
  const totalArrows = level?.arrows.length ?? 0;
  const difficulty =
    totalArrows <= 3 ? 'Easy' : totalArrows <= 8 ? 'Medium' : 'Hard';

  const initFromLevel = (lvl: Level) => {
    setArrows(lvl.arrows);
    setHearts(lvl.maxHearts ?? 3);
    setStatus('playing');
    setExitingIds([]);
    setHintId(null);
    setHintsUsed(0);
    setRemoved([]);
    setBumpingId(null);
    setBumpDistance(0);
    setCompletionMs(null);
    levelStartRef.current = Date.now();
  };

  // Seed the board whenever a fresh level payload arrives.
  useEffect(() => {
    if (level) initFromLevel(level);
  }, [level]);

  const revealHint = useCallback(async () => {
    if (!level) {
      return;
    }
    try {
      const hint = await fetchHint(levelId, removed);
      if (hint) {
        setHintId(hint);
        setTimeout(() => setHintId(null), 1200);
        return;
      }
    } catch {
      // Fall back to scanning the current board state.
    }
    const solvable = arrows.find(a =>
      isPathClear(a, arrows, level.rows, level.cols, exitingIds),
    );
    if (solvable) {
      setHintId(solvable.id);
      setTimeout(() => setHintId(null), 1200);
    }
  }, [arrows, exitingIds, level, levelId, removed]);

  useEffect(() => {
    if (rewardedAd.status === 'closed') {
      const action = pendingRewardRef.current;
      pendingRewardRef.current = null;
      if (rewardedAd.earnedReward) {
        if (action === 'revive') {
          setHearts(1);
          setStatus('playing');
          setArrows(prev => prev.map(a => (a.error ? {...a, error: false} : a)));
        } else if (action === 'hint') {
          setHintsUsed(prev => prev + 1);
          revealHint();
        }
      }
      rewardedAd.load();
    } else if (rewardedAd.status === 'error' && pendingRewardRef.current) {
      pendingRewardRef.current = null;
    }
  }, [
    revealHint,
    rewardedAd,
    rewardedAd.earnedReward,
    rewardedAd.load,
    rewardedAd.status,
  ]);

  useEffect(() => {
    if (
      pendingNextRef.current &&
      (interstitialAd.status === 'closed' || interstitialAd.status === 'error')
    ) {
      pendingNextRef.current = false;
      navigation.replace(ScreenNames.LEVEL, {levelId: levelId + 1});
    }
  }, [interstitialAd.status, levelId, navigation]);

  const onExitComplete = (arrowId: string) => {
    setExitingIds(prev => prev.filter(id => id !== arrowId));
    setRemoved(prev => {
      const nextRemoved = [...prev, arrowId];
      setArrows(prevArrows => {
        const next = removeArrow(prevArrows, arrowId);
        if (next.length === 0) {
          setCompletionMs(Date.now() - levelStartRef.current);
          setStatus('won');
          AsyncStorage.setItem(
            localstorageKeys.CURRENT_LEVEL,
            String(levelId + 1),
          );
        }
        return next;
      });
      return nextRemoved;
    });
  };

  const onTap = (arrowId: string) => {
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

    if (!isPathClear(arrow, arrows, level.rows, level.cols, exitingIds)) {
      // Blocked: animate a bump toward the collision. The heart is only lost
      // once the arrow settles back (see onBumpComplete).
      setBumpDistance(
        clearAhead(arrow, arrows, level.rows, level.cols, exitingIds),
      );
      setBumpingId(arrowId);
      return;
    }

    setExitingIds(prev => [...prev, arrowId]);
  };

  // Called once the blocked arrow has slid to the collision point and sprung
  // back. Now flip it red, dock a heart, and (if any remain) clear the red
  // highlight shortly after.
  const onBumpComplete = (arrowId: string) => {
    setBumpingId(null);
    setArrows(prev =>
      prev.map(a => (a.id === arrowId ? {...a, error: true} : a)),
    );
    const nextHearts = hearts - 1;
    setHearts(nextHearts);
    if (nextHearts <= 0) {
      setStatus('lost');
      return;
    }
    setTimeout(() => {
      setArrows(prev =>
        prev.map(a => (a.id === arrowId ? {...a, error: false} : a)),
      );
    }, 600);
  };

  const onRestart = () => {
    if (level) {
      initFromLevel(level);
    }
  };

  const onHint = async () => {
    if (status !== 'playing' || bumpingId || !level) {
      return;
    }
    if (hintsUsed < FREE_HINTS_PER_LEVEL) {
      setHintsUsed(prev => prev + 1);
      await revealHint();
      return;
    }
    if (rewardedAd.status === 'loaded') {
      pendingRewardRef.current = 'hint';
      rewardedAd.show();
      return;
    }
    if (rewardedAd.status === 'no-fill' || rewardedAd.status === 'error') {
      rewardedAd.retry();
    }
  };

  const onRevive = () => {
    if (status !== 'lost' || rewardedAd.status !== 'loaded') {
      return;
    }
    pendingRewardRef.current = 'revive';
    rewardedAd.show();
  };

  const onNext = () => {
    if (shouldShowInterstitial && interstitialAd.status === 'loaded') {
      pendingNextRef.current = true;
      interstitialAd.show();
      return;
    }
    navigation.replace(ScreenNames.LEVEL, {levelId: levelId + 1});
  };

  const onHome = () => {
    navigation.navigate(ScreenNames.HOME);
  };

  const hintRequiresAd = hintsUsed >= FREE_HINTS_PER_LEVEL;
  const hintAdReady = rewardedAd.status === 'loaded';
  const canReviveWithAd =
    status === 'lost' && rewardedAd.status === 'loaded';

  return {
    level,
    isLoading,
    isError,
    isFetching,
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
    clearedCount: removed.length,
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
    // Levels are generated on demand, so there is no "last" level.
    isLastLevel: false,
  };
};

export default useHook;
