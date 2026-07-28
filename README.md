# The Midnight Tavern

A guild RPG-themed REST API built with Express.js, Drizzle ORM, and SQLite. Players are cat adventurers who join a tavern guild, accept quests, defeat monsters (auto-resolved), collect loot, gain experience, level up, and buy equipment from the shop. Each item owned by a player is unique, with stats rolled at acquisition time via a gacha system. The server acts as the game engine — no graphics, just pure backend progression logic.

## Setup

```bash
npm install       # install dependencies
npm run db        # create and seed the database
npm run dev       # start the dev server (auto-reloads on changes)
```

Then open [http://localhost:3000](http://localhost:3000) to view the frontend. API docs are at [http://localhost:3000/api-docs](http://localhost:3000/api-docs).

## Environment Variables

Create a `.env` file in the root directory:

```
PORT=3000
DATABASE_URL=file:local.db
NODE_ENV=development
```

## Seed Data

Running `npm run db` will reset and reseed the database with:

- 4 users: `guest` (no password), `aria`, `bjorn`, `lyra` (all use password `password123`)
- 10 quests across 4 difficulty tiers: easy, medium, hard, legendary
- 11 shop items across 4 types: sword, staff, armor, potion
- Pre-seeded inventory items for bjorn and lyra for demo purposes

## Game Loop

```
Register User → Accept Quest → Complete Quest → Gain XP + Gold + Loot → Buy Equipment → Level Up → Unlock Harder Quests → Increase Guild Rank
```

Guild ranks are automatically recalculated on level up:
- Level 1–4 → Bronze Adventurer
- Level 5–9 → Silver Adventurer
- Level 10–14 → Gold Adventurer
- Level 15+ → Mythic Hero

## API Routes

### Users

| Method | Route | Description | Body |
|---|---|---|---|
| GET | `/api/users` | Get all users | — |
| GET | `/api/users?class=mage` | Filter users by class | — |
| GET | `/api/users/:id` | Get a single user | — |
| POST | `/api/users` | Register a new user | `{ username, password, class }` |
| POST | `/api/users/login` | Login / verify password | `{ username, password }` |
| PUT | `/api/users/:id` | Update user details | `{ username?, password?, class? }` |
| DELETE | `/api/users/:id` | Delete a user | — |

### Quests

| Method | Route | Description | Body |
|---|---|---|---|
| GET | `/api/quests` | Get all quests | — |
| GET | `/api/quests?difficulty=hard` | Filter quests by difficulty | — |
| GET | `/api/quests/:id` | Get a single quest | — |
| GET | `/api/quests/user/:userId` | Get a user's quest log | — |
| POST | `/api/quests` | Create a new quest | `{ questName, difficulty, xpReward, goldReward, requiredLevel? }` |
| POST | `/api/quests/:id/accept` | Accept a quest | `{ userId }` |
| PUT | `/api/quests/:id` | Update quest details | `{ questName?, difficulty?, xpReward?, goldReward?, requiredLevel? }` |
| PUT | `/api/quests/:id/complete` | Complete an active quest | `{ userId }` |
| DELETE | `/api/quests/:id` | Delete a quest | — |

### Shop

| Method | Route | Description | Body |
|---|---|---|---|
| GET | `/api/shop/items` | Get all shop items | — |
| GET | `/api/shop/items/:id` | Get a single shop item | — |
| POST | `/api/shop/items` | Add a new shop item | `{ itemName, itemType, baseStat, minStat, maxStat, price }` |
| POST | `/api/shop/buy` | Buy an item (triggers gacha roll) | `{ userId, itemId }` |
| PUT | `/api/shop/items/:id` | Update a shop item | `{ itemName?, itemType?, baseStat?, minStat?, maxStat?, price? }` |
| DELETE | `/api/shop/items/:id` | Remove a shop item | — |

### Inventory

| Method | Route | Description | Body |
|---|---|---|---|
| GET | `/api/inventory/:userId` | Get a user's inventory | — |
| GET | `/api/inventory/:userId?rarity=legendary` | Filter inventory by rarity | — |
| PUT | `/api/inventory/:instanceId` | Update an item instance | `{ rolledStat?, rarityTier? }` |
| DELETE | `/api/inventory/:instanceId` | Discard an item | — |

## Gacha System

Every item a player owns is unique. When buying from the shop or receiving a quest loot drop, the server rolls a bonus stat between `minStat` and `maxStat` and adds it to the item's `baseStat`:

```
finalStat = baseStat + bonusRoll
```

Rarity is based on how high the bonus roll lands within its range:
- Bottom 50% → **common**
- Top 50–85% → **rare**
- Top 15% → **legendary**

More expensive items have a higher `baseStat` floor, so they are always stronger than cheaper items regardless of the roll.

## Assumptions & Design Decisions

- Login uses the existing bcrypt and JWT middleware. Seeded demo passwords are still accepted for existing plaintext seed data, while newly registered users are saved with hashed passwords.
- Duplicate username registration returns `400 VALIDATION_ERROR` rather than `409 CONFLICT` because the provided `_errors.js` infrastructure file (which cannot be modified) does not include a `CONFLICT` error code.
- Quest completion is auto-resolved — no real combat mechanics, the server awards XP and gold immediately.
- Inventory `POST` is intentionally omitted as a direct route — item instances are only created via `POST /api/shop/buy` or as a 20% random loot drop on quest completion. This reflects the game design where players cannot manually add items to their inventory.
- The frontend starts at `login.html` when no saved token is found, then stores the returned token and user in `localStorage` after a successful login.

## Project Structure

```
src/
├── controllers/
│   ├── usersController.js
│   ├── questsController.js
│   ├── shopController.js
│   └── inventoryController.js
├── routes/
│   ├── usersRoutes.js
│   ├── questsRoutes.js
│   ├── shopRoutes.js
│   └── inventoryRoutes.js
├── models/
│   ├── usersModel.js
│   ├── questsModel.js
│   ├── shopModel.js
│   └── inventoryModel.js
├── db/
│   ├── schema.js
│   ├── seed.js
│   └── connection.js
├── utils/
│   ├── _errors.js
│   └── gachaRoll.js
└── frontend/
    ├── index.html
    ├── style.css
    └── main.js
index.js
```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start dev server with auto-reload |
| `npm run db` | Reset database and reseed sample data |
| `npm test` | Run tests |
