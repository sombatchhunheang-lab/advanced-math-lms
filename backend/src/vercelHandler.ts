import type { Request, Response } from 'express';
import { createApp } from './app.js';
import { getDb } from './db/client.js';
import { runMigrations } from './db/migrate.js';
import { seedDatabase } from './db/seed.js';

const app = createApp();
let initPromise: Promise<void> | null = null;

async function ensureInitialized(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      const db = getDb();
      await runMigrations(db);
      await seedDatabase(db);
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

export default async function vercelHandler(req: Request, res: Response): Promise<void> {
  await ensureInitialized();
  app(req, res);
}
