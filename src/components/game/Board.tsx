import React, {memo, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {LayoutChangeEvent, StyleSheet, View} from 'react-native';
import {Gesture, GestureDetector} from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDecay,
  withTiming,
} from 'react-native-reanimated';
import Svg from 'react-native-svg';
import {PlayArrow} from '../../../app/game/engine/types';
import {colors} from '../../theme';
import ArrowPath from './ArrowPath';
import DottedGrid from './DottedGrid';

const BASE_CELL = 40;
const PAD = 1;
const HIT_RADIUS = 0.85;

const clamp = (v: number, min: number, max: number) =>
  Math.min(Math.max(v, min), max);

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

const Board = memo(
  ({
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

    useEffect(() => {
      if (cw > 0 && ch > 0) {
        viewportW.value = cw;
        viewportH.value = ch;
        scale.value = withTiming(initialScale, {duration: 220});
        tx.value = withTiming((cw - boardW * initialScale) / 2, {
          duration: 220,
        });
        ty.value = withTiming((ch - boardH * initialScale) / 2, {
          duration: 220,
        });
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

    const arrowsRef = useRef(arrows);
    arrowsRef.current = arrows;

    const handleTapAt = useCallback(
      (x: number, y: number) => {
        const cx = (x - tx.value) / scale.value / BASE_CELL - PAD;
        const cy = (y - ty.value) / scale.value / BASE_CELL - PAD;

        let best: PlayArrow | null = null;
        let bestD = HIT_RADIUS;
        for (const a of arrowsRef.current) {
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
      },
      [onTap, scale, tx, ty],
    );

    const gesture = useMemo(() => {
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

      return Gesture.Simultaneous(pan, pinch, tap);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [handleTapAt, minScale]);

    const boardStyle = useAnimatedStyle(() => ({
      transform: [
        {translateX: tx.value},
        {translateY: ty.value},
        {scale: scale.value},
      ],
    }));

    const handleLayout = useCallback((e: LayoutChangeEvent) => {
      setSize({
        w: e.nativeEvent.layout.width,
        h: e.nativeEvent.layout.height,
      });
    }, []);

    const boardDimensionsStyle = useMemo(
      () => [
        styles.boardCanvas,
        {width: boardW, height: boardH},
        boardStyle,
      ],
      [boardH, boardStyle, boardW],
    );

    const exitingSet = useMemo(() => new Set(exitingIds), [exitingIds]);

    return (
      <View style={styles.flex} onLayout={handleLayout}>
        <GestureDetector gesture={gesture}>
          <Animated.View style={styles.viewport}>
            <Animated.View style={boardDimensionsStyle}>
              <DottedGrid
                width={boardW}
                height={boardH}
                cellSize={BASE_CELL}
              />
              <Svg width={boardW} height={boardH} style={styles.svgOverlay}>
                {arrows.map(arrow => (
                  <ArrowPath
                    key={arrow.id}
                    arrow={arrow}
                    pad={PAD}
                    cellSize={BASE_CELL}
                    color={
                      arrow.error
                        ? colors.danger
                        : hintId === arrow.id
                          ? colors.accent
                          : colors.arrows
                    }
                    exiting={exitingSet.has(arrow.id)}
                    onExitComplete={onExitComplete}
                    bumping={bumpingId === arrow.id}
                    bumpDistance={bumpDistance}
                    onBumpComplete={onBumpComplete}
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
  },
);

const styles = StyleSheet.create({
  flex: {flex: 1},
  viewport: {flex: 1, overflow: 'hidden'},
  boardCanvas: {
    position: 'absolute',
    top: 0,
    left: 0,
    transformOrigin: '0% 0%',
  },
  svgOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
});

export default Board;
