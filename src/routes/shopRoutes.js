import { Router } from 'express';
import { getShopItems, buyItem } from '../controllers/shopController.js';

export const shopRouter = Router();

shopRouter.get('/items', getShopItems);
shopRouter.post('/buy',  buyItem);