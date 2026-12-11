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

/** Compute grid dimensions, arrow count, and max body length for a level. */
export function levelShape(level: number) {
  const cols = clamp(6 + Math.ceil(level * 1.1), 8, 30);
  const rows = clamp(5 + Math.floor(level * 0.5), 6, 16);
  const capacity = Math.floor(rows * cols * 0.24);
  const targetArrows = clamp(2 + Math.floor(level * 1.5), 2, capacity);
  const maxExtraCells = clamp(1 + Math.floor(level / 2), 1, 6);
  return {rows, cols, targetArrows, maxExtraCells};
}

function rayClear(
  rows: number,
  cols: number,
  from: Cell,
  dir: Direction,
  occupied: Set<string>,
): boolean {
  const {dr, dc} = getDirectionDelta(dir);
  let r = from.row + dr;
  let c = from.col + dc;
  while (r >= 0 && r < rows && c >= 0 && c < cols) {
    if (occupied.has(cellKey(r, c))) {
      return false;
    }
    r += dr;
    c += dc;
  }
  return true;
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

function placeOneArrow(
  rows: number,
  cols: number,
  occupied: Set<string>,
  allCells: Cell[],
  maxExtraCells: number,
  rng: Rng,
  maxTries = 40,
): Arrow | null {
  for (let t = 0; t < maxTries; t++) {
    const headCell = allCells[randInt(rng, 0, allCells.length - 1)];
    if (occupied.has(cellKey(headCell.row, headCell.col))) {
      continue;
    }

    const dir = shuffle(DIR_NAMES, rng).find(d =>
      rayClear(rows, cols, headCell, d, occupied),
    );
    if (!dir) {
      continue;
    }

    const forbidden = rayCells(rows, cols, headCell, dir);
    const cells: Cell[] = [headCell];
    const inChain = new Set<string>([cellKey(headCell.row, headCell.col)]);
    const extra = randInt(rng, 0, maxExtraCells);

    let current = headCell;
    let remaining = extra;

    if (extra > 0) {
      const {dr, dc} = getDirectionDelta(dir);
      const behind = {
        row: headCell.row - dr,
        col: headCell.col - dc,
      };
      const bk = cellKey(behind.row, behind.col);
      const behindValid =
        behind.row >= 0 &&
        behind.row < rows &&
        behind.col >= 0 &&
        behind.col < cols &&
        !occupied.has(bk) &&
        !forbidden.has(bk);
      if (behindValid) {
        cells.unshift(behind);
        inChain.add(bk);
        current = behind;
        remaining = extra - 1;
      } else {
        remaining = 0;
      }
    }

    for (let step = 0; step < remaining; step++) {
      const neighbours = shuffle(DIR_NAMES, rng)
        .map(d => {
          const {dr, dc} = getDirectionDelta(d);
          return {
            row: current.row + dr,
            col: current.col + dc,
          };
        })
        .filter(n => {
          const k = cellKey(n.row, n.col);
          return (
            n.row >= 0 &&
            n.row < rows &&
            n.col >= 0 &&
            n.col < cols &&
            !occupied.has(k) &&
            !inChain.has(k) &&
            !forbidden.has(k)
          );
        });
      if (neighbours.length === 0) {
        break;
      }
      const next = neighbours[0];
      cells.unshift(next);
      inChain.add(cellKey(next.row, next.col));
      current = next;
    }

    cells.forEach(c => occupied.add(cellKey(c.row, c.col)));
    return {id: '', cells, direction: dir};
  }
  return null;
}

function buildRawBoard(
  shapeLevel: number,
  seed: number,
) {
  const {rows, cols, targetArrows, maxExtraCells} = levelShape(shapeLevel);
  const rng = mulberry32(seed);

  const occupied = new Set<string>();
  const placed: Arrow[] = [];

  const allCells: Cell[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      allCells.push({row: r, col: c});
    }
  }

  for (let i = 0; i < targetArrows; i++) {
    const arrow = placeOneArrow(
      rows,
      cols,
      occupied,
      allCells,
      maxExtraCells,
      rng,
    );
    if (arrow) {
      placed.push(arrow);
    }
  }

  const arrows = placed.reverse().map((a, idx) => ({...a, id: `a${idx + 1}`}));
  return {rows, cols, arrows};
}

const levelCache = new Map<string, GeneratedLevel>();

function generateWithSeeder(
  cacheKey: string,
  levelNumber: number,
  shapeLevel: number,
  seedForAttempt: (attempt: number) => number,
  maxAttempts: number,
): GeneratedLevel {
  if (maxAttempts === 200) {
    const cached = levelCache.get(cacheKey);
    if (cached) {
      return cached;
    }
  }

  let fallback: {rows: number; cols: number; arrows: Arrow[]} | null = null;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const {rows, cols, arrows} = buildRawBoard(
      shapeLevel,
      seedForAttempt(attempt),
    );
    const {solved, order} = simulateGreedy(arrows, rows, cols);
    if (solved && arrows.length > 0) {
      const result: GeneratedLevel = {
        level: levelNumber,
        rows,
        cols,
        maxHearts: 3,
        arrows,
        solutionOrder: order,
      };
      if (maxAttempts === 200) {
        levelCache.set(cacheKey, result);
      }
      return result;
    }
    if (!fallback) {
      fallback = {rows, cols, arrows};
    }
  }

  const fb = fallback!;
  const {solved, order} = simulateGreedy(fb.arrows, fb.rows, fb.cols);
  const result: GeneratedLevel = {
    level: levelNumber,
    rows: fb.rows,
    cols: fb.cols,
    maxHearts: 3,
    arrows: fb.arrows,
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
