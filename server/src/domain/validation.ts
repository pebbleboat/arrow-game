import {generateLevel} from './generator';
import {isPathClear} from './solver';
import type {HintResult, ValidateMovesResult} from './types';

const countRemaining = (arrows: {id: string}[]) => arrows.length;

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
      return {valid: false, steps, remaining: countRemaining(remaining)};
    }
    if (!remaining.some(a => a.id === id)) {
      steps.push({id, ok: false, reason: 'already_removed'});
      return {valid: false, steps, remaining: countRemaining(remaining)};
    }
    if (!isPathClear(arrow, remaining, rows, cols)) {
      steps.push({id, ok: false, reason: 'blocked'});
      return {valid: false, steps, remaining: countRemaining(remaining)};
    }
    remaining = remaining.filter(a => a.id !== id);
    steps.push({id, ok: true});
  }

  const remainingCount = countRemaining(remaining);
  return {
    valid: true,
    steps,
    remaining: remainingCount,
    cleared: remainingCount === 0,
  };
}

export function getHint(
  level: number,
  removedIds: string[] = [],
): HintResult {
  const {rows, cols, arrows} = generateLevel(level);
  const removed = new Set(removedIds);
  const remaining = arrows.filter(a => !removed.has(a.id));
  const next = remaining.find(a => isPathClear(a, remaining, rows, cols));
  return next
    ? {level, hint: next.id}
    : {level, hint: null, message: 'No moves left'};
}
