import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';
import 'dotenv/config';

import { users, quests, items, itemInstances } from './schema.js';

const sampleUsers = [
  { username: 'guest',  password: '',            class: 'ranger', level: 0, xp: 0,   gold: 0,   guildRank: 'Bronze Adventurer' },
  { username: 'aria',   password: 'password123', class: 'mage',   level: 1, xp: 0,   gold: 100, guildRank: 'Bronze Adventurer' },
  { username: 'bjorn',  password: 'password123', class: 'knight', level: 3, xp: 240, gold: 320, guildRank: 'Bronze Adventurer' },
  { username: 'lyra',   password: 'password123', class: 'ranger', level: 5, xp: 110, gold: 550, guildRank: 'Silver Adventurer' },
];

const sampleQuests = [
  { questName: 'Slay the Forest Rats',      difficulty: 'easy',      xpReward: 30,  goldReward: 20,  requiredLevel: 1 },
  { questName: 'Deliver the Merchant Mail', difficulty: 'easy',      xpReward: 20,  goldReward: 30,  requiredLevel: 1 },
  { questName: 'Clear the Goblin Camp',     difficulty: 'easy',      xpReward: 40,  goldReward: 25,  requiredLevel: 1 },
  { questName: 'Hunt the Shadow Wolf',      difficulty: 'medium',    xpReward: 80,  goldReward: 60,  requiredLevel: 3 },
  { questName: 'Retrieve the Stolen Relic', difficulty: 'medium',    xpReward: 100, goldReward: 75,  requiredLevel: 3 },
  { questName: 'Defend the Village Gate',   difficulty: 'medium',    xpReward: 90,  goldReward: 70,  requiredLevel: 3 },
  { questName: 'Slay the Cave Troll',       difficulty: 'hard',      xpReward: 180, goldReward: 140, requiredLevel: 5 },
  { questName: 'Infiltrate the Dark Keep',  difficulty: 'hard',      xpReward: 200, goldReward: 160, requiredLevel: 5 },
  { questName: 'Face the Ancient Dragon',   difficulty: 'legendary', xpReward: 500, goldReward: 400, requiredLevel: 10 },
  { questName: 'Seal the Demon Portal',     difficulty: 'legendary', xpReward: 600, goldReward: 450, requiredLevel: 10 },
];

const sampleItems = [
  { itemName: 'Rusty Sword',     itemType: 'sword',  baseStat: 10, minStat: 0, maxStat: 5,  price: 50  },
  { itemName: 'Iron Sword',      itemType: 'sword',  baseStat: 25, minStat: 0, maxStat: 10, price: 120 },
  { itemName: 'Enchanted Blade', itemType: 'sword',  baseStat: 55, minStat: 0, maxStat: 20, price: 300 },
  { itemName: 'Wooden Staff',    itemType: 'staff',  baseStat: 10, minStat: 0, maxStat: 5,  price: 50  },
  { itemName: 'Mage Staff',      itemType: 'staff',  baseStat: 30, minStat: 0, maxStat: 10, price: 140 },
  { itemName: 'Arcane Sceptre',  itemType: 'staff',  baseStat: 60, minStat: 0, maxStat: 20, price: 320 },
  { itemName: 'Leather Armor',   itemType: 'armor',  baseStat: 10, minStat: 0, maxStat: 5,  price: 60  },
  { itemName: 'Chain Mail',      itemType: 'armor',  baseStat: 30, minStat: 0, maxStat: 10, price: 150 },
  { itemName: 'Dragon Scale',    itemType: 'armor',  baseStat: 65, minStat: 0, maxStat: 20, price: 400 },
  { itemName: 'Minor Potion',    itemType: 'potion', baseStat: 20, minStat: 0, maxStat: 10, price: 30  },
  { itemName: 'Greater Potion',  itemType: 'potion', baseStat: 50, minStat: 0, maxStat: 20, price: 80  },
];

export const seed = async (db) => {
  const insertedUsers = await db.insert(users).values(sampleUsers).returning();
  console.log(`  Inserted ${insertedUsers.length} users`);

  await db.insert(quests).values(sampleQuests);
  console.log(`  Inserted ${sampleQuests.length} quests`);

  const insertedItems = await db.insert(items).values(sampleItems).returning();
  console.log(`  Inserted ${insertedItems.length} items`);

  // Give bjorn (index 2) and lyra (index 3) some existing item instances for demo
  const bjorn = insertedUsers[2];
  const lyra  = insertedUsers[3];

  const sampleInstances = [
    // bjorn's items — bought from shop
    { userId: bjorn.id, itemId: insertedItems[0].id, rolledStat: 12,  rarityTier: 'common',    source: 'shop' },
    { userId: bjorn.id, itemId: insertedItems[1].id, rolledStat: 30,  rarityTier: 'rare',      source: 'shop' },
    { userId: bjorn.id, itemId: insertedItems[9].id, rolledStat: 25,  rarityTier: 'common',    source: 'quest_drop' },
    // lyra's items — mix of shop and quest drops
    { userId: lyra.id,  itemId: insertedItems[2].id, rolledStat: 70,  rarityTier: 'legendary', source: 'shop' },
    { userId: lyra.id,  itemId: insertedItems[7].id, rolledStat: 38,  rarityTier: 'rare',      source: 'quest_drop' },
    { userId: lyra.id,  itemId: insertedItems[5].id, rolledStat: 62,  rarityTier: 'rare',      source: 'shop' },
    { userId: lyra.id,  itemId: insertedItems[10].id, rolledStat: 68, rarityTier: 'legendary', source: 'quest_drop' },
  ];

  await db.insert(itemInstances).values(sampleInstances);
  console.log(`  Inserted ${sampleInstances.length} item instances`);
};

// --- Database reset ---
const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..', '..');

const dbUrl = process.env.DATABASE_URL || 'file:local.db';
const dbPath = dbUrl.replace('file:', '');
const absoluteDbPath = path.resolve(projectRoot, dbPath);

const resetDatabase = async () => {
  try {
    if (fs.existsSync(absoluteDbPath)) {
      fs.unlinkSync(absoluteDbPath);
      console.log(`Deleted old database: ${dbPath}`);
    }
    console.log('Creating tables from schema...');
    execSync('npx drizzle-kit push', { cwd: projectRoot, stdio: 'inherit' });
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
