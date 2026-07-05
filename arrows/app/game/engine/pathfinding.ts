import {Arrow, Cell, Direction} from './types';

const DELTA: Record<Direction, {dr: number; dc: number}> = {
  up: {dr: -1, dc: 0},
  down: {dr: 1, dc: 0},
  left: {dr: 0, dc: -1},
  right: {dr: 0, dc: 1},
};

const cellKey = (row: number, col: number) => `${row},${col}`;

export const getHead = (arrow: Arrow): Cell =>
  arrow.cells[arrow.cells.length - 1];

export const findArrowAt = (arrows: Arrow[], row: number, col: number) =>
  arrows.find(a => a.cells.some(c => c.row === row && c.col === col));

export const isPathClear = (
  arrow: Arrow,
  arrows: Arrow[],
  rows: number,
  cols: number,
  ignoreIds: string[] = [],
): boolean => {
  const head = getHead(arrow);
  const ownCells = new Set(arrow.cells.map(c => cellKey(c.row, c.col)));
  const ignore = new Set(ignoreIds);
  const occupied = new Set<string>();

  arrows.forEach(a => {
    if (ignore.has(a.id)) {
      return;
    }
    a.cells.forEach(c => occupied.add(cellKey(c.row, c.col)));
  });

  const {dr, dc} = DELTA[arrow.direction];
  let r = head.row + dr;
  let c = head.col + dc;

  while (r >= 0 && r < rows && c >= 0 && c < cols) {
    const key = cellKey(r, c);
    if (occupied.has(key) && !ownCells.has(key)) {
      return false;
    }
    r += dr;
    c += dc;
  }

  return true;
};

export const removeArrow = (arrows: Arrow[], id: string) =>
  arrows.filter(a => a.id !== id);

// How many empty cells lie ahead of the head (in travel direction) before it
// would collide with another arrow or leave the board. Used to animate a
// "bump" when a blocked arrow is tapped: it slides forward this far, then back.
export const clearAhead = (
  arrow: Arrow,
  arrows: Arrow[],
  rows: number,
  cols: number,
  ignoreIds: string[] = [],
): number => {
  const h = getHead(arrow);
  const ownCells = new Set(arrow.cells.map(c => cellKey(c.row, c.col)));
  const ignore = new Set(ignoreIds);
  const occupied = new Set<string>();
  arrows.forEach(a => {
    if (ignore.has(a.id)) {
      return;
    }
    a.cells.forEach(c => occupied.add(cellKey(c.row, c.col)));
  });

  const {dr, dc} = DELTA[arrow.direction];
  let d = 0;
  let r = h.row + dr;
  let c = h.col + dc;
  while (r >= 0 && r < rows && c >= 0 && c < cols) {
    const key = cellKey(r, c);
    if (occupied.has(key) && !ownCells.has(key)) {
      break;
    }
    d++;
    r += dr;
    c += dc;
  }
  return d;
};

// A solid, filled triangular arrowhead. The base sits slightly behind the
// cell centre (where the thick body line terminates) so the shaft flows
// seamlessly into the head, and the tip leads ahead in the travel direction.
// Rendered filled + stroked with round joins so the corners are smooth.
const headTrianglePath = (
  cx: number,
  cy: number,
  direction: Direction,
  cellSize: number,
) => {
  'worklet';
  const f = cellSize * 0.36; // tip distance ahead of centre
  const s = cellSize * 0.3; // half base-width
  const b = cellSize * 0.06; // base tucked slightly behind centre
  switch (direction) {
    case 'up':
      return `M ${cx} ${cy - f} L ${cx - s} ${cy + b} L ${cx + s} ${cy + b} Z`;
    case 'down':
      return `M ${cx} ${cy + f} L ${cx - s} ${cy - b} L ${cx + s} ${cy - b} Z`;
    case 'left':
      return `M ${cx - f} ${cy} L ${cx + b} ${cy - s} L ${cx + b} ${cy + s} Z`;
    case 'right':
      return `M ${cx + f} ${cy} L ${cx - b} ${cy - s} L ${cx - b} ${cy + s} Z`;
  }
};

// How far the tail extends backward from the first cell (in cell units), so
// every arrow — including single-cell ones — shows a visible tail.
const TAIL_EXT = 0.55;

const bodyLength = (cells: Cell[]) => {
  'worklet';
  let len = 0;
  for (let i = 1; i < cells.length; i++) {
    len +=
      Math.abs(cells[i].row - cells[i - 1].row) +
      Math.abs(cells[i].col - cells[i - 1].col);
  }
  return len;
};

// Unit vector pointing backward from the tail (away from travel direction).
const tailUnit = (cells: Cell[], dr: number, dc: number) => {
  'worklet';
  if (cells.length >= 2) {
    const rr = cells[0].row - cells[1].row;
    const cc = cells[0].col - cells[1].col;
    const len = Math.abs(rr) + Math.abs(cc) || 1;
    return {br: rr / len, bc: cc / len};
  }
  return {br: -dr, bc: -dc};
};

