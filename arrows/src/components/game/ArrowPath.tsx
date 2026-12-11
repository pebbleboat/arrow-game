import React, {memo, useEffect, useMemo} from 'react';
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
} from '../../../app/game/engine/pathfinding';
import {PlayArrow} from '../../../app/game/engine/types';

const AnimatedPath = Animated.createAnimatedComponent(Path);

type Props = {
  arrow: PlayArrow;
  pad: number;
  cellSize: number;
  color: string;
  exiting: boolean;
  onExitComplete: (arrowId: string) => void;
  bumping: boolean;
  bumpDistance: number;
  onBumpComplete: (arrowId: string) => void;
  boardRows: number;
  boardCols: number;
};

const ArrowPath = memo(
  ({
    arrow,
    pad,
    cellSize,
    color,
    exiting,
    onExitComplete,
    bumping,
    bumpDistance,
    onBumpComplete,
    boardRows,
    boardCols,
  }: Props) => {
    const paddedCells = useMemo(
      () =>
        arrow.cells.map(c => ({
          row: c.row + pad,
          col: c.col + pad,
        })),
      [arrow.cells, pad],
    );

    const head = useMemo(
      () => getHead({...arrow, cells: paddedCells}),
      [arrow, paddedCells],
    );
    const {dr, dc} = getDirectionDelta(arrow.direction);
    const exitSteps = useMemo(
      () =>
        getExitSteps(
          {...arrow, cells: paddedCells},
          boardRows,
          boardCols,
        ),
      [arrow, paddedCells, boardRows, boardCols],
    );

    const strokeWidth = Math.max(3.5, cellSize * 0.16);
    const headStroke = Math.max(1.5, cellSize * 0.09);

    const progress = useSharedValue(0);
    const arrowId = arrow.id;

    useEffect(() => {
      if (!exiting) {
        progress.value = 0;
        return;
      }

      progress.value = withTiming(
        exitSteps,
        {duration: exitSteps * 42, easing: Easing.linear},
        finished => {
          if (finished) {
            runOnJS(onExitComplete)(arrowId);
          }
        },
      );
    }, [arrowId, exitSteps, exiting, onExitComplete, progress]);

    useEffect(() => {
      if (!bumping) {
        return;
      }
      const dist = Math.max(bumpDistance, 0.4);
      const outMs = Math.max(180, dist * 110);
      progress.value = withSequence(
        withTiming(dist, {
          duration: outMs,
          easing: Easing.inOut(Easing.cubic),
        }),
        withTiming(
          0,
          {duration: outMs + 40, easing: Easing.inOut(Easing.cubic)},
          finished => {
            if (finished) {
              runOnJS(onBumpComplete)(arrowId);
            }
          },
        ),
      );
    }, [arrowId, bumpDistance, bumping, onBumpComplete, progress]);

    const bodyAnimatedProps = useAnimatedProps(() => ({
      d: cellsToSvgPath(paddedCells, cellSize, arrow.direction),
    }));

    const staticHeadProps = useAnimatedProps(() => ({
      d: arrowHeadPath(head, arrow.direction, cellSize),
    }));

    const lineAnimatedProps = useAnimatedProps(() => ({
      d: buildTrainLinePath(
        paddedCells,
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
        paddedCells,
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
  },
);

export default ArrowPath;
