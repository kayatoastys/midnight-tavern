import { AppError } from '../utils/_errors.js';
import { getUserById } from '../models/usersModel.js';
import { getItemById } from '../models/shopModel.js';
import {
  getInventoryByUser,
  getItemInstanceById,
  updateItemInstance,
  deleteItemInstance,
  createItemInstance,
} from '../models/inventoryModel.js';

/** GET /api/inventory/:userId */
export const getInventory = async (req, res, next) => {
  try {
    const userId = Number(req.params.userId);
    const user = await getUserById(userId);
    if (!user) throw new AppError('NOT_FOUND', 'User not found');

    const filters = {};
    if (req.query.rarity) filters.rarity = req.query.rarity;

    const inventory = await getInventoryByUser(userId, filters);
    res.status(200).json(inventory);
  } catch (err) {
    next(err);
  }
};

/** PUT /api/inventory/:instanceId — re-roll or adjust an item instance */
export const editItemInstance = async (req, res, next) => {
  try {
    const id = Number(req.params.instanceId);
    const instance = await getItemInstanceById(id);
    if (!instance) throw new AppError('NOT_FOUND', 'Item instance not found');

    const { rolledStat, rarityTier } = req.body;

    if (rolledStat === undefined && !rarityTier) {
      throw new AppError('VALIDATION_ERROR', 'No valid fields provided to update');
    }

    const payload = {};
    if (rolledStat !== undefined) payload.rolledStat = Number(rolledStat);
    if (rarityTier) payload.rarityTier = rarityTier;

    const updated = await updateItemInstance(id, payload);
    res.status(200).json(updated);
  } catch (err) {
    next(err);
  }
};

/** DELETE /api/inventory/:instanceId — discard an item */
export const discardItem = async (req, res, next) => {
  try {
    const id = Number(req.params.instanceId);
    const instance = await getItemInstanceById(id);
    if (!instance) throw new AppError('NOT_FOUND', 'Item instance not found');

    await deleteItemInstance(id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
};

/** POST /api/inventory
 *  Body: { userId, itemId, rolledStat, rarityTier, source }
 *  Directly adds an item instance — useful for admin/testing purposes.
 */
export const addItemInstance = async (req, res, next) => {
  try {
    const { userId, itemId, rolledStat, rarityTier, source } = req.body;

    if (!userId) throw new AppError('VALIDATION_ERROR', 'userId is required');
    if (!itemId) throw new AppError('VALIDATION_ERROR', 'itemId is required');
    if (rolledStat === undefined) throw new AppError('VALIDATION_ERROR', 'rolledStat is required');
    if (!rarityTier) throw new AppError('VALIDATION_ERROR', 'rarityTier is required');
    if (!source) throw new AppError('VALIDATION_ERROR', 'source is required');

    const user = await getUserById(Number(userId));
    if (!user) throw new AppError('NOT_FOUND', 'User not found');

    const item = await getItemById(Number(itemId));
    if (!item) throw new AppError('NOT_FOUND', 'Item not found');

    const validRarities = ['common', 'rare', 'legendary'];
    if (!validRarities.includes(rarityTier)) {
      throw new AppError('VALIDATION_ERROR', `rarityTier must be one of: ${validRarities.join(', ')}`);
    }

    const validSources = ['shop', 'quest_drop', 'admin'];
    if (!validSources.includes(source)) {
      throw new AppError('VALIDATION_ERROR', `source must be one of: ${validSources.join(', ')}`);
    }

    const instance = await createItemInstance({
      userId: Number(userId),
      itemId: Number(itemId),
      rolledStat: Number(rolledStat),
      rarityTier,
      source,
    });

    res.status(201).json(instance);
  } catch (err) {
    next(err);
  }
};
