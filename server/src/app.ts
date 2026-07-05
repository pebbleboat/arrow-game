import express from 'express';
import {env} from './config/env';
import {corsMiddleware} from './middleware/cors';
import {errorHandler, notFoundHandler} from './middleware/error-handler';
import {requestLogger} from './middleware/request-logger';
import {apiRouter} from './routes';
import {healthRouter} from './routes/health.routes';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', env.isProduction);

  app.use(corsMiddleware);
  app.use(express.json({limit: '64kb'}));
  app.use(requestLogger);

  app.use(healthRouter);
  app.use('/api', apiRouter);
  app.get('/', (_req, res) => {
    res.redirect(302, '/api');
  });

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
