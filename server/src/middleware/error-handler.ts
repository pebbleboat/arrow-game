import type {NextFunction, Request, Response} from 'express';
import {env} from '../config/env';
import {logger} from '../lib/logger';
import {HttpError} from '../utils/http-error';

export function notFoundHandler(_req: Request, res: Response) {
  res.status(404).json({
    error: 'Not found',
    message: 'The requested endpoint does not exist',
  });
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (err instanceof HttpError) {
    res.status(err.statusCode).json({
      error: err.name,
      message: err.message,
      ...(err.details !== undefined ? {details: err.details} : {}),
    });
    return;
  }

  logger.error('unhandled_error', {
    message: err instanceof Error ? err.message : String(err),
    stack: err instanceof Error ? err.stack : undefined,
  });

  res.status(500).json({
    error: 'InternalServerError',
    message: env.isProduction
      ? 'An unexpected error occurred'
      : err instanceof Error
        ? err.message
        : 'Unknown error',
  });
}
