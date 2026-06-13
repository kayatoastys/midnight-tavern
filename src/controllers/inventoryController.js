import { AppError } from '../utils/_errors.js';
import { getUserById } from '../models/usersModel.js';
import { getInventoryByUser } from '../models/inventoryModel.js';

/** GET /api/inventory/:userId  or  GET /api/inventory/:userId?rarity=legendary */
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