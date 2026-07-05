import React, {useEffect} from 'react';
import {G, Path} from 'react-native-svg';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedProps,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import {
  arrowHeadPath,
  buildTrainHeadPath,
  buildTrainLinePath,
  cellsToSvgPath,
  getDirectionDelta,
  getExitSteps,
  getHead,
} from '../../game/engine/pathfinding';
import {PlayArrow} from '../../game/engine/types';

const AnimatedPath = Animated.createAnimatedComponent(Path);

const ArrowPath = ({
  arrow,
  cellSize,
  color,
  exiting,
  onExitComplete,
  bumping,
  bumpDistance,
  onBumpComplete,
  boardRows,
  boardCols,
}: {
  arrow: PlayArrow;
  cellSize: number;
  color: string;
  exiting: boolean;
  onExitComplete: () => void;
  bumping: boolean;
  bumpDistance: number;
  onBumpComplete: () => void;
  boardRows: number;
  boardCols: number;
}) => {
  const head = getHead(arrow);
  const {dr, dc} = getDirectionDelta(arrow.direction);
  const exitSteps = getExitSteps(arrow, boardRows, boardCols);

  // Shaft weight; head outline stroke just rounds the triangle's corners.
  const strokeWidth = Math.max(3, cellSize * 0.16);
  const headStroke = Math.max(1.5, cellSize * 0.09);

  const progress = useSharedValue(0);

  useEffect(() => {
    if (!exiting) {
      progress.value = 0;
      return;
    }

    progress.value = withTiming(
      exitSteps,
      {duration: exitSteps * 105, easing: Easing.linear},
      finished => {
        if (finished) {
          runOnJS(onExitComplete)();
        }
      },
    );
  }, [exiting]);

  // Blocked-tap feedback: drive the SAME train-on-track slide as the exit, but
  // only forward `bumpDistance` cells (up to the blocker) and back. This makes
  // the body follow its own path instead of rigidly dragging sideways.
  useEffect(() => {
    if (!bumping) {
      return;
    }
    const dist = Math.max(bumpDistance, 0.4);
    const outMs = Math.max(180, dist * 110);
    progress.value = withSequence(
      withTiming(dist, {duration: outMs, easing: Easing.inOut(Easing.cubic)}),
      withTiming(
        0,
        {duration: outMs + 40, easing: Easing.inOut(Easing.cubic)},
        finished => {
          if (finished) {
            runOnJS(onBumpComplete)();
          }
        },
      ),
    );
  }, [bumping]);

  // Resting body + head (rounded corners, no motion).
  const bodyAnimatedProps = useAnimatedProps(() => ({
    d: cellsToSvgPath(arrow.cells, cellSize, arrow.direction),
  }));

  const staticHeadProps = useAnimatedProps(() => ({
    d: arrowHeadPath(head, arrow.direction, cellSize),
  }));

  // Moving (exit / bump) body + head — slides along the arrow's own track.
  const lineAnimatedProps = useAnimatedProps(() => ({
    d: buildTrainLinePath(
      arrow.cells,
      progress.value,
      dr,
      dc,
      cellSize,
      boardRows,
      boardCols,
    ),
  }));

  const headAnimatedProps = useAnimatedProps(() => ({
    d: buildTrainHeadPath(
      arrow.cells,
      arrow.direction,
      progress.value,
      dr,
      dc,
      cellSize,
      boardRows,
      boardCols,
    ),
  }));

  if (!exiting && !bumping) {
    return (
      <G>
        <AnimatedPath
          animatedProps={bodyAnimatedProps}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <AnimatedPath
          animatedProps={staticHeadProps}
          fill={color}
          stroke={color}
          strokeWidth={headStroke}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </G>
    );
  }

  return (
    <G>
      <AnimatedPath
        animatedProps={lineAnimatedProps}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <AnimatedPath
        animatedProps={headAnimatedProps}
        fill={color}
        stroke={color}
        strokeWidth={headStroke}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </G>
  );
};

export default ArrowPath;
