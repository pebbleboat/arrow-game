import {getDirectionDelta, isPathClear} from './pathfinding';
import {
  hashSeed,
  hashString,
  mulberry32,
  randInt,
  shuffle,
  type Rng,
} from './rng';
import type {
  Arrow,
  Cell,
  Direction,
  GeneratedLevel,
  HintResult,
  ValidateMovesResult,
} from './types';

const DIR_NAMES: Direction[] = ['up', 'down', 'left', 'right'];

const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));

const cellKey = (row: number, col: number) => `${row},${col}`;

type ShapeName =
  | 'square' | 'heart' | 'circle' | 'diamond' | 'plus' | 'triangle'
  | 'hourglass' | 'star' | 'moon' | 'house' | 'tree' | 'mushroom'
  | 'bolt' | 'crown' | 'fish' | 'cat';
type CutName = 'none' | 'hole' | 'windows' | 'split' | 'band';
/** rings = loops inside loops, maze = tight zigzags, mixed = rings outside, maze inside. */
type StyleName = 'rings' | 'maze' | 'mixed';

const SHAPES: ShapeName[] = [
  'heart', 'star', 'circle', 'house', 'diamond', 'tree', 'square', 'fish',
  'plus', 'crown', 'triangle', 'mushroom', 'hourglass', 'cat', 'moon', 'bolt',
];
const CUTS: CutName[] = ['none', 'hole', 'windows'];

/** Too thin to stay recognisable with a piece cut out. */
const THIN: ShapeName[] = ['star', 'moon', 'bolt', 'hourglass', 'fish', 'tree'];

/** Every usable outline and cut-out pair, in play order. None repeats. */
const LOOKS = Array.from({length: SHAPES.length * CUTS.length}, (_, i) => ({
  shape: SHAPES[i % SHAPES.length],
  cut: CUTS[i % CUTS.length],
})).filter(({shape, cut}) => cut === 'none' || !THIN.includes(shape));
const STYLES: StyleName[] = ['rings', 'mixed', 'maze'];

/** Height divided by width, so that each silhouette is not stretched. */
const ASPECT: Record<ShapeName, number> = {
  square: 1.4, heart: 1.05, circle: 1.15, diamond: 1.35, plus: 1.25,
  triangle: 1.15, hourglass: 1.45, star: 1.1, moon: 1.2, house: 1.2,
  tree: 1.35, mushroom: 1.15, bolt: 1.5, crown: 1, fish: 0.95, cat: 1.1,
};

// The board zooms and scrolls, so it can be bigger than the screen.
const MAX_COLS = 34;
const MAX_ROWS = 46;
/** Difficulty keeps rising until this level. */
const PEAK_LEVEL = 200;

const rowsFor = (shape: ShapeName, cols: number) =>
  Math.min(Math.round(cols * ASPECT[shape]), MAX_ROWS);

function countCells(shape: ShapeName, cut: CutName, cols: number) {
  const rows = rowsFor(shape, cols);
  let count = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = ((c + 0.5) / cols) * 2 - 1;
      const y = ((r + 0.5) / rows) * 2 - 1;
      if (inOutline(shape, x, y) && !inCut(cut, x, y)) {
        count++;
      }
    }
  }
  return count;
}

/** From this level on, boards are big and tangled. */
const HARD_FROM_LEVEL = 5;

/** Compute size and look of a level. Levels ramp in waves of five. */
export function levelShape(level: number, look = level - 4) {
  // Gentle warm-up, then a jump to 60% of full difficulty, maxing out at level 30.
  const t =
    level < HARD_FROM_LEVEL
      ? (level - 1) / 30
      : Math.min(0.6 + (level - HARD_FROM_LEVEL) / 60, 1);
  const step = (level - 1) % 5;
  const tier: 'Easy' | 'Medium' | 'Hard' =
    step === 0 ? 'Easy' : step === 4 ? 'Hard' : 'Medium';
  // Levels 4 and 5 are small, so they use whole outlines.
  const picked = LOOKS[look % LOOKS.length];
  const shape: ShapeName = level <= 3 ? 'square' : picked.shape;
  const cut: CutName = level < HARD_FROM_LEVEL ? 'none' : picked.cut;
  // The warm-up uses wrapping paths only, so loops show up on small boards.
  const style: StyleName =
    level < HARD_FROM_LEVEL ? 'rings' : STYLES[(level - 1) % STYLES.length];
  // 0 at the first hard level, 1 at the peak.
  const growth = clamp(
    (level - HARD_FROM_LEVEL) / (PEAK_LEVEL - HARD_FROM_LEVEL), 0, 1,
  );
  // Warm-up boards are small. After that, size the grid by how many cells the
  // outline really holds, so thin or cut-out shapes are not left half empty.
  let cols = level <= 3 ? 4 + level : Math.round(9 + t * 7);
  if (level >= HARD_FROM_LEVEL) {
    const wanted = 240 + growth * 760; // 240 -> 1000 cells
    cols = 12;
    while (cols < MAX_COLS && countCells(shape, cut, cols) < wanted) {
      cols++;
    }
  }
  return {
    cols,
    rows: rowsFor(shape, cols),
    maxLength: Math.round(14 + growth * 28), // longest arrow: 14 -> 42 cells
    // How strongly heads are turned inwards, so that exits cross more of the board.
    reach: level < HARD_FROM_LEVEL ? 0 : 0.4 + growth * 1.2,
    shape,
    cut,
    style,
    step,
    tier,
  };
}

