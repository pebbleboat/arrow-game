import React, {useEffect, useState} from 'react';
import {View} from 'react-native';
import {Gesture, GestureDetector} from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDecay,
  withTiming,
} from 'react-native-reanimated';
import Svg from 'react-native-svg';
import {PlayArrow} from '../../game/engine/types';
import ArrowPath from './ArrowPath';
import DottedGrid from './DottedGrid';

// Board is rendered at a fixed cell size and then scaled/panned as a whole, so
// boards of any dimension stay crisp. On mount we auto-fit the board to the
// viewport; the user can then pinch to zoom and drag to pan (like the Arrows
// puzzle game). Bigger boards start more zoomed-out, smaller ones fill more.
const BASE_CELL = 40;
const PAD = 1; // one empty cell of breathing room around the arrows
const HIT_RADIUS = 0.85; // tap tolerance around an arrow cell centre, in cells

const clamp = (v: number, min: number, max: number) =>
  Math.min(Math.max(v, min), max);

const ERROR_COLOR = '#EF4444';
const ARROW_COLOR = '#22303E';
const ACCENT = '#6C7FD8';

type Props = {
  rows: number;
  cols: number;
  arrows: PlayArrow[];
  exitingIds: string[];
  hintId: string | null;
  bumpingId: string | null;
  bumpDistance: number;
  onTap: (id: string) => void;
  onExitComplete: (id: string) => void;
  onBumpComplete: (id: string) => void;
};

