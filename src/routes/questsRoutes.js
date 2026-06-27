import { Router } from 'express';
import {
  getQuests,
  getQuest,
  addQuest,
  editQuest,
  removeQuest,
  acceptQuest,
  completeQuest,
  getUserQuestLog,
} from '../controllers/questsController.js';

export const questsRouter = Router();

questsRouter.get('/user/:userId', getUserQuestLog);

questsRouter.get('/', getQuests);
questsRouter.get('/:id', getQuest);
questsRouter.post('/', addQuest);
questsRouter.put('/:id', editQuest);
questsRouter.delete('/:id', removeQuest);
questsRouter.post('/:id/accept', acceptQuest);
questsRouter.put('/:id/complete', completeQuest);