import {Router} from 'express';
import {
  getHint,
  getLevel,
  getSolution,
  postValidate,
} from '../controllers/levels.controller';

export const levelsRouter = Router();

levelsRouter.get('/:level', getLevel);
levelsRouter.get('/:level/solution', getSolution);
levelsRouter.get('/:level/hint', getHint);
levelsRouter.post('/:level/validate', postValidate);
