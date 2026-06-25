import { Router } from 'express';
import { getInventory } from '../controllers/inventoryController.js';

export const inventoryRouter = Router();

inventoryRouter.get('/:userId', getInventory);