import {getDirectionDelta, isPathClear} from './pathfinding';
import {
  hashSeed,
  hashString,
  mulberry32,
  randInt,
  shuffle,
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


type ShapeName =
  | 'square' | 'heart' | 'circle' | 'diamond' | 'plus' | 'triangle'
  | 'hourglass' | 'star' | 'moon' | 'house' | 'tree' | 'mushroom'
  | 'bolt' | 'crown' | 'fish' | 'cat';
type CutName = 'none' | 'hole' | 'windows';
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
/** Height divided by width, so that each silhouette is not stretched. */
const ASPECT: Record<ShapeName, number> = {
  square: 1.4, heart: 1.05, circle: 1.15, diamond: 1.35, plus: 1.25,
  triangle: 1.15, hourglass: 1.45, star: 1.1, moon: 1.2, house: 1.2,
  tree: 1.35, mushroom: 1.15, bolt: 1.5, crown: 1, fish: 0.95, cat: 1.1,
};

// The board zooms and scrolls, so it can be bigger than the screen.
/** No more than this many arrows can ever be free to leave at the same time. */
const MAX_FREE = 2;
const MAX_COLS = 26;
const MAX_ROWS = 36;
/** Levels 1-4 are a small warm-up. */
const HARD_FROM_LEVEL = 5;
/** Difficulty keeps rising until this level. */
const PEAK_LEVEL = 200;
const CANDIDATE_BOARDS = 10;

const rowsFor = (shape: ShapeName, cols: number) =>
  Math.min(Math.round(cols * ASPECT[shape]), MAX_ROWS);

/** Compute size and look of a level. Levels ramp in waves of five. */
export function levelShape(level: number, look = level - 4) {
  const step = (level - 1) % 5;
  const tier: 'Easy' | 'Medium' | 'Hard' =
    step === 0 ? 'Easy' : step === 4 ? 'Hard' : 'Medium';
  const picked = LOOKS[Math.max(0, look) % LOOKS.length];
  const shape: ShapeName = level <= 3 ? 'square' : picked.shape;
  const cut: CutName = level < HARD_FROM_LEVEL ? 'none' : picked.cut;
  const growth = clamp(
    (level - HARD_FROM_LEVEL) / (PEAK_LEVEL - HARD_FROM_LEVEL), 0, 1,
  );

  let cols = 5 + level;
  if (level >= HARD_FROM_LEVEL) {
    const wanted = 180 + growth * 370; // cells inside the outline
    cols = 11;
    while (
      cols < MAX_COLS &&
      shapeCells(shape, cut, rowsFor(shape, cols), cols).length < wanted
    ) {
      cols++;
    }
  }
  return {
    cols,
    rows: rowsFor(shape, cols),
    maxLength: 8, // short at first, so more arrows fit; gap filling lengthens them
    shape,
    cut,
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
    default:
      return false;
  }
}

function shapeCells(shape: ShapeName, cut: CutName, rows: number, cols: number) {
  const cells: number[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = ((c + 0.5) / cols) * 2 - 1;
      const y = ((r + 0.5) / rows) * 2 - 1;
      if (inOutline(shape, x, y) && !inCut(cut, x, y)) {
        cells.push(r * cols + c);
      }
    }
  }
  return cells;
}

type Board = {rows: number; cols: number; arrows: Arrow[]};

/** While building, a cell is the number row * cols + col. The head is LAST. */
type Piece = {cells: number[]; direction: Direction; ray: number[]};

/*
 * The "only MAX_FREE arrows" rule:
 * boards are built in REVERSE solving order, as MAX_FREE chains. Every new
 * arrow lies across the exit path of the previous arrow in its chain, so inside
 * one chain only one arrow can ever be free. Filling the gaps afterwards only
 * adds more blocking, so it cannot break the rule.
 */