/** Outlines drawn as corner points, with x and y from -1 to 1 (y points down). */
const POLYGONS: Partial<Record<ShapeName, number[][]>> = {
  star: [[0, -1], [0.33, -0.36], [1, -0.28], [0.56, 0.22], [0.72, 1],
    [0, 0.6], [-0.72, 1], [-0.56, 0.22], [-1, -0.28], [-0.33, -0.36]],
  house: [[0, -1], [1, -0.15], [0.78, -0.15], [0.78, 1], [-0.78, 1],
    [-0.78, -0.15], [-1, -0.15]],
  tree: [[0, -1], [0.62, -0.35], [0.33, -0.35], [0.82, 0.15], [0.48, 0.15],
    [1, 0.65], [0.28, 0.65], [0.28, 1], [-0.28, 1], [-0.28, 0.65], [-1, 0.65],
    [-0.48, 0.15], [-0.82, 0.15], [-0.33, -0.35], [-0.62, -0.35]],
  bolt: [[-0.15, -1], [0.85, -1], [0.25, -0.2], [0.95, -0.2], [-0.55, 1],
    [-0.15, 0.15], [-0.85, 0.15]],
  crown: [[-1, -0.95], [-0.45, -0.15], [0, -1], [0.45, -0.15], [1, -0.95],
    [0.9, 1], [-0.9, 1]],
  cat: [[-0.95, -1], [-0.35, -0.55], [0.35, -0.55], [0.95, -1], [1, 0.45],
    [0.55, 1], [-0.55, 1], [-1, 0.45]],
};

/** Ray-casting test: is (x, y) inside the polygon? */
function inPolygon(points: number[][], x: number, y: number) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ax, ay] = points[i];
    const [bx, by] = points[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) {
      inside = !inside;
    }
  }
  return inside;
}

function inOutline(shape: ShapeName, x: number, y: number) {
  const polygon = POLYGONS[shape];
  if (polygon) {
    return inPolygon(polygon, x, y);
  }
  switch (shape) {
    case 'heart': {
      const hx = x * 1.14;
      const hy = -y * 1.13 + 0.12;
      return (hx * hx + hy * hy - 1) ** 3 - hx * hx * hy ** 3 <= 0;
    }
    case 'circle':
      return x * x + y * y <= 1.08;
    case 'diamond':
      return Math.abs(x) + Math.abs(y) <= 1.1;
    case 'plus':
      return Math.abs(x) <= 0.45 || Math.abs(y) <= 0.36;
    case 'hourglass':
      return Math.abs(x) <= 0.22 + Math.abs(y) * 0.8;
    case 'triangle':
      return Math.abs(x) <= (y + 1) / 2 + 0.12;
    case 'moon':
      return x * x + y * y <= 1.08 && (x - 0.65) ** 2 + (y + 0.15) ** 2 > 0.55;
    case 'mushroom':
      return y <= 0.1
        ? x * x + ((y - 0.1) / 1.1) ** 2 <= 1.02
        : Math.abs(x) <= 0.42;
    case 'fish':
      return (
        ((x + 0.22) / 0.8) ** 2 + (y / 0.8) ** 2 <= 1 ||
        (x >= 0.4 && Math.abs(y) <= (x - 0.3) * 1.25)
      );
    default:
      return true;
  }
}

/** Is this cell removed by the cut-out? Exit paths may cross the holes. */
function inCut(cut: CutName, x: number, y: number) {
  switch (cut) {
    case 'hole':
      return x * x + y * y < 0.11;
    case 'windows':
      return (Math.abs(x) - 0.38) ** 2 + (Math.abs(y) - 0.36) ** 2 < 0.03;
    case 'split':
      return Math.abs(x) < 0.09;
    case 'band':
      return Math.abs(y - 0.05) < 0.07;
    default:
      return false;
  }
}

function rayCells(
  rows: number,
  cols: number,
  from: Cell,
  dir: Direction,
): Set<string> {
  const {dr, dc} = getDirectionDelta(dir);
  const set = new Set<string>();
  let r = from.row + dr;
  let c = from.col + dc;
  while (r >= 0 && r < rows && c >= 0 && c < cols) {
    set.add(cellKey(r, c));
    r += dr;
    c += dc;
  }
  return set;
}

