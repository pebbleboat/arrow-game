export type Direction = 'up' | 'down' | 'left' | 'right';

export type Cell = {row: number; col: number};

export type Arrow = {
  id: string;
  cells: Cell[];
  direction: Direction;
};

export type PlayArrow = Arrow & {error?: boolean};

export type Level = {
  id: number;
  rows: number;
  cols: number;
  arrows: Arrow[];
  maxHearts?: number;
};

export type GameStatus = 'playing' | 'won' | 'lost';
