import {
  generateLevel,
  getHint,
  validateMoves as validateEngineMoves,
} from '../app/game/engine/generator';
import {fetchHint, fetchLevel, validateMoves} from '../app/api/levels';

describe('local level generator', () => {
  test('generates deterministic, solvable boards for levels 1 to 25', () => {
    for (let lvl = 1; lvl <= 25; lvl++) {
      const first = generateLevel(lvl);
      const second = generateLevel(lvl);
      expect(first).toEqual(second);
      expect(first.arrows.length).toBeGreaterThan(0);

      const validation = validateEngineMoves(lvl, first.solutionOrder);
      expect(validation.valid).toBe(true);
      expect(validation.cleared).toBe(true);
      expect(validation.remaining).toBe(0);
    }
  });

  test('getHint returns a valid move and null when cleared', () => {
    const level = generateLevel(5);
    const removed: string[] = [];

    for (let i = 0; i < level.arrows.length; i++) {
      const res = getHint(5, removed);
      expect(res.hint).toBeTruthy();
      removed.push(res.hint!);
    }

    const done = getHint(5, removed);
    expect(done.hint).toBeNull();
  });

  test('api/levels functions work offline using local engine', async () => {
    const level = await fetchLevel(3);
    expect(level.id).toBe(3);
    expect(level.arrows.length).toBeGreaterThan(0);

    const hint = await fetchHint(3, []);
    expect(hint).toBeTruthy();

    const full = generateLevel(3);
    const res = await validateMoves(3, full.solutionOrder);
    expect(res.valid).toBe(true);
    expect(res.cleared).toBe(true);
  });
});