/** Greedily remove clear arrows until solved or stuck. */
export function simulateGreedy(arrows: Arrow[], rows: number, cols: number) {
  let remaining = arrows.slice();
  const order: string[] = [];
  let progress = true;

  while (progress && remaining.length > 0) {
    progress = false;
    for (const arrow of remaining) {
      if (isPathClear(arrow, remaining, rows, cols)) {
        order.push(arrow.id);
        remaining = remaining.filter(a => a.id !== arrow.id);
        progress = true;
      }
    }
  }

  return {solved: remaining.length === 0, order};
}

type Board = {rows: number; cols: number; arrows: Arrow[]};

const neighbours = (c: Cell): Cell[] =>
  DIR_NAMES.map(d => {
    const {dr, dc} = getDirectionDelta(d);
    return {row: c.row + dr, col: c.col + dc};
  });

/** 0 for cells on the edge of the shape, 1 for the next ring in, and so on. */
function ringDepths(inside: Set<string>, cells: Cell[]) {
  const depth = new Map<string, number>();
  let left = cells.slice();
  for (let d = 0; left.length > 0; d++) {
    const edge = left.filter(c => {
      for (let y = -1; y <= 1; y++) {
        for (let x = -1; x <= 1; x++) {
          const k = cellKey(c.row + y, c.col + x);
          if (!inside.has(k) || (depth.has(k) && depth.get(k)! < d)) {
            return true;
          }
        }
      }
      return false;
    });
    edge.forEach(c => depth.set(cellKey(c.row, c.col), d));
    left = left.filter(c => !depth.has(cellKey(c.row, c.col)));
  }
  return depth;
}

/** Join stubs end to end with a neighbour, so few tiny arrows are left. */
function joinShortPaths(paths: Cell[][], minLength: number, maxLength: number) {
  const touching = (a: Cell, b: Cell) =>
    Math.abs(a.row - b.row) + Math.abs(a.col - b.col) === 1;
  const join = (a: Cell[], b: Cell[]): Cell[] | null => {
    for (const x of [a, a.slice().reverse()]) {
      for (const y of [b, b.slice().reverse()]) {
        if (touching(x[x.length - 1], y[0])) {
          return [...x, ...y];
        }
      }
    }
    return null;
  };

  const result = paths.slice();
  let changed = true;
  while (changed) {
    changed = false;
    result.sort((a, b) => a.length - b.length);
    for (let i = 0; i < result.length && !changed; i++) {
      if (result[i].length >= minLength) {
        break;
      }
      for (let j = i + 1; j < result.length; j++) {
        if (result[i].length + result[j].length > maxLength) {
          break;
        }
        const joined = join(result[i], result[j]);
        if (joined) {
          result.splice(j, 1);
          result[i] = joined;
          changed = true;
          break;
        }
      }
    }
  }
  return result;
}

/** How dull a path looks: long straights, regular zigzags and tiny stubs. */
function dullness(path: Cell[]) {
  let cost = path.length < 4 ? 6 : 0;
  let run = 1; // steps since the last turn
  let previousRun = 0;
  for (let i = 2; i < path.length; i++) {
    const straight =
      path[i].row - path[i - 1].row === path[i - 1].row - path[i - 2].row &&
      path[i].col - path[i - 1].col === path[i - 1].col - path[i - 2].col;
    if (straight) {
      run++;
      if (run > 3) {
        cost += (run - 3) * 3;
      }
    } else {
      if (run === 1 && previousRun === 1) {
        cost += 3; // turn, turn, turn draws a wave
      }
      previousRun = run;
      run = 1;
    }
  }
  return cost;
}

/**
 * Tangle the paths. Each move takes the end of one path and bites into a
 * neighbouring cell, stealing part of the path that was there. The same cells
 * stay covered, but the paths wander into each other's territory.
 */
function tangle(paths: Cell[][], maxLength: number, rng: Rng): Cell[][] {
  const list = paths.slice();
  const owner = new Map<string, Cell[]>();
  const claim = (p: Cell[]) =>
    p.forEach(c => owner.set(cellKey(c.row, c.col), p));
  list.forEach(claim);
  const moves = owner.size * 60;

  for (let m = 0; m < moves; m++) {
    const chosen = list[randInt(rng, 0, list.length - 1)];
    const path = rng() < 0.5 ? chosen : chosen.slice().reverse();
    const end = path[path.length - 1];
    const {dr, dc} = getDirectionDelta(DIR_NAMES[randInt(rng, 0, 3)]);
    const key = cellKey(end.row + dr, end.col + dc);
    const other = owner.get(key);
    if (!other) {
      continue;
    }
    const k = other.findIndex(c => cellKey(c.row, c.col) === key);
    let removed: Cell[][];
    let added: Cell[][];

    if (other === chosen) {
      const at = path.findIndex(c => cellKey(c.row, c.col) === key);
      if (at >= path.length - 2) {
        continue;
      }
      removed = [chosen];
      added = [[...path.slice(0, at + 1), ...path.slice(at + 1).reverse()]];
    } else {
      const takeStart = rng() < 0.5;
      const grown = takeStart
        ? [...path, ...other.slice(0, k + 1).reverse()]
        : [...path, ...other.slice(k)];
      const rest = takeStart ? other.slice(k + 1) : other.slice(0, k);
      if (grown.length > maxLength || rest.length === 1) {
        continue;
      }
      removed = [chosen, other];
      added = rest.length ? [grown, rest] : [grown];
    }

    const total = (all: Cell[][]) => all.reduce((n, p) => n + dullness(p), 0);
    const change = total(added) - total(removed);
    // Sometimes accept a slightly worse shape, so it does not get stuck.
    if (change > 0 && rng() > Math.exp(-change / 0.8)) {
      continue;
    }
    for (const p of removed) {
      list.splice(list.indexOf(p), 1);
    }
    added.forEach(p => {
      list.push(p);
      claim(p);
    });
  }
  return list;
}

