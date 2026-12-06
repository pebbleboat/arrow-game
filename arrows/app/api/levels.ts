import {
  generateLevel,
  getHint,
  validateMoves as validateLevelMoves,
} from '../game/engine/generator';
import {Level, ValidateMovesResult} from '../game/engine/types';

type ValidateResponse = ValidateMovesResult & {
  level: number;
};

// Generate a level's board locally and normalise it into the client's `Level` shape.
export const fetchLevel = async (level: number): Promise<Level> => {
  const data = generateLevel(level);
  return {
    id: data.level,
    rows: data.rows,
    cols: data.cols,
    maxHearts: data.maxHearts,
    arrows: data.arrows,
  };
};

// Compute the next safe move locally given the ids already removed.
export const fetchHint = async (
  level: number,
  removed: string[],
): Promise<string | null> => {
  return getHint(level, removed).hint;
};

// Replay a full move sequence locally to confirm a legit clear.
export const validateMoves = async (
  level: number,
  moves: string[],
): Promise<ValidateResponse> => {
  return {
    level,
    ...validateLevelMoves(level, moves),
  };
};
