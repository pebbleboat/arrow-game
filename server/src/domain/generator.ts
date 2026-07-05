import {hashSeed, mulberry32, randInt, shuffle, type Rng} from '../lib/rng';
import {
  cellKey,
  DIRS,
  DIR_NAMES,
  levelShape,
  rayCells,
  rayClear,
} from './geometry';
import type {Arrow, Cell, GeneratedLevel} from './types';
import {simulateGreedy} from './solver';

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
      const behind = {
        row: headCell.row - DIRS[dir].dr,
        col: headCell.col - DIRS[dir].dc,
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
        .map(d => ({
          row: current.row + DIRS[d].dr,
          col: current.col + DIRS[d].dc,
        }))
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

function buildRawBoard(level: number, attempt: number) {
  const {rows, cols, targetArrows, maxExtraCells} = levelShape(level);
  const rng = mulberry32(hashSeed(level, attempt));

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

export function generateLevel(
  level: number,
  maxAttempts = 200,
): GeneratedLevel {
  let fallback: {rows: number; cols: number; arrows: Arrow[]} | null = null;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const {rows, cols, arrows} = buildRawBoard(level, attempt);
    const {solved, order} = simulateGreedy(arrows, rows, cols);
    if (solved && arrows.length > 0) {
      return {
        level,
        rows,
        cols,
        maxHearts: 3,
        arrows,
        solutionOrder: order,
      };
    }
    if (!fallback) {
      fallback = {rows, cols, arrows};
    }
  }

  const fb = fallback!;
  const {solved, order} = simulateGreedy(fb.arrows, fb.rows, fb.cols);
  return {
    level,
    rows: fb.rows,
    cols: fb.cols,
    maxHearts: 3,
    arrows: fb.arrows,
    solutionOrder: order,
    warning: solved ? undefined : 'Could not verify full solvability',
  };
}
