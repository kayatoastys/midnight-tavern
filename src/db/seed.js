

import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';
import 'dotenv/config';

// Import your table schemas here
import { users, quests, items } from './schema.js';

// --- Seed data ---

/** Sample users — one of each class for testing. */
const sampleUsers = [
  { username: 'guest',  password: '',            class: 'ranger', level: 0, xp: 0,   gold: 0,   guildRank: 'Bronze Adventurer' },
  { username: 'aria',   password: 'aria', class: 'mage',   level: 1, xp: 0,   gold: 100, guildRank: 'Bronze Adventurer' },
  { username: 'bjorn',  password: 'bjorn', class: 'knight', level: 3, xp: 240, gold: 320, guildRank: 'Bronze Adventurer' },
  { username: 'lyra', password: 'lyra', class: 'ranger', level: 5, xp: 110, gold: 550, guildRank: 'Silver Adventurer' },
];
/** Quest board — a spread of difficulties with appropriate rewards. */
const sampleQuests = [
  // Easy quests — level 1+
  { questName: 'Slay the Forest Rats',      difficulty: 'easy',      xpReward: 30,  goldReward: 20,  requiredLevel: 1 },
  { questName: 'Deliver the Merchant Mail', difficulty: 'easy',      xpReward: 20,  goldReward: 30,  requiredLevel: 1 },
  { questName: 'Clear the Goblin Camp',     difficulty: 'easy',      xpReward: 40,  goldReward: 25,  requiredLevel: 1 },

  // Medium quests — level 3+
  { questName: 'Hunt the Shadow Wolf',      difficulty: 'medium',    xpReward: 80,  goldReward: 60,  requiredLevel: 3 },
  { questName: 'Retrieve the Stolen Relic', difficulty: 'medium',    xpReward: 100, goldReward: 75,  requiredLevel: 3 },
  { questName: 'Defend the Village Gate',   difficulty: 'medium',    xpReward: 90,  goldReward: 70,  requiredLevel: 3 },

  // Hard quests — level 5+
  { questName: 'Slay the Cave Troll',       difficulty: 'hard',      xpReward: 180, goldReward: 140, requiredLevel: 5 },
  { questName: 'Infiltrate the Dark Keep',  difficulty: 'hard',      xpReward: 200, goldReward: 160, requiredLevel: 5 },

  // Legendary quests — level 10+
  { questName: 'Face the Ancient Dragon',   difficulty: 'legendary', xpReward: 500, goldReward: 400, requiredLevel: 10 },
  { questName: 'Seal the Demon Portal',     difficulty: 'legendary', xpReward: 600, goldReward: 450, requiredLevel: 10 },
];

/**
 * Shop items — each has a baseStat (scales with price/tier) plus a small
 * bonus roll range added on top by the gacha. Final rolledStat = baseStat + bonus.
 */
const sampleItems = [
  // Swords
  { itemName: 'Rusty Sword',     itemType: 'sword',  baseStat: 10,  minStat: 0, maxStat: 5,  price: 50  },
  { itemName: 'Iron Sword',      itemType: 'sword',  baseStat: 25,  minStat: 0, maxStat: 10, price: 120 },
  { itemName: 'Enchanted Blade', itemType: 'sword',  baseStat: 55,  minStat: 0, maxStat: 20, price: 300 },

  // Staffs
  { itemName: 'Wooden Staff',    itemType: 'staff',  baseStat: 10,  minStat: 0, maxStat: 5,  price: 50  },
  { itemName: 'Mage Staff',      itemType: 'staff',  baseStat: 30,  minStat: 0, maxStat: 10, price: 140 },
  { itemName: 'Arcane Sceptre',  itemType: 'staff',  baseStat: 60,  minStat: 0, maxStat: 20, price: 320 },

  // Armor
  { itemName: 'Leather Armor',   itemType: 'armor',  baseStat: 10,  minStat: 0, maxStat: 5,  price: 60  },
  { itemName: 'Chain Mail',      itemType: 'armor',  baseStat: 30,  minStat: 0, maxStat: 10, price: 150 },
  { itemName: 'Dragon Scale',    itemType: 'armor',  baseStat: 65,  minStat: 0, maxStat: 20, price: 400 },

  // Potions
  { itemName: 'Minor Potion',    itemType: 'potion', baseStat: 20,  minStat: 0, maxStat: 10, price: 30  },
  { itemName: 'Greater Potion',  itemType: 'potion', baseStat: 50,  minStat: 0, maxStat: 20, price: 80  },
];

// --- Seed function ---

/** Insert seed data into the database. */
export const seed = async (db) => {
  await db.insert(users).values(sampleUsers);
  console.log(`  Inserted ${sampleUsers.length} users`);

  await db.insert(quests).values(sampleQuests);
  console.log(`  Inserted ${sampleQuests.length} quests`);

  await db.insert(items).values(sampleItems);
  console.log(`  Inserted ${sampleItems.length} items`);
};

// --- Database reset (no need to modify below) ---

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..', '..');

const dbUrl = process.env.DATABASE_URL || 'file:local.db';
const dbPath = dbUrl.replace('file:', '');
const absoluteDbPath = path.resolve(projectRoot, dbPath);

const resetDatabase = async () => {
  try {
    // Step 1 — Delete the old database file
    if (fs.existsSync(absoluteDbPath)) {
      fs.unlinkSync(absoluteDbPath);
      console.log(`Deleted old database: ${dbPath}`);
    }

    // Step 2 — Recreate tables from schema.js
    console.log('Creating tables from schema...');
    execSync('npx drizzle-kit push', {
      cwd: projectRoot,
      stdio: 'inherit',
    });

    // Step 3 — Insert seed data
    console.log('Seeding database...');
    const { db } = await import('./connection.js');
    await seed(db);

    console.log('Done! Database is ready.');
  } catch (error) {
    console.error('Failed to reset database:', error.message);
    process.exit(1);
  }
};

resetDatabase();