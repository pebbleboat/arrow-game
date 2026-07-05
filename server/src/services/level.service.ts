import {
  generateLevel,
  getHint,
  validateMoves as validateLevelMoves,
  type GeneratedLevel,
  type HintResult,
  type LevelResponse,
  type ValidateMovesResult,
} from '../domain';

export class LevelService {
  getLevel(level: number): LevelResponse {
    const data = generateLevel(level);
    return this.toLevelResponse(data);
  }

  getSolution(level: number) {
    const data = generateLevel(level);
    return {level: data.level, solution: data.solutionOrder};
  }

  getHint(level: number, removedIds: string[]): HintResult {
    return getHint(level, removedIds);
  }

  validateMoves(
    level: number,
    moves: string[],
  ): ValidateMovesResult & {level: number} {
    return {level, ...validateLevelMoves(level, moves)};
  }

  private toLevelResponse(data: GeneratedLevel): LevelResponse {
    return {
      id: data.level,
      level: data.level,
      rows: data.rows,
      cols: data.cols,
      maxHearts: data.maxHearts,
      arrows: data.arrows,
      totalArrows: data.arrows.length,
      ...(data.warning ? {warning: data.warning} : {}),
    };
  }
}

export const levelService = new LevelService();
