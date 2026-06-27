import { Router } from 'express';
import {
  getShopItems,
  getShopItem,
  addShopItem,
  editShopItem,
  removeShopItem,
  buyItem,
} from '../controllers/shopController.js';

export const shopRouter = Router();

// ⚠️ /buy must come before /:id to avoid being matched as an id
shopRouter.post('/buy', buyItem);

shopRouter.get('/items', getShopItems);
shopRouter.get('/items/:id', getShopItem);
shopRouter.post('/items',  addShopItem);
shopRouter.put('/items/:id', editShopItem);
shopRouter.delete('/items/:id', removeShopItem);