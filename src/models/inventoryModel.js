import { eq, and } from 'drizzle-orm';
import { db } from '../db/connection.js';
import { itemInstances, items } from '../db/schema.js';

/** Get all item instances owned by a user, joined with item template details.
 *  Optionally filter by rarity tier (e.g. 'legendary'). */
export const getInventoryByUser = async (userId, filters = {}) => {
  const query = db
    .select({
      instanceId:  itemInstances.id,
      rolledStat:  itemInstances.rolledStat,
      rarityTier:  itemInstances.rarityTier,
      source:      itemInstances.source,
      obtainedAt:  itemInstances.obtainedAt,
      itemName:    items.itemName,
      itemType:    items.itemType,
      price:       items.price,
    })
    .from(itemInstances)
    .innerJoin(items, eq(itemInstances.itemId, items.id));

  if (filters.rarity) {
    return query.where(
      and(eq(itemInstances.userId, userId), eq(itemInstances.rarityTier, filters.rarity))
    );
  }

  return query.where(eq(itemInstances.userId, userId));
};