/** Step 1: cut the whole silhouette into winding paths. */
function fillWithPaths(
  cells: Cell[],
  style: StyleName,
  maxLength: number,
  rng: Rng,
): Cell[][] {
  const inside = new Set(cells.map(c => cellKey(c.row, c.col)));
  const depth = ringDepths(inside, cells);
  const unused = new Set(inside);
  const open = (c: Cell) => unused.has(cellKey(c.row, c.col));
  const exits = (c: Cell) => neighbours(c).filter(open).length;
  const depthOf = (c: Cell) => depth.get(cellKey(c.row, c.col))!;
  const paths: Cell[][] = [];

  while (unused.size > 0) {
    // Start in the tightest corner, outermost first, to avoid leaving holes.
    let start: Cell | null = null;
    let lowest = Infinity;
    for (const c of cells) {
      if (open(c)) {
        const value = depthOf(c) * 10 + exits(c) * 3 + rng();
        if (value < lowest) {
          lowest = value;
          start = c;
        }
      }
    }

    const path = [start!];
    unused.delete(cellKey(start!.row, start!.col));
    const length = randInt(rng, Math.ceil(maxLength / 3), maxLength);
    const followRing =
      style === 'rings' || (style === 'mixed' && depthOf(start!) < 2);
    let previous: Cell | null = null;
    // Straight stretches of uneven length, so bodies do not look like a wave.
    let run = 1;
    let wanted = randInt(rng, 1, 6);

    while (path.length < length) {
      const current = path[path.length - 1];
      let next: Cell | null = null;
      let bestValue = -Infinity;
      for (const n of neighbours(current).filter(open)) {
        const straight =
          previous !== null &&
          n.row - current.row === current.row - previous.row &&
          n.col - current.col === current.col - previous.col;
        let value = -exits(n) + rng() * 2;
        if (previous !== null) {
          value += straight === run < wanted ? 3 : 0;
          if (!straight && run < 2) {
            value -= 7; // two turns in a row is what draws a wave
          }
        }
        if (followRing) {
          value -= Math.abs(depthOf(n) - depthOf(start!)) * 5;
        }
        if (value > bestValue) {
          bestValue = value;
          next = n;
        }
      }
      if (!next) {
        break;
      }
      const turned =
        previous !== null &&
        (next.row - current.row !== current.row - previous.row ||
          next.col - current.col !== current.col - previous.col);
      if (turned) {
        run = 1;
        wanted = randInt(rng, 1, 6);
      } else {
        run++;
      }
      previous = current;
      path.push(next);
      unused.delete(cellKey(next.row, next.col));
    }
    paths.push(path);
  }

  // Glue leftover single cells onto the end of a neighbouring path.
  const touching = (a: Cell, b: Cell) =>
    Math.abs(a.row - b.row) + Math.abs(a.col - b.col) === 1;
  for (const single of paths.filter(p => p.length === 1)) {
    if (single.length !== 1) {
      continue;
    }
    for (const other of paths) {
      if (other === single || other.length === 0) {
        continue;
      }
      if (touching(other[0], single[0])) {
        other.unshift(single.pop()!);
        break;
      }
      if (touching(other[other.length - 1], single[0])) {
        other.push(single.pop()!);
        break;
      }
    }
  }
  return joinShortPaths(
    paths.filter(p => p.length > 1),
    Math.ceil(maxLength * 0.75),
    maxLength,
  );
}

/**
 * Step 2: take paths off the board one by one, choosing which end is the head.
 * The order we take them off in is a valid solution, so every board is solvable.
 */
