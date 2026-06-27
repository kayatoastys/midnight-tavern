import { Router } from 'express';
import {
  getInventory,
  editItemInstance,
  discardItem,
} from '../controllers/inventoryController.js';

export const inventoryRouter = Router();

inventoryRouter.get('/:userId', getInventory);
inventoryRouter.put('/:instanceId', editItemInstance);
inventoryRouter.delete('/:instanceId', discardItem);