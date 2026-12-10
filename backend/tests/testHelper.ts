import { createApp } from '../src/app.js';
import { createDbClient, DbClient, setDb } from '../src/db/client.js';
import { runMigrations } from '../src/db/migrate.js';
import { seedDatabase } from '../src/db/seed.js';

let initializedDb: DbClient | null = null;

export async function setupTestApp() {
  process.env.NODE_ENV = 'test';
  if (!initializedDb) {
    initializedDb = createDbClient('pglite://memory');
    setDb(initializedDb);
    await runMigrations(initializedDb);
    await seedDatabase(initializedDb);
  }
  return { app: createApp(), db: initializedDb };
}