function orientPaths(
  paths: Cell[][],
  rows: number,
  cols: number,
  reach: number,
  rng: Rng,
): Arrow[] {
  const remaining = new Set<Cell[]>(paths);
  const occupied = new Set<string>();
  paths.forEach(p => p.forEach(c => occupied.add(cellKey(c.row, c.col))));
  const removedAt = new Map<string, number>(); // cell -> step it was freed
  const arrows: Arrow[] = [];

  /** The path as an arrow pointing out of its last cell, if it can leave now. */
  const exitFor = (cells: Cell[]) => {
    const head = cells[cells.length - 1];
    const neck = cells[cells.length - 2];
    const direction = DIR_NAMES.find(d => {
      const {dr, dc} = getDirectionDelta(d);
      return head.row - neck.row === dr && head.col - neck.col === dc;
    })!;
    const ray = [...rayCells(rows, cols, head, direction)];
    return ray.some(k => occupied.has(k)) ? null : {cells, direction, ray};
  };

  const release = (path: Cell[]) => {
    remaining.delete(path);
    path.forEach(c => occupied.delete(cellKey(c.row, c.col)));
  };

  while (remaining.size > 0) {
    let best: {path: Cell[]; cells: Cell[]; direction: Direction} | null = null;
    let bestValue = -Infinity;

    for (const path of remaining) {
      for (const cells of [path, path.slice().reverse()]) {
        const exit = exitFor(cells);
        if (!exit) {
          continue;
        }
        // Prefer exits that had to wait for the most recently freed arrows.
        let latest = 0;
        let waited = 0;
        let gap = 0; // cells between the head and the first thing in its way
        let distance = 0;
        for (const k of exit.ray) {
          distance++;
          const at = removedAt.get(k);
          if (at !== undefined) {
            latest = Math.max(latest, at);
            waited++;
            gap = gap || distance;
          }
        }
        const value = latest * 3 + waited + gap * reach * 2 + rng() * 4;
        if (value > bestValue) {
          bestValue = value;
          best = {path, cells, direction: exit.direction};
        }
      }
    }

    if (best) {
      const step = arrows.length + 1;
      best.cells.forEach(c => removedAt.set(cellKey(c.row, c.col), step));
      release(best.path);
      arrows.push({id: `a${step}`, cells: best.cells, direction: best.direction});
      continue;
    }

    // Deadlock: split one path so that one of the pieces can leave.
    let split: [Cell[], Cell[], Cell[]] | null = null;
    let shortest = -1;
    for (const path of remaining) {
      for (let i = 1; i < path.length; i++) {
        const a = path.slice(0, i);
        const b = path.slice(i);
        const size = Math.min(a.length, b.length);
        if (size <= shortest) {
          continue;
        }
        const canLeave =
          (a.length > 1 && (exitFor(a) || exitFor(a.slice().reverse()))) ||
          (b.length > 1 && (exitFor(b) || exitFor(b.slice().reverse())));
        if (canLeave) {
          split = [path, a, b];
          shortest = size;
        }
      }
    }
    if (!split) {
      // Only tiny stuck pieces are left. Drop one and carry on.
      release(remaining.values().next().value!);
      continue;
    }
    const [path, a, b] = split;
    remaining.delete(path);
    for (const piece of [a, b]) {
      if (piece.length > 1) {
        remaining.add(piece);
      } else {
        occupied.delete(cellKey(piece[0].row, piece[0].col));
      }
    }
  }
  return arrows;
}

/** Share of arrows that may be free to leave at the start: [level, share]. */
const FREE_SHARE = [[6, 0.12], [51, 0.08], [101, 0.05], [196, 0.02]];

function freeShare(level: number) {
  for (let i = 1; i < FREE_SHARE.length; i++) {
    const [fromLevel, from] = FREE_SHARE[i - 1];
    const [toLevel, to] = FREE_SHARE[i];
    if (level <= toLevel) {
      const part = Math.max(0, level - fromLevel) / (toLevel - fromLevel);
      return from + (to - from) * part;
    }
  }
  return FREE_SHARE[FREE_SHARE.length - 1][1];
}

/** How many arrows may be free on a board of this size (always at least one). */
const freeLimit = (arrowCount: number, share: number) =>
  Math.max(1, Math.floor(arrowCount * share));

/** An arrow pointing out of the last cell of `cells`. */
function arrowFrom(cells: Cell[]): Arrow {
  const head = cells[cells.length - 1];
  const neck = cells[cells.length - 2];
  const direction = DIR_NAMES.find(d => {
    const {dr, dc} = getDirectionDelta(d);
    return head.row - neck.row === dr && head.col - neck.col === dc;
  })!;
  return {id: '', cells, direction};
}

/** 0 if every free head is on the edge, higher if they hide in the middle. */
function buried(
  arrows: Arrow[],
  blockers: number[][],
  rows: number,
  cols: number,
) {
  let total = 0;
  let count = 0;
  arrows.forEach((a, i) => {
    if (blockers[i].length === 0) {
      const {row, col} = a.cells[a.cells.length - 1];
      total += rayCells(rows, cols, {row, col}, a.direction).size;
      count++;
    }
  });
  return count ? total / count / Math.max(rows, cols) : 0;
}

