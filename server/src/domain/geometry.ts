import type {Arrow, Cell, Direction} from './types';

export const DIRS: Record<Direction, {dr: number; dc: number}> = {
  up: {dr: -1, dc: 0},
  down: {dr: 1, dc: 0},
  left: {dr: 0, dc: -1},
  right: {dr: 0, dc: 1},
};

export const DIR_NAMES = Object.keys(DIRS) as Direction[];

export const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));

export const cellKey = (row: number, col: number) => `${row},${col}`;

export const getHead = (arrow: Arrow): Cell =>
  arrow.cells[arrow.cells.length - 1];

// Difficulty scaling from the level number. Higher levels use wide landscape
// boards (cols grow faster than rows) so the puzzle spans horizontally.
export function levelShape(level: number) {
  const cols = clamp(6 + Math.ceil(level * 1.1), 8, 30);
  const rows = clamp(5 + Math.floor(level * 0.5), 6, 16);
  const capacity = Math.floor(rows * cols * 0.24);
  const targetArrows = clamp(2 + Math.floor(level * 1.5), 2, capacity);
  const maxExtraCells = clamp(1 + Math.floor(level / 2), 1, 6);
  return {rows, cols, targetArrows, maxExtraCells};
}

export function rayClear(
  rows: number,
  cols: number,
  from: Cell,
  dir: Direction,
  occupied: Set<string>,
): boolean {
  const {dr, dc} = DIRS[dir];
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

export function rayCells(
  rows: number,
  cols: number,
  from: Cell,
  dir: Direction,
): Set<string> {
  const {dr, dc} = DIRS[dir];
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