export const getExitSteps = (arrow: Arrow, rows: number, cols: number) => {
  const {dr, dc} = DELTA[arrow.direction];
  const head = getHead(arrow);

  let edge = 0;
  if (dc > 0) {
    edge = cols - head.col;
  } else if (dc < 0) {
    edge = head.col + 1;
  } else if (dr > 0) {
    edge = rows - head.row;
  } else {
    edge = head.row + 1;
  }

  return bodyLength(arrow.cells) + TAIL_EXT + edge + 1;
};

export const getDirectionDelta = (direction: Direction) => DELTA[direction];

// Fraction of a cell used as the corner-rounding radius. Keeps the resting and
// moving (exit/bump) paths visually identical at every bend.
const CORNER_RADIUS = 0.32;

// Finer arc-length steps while animating so the path evolves continuously
// instead of popping grid vertices in/out each frame.
const TRAIN_SAMPLE_STEP = 0.05;

type Track = {
  trow: number[];
  tcol: number[];
  arc: number[];
  m: number;
  bodyLen: number;
};

const buildTrack = (
  cells: Cell[],
  dr: number,
  dc: number,
  rows: number,
  cols: number,
): Track => {
  'worklet';
  const n = cells.length;
  const head = cells[n - 1];
  const far = rows + cols + n + 2;
  const {br, bc} = tailUnit(cells, dr, dc);

  const trow: number[] = [cells[0].row + br * TAIL_EXT];
  const tcol: number[] = [cells[0].col + bc * TAIL_EXT];
  for (let i = 0; i < n; i++) {
    trow.push(cells[i].row);
    tcol.push(cells[i].col);
  }
  trow.push(head.row + dr * far);
  tcol.push(head.col + dc * far);

  const m = trow.length;
  const arc: number[] = [0];
  for (let i = 1; i < m; i++) {
    arc.push(
      arc[i - 1] +
        Math.abs(trow[i] - trow[i - 1]) +
        Math.abs(tcol[i] - tcol[i - 1]),
    );
  }

  return {trow, tcol, arc, m, bodyLen: arc[n]};
};

const pointOnTrack = (s: number, track: Track) => {
  'worklet';
  const {trow, tcol, arc, m} = track;
  let i = 0;
  while (i < m - 1 && arc[i + 1] < s) {
    i++;
  }
  if (i >= m - 1) {
    return {row: trow[m - 1], col: tcol[m - 1]};
  }
  const seg = arc[i + 1] - arc[i];
  const t = seg > 0 ? (s - arc[i]) / seg : 0;
  return {
    row: trow[i] + (trow[i + 1] - trow[i]) * t,
    col: tcol[i] + (tcol[i + 1] - tcol[i]) * t,
  };
};

// Drop nearly-collinear samples so corner rounding targets real bends, not the
// tiny segments produced by dense arc-length stepping.
const simplifyCollinear = (
  px: number[],
  py: number[],
  thresholdDeg: number = 6,
) => {
  'worklet';
  if (px.length <= 2) {
    return {px, py};
  }
  const threshold = (thresholdDeg * Math.PI) / 180;
  const keep = [0];
  for (let i = 1; i < px.length - 1; i++) {
    const ax = px[i] - px[i - 1];
    const ay = py[i] - py[i - 1];
    const bx = px[i + 1] - px[i];
    const by = py[i + 1] - py[i];
    const la = Math.sqrt(ax * ax + ay * ay) || 1;
    const lb = Math.sqrt(bx * bx + by * by) || 1;
    const dot = (ax * bx + ay * by) / (la * lb);
    const angle = Math.acos(Math.max(-1, Math.min(1, dot)));
    if (angle > threshold) {
      keep.push(i);
    }
  }
  keep.push(px.length - 1);
  return {
    px: keep.map(i => px[i]),
    py: keep.map(i => py[i]),
  };
};

// Emits an SVG path through the given pixel points, rounding every interior
// vertex: line to `radius` before the corner, quadratic curve through it, then
// continue. Radius is clamped to half the shorter adjacent segment so short
// stubs never overshoot. A worklet so it can drive animated `d` props.
const roundedPolyline = (px: number[], py: number[], radius: number) => {
  'worklet';
  const n = px.length;
  if (n === 0) {
    return '';
  }
  if (n === 1) {
    return `M ${px[0]} ${py[0]}`;
  }
  let d = `M ${px[0]} ${py[0]} `;
  for (let i = 1; i < n - 1; i++) {
    const v1x = px[i - 1] - px[i];
    const v1y = py[i - 1] - py[i];
    const v2x = px[i + 1] - px[i];
    const v2y = py[i + 1] - py[i];
    const l1 = Math.sqrt(v1x * v1x + v1y * v1y) || 1;
    const l2 = Math.sqrt(v2x * v2x + v2y * v2y) || 1;
    const r = Math.min(radius, l1 / 2, l2 / 2);
    const ax = px[i] + (v1x / l1) * r;
    const ay = py[i] + (v1y / l1) * r;
    const bx = px[i] + (v2x / l2) * r;
    const by = py[i] + (v2y / l2) * r;
    d += `L ${ax} ${ay} Q ${px[i]} ${py[i]} ${bx} ${by} `;
  }
  d += `L ${px[n - 1]} ${py[n - 1]}`;
  return d.trim();
};

