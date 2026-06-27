import { AppError } from '../utils/_errors.js';
import { getUserById, updateUser } from '../models/usersModel.js';
import {
  getAllQuests,
  getQuestById,
  getUserQuest,
  createUserQuest,
  completeUserQuest,
  getUserQuests,
  createQuest,
  updateQuest,
  deleteQuest,
} from '../models/questsModel.js';
import { getAllItems, createItemInstance } from '../models/shopModel.js';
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

/** GET /api/quests/user/:userId */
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

/** POST /api/quests — create a new quest (admin/setup use) */
export const addQuest = async (req, res, next) => {
  try {
    const { questName, difficulty, xpReward, goldReward, requiredLevel } = req.body;

    if (!questName)   throw new AppError('VALIDATION_ERROR', 'questName is required');
    if (!difficulty)  throw new AppError('VALIDATION_ERROR', 'difficulty is required');
    if (xpReward === undefined)   throw new AppError('VALIDATION_ERROR', 'xpReward is required');
    if (goldReward === undefined) throw new AppError('VALIDATION_ERROR', 'goldReward is required');

    const validDifficulties = ['easy', 'medium', 'hard', 'legendary'];
    if (!validDifficulties.includes(difficulty)) {
      throw new AppError('VALIDATION_ERROR', `difficulty must be one of: ${validDifficulties.join(', ')}`);
    }

    const quest = await createQuest({
      questName,
      difficulty,
      xpReward: Number(xpReward),
      goldReward: Number(goldReward),
      requiredLevel: requiredLevel ? Number(requiredLevel) : 1,
    });

    res.status(201).json(quest);
  } catch (err) {
    next(err);
  }
};

/** PUT /api/quests/:id — update quest details */
export const editQuest = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const quest = await getQuestById(id);
    if (!quest) throw new AppError('NOT_FOUND', 'Quest not found');

    const { questName, difficulty, xpReward, goldReward, requiredLevel } = req.body;

    if (!questName && !difficulty && xpReward === undefined && goldReward === undefined && requiredLevel === undefined) {
      throw new AppError('VALIDATION_ERROR', 'No valid fields provided to update');
    }

    const payload = {};
    if (questName) payload.questName = questName;
    if (difficulty) payload.difficulty = difficulty;
    if (xpReward !== undefined) payload.xpReward = Number(xpReward);
    if (goldReward !== undefined) payload.goldReward = Number(goldReward);
    if (requiredLevel !== undefined) payload.requiredLevel = Number(requiredLevel);

    const updated = await updateQuest(id, payload);
    res.status(200).json(updated);
  } catch (err) {
    next(err);
  }
};

/** DELETE /api/quests/:id — remove a quest */
export const removeQuest = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const quest = await getQuestById(id);
    if (!quest) throw new AppError('NOT_FOUND', 'Quest not found');
    await deleteQuest(id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
};

/** POST /api/quests/:id/accept */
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

/** PUT /api/quests/:id/complete */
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

    await completeUserQuest(userQuest.id);

    const newXp   = user.xp + quest.xpReward;
    const newGold = user.gold + quest.goldReward;

    const levelUp = checkLevelUp(user.level, newXp);
    const updatedStats = levelUp
      ? { xp: levelUp.xp, gold: newGold, level: levelUp.level, guildRank: levelUp.guildRank }
      : { xp: newXp, gold: newGold };

    await updateUser(Number(userId), updatedStats);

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
        lootDrop = { itemName: randomItem.itemName, itemType: randomItem.itemType, rolledStat, rarityTier };
      }
    }

    res.status(200).json({
      message: `Quest complete: ${quest.questName}!`,
      xpGained: quest.xpReward,
      goldGained: quest.goldReward,
      levelUp: levelUp ? { newLevel: levelUp.level, newRank: levelUp.guildRank } : null,
      lootDrop,
    });
  } catch (err) {
    next(err);
  }
};