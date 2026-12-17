import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import type {PlayArrow} from '@engine/types';
import {colors} from '@theme/colors';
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

type Transform = {
  scale: number;
  tx: number;
  ty: number;
};

type ActivePointer = {
  x: number;
  y: number;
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

    const viewportRef = useRef<HTMLDivElement | null>(null);
    const [size, setSize] = useState({w: 0, h: 0});
    const {w: cw, h: ch} = size;

    const fit = cw > 0 && ch > 0 ? Math.min(cw / boardW, ch / boardH) : 1;
    const initialScale = clamp(fit, 0.2, 1.4);
    const minScale = Math.max(0.12, Math.min(initialScale, 1) * 0.5);
    const maxScale = 4;

    const [transform, setTransform] = useState<Transform>({
      scale: initialScale,
      tx: 0,
      ty: 0,
    });
    const transformRef = useRef(transform);
    transformRef.current = transform;

    const clampTransform = useCallback(
      (next: Transform): Transform => {
        if (cw <= 0 || ch <= 0) {
          return next;
        }
        const s = clamp(next.scale, minScale, maxScale);
        const sW = boardW * s;
        const sH = boardH * s;
        const tx =
          sW <= cw ? (cw - sW) / 2 : clamp(next.tx, cw - sW, 0);
        const ty =
          sH <= ch ? (ch - sH) / 2 : clamp(next.ty, ch - sH, 0);
        return {scale: s, tx, ty};
      },
      [boardH, boardW, ch, cw, minScale],
    );

    const resetFit = useCallback(() => {
      if (cw <= 0 || ch <= 0) {
        return;
      }
      setTransform({
        scale: initialScale,
        tx: (cw - boardW * initialScale) / 2,
        ty: (ch - boardH * initialScale) / 2,
      });
    }, [boardH, boardW, ch, cw, initialScale]);

    useEffect(() => {
      const el = viewportRef.current;
      if (!el) {
        return;
      }
      const update = () => {
        const rect = el.getBoundingClientRect();
        setSize({w: rect.width, h: rect.height});
      };
      update();
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }, []);

    useEffect(() => {
      resetFit();
    }, [resetFit]);

    const arrowsRef = useRef(arrows);
    arrowsRef.current = arrows;

    const handleTapAt = useCallback(
      (localX: number, localY: number) => {
        const {tx, ty, scale} = transformRef.current;
        const cx = (localX - tx) / scale / BASE_CELL - PAD;
        const cy = (localY - ty) / scale / BASE_CELL - PAD;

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
      [onTap],
    );

    const pointersRef = useRef(new Map<number, ActivePointer>());
    const gestureRef = useRef<{
      mode: 'idle' | 'pan' | 'pinch';
      startX: number;
      startY: number;
      startTx: number;
      startTy: number;
      moved: boolean;
      pinchDist: number;
    }>({
      mode: 'idle',
      startX: 0,
      startY: 0,
      startTx: 0,
      startTy: 0,
      moved: false,
      pinchDist: 0,
    });

    const getLocalPoint = (clientX: number, clientY: number) => {
      const rect = viewportRef.current?.getBoundingClientRect();
      if (!rect) {
        return {x: clientX, y: clientY};
      }
      return {x: clientX - rect.left, y: clientY - rect.top};
    };

    const onPointerDown = useCallback(
      (e: ReactPointerEvent<HTMLDivElement>) => {
        if (e.button !== 0 && e.pointerType === 'mouse') {
          return;
        }
        (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
        const pt = getLocalPoint(e.clientX, e.clientY);
        pointersRef.current.set(e.pointerId, pt);

        if (pointersRef.current.size === 1) {
          gestureRef.current = {
            mode: 'pan',
            startX: pt.x,
            startY: pt.y,
            startTx: transformRef.current.tx,
            startTy: transformRef.current.ty,
            moved: false,
            pinchDist: 0,
          };
        } else if (pointersRef.current.size === 2) {
          const [p1, p2] = Array.from(pointersRef.current.values());
          const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
          gestureRef.current = {
            ...gestureRef.current,
            mode: 'pinch',
            moved: true,
            pinchDist: dist,
          };
        }
      },
      [],
    );

    const onPointerMove = useCallback(
      (e: ReactPointerEvent<HTMLDivElement>) => {
        if (!pointersRef.current.has(e.pointerId)) {
          return;
        }
        const pt = getLocalPoint(e.clientX, e.clientY);
        pointersRef.current.set(e.pointerId, pt);

        if (
          pointersRef.current.size === 2 &&
          gestureRef.current.mode === 'pinch'
        ) {
          const [p1, p2] = Array.from(pointersRef.current.values());
          const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
          if (gestureRef.current.pinchDist > 0 && dist > 0) {
            const factorChange = dist / gestureRef.current.pinchDist;
            const focalX = (p1.x + p2.x) / 2;
            const focalY = (p1.y + p2.y) / 2;
            setTransform(prev => {
              const nextScale = clamp(
                prev.scale * factorChange,
                minScale,
                maxScale,
              );
              const f = nextScale / prev.scale;
              return clampTransform({
                scale: nextScale,
                tx: focalX - (focalX - prev.tx) * f,
                ty: focalY - (focalY - prev.ty) * f,
              });
            });
          }
          gestureRef.current.pinchDist = dist;
          return;
        }

        if (
          pointersRef.current.size === 1 &&
          gestureRef.current.mode === 'pan'
        ) {
          const dx = pt.x - gestureRef.current.startX;
          const dy = pt.y - gestureRef.current.startY;
          if (Math.hypot(dx, dy) > 8) {
            gestureRef.current.moved = true;
          }
          if (gestureRef.current.moved) {
            setTransform(prev =>
              clampTransform({
                scale: prev.scale,
                tx: gestureRef.current.startTx + dx,
                ty: gestureRef.current.startTy + dy,
              }),
            );
          }
        }
      },
      [clampTransform, minScale],
    );

    const onPointerUpOrCancel = useCallback(
      (e: ReactPointerEvent<HTMLDivElement>) => {
        const hadPointer = pointersRef.current.has(e.pointerId);
        pointersRef.current.delete(e.pointerId);
        if (!hadPointer) {
          return;
        }
        if (
          e.type === 'pointerup' &&
          gestureRef.current.mode === 'pan' &&
          !gestureRef.current.moved
        ) {
          const pt = getLocalPoint(e.clientX, e.clientY);
          handleTapAt(pt.x, pt.y);
        }
        if (pointersRef.current.size === 1) {
          const [remaining] = Array.from(pointersRef.current.values());
          gestureRef.current = {
            mode: 'pan',
            startX: remaining.x,
            startY: remaining.y,
            startTx: transformRef.current.tx,
            startTy: transformRef.current.ty,
            moved: true,
            pinchDist: 0,
          };
        } else if (pointersRef.current.size === 0) {
          gestureRef.current.mode = 'idle';
        }
      },
      [handleTapAt],
    );

    const onWheel = useCallback(
      (e: ReactWheelEvent<HTMLDivElement>) => {
        const pt = getLocalPoint(e.clientX, e.clientY);
        const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
        setTransform(prev => {
          const nextScale = clamp(prev.scale * factor, minScale, maxScale);
          const f = nextScale / prev.scale;
          return clampTransform({
            scale: nextScale,
            tx: pt.x - (pt.x - prev.tx) * f,
            ty: pt.y - (pt.y - prev.ty) * f,
          });
        });
      },
      [clampTransform, minScale],
    );

    const zoomBy = useCallback(
      (factor: number) => {
        const cx = cw / 2;
        const cy = ch / 2;
        setTransform(prev => {
          const nextScale = clamp(prev.scale * factor, minScale, maxScale);
          const f = nextScale / prev.scale;
          return clampTransform({
            scale: nextScale,
            tx: cx - (cx - prev.tx) * f,
            ty: cy - (cy - prev.ty) * f,
          });
        });
      },
      [ch, clampTransform, cw, minScale],
    );

    const exitingSet = useMemo(() => new Set(exitingIds), [exitingIds]);

    return (
      <div
        ref={viewportRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUpOrCancel}
        onPointerCancel={onPointerUpOrCancel}
        onWheel={onWheel}
        style={{
          position: 'relative',
          flex: 1,
          width: '100%',
          height: '100%',
          overflow: 'hidden',
          touchAction: 'none',
          cursor: 'grab',
        }}>
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: boardW,
            height: boardH,
            transformOrigin: '0 0',
            transform: `translate(${transform.tx}px, ${transform.ty}px) scale(${transform.scale})`,
          }}>
          <DottedGrid width={boardW} height={boardH} cellSize={BASE_CELL} />
          <svg
            width={boardW}
            height={boardH}
            style={{position: 'absolute', top: 0, left: 0, display: 'block'}}>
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
          </svg>
        </div>

        <div
          onPointerDown={e => e.stopPropagation()}
          style={{
            position: 'absolute',
            right: 12,
            bottom: 12,
            display: 'flex',
            gap: 6,
            zIndex: 5,
          }}>
          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => zoomBy(1 / 1.2)}
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: 'rgba(34, 43, 71, 0.85)',
              border: `1px solid ${colors.border}`,
              color: colors.text,
              fontSize: 18,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            −
          </button>
          <button
            type="button"
            aria-label="Reset zoom"
            onClick={resetFit}
            style={{
              height: 36,
              padding: '0 10px',
              borderRadius: 18,
              backgroundColor: 'rgba(34, 43, 71, 0.85)',
              border: `1px solid ${colors.border}`,
              color: colors.textMuted,
              fontSize: 12,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            Fit
          </button>
          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => zoomBy(1.2)}
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: 'rgba(34, 43, 71, 0.85)',
              border: `1px solid ${colors.border}`,
              color: colors.text,
              fontSize: 18,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            +
          </button>
        </div>
      </div>
    );
  },
);

export default Board;
