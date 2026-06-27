import { AppError } from '../utils/_errors.js';
import { getUserById } from '../models/usersModel.js';
import {
  getInventoryByUser,
  getItemInstanceById,
  updateItemInstance,
  deleteItemInstance,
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