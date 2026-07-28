import { AppError } from '../utils/_errors.js';
import {
  getAllUsers,
  getUserById,
  getUserByUsername,
  createUser,
  updateUser,
  deleteUser,
} from '../models/usersModel.js';

// ── HELPERS ────────────────────────────────────────────────────────────────

/**
 * Calculate the XP required to reach the next level.
 * Each level requires level * 100 XP total.
 */
const xpForNextLevel = (level) => level * 100;

/**
 * Derive guild rank from level.
 * Called after XP is awarded to keep rank in sync.
 */
const deriveGuildRank = (level) => {
  if (level >= 15) return 'Mythic Hero';
  if (level >= 10) return 'Gold Adventurer';
  if (level >= 5)  return 'Silver Adventurer';
  return 'Bronze Adventurer';
};

/**
 * Check if a user should level up based on their current XP.
 * Returns updated level and guild rank if they levelled up, otherwise null.
 */
export const checkLevelUp = (currentLevel, currentXp) => {
  let level = currentLevel;
  let xp = currentXp;

  while (xp >= xpForNextLevel(level)) {
    xp -= xpForNextLevel(level);
    level += 1;
  }

  if (level === currentLevel) return null;

  return { level, xp, guildRank: deriveGuildRank(level) };
};

// ── CONTROLLERS ────────────────────────────────────────────────────────────

/** GET /api/users  or  GET /api/users?class=mage */
export const getUsers = async (req, res, next) => {
  try {
    const filters = {};
    if (req.query.class) filters.class = req.query.class;

    const users = await getAllUsers(filters);
    res.status(200).json(users);
  } catch (err) {
    next(err);
  }
};

/** GET /api/users/:id */
export const getUser = async (req, res, next) => {
  try {
    const user = await getUserById(Number(req.params.id));
    if (!user) throw new AppError('NOT_FOUND', 'User not found');

    res.status(200).json(user);
  } catch (err) {
    next(err);
  }
};

/** POST /api/users */
export const registerUser = async (req, res, next) => {
  try {
    const { username, password, class: adventurerClass } = req.body;

    if (!username) throw new AppError('VALIDATION_ERROR', 'Username is required');
    if (!password) throw new AppError('VALIDATION_ERROR', 'Password is required');
    if (!adventurerClass) throw new AppError('VALIDATION_ERROR', 'Class is required');

    const validClasses = ['knight', 'mage', 'ranger'];
    if (!validClasses.includes(adventurerClass.toLowerCase())) {
      throw new AppError('VALIDATION_ERROR', `Class must be one of: ${validClasses.join(', ')}`);
    }

    const existing = await getUserByUsername(username);
    if (existing) throw new AppError('VALIDATION_ERROR', 'Username already taken');

    res.locals.newUser = {
      username,
      password: res.locals.hash || password,
      class: adventurerClass.toLowerCase(),
    };

    next();
  } catch (err) {
    next(err);
  }
};

export const finaliseRegister = async (req, res, next) => {
  try {
    const newUser = await createUser({
      ...res.locals.newUser,
      password: res.locals.hash,
    });

    res.status(201).json(newUser);
  } catch (err) {
    next(err);
  }
};

/** PUT /api/users/:id */
export const editUser = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const user = await getUserById(id);
    if (!user) throw new AppError('NOT_FOUND', 'User not found');

    const { username, password, class: adventurerClass } = req.body;

    if (!username && !password && !adventurerClass) {
      throw new AppError('VALIDATION_ERROR', 'No valid fields provided to update');
    }

    const payload = {};
    if (username)         payload.username = username;
    if (password)         payload.password = password;
    if (adventurerClass)  payload.class = adventurerClass.toLowerCase();

    if (payload.username && payload.username !== user.username) {
      const existing = await getUserByUsername(payload.username);
      if (existing) throw new AppError('VALIDATION_ERROR', 'Username already taken');
    }

    const updated = await updateUser(id, payload);
    res.status(200).json(updated);
  } catch (err) {
    next(err);
  }
};

/** DELETE /api/users/:id */
export const removeUser = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const user = await getUserById(id);
    if (!user) throw new AppError('NOT_FOUND', 'User not found');

    await deleteUser(id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
};

/** POST /api/users/login
 *  Body: { username, password }
 *  Checks credentials and returns the user if correct.
 */
export const loginUser = async (req, res, next) => {
  try {
    const { username, password } = req.body;

    if (!username) throw new AppError('VALIDATION_ERROR', 'Username is required');
    if (!password) throw new AppError('VALIDATION_ERROR', 'Password is required');

    const user = await getUserByUsername(username);
    if (!user) throw new AppError('NOT_FOUND', 'User not found');

    res.locals.hash = user.password;
    res.locals.userId = user.id;
    res.locals.user = user;

    next();
  } catch (err) {
    next(err);
  }
};

export const sendLoginResponse = (req, res) => {
  const { password, ...safeUser } = res.locals.user;

  res.status(200).json({
    message: `Welcome back, ${safeUser.username}!`,
    token: res.locals.token,
    user: safeUser,
  });
};
