import type {Request} from 'express';
import {BadRequestError} from './http-error';

const MAX_LEVEL = 1_000_000;

export function parseLevelParam(req: Request): number {
  const raw = String(req.params.level ?? '');
  const level = Number.parseInt(raw, 10);

  if (!Number.isInteger(level) || level < 1) {
    throw new BadRequestError('level must be a positive integer');
  }
  if (level > MAX_LEVEL) {
    throw new BadRequestError(`level must be at most ${MAX_LEVEL}`);
  }

  return level;
}

export function parseRemovedQuery(raw: unknown): string[] {
  if (typeof raw !== 'string' || raw.length === 0) {
    return [];
  }
  return raw
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
}

export function parseMovesBody(body: unknown): string[] {
  if (!body || typeof body !== 'object' || !('moves' in body)) {
    throw new BadRequestError("body must include a 'moves' array of arrow ids");
  }

  const moves = (body as {moves: unknown}).moves;
  if (!Array.isArray(moves)) {
    throw new BadRequestError("body must include a 'moves' array of arrow ids");
  }

  if (!moves.every(m => typeof m === 'string' && m.length > 0)) {
    throw new BadRequestError('each move must be a non-empty arrow id string');
  }

  return moves;
}
