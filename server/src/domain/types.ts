export type Direction = 'up' | 'down' | 'left' | 'right';

export type Cell = {row: number; col: number};

export type Arrow = {
  id: string;
  cells: Cell[];
  direction: Direction;
};

export type GeneratedLevel = {
  level: number;
  rows: number;
  cols: number;
  maxHearts: number;
  arrows: Arrow[];
  solutionOrder: string[];
  warning?: string;
};

export type ValidateStep = {
  id: string;
  ok: boolean;
  reason?: string;
};

export type ValidateMovesResult = {
  valid: boolean;
  steps: ValidateStep[];
  remaining: number;
  cleared?: boolean;
};

export type HintResult = {
  level: number;
  hint: string | null;
  message?: string;
};

export type LevelResponse = {
  id: number;
  level: number;
  rows: number;
  cols: number;
  maxHearts: number;
  arrows: Arrow[];
  totalArrows: number;
  warning?: string;
};
