import { AppError } from '../utils/_errors.js';
import { getUserById, updateUser } from '../models/usersModel.js';
import { getAllItems, getItemById, createItemInstance } from '../models/shopModel.js';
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

/** POST /api/shop/buy
 *  Body: { userId, itemId }
 *  Checks user exists, has enough gold, then rolls the gacha and creates an item instance.
 */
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

    // Roll the gacha
   const { rolledStat, rarityTier } = gachaRoll(item.baseStat, item.minStat, item.maxStat);

    // Deduct gold
    await updateUser(Number(userId), { gold: user.gold - item.price });

    // Create the item instance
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