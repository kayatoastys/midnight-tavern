
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { setupSwagger } from './_extras/api-docs/swagger.js';
import { errorHandler } from './src/utils/_errors.js';

import { usersRouter }     from './src/routes/usersRoutes.js';
import { questsRouter }    from './src/routes/questsRoutes.js';
import { shopRouter }      from './src/routes/shopRoutes.js';
import { inventoryRouter } from './src/routes/inventoryRoutes.js';

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('src/frontend'));

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// Routes
app.use('/api/users',     usersRouter);
app.use('/api/quests',    questsRouter);
app.use('/api/shop',      shopRouter);
app.use('/api/inventory', inventoryRouter);

// Swagger API docs
await setupSwagger(app);

// Global error handler (must be last)
app.use(errorHandler);

// Only listen when run directly (not imported for testing)
const PORT = process.env.PORT || 3000;
const server = app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  console.log(`API docs at http://localhost:${PORT}/api-docs`);
});
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use.`);
    process.exit(1);
  }
  throw err;
});

export default app;