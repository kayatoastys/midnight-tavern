// ✏️ EDIT THIS FILE — add your own table schemas below the example `tasks` table.
// After adding a new table, run `npm run db` to recreate the database.

/**
 * All table schemas live here. Add new tables below and run `npm run db` to apply.
 */

import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';

// ─── USERS ────────────────────────────────────────────────────────────────────
// Stores all registered players and their RPG stats.

export const users = sqliteTable('users', {
  id:        integer('id').primaryKey({ autoIncrement: true }),
  username:  text('username').notNull().unique(),
  password:  text('password').notNull(),
  class:     text('class').notNull(),                           // knight | mage | ranger
  level:     integer('level').notNull().default(1),
  xp:        integer('xp').notNull().default(0),
  gold:      integer('gold').notNull().default(100),            // starting gold
  guildRank: text('guild_rank').notNull().default('Bronze Adventurer'),
  createdAt: text('created_at').notNull().$defaultFn(() => new Date().toISOString()),
});

// ─── QUESTS ───────────────────────────────────────────────────────────────────
// Quest templates available on the board. Seeded once, not created by players.

export const quests = sqliteTable('quests', {
  id:            integer('id').primaryKey({ autoIncrement: true }),
  questName:     text('quest_name').notNull(),
  difficulty:    text('difficulty').notNull(),                  // easy | medium | hard | legendary
  xpReward:      integer('xp_reward').notNull(),
  goldReward:    integer('gold_reward').notNull(),
  requiredLevel: integer('required_level').notNull().default(1),
});

// ─── USER QUESTS ──────────────────────────────────────────────────────────────
// Junction table — tracks which quests each player has accepted or completed.

export const userQuests = sqliteTable('user_quests', {
  id:          integer('id').primaryKey({ autoIncrement: true }),
  userId:      integer('user_id').notNull().references(() => users.id),
  questId:     integer('quest_id').notNull().references(() => quests.id),
  status:      text('status').notNull().default('active'),      // active | completed
  completedAt: text('completed_at'),                            // null until quest is completed
});

// ─── ITEMS ────────────────────────────────────────────────────────────────────
// Item templates available in the shop. Each has a stat range for the gacha roll.

export const items = sqliteTable('items', {
  id:       integer('id').primaryKey({ autoIncrement: true }),
  itemName: text('item_name').notNull(),
  itemType: text('item_type').notNull(),                        // sword | staff | armor | potion
  minStat:  integer('min_stat').notNull(),                      // lowest possible rolled_stat
  maxStat:  integer('max_stat').notNull(),                      // highest possible rolled_stat
  price:    integer('price').notNull(),
});

// ─── ITEM INSTANCES ───────────────────────────────────────────────────────────
// Each row is a unique item owned by a player, with its own rolled stat and rarity.
// Replaces a plain inventory table — every item a player owns is one-of-a-kind.

export const itemInstances = sqliteTable('item_instances', {
  id:         integer('id').primaryKey({ autoIncrement: true }),
  userId:     integer('user_id').notNull().references(() => users.id),
  itemId:     integer('item_id').notNull().references(() => items.id),
  rolledStat: integer('rolled_stat').notNull(),                 // randomly rolled on acquisition
  rarityTier: text('rarity_tier').notNull(),                    // common | rare | legendary
  source:     text('source').notNull(),                         // shop | quest_drop
  obtainedAt: text('obtained_at').notNull().$defaultFn(() => new Date().toISOString()),
});