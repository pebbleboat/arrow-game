import AsyncStorage from '@react-native-async-storage/async-storage';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useQuery} from '@tanstack/react-query';
import {useEffect, useRef, useState} from 'react';
import {fetchHint, fetchLevel, validateMoves} from '../../api/levels';
import {clearAhead, isPathClear, removeArrow} from '../../game/engine/pathfinding';
import {GameStatus, Level, PlayArrow} from '../../game/engine/types';
import {showToast} from '../../utils/constants';
import {localstorageKeys} from '../../utils/localstorageKeys';
import ScreenNames from '../../utils/ScreenNames';

type RootStackParamList = {
  [ScreenNames.HOME]: undefined;
  [ScreenNames.LEVEL]: {levelId: number};
};

const useHook = (
  navigation: NativeStackNavigationProp<
    RootStackParamList,
    typeof ScreenNames.LEVEL
  >,
  levelId: number,
) => {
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
  const [removed, setRemoved] = useState<string[]>([]);
  const [bumpingId, setBumpingId] = useState<string | null>(null);
  const [bumpDistance, setBumpDistance] = useState(0);
  const [completionMs, setCompletionMs] = useState<number | null>(null);
  const levelStartRef = useRef(Date.now());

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
          confirmClearWithServer(nextRemoved);
        }
        return next;
      });
      return nextRemoved;
    });
  };

  // Anti-cheat: replay the full move sequence server-side. Purely a safety
  // check — the local simulation already decided the win, so a server hiccup
  // never blocks the player.
  const confirmClearWithServer = (moves: string[]) => {
    validateMoves(levelId, moves)
      .then(res => {
        if (!res.cleared) {
          showToast({
            type: 'info',
            text1: 'Heads up',
            text2: 'Server could not verify this clear.',
          });
        }
      })
      .catch(() => {});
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
    try {
      const hint = await fetchHint(levelId, removed);
      if (hint) {
        setHintId(hint);
        setTimeout(() => setHintId(null), 1200);
        return;
      }
    } catch {
      // Fall back to a locally-computed safe move if the server is unreachable.
    }
    const solvable = arrows.find(a =>
      isPathClear(a, arrows, level.rows, level.cols, exitingIds),
    );
    if (solvable) {
      setHintId(solvable.id);
      setTimeout(() => setHintId(null), 1200);
    }
  };

  const onNext = () => {
    navigation.replace(ScreenNames.LEVEL, {levelId: levelId + 1});
  };

  const onHome = () => {
    navigation.navigate(ScreenNames.HOME);
  };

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
    onTap,
    onExitComplete,
    onBumpComplete,
    onRestart,
    onHint,
    onNext,
    onHome,
    // Levels are generated on demand, so there is no "last" level.
    isLastLevel: false,
  };
};

export default useHook;