const Board = ({
  rows,
  cols,
  arrows,
  exitingIds,
  hintId,
  bumpingId,
  bumpDistance,
  onTap,
  onExitComplete,
  onBumpComplete,
}: Props) => {
  const boardCols = cols + PAD * 2;
  const boardRows = rows + PAD * 2;
  const boardW = boardCols * BASE_CELL;
  const boardH = boardRows * BASE_CELL;

  const [size, setSize] = useState({w: 0, h: 0});
  const {w: cw, h: ch} = size;

  const fit = cw > 0 && ch > 0 ? Math.min(cw / boardW, ch / boardH) : 1;
  const initialScale = clamp(fit, 0.2, 1.4);
  const minScale = Math.max(0.12, Math.min(initialScale, 1) * 0.5);
  const maxScale = 4;

  const scale = useSharedValue(initialScale);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const panStartX = useSharedValue(0);
  const panStartY = useSharedValue(0);
  const viewportW = useSharedValue(0);
  const viewportH = useSharedValue(0);
  const boardWsv = useSharedValue(boardW);
  const boardHsv = useSharedValue(boardH);

  useEffect(() => {
    boardWsv.value = boardW;
    boardHsv.value = boardH;
  }, [boardW, boardH, boardWsv, boardHsv]);

  // Auto-fit once the viewport has been measured (and when it changes).
  useEffect(() => {
    if (cw > 0 && ch > 0) {
      viewportW.value = cw;
      viewportH.value = ch;
      scale.value = withTiming(initialScale, {duration: 220});
      tx.value = withTiming((cw - boardW * initialScale) / 2, {duration: 220});
      ty.value = withTiming((ch - boardH * initialScale) / 2, {duration: 220});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cw, ch, boardW, boardH]);

  const clampBounds = () => {
    'worklet';
    const s = scale.value;
    const sW = boardWsv.value * s;
    const sH = boardHsv.value * s;
    const vw = viewportW.value;
    const vh = viewportH.value;
    let minX: number, maxX: number, minY: number, maxY: number;
    if (sW <= vw) {
      minX = maxX = (vw - sW) / 2;
    } else {
      minX = vw - sW;
      maxX = 0;
    }
    if (sH <= vh) {
      minY = maxY = (vh - sH) / 2;
    } else {
      minY = vh - sH;
      maxY = 0;
    }
    return {minX, maxX, minY, maxY};
  };

  const snapTranslate = () => {
    'worklet';
    const {minX, maxX, minY, maxY} = clampBounds();
    tx.value = withTiming(Math.min(Math.max(tx.value, minX), maxX), {
      duration: 160,
    });
    ty.value = withTiming(Math.min(Math.max(ty.value, minY), maxY), {
      duration: 160,
    });
  };

  const handleTapAt = (x: number, y: number) => {
    // Tap position in cell units (a cell's centre sits at integer + 0.5).
    const cx = (x - tx.value) / scale.value / BASE_CELL - PAD;
    const cy = (y - ty.value) / scale.value / BASE_CELL - PAD;

    // Pick the arrow whose nearest cell centre is closest to the tap, as long
    // as it's within HIT_RADIUS cells. This enlarges the tappable area beyond
    // the exact cell (covers the visible tail stub and small near-misses).
    let best: PlayArrow | null = null;
    let bestD = HIT_RADIUS;
    for (const a of arrows) {
      for (const cell of a.cells) {
        const dx = cx - (cell.col + 0.5);
        const dy = cy - (cell.row + 0.5);
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < bestD) {
          bestD = dist;
          best = a;
        }
      }
    }
    if (best) {
      onTap(best.id);
    }
  };

  const pan = Gesture.Pan()
    .minDistance(8)
    .onBegin(() => {
      panStartX.value = tx.value;
      panStartY.value = ty.value;
    })
    .onUpdate(e => {
      tx.value = panStartX.value + e.translationX;
      ty.value = panStartY.value + e.translationY;
    })
    .onEnd(e => {
      const {minX, maxX, minY, maxY} = clampBounds();
      tx.value = withDecay(
        {
          velocity: e.velocityX,
          velocityFactor: 1,
          deceleration: 0.997,
          clamp: [minX, maxX],
        },
        finished => {
          if (finished) {
            snapTranslate();
          }
        },
      );
      ty.value = withDecay(
        {
          velocity: e.velocityY,
          velocityFactor: 1,
          deceleration: 0.997,
          clamp: [minY, maxY],
        },
        finished => {
          if (finished) {
            snapTranslate();
          }
        },
      );
    });

  const pinch = Gesture.Pinch()
    .onChange(e => {
      const next = Math.min(
        Math.max(scale.value * e.scaleChange, minScale),
        maxScale,
      );
      const factor = next / scale.value;
      tx.value = e.focalX - (e.focalX - tx.value) * factor;
      ty.value = e.focalY - (e.focalY - ty.value) * factor;
      scale.value = next;
    })
    .onEnd(() => {
      snapTranslate();
    });

  const tap = Gesture.Tap()
    .maxDistance(10)
    .onEnd(e => {
      runOnJS(handleTapAt)(e.x, e.y);
    });

  const gesture = Gesture.Simultaneous(pan, pinch, tap);

  const boardStyle = useAnimatedStyle(() => ({
    transform: [
      {translateX: tx.value},
      {translateY: ty.value},
      {scale: scale.value},
    ],
  }));

  return (
    <View
      style={{flex: 1}}
      onLayout={e =>
        setSize({
          w: e.nativeEvent.layout.width,
          h: e.nativeEvent.layout.height,
        })
      }>
      <GestureDetector gesture={gesture}>
        <Animated.View style={{flex: 1, overflow: 'hidden'}}>
          <Animated.View
            style={[
              {
                position: 'absolute',
                top: 0,
                left: 0,
                width: boardW,
                height: boardH,
                transformOrigin: '0% 0%',
              },
              boardStyle,
            ]}>
            <DottedGrid width={boardW} height={boardH} cellSize={BASE_CELL} />
            <Svg
              width={boardW}
              height={boardH}
              style={{position: 'absolute', top: 0, left: 0}}>
              {arrows.map(arrow => (
                <ArrowPath
                  key={arrow.id}
                  arrow={{
                    ...arrow,
                    cells: arrow.cells.map(c => ({
                      row: c.row + PAD,
                      col: c.col + PAD,
                    })),
                  }}
                  cellSize={BASE_CELL}
                  color={
                    arrow.error
                      ? ERROR_COLOR
                      : hintId === arrow.id
                        ? ACCENT
                        : ARROW_COLOR
                  }
                  exiting={exitingIds.includes(arrow.id)}
                  onExitComplete={() => onExitComplete(arrow.id)}
                  bumping={bumpingId === arrow.id}
                  bumpDistance={bumpDistance}
                  onBumpComplete={() => onBumpComplete(arrow.id)}
                  boardRows={boardRows}
                  boardCols={boardCols}
                />
              ))}
            </Svg>
          </Animated.View>
        </Animated.View>
      </GestureDetector>
    </View>
  );
};

export default Board;