/** Which arrows can leave at once, and can the whole board be cleared? */
function analyse(arrows: Arrow[], rows: number, cols: number) {
  const owner = new Int16Array(rows * cols).fill(-1);
  arrows.forEach((a, i) =>
    a.cells.forEach(c => (owner[c.row * cols + c.col] = i)),
  );

  let selfBlocked = false;
  let far = 0; // blocked arrows whose blocker is 4+ cells away: easy to miss
  const blockers = arrows.map((a, i) => {
    const {dr, dc} = getDirectionDelta(a.direction);
    const head = a.cells[a.cells.length - 1];
    const found: number[] = [];
    let r = head.row + dr;
    let c = head.col + dc;
    let distance = 1;
    while (r >= 0 && r < rows && c >= 0 && c < cols) {
      const o = owner[r * cols + c];
      if (o === i) {
        selfBlocked = true;
      } else if (o >= 0 && !found.includes(o)) {
        if (found.length === 0 && distance >= 4) {
          far++;
        }
        found.push(o);
      }
      r += dr;
      c += dc;
      distance++;
    }
    return found;
  });

  // Play the board through, counting how many arrows are ready at each turn.
  const waiting = blockers.map(list => list.length);
  const dependents: number[][] = arrows.map(() => []);
  blockers.forEach((list, i) => list.forEach(b => dependents[b].push(i)));
  const ready = waiting.flatMap((n, i) => (n === 0 ? [i] : []));
  const order: number[] = [];
  let openness = 0;
  while (ready.length > 0) {
    openness += ready.length / (arrows.length - order.length);
    const [next] = ready.splice((order.length * 7) % ready.length, 1);
    order.push(next);
    for (const i of dependents[next]) {
      if (--waiting[i] === 0) {
        ready.push(i);
      }
    }
  }

  return {
    /** Higher means the player has to look longer for the next arrow. */
    thought:
      far / arrows.length -
      (2 * openness) / Math.max(1, order.length) +
      buried(arrows, blockers, rows, cols),
    free: blockers.flatMap((list, i) => (list.length === 0 ? [i] : [])),
    solvable: !selfBlocked && order.length === arrows.length,
    order,
  };
}

/** Every way of re-pointing arrow `i`: turn it round, join it, or cut it. */
function* alternatives(
  arrows: Arrow[],
  i: number,
  maxLength: number,
): Generator<Arrow[]> {
  const cells = arrows[i].cells;
  const flipped = (p: Cell[]) => p.slice().reverse();
  const without = (...skip: number[]) =>
    arrows.filter((_, k) => !skip.includes(k));

  yield [...without(i), arrowFrom(flipped(cells))];

  for (let j = 0; j < arrows.length; j++) {
    const other = arrows[j].cells;
    if (j === i || cells.length + other.length > maxLength * 1.5) {
      continue;
    }
    for (const a of [cells, flipped(cells)]) {
      for (const b of [other, flipped(other)]) {
        const end = a[a.length - 1];
        if (Math.abs(end.row - b[0].row) + Math.abs(end.col - b[0].col) === 1) {
          const joined = [...a, ...b];
          yield [...without(i, j), arrowFrom(joined)];
          yield [...without(i, j), arrowFrom(flipped(joined))];
        }
      }
    }
  }

  for (let m = 2; m <= cells.length - 2; m++) {
    const first = cells.slice(0, m);
    const second = cells.slice(m);
    for (const a of [first, flipped(first)]) {
      for (const b of [second, flipped(second)]) {
        yield [...without(i), arrowFrom(a), arrowFrom(b)];
      }
    }
  }
}

/** Re-point free arrows until only `share` of the board can leave at once. */
function closeExits(
  board: Arrow[],
  rows: number,
  cols: number,
  share: number,
  maxLength: number,
): Arrow[] {
  let arrows = board;
  let state = analyse(arrows, rows, cols);
  let improved = true;

  while (
    improved &&
    state.free.length > freeLimit(arrows.length, share)
  ) {
    improved = false;
    search: for (const i of state.free) {
      for (const option of alternatives(arrows, i, maxLength)) {
        const next = analyse(option, rows, cols);
        if (next.solvable && next.free.length < state.free.length) {
          arrows = option;
          state = next;
          improved = true;
          break search;
        }
      }
    }
  }

  // Turn arrows round wherever that hides the next move better.
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < arrows.length; i++) {
      const turned = arrows.slice();
      turned[i] = arrowFrom(arrows[i].cells.slice().reverse());
      const next = analyse(turned, rows, cols);
      if (
        next.solvable &&
        next.free.length <= state.free.length &&
        next.thought > state.thought
      ) {
        arrows = turned;
        state = next;
      }
    }
  }

  // Number the arrows in solution order.
  return state.order.map((k, n) => ({...arrows[k], id: `a${n + 1}`}));
}

/** Share of arrows that are stretched into extra-long ones. */
const LONG_SHARE = 0.1;

