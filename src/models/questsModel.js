import { eq, and } from 'drizzle-orm';
import { db } from '../db/connection.js';
import { quests, userQuests } from '../db/schema.js';

/** Get all quests, optionally filtered by difficulty. */
export const getAllQuests = async (filters = {}) => {
  const query = db.select().from(quests);
  if (filters.difficulty) {
    return query.where(eq(quests.difficulty, filters.difficulty));
  }
  return query;
};

/** Get a single quest by ID. Returns undefined if not found. */
export const getQuestById = async (id) => {
  const result = await db.select().from(quests).where(eq(quests.id, id));
  return result[0];
};

/** Get all quests for a specific user joined with quest details. */
export const getUserQuests = async (userId) => {
  return db
    .select({
      userQuestId:   userQuests.id,
      status:        userQuests.status,
      completedAt:   userQuests.completedAt,
      questId:       quests.id,
      questName:     quests.questName,
      difficulty:    quests.difficulty,
      xpReward:      quests.xpReward,
      goldReward:    quests.goldReward,
      requiredLevel: quests.requiredLevel,
    })
    .from(userQuests)
    .innerJoin(quests, eq(userQuests.questId, quests.id))
    .where(eq(userQuests.userId, userId));
};

/** Check if a user already has an active or completed entry for a quest. */
export const getUserQuest = async (userId, questId) => {
  const result = await db
    .select()
    .from(userQuests)
    .where(and(eq(userQuests.userId, userId), eq(userQuests.questId, questId)));
  return result[0];
};

/** Create a new user_quest row when a player accepts a quest. */
export const createUserQuest = async (userId, questId) => {
  const result = await db
    .insert(userQuests)
    .values({ userId, questId, status: 'active' })
    .returning();
  return result[0];
};

/** Mark a user_quest as completed and set the completedAt timestamp. */
export const completeUserQuest = async (userQuestId) => {
  const result = await db
    .update(userQuests)
    .set({ status: 'completed', completedAt: new Date().toISOString() })
    .where(eq(userQuests.id, userQuestId))
    .returning();
  return result[0];
};