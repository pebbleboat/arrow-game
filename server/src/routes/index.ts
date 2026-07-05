import {Router} from 'express';
import {levelsRouter} from './levels.routes';

export const apiRouter = Router();

apiRouter.use('/levels', levelsRouter);

apiRouter.get('/', (_req, res) => {
  res.json({
    name: 'Arrows Puzzle Escape — Level API',
    version: '1.0.0',
    endpoints: [
      'GET  /health',
      'GET  /ready',
      'GET  /api/levels/:level',
      'GET  /api/levels/:level/solution',
      'GET  /api/levels/:level/hint?removed=a1,a2',
      'POST /api/levels/:level/validate  { moves: ["a1","a2",...] }',
    ],
  });
});