/** Join a few arrows with their neighbours so that some are much longer. */
function stretchArrows(
  board: Arrow[],
  rows: number,
  cols: number,
  length: number,
  rng: Rng,
): Arrow[] {
  let arrows = board;
  let state = analyse(arrows, rows, cols);
  const wanted = Math.max(2, Math.round(board.length * LONG_SHARE));
  const tried = new Set<Cell[]>();

  for (let done = 0; done < wanted; ) {
    const open = arrows.filter(a => !tried.has(a.cells));
    if (open.length === 0) {
      break;
    }
    let current = open[randInt(rng, 0, open.length - 1)];
    let grown = true;

    while (grown && current.cells.length < length) {
      grown = false;
      const i = arrows.indexOf(current);
      for (const option of alternatives(arrows, i, length)) {
        const longest = option[option.length - 1];
        // Only joins: one arrow fewer, and the new one is longer.
        if (option.length !== arrows.length - 1) {
          continue;
        }
        const next = analyse(option, rows, cols);
        if (next.solvable && next.free.length <= state.free.length) {
          arrows = option;
          state = next;
          current = longest;
          grown = true;
          break;
        }
      }
    }
    tried.add(current.cells);
    if (current.cells.length >= length * 0.75) {
      done++;
    }
  }

  // Number the arrows in solution order again.
  return state.order.map((k, n) => ({...arrows[k], id: `a${n + 1}`}));
}

/**
 * Make decoys: shave the tails sitting right in front of a head, so the arrow
 * looks free at a glance but is blocked further along. Removing cells can never
 * make a board unsolvable.
 */
function openSightLines(arrows: Arrow[], rows: number, cols: number): Arrow[] {
  let result = arrows;
  let freeCount = analyse(result, rows, cols).free.length;

  for (let i = 0; i < result.length; i++) {
    const {cells, direction} = result[i];
    const {dr, dc} = getDirectionDelta(direction);
    const head = cells[cells.length - 1];
    let trial = result;

    for (let d = 1; ; d++) {
      const r = head.row + dr * d;
      const c = head.col + dc * d;
      if (r < 0 || r >= rows || c < 0 || c >= cols) {
        break; // nothing further out, so this arrow would become free
      }
      const j = trial.findIndex(a =>
        a.cells.some(cell => cell.row === r && cell.col === c),
      );
      if (j < 0) {
        continue;
      }
      if (d >= 5) {
        const count = analyse(trial, rows, cols).free.length;
        if (trial !== result && count <= freeCount) {
          result = trial;
          freeCount = count;
        }
        break;
      }
      // Only a tail can be shaved, and the arrow must stay a decent length.
      const other = trial[j];
      const tail = other.cells[0];
      if (tail.row !== r || tail.col !== c || other.cells.length <= 4) {
        break;
      }
      trial = trial.slice();
      trial[j] = {...other, cells: other.cells.slice(1)};
      d--; // look at this cell again
    }
  }
  return result;
}

function buildRawBoard(shapeLevel: number, seed: number, look?: number): Board {
  const {rows, cols, maxLength, reach, shape, cut, style} =
    levelShape(shapeLevel, look);
  const rng = mulberry32(seed);

  const cells: Cell[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = ((c + 0.5) / cols) * 2 - 1;
      const y = ((r + 0.5) / rows) * 2 - 1;
      if (inOutline(shape, x, y) && !inCut(cut, x, y)) {
        cells.push({row: r, col: c});
      }
    }
  }

  let filled = fillWithPaths(cells, style, maxLength, rng);
  if (shapeLevel >= HARD_FROM_LEVEL) {
    filled = tangle(filled, maxLength, rng);
  }
  const paths = shuffle(filled, rng);
  let arrows = orientPaths(paths, rows, cols, reach, rng);
  if (shapeLevel >= HARD_FROM_LEVEL) {
    const share = freeShare(shapeLevel);
    arrows = closeExits(arrows, rows, cols, share, maxLength);
    arrows = stretchArrows(arrows, rows, cols, Math.round(maxLength * 1.7), rng);
    arrows = openSightLines(arrows, rows, cols);
  }
  return {rows, cols, arrows};
}

/** How hard a board is to read. Higher means harder. */
export function scoreBoard({rows, cols, arrows}: Board): number {
  if (arrows.length === 0) {
    return -1;
  }
  const {solvable, free, thought} = analyse(arrows, rows, cols);
  if (!solvable) {
    return -1;
  }
  return (
    thought * 100 +
    (1 - free.length / arrows.length) * 60 + // few ways in
    arrows.length * 0.5
  );
}

const levelCache = new Map<string, GeneratedLevel>();

