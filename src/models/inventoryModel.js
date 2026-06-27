import { eq, and } from 'drizzle-orm';
import { db } from '../db/connection.js';
import { itemInstances, items } from '../db/schema.js';

/** Get all item instances owned by a user, joined with item template details.
 *  Optionally filter by rarity tier (e.g. 'legendary'). */
export const getInventoryByUser = async (userId, filters = {}) => {
  const query = db
    .select({
      instanceId: itemInstances.id,
      rolledStat: itemInstances.rolledStat,
      rarityTier: itemInstances.rarityTier,
      source: itemInstances.source,
      obtainedAt: itemInstances.obtainedAt,
      itemName: items.itemName,
      itemType: items.itemType,
      price: items.price,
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

/** Get a single item instance by ID. Returns undefined if not found. */
export const getItemInstanceById = async (id) => {
  const result = await db.select().from(itemInstances).where(eq(itemInstances.id, id));
  return result[0];
};

/** Update an item instance by ID (e.g. re-roll stat). Returns the updated row. */
export const updateItemInstance = async (id, data) => {
  const result = await db
    .update(itemInstances)
    .set(data)
    .where(eq(itemInstances.id, id))
    .returning();
  return result[0];
};

/** Delete an item instance by ID (discard item). Returns the deleted row. */
export const deleteItemInstance = async (id) => {
  const result = await db.delete(itemInstances).where(eq(itemInstances.id, id)).returning();
  return result[0];
};

/** Directly create an item instance (admin use). Returns the inserted row. */
export const createItemInstance = async (data) => {
  const result = await db.insert(itemInstances).values(data).returning();
  return result[0];
};