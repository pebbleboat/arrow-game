import {cellKey, DIRS, getHead} from './geometry';
import type {Arrow} from './types';

export function isPathClear(
  arrow: Arrow,
  arrows: Arrow[],
  rows: number,
  cols: number,
): boolean {
  const ownCells = new Set(arrow.cells.map(c => cellKey(c.row, c.col)));
  const occupied = new Set<string>();
  arrows.forEach(a => a.cells.forEach(c => occupied.add(cellKey(c.row, c.col))));

  const {dr, dc} = DIRS[arrow.direction];
  const h = getHead(arrow);
  let r = h.row + dr;
  let c = h.col + dc;
  while (r >= 0 && r < rows && c >= 0 && c < cols) {
    const k = cellKey(r, c);
    if (occupied.has(k) && !ownCells.has(k)) {
      return false;
    }
    r += dr;
    c += dc;
  }
  return true;
}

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