function generateWithSeeder(
  cacheKey: string,
  levelNumber: number,
  shapeLevel: number,
  seedForAttempt: (attempt: number) => number,
  maxAttempts: number,
  look?: number,
): GeneratedLevel {
  if (maxAttempts === 200) {
    const cached = levelCache.get(cacheKey);
    if (cached) {
      return cached;
    }
  }

  // Build several boards, rank them, and pick one to match the wave position.
  // Big boards take longer to build, so compare fewer of them.
  const {cols: width, rows: height} = levelShape(shapeLevel, look);
  const limit = width * height > 900 ? 6 : 12;
  const count = clamp(maxAttempts, 1, limit);
  const ranked = Array.from({length: count}, (_, attempt) => {
    const board = buildRawBoard(shapeLevel, seedForAttempt(attempt), look);
    return {board, score: scoreBoard(board)};
  }).sort((a, b) => a.score - b.score);

  // After the warm-up, even the breather levels skip the easiest boards.
  const ranks =
    shapeLevel < HARD_FROM_LEVEL
      ? [0, 0.35, 0.55, 0.75, 1]
      : [0.5, 0.65, 0.75, 0.85, 1];
  const rank = ranks[levelShape(shapeLevel).step];
  // Past the warm-up, only keep the boards closest to the free-arrow target.
  let pool = ranked;
  if (shapeLevel >= HARD_FROM_LEVEL) {
    const share = freeShare(shapeLevel);
    const excess = ({board}: (typeof ranked)[number]) =>
      Math.max(
        0,
        analyse(board.arrows, board.rows, board.cols).free.length -
          freeLimit(board.arrows.length, share),
      );
    const least = Math.min(...ranked.map(excess));
    pool = ranked.filter(entry => excess(entry) === least);
  }
  const {rows, cols, arrows} = pool[Math.round(rank * (pool.length - 1))].board;
  const {solved, order} = simulateGreedy(arrows, rows, cols);

  const result: GeneratedLevel = {
    level: levelNumber,
    rows,
    cols,
    maxHearts: 3,
    arrows,
    solutionOrder: order,
    warning: solved ? undefined : 'Could not verify full solvability',
  };
  if (maxAttempts === 200) {
    levelCache.set(cacheKey, result);
  }
  return result;
}

/** Deterministically generate a solvable puzzle board for the given level. */
export function generateLevel(
  level: number,
  maxAttempts = 200,
): GeneratedLevel {
  const safeLevel =
    Number.isInteger(level) && level >= 1
      ? level
      : Math.max(1, Math.floor(level) || 1);

  return generateWithSeeder(
    `level-${safeLevel}`,
    safeLevel,
    safeLevel,
    attempt => hashSeed(safeLevel, attempt),
    maxAttempts,
  );
}

/** Deterministically generate the daily puzzle for a local YYYY-MM-DD key. */
export function generateDailyLevel(
  dateKey: string,
  maxAttempts = 200,
): GeneratedLevel {
  return generateWithSeeder(
    `daily-${dateKey}`,
    0,
    10,
    attempt => hashString(`arrows-daily-${dateKey}-${attempt}`),
    maxAttempts,
    hashString(dateKey) % LOOKS.length, // a different outline from day to day
  );
}

/** Replay a sequence of arrow removals to confirm a valid level clear. */
export function validateMoves(
  level: number,
  moves: string[],
): ValidateMovesResult {
  const {rows, cols, arrows} = generateLevel(level);
  let remaining = arrows.slice();
  const byId = new Map(arrows.map(a => [a.id, a]));
  const steps: ValidateMovesResult['steps'] = [];

  for (const id of moves) {
    const arrow = byId.get(id);
    if (!arrow) {
      steps.push({id, ok: false, reason: 'unknown_arrow_id'});
      return {valid: false, steps, remaining: remaining.length};
    }
    if (!remaining.some(a => a.id === id)) {
      steps.push({id, ok: false, reason: 'already_removed'});
      return {valid: false, steps, remaining: remaining.length};
    }
    if (!isPathClear(arrow, remaining, rows, cols)) {
      steps.push({id, ok: false, reason: 'blocked'});
      return {valid: false, steps, remaining: remaining.length};
    }
    remaining = remaining.filter(a => a.id !== id);
    steps.push({id, ok: true});
  }

  const remainingCount = remaining.length;
  return {
    valid: true,
    steps,
    remaining: remainingCount,
    cleared: remainingCount === 0,
  };
}

/** Return the next clearable arrow id for an already-generated board. */
export function getHintForBoard(
  arrows: Arrow[],
  rows: number,
  cols: number,
  removedIds: string[] = [],
  level = 0,
): HintResult {
  const removed = new Set(removedIds);
  const remaining = arrows.filter(a => !removed.has(a.id));
  const next = remaining.find(a => isPathClear(a, remaining, rows, cols));
  return next
    ? {level, hint: next.id}
    : {level, hint: null, message: 'No moves left'};
}

/** Return the next clearable arrow id given the already-removed arrow ids. */
export function getHint(
  level: number,
  removedIds: string[] = [],
): HintResult {
  const {rows, cols, arrows} = generateLevel(level);
  return getHintForBoard(arrows, rows, cols, removedIds, level);
}