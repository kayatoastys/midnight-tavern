import { Router } from 'express';
import {
  getInventory,
  addItemInstance,
  editItemInstance,
  discardItem,
} from '../controllers/inventoryController.js';

export const inventoryRouter = Router();

inventoryRouter.get('/:userId', getInventory);
inventoryRouter.post('/', addItemInstance);
inventoryRouter.put('/:instanceId', editItemInstance);
inventoryRouter.delete('/:instanceId', discardItem);