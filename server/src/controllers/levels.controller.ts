import type {Request, Response} from 'express';
import {levelService} from '../services/level.service';
import {asyncHandler} from '../utils/async-handler';
import {
  parseLevelParam,
  parseMovesBody,
  parseRemovedQuery,
} from '../utils/parse-request';

export const getLevel = asyncHandler(async (req: Request, res: Response) => {
  const level = parseLevelParam(req);
  res.json(levelService.getLevel(level));
});

export const getSolution = asyncHandler(async (req: Request, res: Response) => {
  const level = parseLevelParam(req);
  res.json(levelService.getSolution(level));
});

export const getHint = asyncHandler(async (req: Request, res: Response) => {
  const level = parseLevelParam(req);
  const removed = parseRemovedQuery(req.query.removed);
  res.json(levelService.getHint(level, removed));
});

export const postValidate = asyncHandler(async (req: Request, res: Response) => {
  const level = parseLevelParam(req);
  const moves = parseMovesBody(req.body);
  res.json(levelService.validateMoves(level, moves));
});
