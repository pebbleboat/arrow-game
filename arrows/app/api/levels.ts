import {Arrow, Level} from '../game/engine/types';
import client from './client';

type LevelResponse = {
  id: number;
  level: number;
  rows: number;
  cols: number;
  maxHearts: number;
  arrows: Arrow[];
  totalArrows: number;
  warning?: string;
};

type HintResponse = {
  level: number;
  hint: string | null;
  message?: string;
};

type ValidateStep = {id: string; ok: boolean; reason?: string};

type ValidateResponse = {
  level: number;
  valid: boolean;
  steps: ValidateStep[];
  remaining: number;
  cleared?: boolean;
};

// Fetch a level's board and normalise it into the client's `Level` shape.
export const fetchLevel = async (level: number): Promise<Level> => {
  const {data} = await client.get<LevelResponse>(`/api/levels/${level}`);
  return {
    id: data.id ?? data.level,
    rows: data.rows,
    cols: data.cols,
    maxHearts: data.maxHearts,
    arrows: data.arrows,
  };
};

// Ask the server for the next safe move given the ids already removed.
export const fetchHint = async (
  level: number,
  removed: string[],
): Promise<string | null> => {
  const {data} = await client.get<HintResponse>(`/api/levels/${level}/hint`, {
    params: removed.length ? {removed: removed.join(',')} : undefined,
  });
  return data.hint;
};

// Replay a full move sequence server-side to confirm a legit clear.
export const validateMoves = async (
  level: number,
  moves: string[],
): Promise<ValidateResponse> => {
  const {data} = await client.post<ValidateResponse>(
    `/api/levels/${level}/validate`,
    {moves},
  );
  return data;
};