function buildRawBoard(shapeLevel: number, seed: number, look?: number): Board {
  const {rows, cols, maxLength, shape, cut} = levelShape(shapeLevel, look);
  const rng = mulberry32(seed);
  const cells = shapeCells(shape, cut, rows, cols);
  const inside = new Set(cells);
  const owner = new Map<number, number>(); // cell -> arrow index
  const pieces: Piece[] = [];

  const step = (cell: number, d: Direction) => {
    const {dr, dc} = getDirectionDelta(d);
    const r = Math.floor(cell / cols) + dr;
    const c = (cell % cols) + dc;
    return r >= 0 && r < rows && c >= 0 && c < cols ? r * cols + c : -1;
  };
  const around = (cell: number) => DIR_NAMES.map(d => step(cell, d));
  const free = (cell: number) => inside.has(cell) && !owner.has(cell);
  const rayFrom = (head: number, d: Direction) => {
    const ray: number[] = [];
    for (let p = step(head, d); p >= 0; p = step(p, d)) {
      ray.push(p);
    }
    return ray;
  };

  /** A new arrow lying across `target` (or anywhere), with a clear exit. */
  const attempt = (target: Piece | undefined): Piece | null => {
    const starts = (target ? target.ray : cells).filter(free);
    if (starts.length === 0) {
      return null;
    }
    const path = [starts[randInt(rng, 0, starts.length - 1)]];
    const used = new Set(path);
    const length = randInt(rng, 3, maxLength);
    while (path.length < length) {
      const atStart = rng() < 0.5;
      const end = atStart ? path[0] : path[path.length - 1];
      let next = -1;
      let lowest = Infinity;
      for (const n of around(end)) {
        if (!free(n) || used.has(n)) {
          continue;
        }
        const value = around(n).filter(free).length + rng() * 3; // hug walls
        if (value < lowest) {
          lowest = value;
          next = n;
        }
      }
      if (next < 0) {
        break;
      }
      used.add(next);
      if (atStart) {
        path.unshift(next);
      } else {
        path.push(next);
      }
    }
    if (path.length < 2) {
      return null;
    }

    for (const body of [path, path.slice().reverse()]) {
      const head = body[body.length - 1];
      const direction = DIR_NAMES.find(
        d => step(body[body.length - 2], d) === head,
      )!;
      const ray = rayFrom(head, direction);
      if (ray.every(p => !owner.has(p) && !used.has(p))) {
        return {cells: body, direction, ray};
      }
    }
    return null;
  };

  // Stage 1: lay the chains, taking turns.
  const chains: (Piece | undefined)[] = new Array(MAX_FREE).fill(undefined);
  for (let placed = true; placed; ) {
    placed = false;
    for (let turn = 0; turn < MAX_FREE && !placed; turn++) {
      const chain = (pieces.length + turn) % MAX_FREE;
      let best: Piece | null = null;
      let bestScore = -1;
      for (let tries = 0, found = 0; tries < 300 && found < 12; tries++) {
        const piece = attempt(chains[chain]);
        if (!piece) {
          continue;
        }
        found++;
        // Its exit path needs room, so that the next arrow can block it.
        const room = piece.ray.filter(free).length;
        const score =
          Math.min(room, 8) * 1.5 + piece.cells.length * 0.5 + rng() * 3;
        if (score > bestScore) {
          best = piece;
          bestScore = score;
        }
      }
      if (best) {
        const index = pieces.length;
        best.cells.forEach(p => owner.set(p, index));
        pieces.push(best);
        chains[chain] = best;
        placed = true;
      }
    }
  }

  // Stage 2: lengthen and bend arrows into the empty cells.
  const rays = pieces.map(p => new Set(p.ray));
  const before = pieces.map(
    p => new Set(p.ray.filter(c => owner.has(c)).map(c => owner.get(c)!)),
  );

  /** Must arrow `j` leave before arrow `i`, directly or indirectly? */
  const needs = (i: number, j: number) => {
    const stack = [i];
    const seen = new Set<number>();
    while (stack.length > 0) {
      const x = stack.pop()!;
      if (x === j) {
        return true;
      }
      before[x].forEach(y => {
        if (!seen.has(y)) {
          seen.add(y);
          stack.push(y);
        }
      });
    }
    return false;
  };

  /** Would giving these cells to arrow `i` keep the board solvable? */
  const allowed = (i: number, add: number[]) =>
    add.every(
      p =>
        free(p) &&
        !rays[i].has(p) &&
        rays.every((ray, j) => !ray.has(p) || !needs(i, j)),
    );

  // Some arrows stay short, so there is a mix of lengths.
  const limit = pieces.map(() =>
    rng() < 0.25 ? randInt(rng, 4, 8) : cells.length,
  );
  const asCells = (body: number[]) =>
    body.map(p => ({row: Math.floor(p / cols), col: p % cols}));

  for (let changed = true; changed; ) {
    changed = false;
    for (const i of shuffle(pieces.map((_, k) => k), rng)) {
      const body = pieces[i].cells;
      if (body.length >= limit[i]) {
        continue;
      }
      // Possible moves: grow the tail, or push a U-bend out of one side.
      const options: {add: number[]; body: number[]}[] = [];
      for (const d of DIR_NAMES) {
        const p = step(body[0], d);
        if (free(p)) {
          options.push({add: [p], body: [p, ...body]});
        }
        for (let k = 0; k < body.length - 2; k++) {
          const a = step(body[k], d);
          const b = step(body[k + 1], d);
          if (free(a) && free(b)) {
            const bent = body.slice();
            bent.splice(k + 1, 0, a, b);
            options.push({add: [a, b], body: bent});
          }
        }
      }
      // Take the move that looks least straight and least like a wave.
      const best = options
        .map(o => ({...o, cost: dullness(asCells(o.body)) + rng() * 4}))
        .sort((x, y) => x.cost - y.cost)
        .find(o => allowed(i, o.add));
      if (best) {
        for (const p of best.add) {
          owner.set(p, i);
          rays.forEach((ray, j) => {
            if (ray.has(p)) {
              before[j].add(i);
            }
          });
        }
        pieces[i].cells = best.body;
        changed = true;
      }
    }
  }

  // Number the arrows in solving order (the reverse of building order).
  const arrows = pieces
    .slice()
    .reverse()
    .map((p, n) => ({
      id: `a${n + 1}`,
      cells: asCells(p.cells),
      direction: p.direction,
    }));
  return {rows, cols, arrows};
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

  // Build several boards. Keep the fuller half, then pick by wave position.
  const count = clamp(maxAttempts, 1, CANDIDATE_BOARDS);
  const boards = Array.from({length: count}, (_, attempt) => {
    const board = buildRawBoard(shapeLevel, seedForAttempt(attempt), look);
    const filled = board.arrows.reduce((n, a) => n + a.cells.length, 0);
    return {board, filled};
  })
    .sort((a, b) => b.filled - a.filled)
    .slice(0, Math.ceil(count / 2))
    // Of the fuller boards, more arrows means a harder board.
    .sort((a, b) => a.board.arrows.length - b.board.arrows.length);

  const rank = [0, 0.35, 0.55, 0.75, 1][levelShape(shapeLevel).step];
  const {rows, cols, arrows} =
    boards[Math.round(rank * (boards.length - 1))].board;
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