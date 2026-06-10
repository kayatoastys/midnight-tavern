// ✏️ EDIT THIS FILE — add seed data for your own tables below the example tasks.

/**
 * Seed data and database reset script. Run with: npm run db
 *
 * To add your own seed data:
 *   1. Import your table schema from './schema.js'
 *   2. Add a sample data array
 *   3. Insert it inside the seed() function with db.insert()
 */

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
  { username: 'aria',  password: 'password123', class: 'mage',   level: 1, xp: 0,   gold: 100 },
  { username: 'bjorn', password: 'password123', class: 'knight', level: 3, xp: 240, gold: 320 },
  { username: 'lyra',  password: 'password123', class: 'ranger', level: 5, xp: 610, gold: 550 },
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

/** Shop items — each has a min/max stat range for the gacha roll. */
const sampleItems = [
  // Swords
  { itemName: 'Rusty Sword',    itemType: 'sword',  minStat: 5,  maxStat: 15,  price: 50  },
  { itemName: 'Iron Sword',     itemType: 'sword',  minStat: 15, maxStat: 35,  price: 120 },
  { itemName: 'Enchanted Blade',itemType: 'sword',  minStat: 40, maxStat: 70,  price: 300 },

  // Staffs
  { itemName: 'Wooden Staff',   itemType: 'staff',  minStat: 5,  maxStat: 15,  price: 50  },
  { itemName: 'Mage Staff',     itemType: 'staff',  minStat: 20, maxStat: 40,  price: 140 },
  { itemName: 'Arcane Sceptre', itemType: 'staff',  minStat: 45, maxStat: 75,  price: 320 },

  // Armor
  { itemName: 'Leather Armor',  itemType: 'armor',  minStat: 5,  maxStat: 15,  price: 60  },
  { itemName: 'Chain Mail',     itemType: 'armor',  minStat: 20, maxStat: 40,  price: 150 },
  { itemName: 'Dragon Scale',   itemType: 'armor',  minStat: 50, maxStat: 80,  price: 400 },

  // Potions (flat stat = HP restored, no gacha variance needed but kept consistent)
  { itemName: 'Minor Potion',   itemType: 'potion', minStat: 20, maxStat: 30,  price: 30  },
  { itemName: 'Greater Potion', itemType: 'potion', minStat: 50, maxStat: 70,  price: 80  },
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