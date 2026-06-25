import { AppError } from '../utils/_errors.js';
import { getUserById, updateUser } from '../models/usersModel.js';
import {
  getAllQuests,
  getQuestById,
  getUserQuest,
  createUserQuest,
  completeUserQuest,
  getUserQuests,
} from '../models/questsModel.js';
import { getItemById, createItemInstance } from '../models/shopModel.js';
import { getAllItems } from '../models/shopModel.js';
import { gachaRoll } from '../utils/gachaRoll.js';
import { checkLevelUp } from './usersController.js';

/** GET /api/quests  or  GET /api/quests?difficulty=hard */
export const getQuests = async (req, res, next) => {
  try {
    const filters = {};
    if (req.query.difficulty) filters.difficulty = req.query.difficulty;

    const quests = await getAllQuests(filters);
    res.status(200).json(quests);
  } catch (err) {
    next(err);
  }
};

/** GET /api/quests/:id */
export const getQuest = async (req, res, next) => {
  try {
    const quest = await getQuestById(Number(req.params.id));
    if (!quest) throw new AppError('NOT_FOUND', 'Quest not found');

    res.status(200).json(quest);
  } catch (err) {
    next(err);
  }
};

/** POST /api/quests/:id/accept
 *  Body: { userId }
 *  Checks user exists, meets level requirement, and isn't already on the quest.
 */
export const acceptQuest = async (req, res, next) => {
  try {
    const questId = Number(req.params.id);
    const { userId } = req.body;

    if (!userId) throw new AppError('VALIDATION_ERROR', 'userId is required');

    const user = await getUserById(Number(userId));
    if (!user) throw new AppError('NOT_FOUND', 'User not found');

    const quest = await getQuestById(questId);
    if (!quest) throw new AppError('NOT_FOUND', 'Quest not found');

    if (user.level < quest.requiredLevel) {
      throw new AppError(
        'VALIDATION_ERROR',
        `You need to be level ${quest.requiredLevel} to accept this quest (you are level ${user.level})`
      );
    }

    const existing = await getUserQuest(Number(userId), questId);
    if (existing) {
      throw new AppError(
        'VALIDATION_ERROR',
        existing.status === 'active'
          ? 'You are already on this quest'
          : 'You have already completed this quest'
      );
    }

    const userQuest = await createUserQuest(Number(userId), questId);

    res.status(201).json({
      message: `Quest accepted: ${quest.questName}`,
      quest,
      userQuestId: userQuest.id,
      status: userQuest.status,
    });
  } catch (err) {
    next(err);
  }
};

/** PUT /api/quests/:id/complete
 *  Body: { userId }
 *  Awards XP and gold, checks for level up, and rolls for a loot drop (20% chance).
 */
export const completeQuest = async (req, res, next) => {
  try {
    const questId = Number(req.params.id);
    const { userId } = req.body;

    if (!userId) throw new AppError('VALIDATION_ERROR', 'userId is required');

    const user = await getUserById(Number(userId));
    if (!user) throw new AppError('NOT_FOUND', 'User not found');

    const quest = await getQuestById(questId);
    if (!quest) throw new AppError('NOT_FOUND', 'Quest not found');

    const userQuest = await getUserQuest(Number(userId), questId);
    if (!userQuest) {
      throw new AppError('VALIDATION_ERROR', 'You have not accepted this quest yet');
    }
    if (userQuest.status === 'completed') {
      throw new AppError('VALIDATION_ERROR', 'You have already completed this quest');
    }

    // Mark quest complete
    await completeUserQuest(userQuest.id);

    // Award XP and gold
    const newXp   = user.xp + quest.xpReward;
    const newGold = user.gold + quest.goldReward;

    // Check for level up
    const levelUp = checkLevelUp(user.level, newXp);
    console.log('levelUp result:', levelUp);  // ← add this temporarily
    const updatedStats = levelUp
      ? { xp: levelUp.xp, gold: newGold, level: levelUp.level, guildRank: levelUp.guildRank }
      : { xp: newXp, gold: newGold };

    await updateUser(Number(userId), updatedStats);

    // 20% chance loot drop — pick a random item from the shop pool
    let lootDrop = null;
    if (Math.random() < 0.2) {
      const items = await getAllItems();
      if (items.length > 0) {
        const randomItem = items[Math.floor(Math.random() * items.length)];
        const { rolledStat, rarityTier } = gachaRoll(randomItem.baseStat, randomItem.minStat, randomItem.maxStat);

        await createItemInstance({
          userId: Number(userId),
          itemId: randomItem.id,
          rolledStat,
          rarityTier,
          source: 'quest_drop',
        });

        lootDrop = {
          itemName: randomItem.itemName,
          itemType: randomItem.itemType,
          rolledStat,
          rarityTier,
        };
      }
    }

    res.status(200).json({
      message: `Quest complete: ${quest.questName}!`,
      xpGained:    quest.xpReward,
      goldGained:  quest.goldReward,
      levelUp:     levelUp ? { newLevel: levelUp.level, newRank: levelUp.guildRank } : null,
      lootDrop,
    });
  } catch (err) {
    next(err);
  }
};

/** GET /api/quests/user/:userId — get a user's quest log */
export const getUserQuestLog = async (req, res, next) => {
  try {
    const userId = Number(req.params.userId);
    const user = await getUserById(userId);
    if (!user) throw new AppError('NOT_FOUND', 'User not found');

    const quests = await getUserQuests(userId);
    res.status(200).json(quests);
  } catch (err) {
    next(err);
  }
};