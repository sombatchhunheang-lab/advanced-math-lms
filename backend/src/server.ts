import { createApp } from './app.js';
import { env } from './config/env.js';
import { getDb } from './db/client.js';
import { runMigrations } from './db/migrate.js';
import { seedDatabase } from './db/seed.js';

async function start() {
  const db = getDb();
  await runMigrations(db);
  await seedDatabase(db);

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`Advanced Math LMS API listening on http://localhost:${env.port} (DB engine: ${db.engine})`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
