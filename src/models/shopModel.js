import { eq } from 'drizzle-orm';
import { db } from '../db/connection.js';
import { items, itemInstances } from '../db/schema.js';

/** Get all items available in the shop. */
export const getAllItems = async () => {
  return db.select().from(items);
};

/** Get a single item by ID. Returns undefined if not found. */
export const getItemById = async (id) => {
  const result = await db.select().from(items).where(eq(items.id, id));
  return result[0];
};

/** Create a new shop item. Returns the inserted row. */
export const createItem = async (data) => {
  const result = await db.insert(items).values(data).returning();
  return result[0];
};

/** Update a shop item by ID. Returns the updated row. */
export const updateItem = async (id, data) => {
  const result = await db.update(items).set(data).where(eq(items.id, id)).returning();
  return result[0];
};

/** Delete a shop item by ID. Returns the deleted row. */
export const deleteItem = async (id) => {
  const result = await db.delete(items).where(eq(items.id, id)).returning();
  return result[0];
};

/** Insert a new item instance into a player's inventory after a purchase or loot drop. */
export const createItemInstance = async (data) => {
  const result = await db.insert(itemInstances).values(data).returning();
  return result[0];
};