// Renders the arrow as a fixed-length slice of its own path, extended straight
// off the board past the head. As `progress` (arc-length in cells) advances,
// the whole body slides forward along the path so the tail follows every bend
// like a train, and the head leads it off the grid.
export const buildTrainLinePath = (
  cells: Cell[],
  progress: number,
  dr: number,
  dc: number,
  cellSize: number,
  rows: number,
  cols: number,
) => {
  'worklet';
  const track = buildTrack(cells, dr, dc, rows, cols);
  const startArc = progress;
  const endArc = progress + track.bodyLen;
  const sliceLen = endArc - startArc;
  const steps = Math.max(2, Math.ceil(sliceLen / TRAIN_SAMPLE_STEP));

  // Uniform arc samples for smooth motion + track knots so bends stay crisp.
  const arcSamples: number[] = [];
  for (let s = 0; s <= steps; s++) {
    arcSamples.push(startArc + (sliceLen * s) / steps);
  }
  for (let i = 0; i < track.m; i++) {
    const a = track.arc[i];
    if (a >= startArc && a <= endArc) {
      arcSamples.push(a);
    }
  }
  arcSamples.sort((a, b) => a - b);

  const px: number[] = [];
  const py: number[] = [];
  let prevArc = -1;
  for (let i = 0; i < arcSamples.length; i++) {
    const a = arcSamples[i];
    if (i > 0 && a - prevArc < 0.001) {
      continue;
    }
    prevArc = a;
    const pt = pointOnTrack(a, track);
    px.push(pt.col * cellSize + cellSize / 2);
    py.push(pt.row * cellSize + cellSize / 2);
  }

  const simplified = simplifyCollinear(px, py);
  return roundedPolyline(
    simplified.px,
    simplified.py,
    cellSize * CORNER_RADIUS,
  );
};

export const buildTrainHeadPath = (
  cells: Cell[],
  direction: Direction,
  progress: number,
  dr: number,
  dc: number,
  cellSize: number,
  rows: number,
  cols: number,
) => {
  'worklet';
  const track = buildTrack(cells, dr, dc, rows, cols);
  const pt = pointOnTrack(progress + track.bodyLen, track);
  const visible =
    pt.col < cols &&
    pt.col + 1 > 0 &&
    pt.row < rows &&
    pt.row + 1 > 0;

  if (!visible) {
    return '';
  }

  const cx = pt.col * cellSize + cellSize / 2;
  const cy = pt.row * cellSize + cellSize / 2;

  return headTrianglePath(cx, cy, direction, cellSize);
};

// `ox`/`oy` are pixel offsets applied to the whole arrow — used to animate the
// "bump" toward a collision by shifting the rendered path. A worklet so it can
// drive an animated `d` prop from the UI thread.
export const cellsToSvgPath = (
  cells: Cell[],
  cellSize: number,
  direction: Direction,
  ox: number = 0,
  oy: number = 0,
) => {
  'worklet';
  if (!cells.length) {
    return '';
  }

  const {dr, dc} = DELTA[direction];
  const {br, bc} = tailUnit(cells, dr, dc);

  // Ordered polyline: tail stub -> every cell centre.
  const xs: number[] = [
    (cells[0].col + bc * TAIL_EXT) * cellSize + cellSize / 2 + ox,
  ];
  const ys: number[] = [
    (cells[0].row + br * TAIL_EXT) * cellSize + cellSize / 2 + oy,
  ];
  for (let i = 0; i < cells.length; i++) {
    xs.push(cells[i].col * cellSize + cellSize / 2 + ox);
    ys.push(cells[i].row * cellSize + cellSize / 2 + oy);
  }

  return roundedPolyline(xs, ys, cellSize * CORNER_RADIUS);
};

export const arrowHeadPath = (
  head: Cell,
  direction: Direction,
  cellSize: number,
  ox: number = 0,
  oy: number = 0,
) => {
  'worklet';
  const cx = head.col * cellSize + cellSize / 2 + ox;
  const cy = head.row * cellSize + cellSize / 2 + oy;

  return headTrianglePath(cx, cy, direction, cellSize);
};
