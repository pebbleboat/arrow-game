import {memo, useEffect, useMemo, useRef} from 'react';
import {
  arrowHeadPath,
  buildTrainHeadPath,
  buildTrainLinePath,
  cellsToSvgPath,
  getDirectionDelta,
  getExitSteps,
  getHead,
} from '@engine/pathfinding';
import type {PlayArrow} from '@engine/types';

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

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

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

    const staticBodyD = useMemo(
      () => cellsToSvgPath(paddedCells, cellSize, arrow.direction),
      [paddedCells, cellSize, arrow.direction],
    );
    const staticHeadD = useMemo(
      () => arrowHeadPath(head, arrow.direction, cellSize),
      [head, arrow.direction, cellSize],
    );

    const lineRef = useRef<SVGPathElement | null>(null);
    const headRef = useRef<SVGPathElement | null>(null);

    const onExitRef = useRef(onExitComplete);
    onExitRef.current = onExitComplete;
    const onBumpRef = useRef(onBumpComplete);
    onBumpRef.current = onBumpComplete;

    useEffect(() => {
      if (!exiting) {
        return;
      }
      const duration = exitSteps * 42;
      const start = performance.now();
      let rafId = 0;

      const step = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        const progress = exitSteps * t;
        const lineD = buildTrainLinePath(
          paddedCells,
          progress,
          dr,
          dc,
          cellSize,
          boardRows,
          boardCols,
        );
        const headD = buildTrainHeadPath(
          paddedCells,
          arrow.direction,
          progress,
          dr,
          dc,
          cellSize,
          boardRows,
          boardCols,
        );
        lineRef.current?.setAttribute('d', lineD);
        headRef.current?.setAttribute('d', headD);

        if (t < 1) {
          rafId = requestAnimationFrame(step);
        } else {
          onExitRef.current(arrow.id);
        }
      };

      rafId = requestAnimationFrame(step);
      return () => cancelAnimationFrame(rafId);
    }, [
      arrow.direction,
      arrow.id,
      boardCols,
      boardRows,
      cellSize,
      dc,
      dr,
      exitSteps,
      exiting,
      paddedCells,
    ]);

    useEffect(() => {
      if (!bumping) {
        return;
      }
      const dist = Math.max(bumpDistance, 0.4);
      const outMs = Math.max(180, dist * 110);
      const backMs = outMs + 40;
      const totalMs = outMs + backMs;
      const start = performance.now();
      let rafId = 0;

      const step = (now: number) => {
        const elapsed = now - start;
        let progress = 0;
        if (elapsed <= outMs) {
          progress = dist * easeInOutCubic(Math.min(1, elapsed / outMs));
        } else {
          const backT = Math.min(1, (elapsed - outMs) / backMs);
          progress = dist * (1 - easeInOutCubic(backT));
        }

        const lineD = buildTrainLinePath(
          paddedCells,
          progress,
          dr,
          dc,
          cellSize,
          boardRows,
          boardCols,
        );
        const headD = buildTrainHeadPath(
          paddedCells,
          arrow.direction,
          progress,
          dr,
          dc,
          cellSize,
          boardRows,
          boardCols,
        );
        lineRef.current?.setAttribute('d', lineD);
        headRef.current?.setAttribute('d', headD);

        if (elapsed < totalMs) {
          rafId = requestAnimationFrame(step);
        } else {
          onBumpRef.current(arrow.id);
        }
      };

      rafId = requestAnimationFrame(step);
      return () => cancelAnimationFrame(rafId);
    }, [
      arrow.direction,
      arrow.id,
      boardCols,
      boardRows,
      bumpDistance,
      bumping,
      cellSize,
      dc,
      dr,
      paddedCells,
    ]);

    if (!exiting && !bumping) {
      return (
        <g>
          <path
            d={staticBodyD}
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <path
            d={staticHeadD}
            fill={color}
            stroke={color}
            strokeWidth={headStroke}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </g>
      );
    }

    return (
      <g>
        <path
          ref={lineRef}
          d={staticBodyD}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <path
          ref={headRef}
          d={staticHeadD}
          fill={color}
          stroke={color}
          strokeWidth={headStroke}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </g>
    );
  },
);

export default ArrowPath;
