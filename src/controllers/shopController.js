import { AppError } from '../utils/_errors.js';
import { getUserById, updateUser } from '../models/usersModel.js';
import {
  getAllItems,
  getItemById,
  createItem,
  updateItem,
  deleteItem,
  createItemInstance,
} from '../models/shopModel.js';
import { gachaRoll } from '../utils/gachaRoll.js';

/** GET /api/shop/items */
export const getShopItems = async (req, res, next) => {
  try {
    const items = await getAllItems();
    res.status(200).json(items);
  } catch (err) {
    next(err);
  }
};

/** GET /api/shop/items/:id */
export const getShopItem = async (req, res, next) => {
  try {
    const item = await getItemById(Number(req.params.id));
    if (!item) throw new AppError('NOT_FOUND', 'Item not found');
    res.status(200).json(item);
  } catch (err) {
    next(err);
  }
};

/** POST /api/shop/items — add a new item to the shop */
export const addShopItem = async (req, res, next) => {
  try {
    const { itemName, itemType, baseStat, minStat, maxStat, price } = req.body;

    if (!itemName) throw new AppError('VALIDATION_ERROR', 'itemName is required');
    if (!itemType) throw new AppError('VALIDATION_ERROR', 'itemType is required');
    if (baseStat === undefined) throw new AppError('VALIDATION_ERROR', 'baseStat is required');
    if (minStat === undefined) throw new AppError('VALIDATION_ERROR', 'minStat is required');
    if (maxStat === undefined) throw new AppError('VALIDATION_ERROR', 'maxStat is required');
    if (price === undefined) throw new AppError('VALIDATION_ERROR', 'price is required');

    const validTypes = ['sword', 'staff', 'armor', 'potion'];
    if (!validTypes.includes(itemType)) {
      throw new AppError('VALIDATION_ERROR', `itemType must be one of: ${validTypes.join(', ')}`);
    }

    if (Number(minStat) > Number(maxStat)) {
      throw new AppError('VALIDATION_ERROR', 'minStat cannot be greater than maxStat');
    }

    const item = await createItem({
      itemName,
      itemType,
      baseStat: Number(baseStat),
      minStat: Number(minStat),
      maxStat: Number(maxStat),
      price: Number(price),
    });

    res.status(201).json(item);
  } catch (err) {
    next(err);
  }
};

/** PUT /api/shop/items/:id — update a shop item */
export const editShopItem = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const item = await getItemById(id);
    if (!item) throw new AppError('NOT_FOUND', 'Item not found');

    const { itemName, itemType, baseStat, minStat, maxStat, price } = req.body;

    if (!itemName && !itemType && baseStat === undefined && minStat === undefined && maxStat === undefined && price === undefined) {
      throw new AppError('VALIDATION_ERROR', 'No valid fields provided to update');
    }

    const payload = {};
    if (itemName) payload.itemName = itemName;
    if (itemType) payload.itemType = itemType;
    if (baseStat !== undefined) payload.baseStat = Number(baseStat);
    if (minStat !== undefined) payload.minStat  = Number(minStat);
    if (maxStat !== undefined) payload.maxStat  = Number(maxStat);
    if (price !== undefined) payload.price    = Number(price);

    const updated = await updateItem(id, payload);
    res.status(200).json(updated);
  } catch (err) {
    next(err);
  }
};

/** DELETE /api/shop/items/:id — remove an item from the shop */
export const removeShopItem = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const item = await getItemById(id);
    if (!item) throw new AppError('NOT_FOUND', 'Item not found');
    await deleteItem(id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
};

/** POST /api/shop/buy */
export const buyItem = async (req, res, next) => {
  try {
    const { userId, itemId } = req.body;

    if (!userId) throw new AppError('VALIDATION_ERROR', 'userId is required');
    if (!itemId) throw new AppError('VALIDATION_ERROR', 'itemId is required');

    const user = await getUserById(Number(userId));
    if (!user) throw new AppError('NOT_FOUND', 'User not found');

    const item = await getItemById(Number(itemId));
    if (!item) throw new AppError('NOT_FOUND', 'Item not found');

    if (user.gold < item.price) {
      throw new AppError('VALIDATION_ERROR', `Not enough gold — you need ${item.price} but have ${user.gold}`);
    }

    const { rolledStat, rarityTier } = gachaRoll(item.baseStat, item.minStat, item.maxStat);
    await updateUser(Number(userId), { gold: user.gold - item.price });

    const instance = await createItemInstance({
      userId: Number(userId),
      itemId: Number(itemId),
      rolledStat,
      rarityTier,
      source: 'shop',
    });

    res.status(201).json({
      message: `You purchased ${item.itemName}!`,
      itemName: item.itemName,
      itemType: item.itemType,
      rolledStat,
      rarityTier,
      goldRemaining: user.gold - item.price,
      instanceId: instance.id,
    });
  } catch (err) {
    next(err);
  }
};