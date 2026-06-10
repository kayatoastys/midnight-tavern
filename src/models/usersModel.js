import { eq } from 'drizzle-orm';
import { db } from '../db/connection.js';
import { users } from '../db/schema.js';

/** Get all users, optionally filtered by class. */
export const getAllUsers = async (filters = {}) => {
  const query = db.select().from(users);
  if (filters.class) {
    return query.where(eq(users.class, filters.class));
  }
  return query;
};

/** Get a single user by ID. Returns undefined if not found. */
export const getUserById = async (id) => {
  const result = await db.select().from(users).where(eq(users.id, id));
  return result[0];
};

/** Get a single user by username. Used to check for duplicates on registration. */
export const getUserByUsername = async (username) => {
  const result = await db.select().from(users).where(eq(users.username, username));
  return result[0];
};

/** Create a new user. Returns the inserted row. */
export const createUser = async (data) => {
  const result = await db.insert(users).values(data).returning();
  return result[0];
};

/** Update a user by ID. Accepts a partial payload. Returns the updated row. */
export const updateUser = async (id, data) => {
  const result = await db.update(users).set(data).where(eq(users.id, id)).returning();
  return result[0];
};

/** Delete a user by ID. Returns the deleted row. */
export const deleteUser = async (id) => {
  const result = await db.delete(users).where(eq(users.id, id)).returning();
  return result[0];
};