import fs from 'fs';
import path from 'path';
import pg from 'pg';
import { PGlite } from '@electric-sql/pglite';
import { env } from '../config/env.js';

export interface QueryResult<T = Record<string, unknown>> {
  rows: T[];
  rowCount: number;
}

export interface DbClient {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<QueryResult<T>>;
  exec(sql: string): Promise<void>;
  transaction<T>(fn: (tx: DbClient) => Promise<T>): Promise<T>;
  close(): Promise<void>;
  readonly engine: 'pg' | 'pglite';
}

function createPgPoolClient(connectionString: string): DbClient {
  const pool = new pg.Pool({ connectionString });
  const wrap = (runner: pg.Pool | pg.PoolClient): DbClient => ({
    engine: 'pg',
    async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<QueryResult<T>> {
      const res = await runner.query(sql, params);
      return { rows: res.rows as T[], rowCount: res.rowCount ?? res.rows.length };
    },
    async exec(sql: string): Promise<void> {
      await runner.query(sql);
    },
    async transaction<T>(fn: (tx: DbClient) => Promise<T>): Promise<T> {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await fn(wrap(client));
        await client.query('COMMIT');
        return result;
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },
    async close(): Promise<void> {
      await pool.end();
    },
  });
  return wrap(pool);
}

function createPgliteClient(url: string): DbClient {
  let target = url.replace(/^pglite:\/\//, '');
  let db: PGlite;
  if (target === 'memory' || target === ':memory:') {
    db = new PGlite();
  } else {
    const resolved = path.isAbsolute(target) ? target : path.resolve(env.backendRoot, target);
    fs.mkdirSync(resolved, { recursive: true });
    db = new PGlite(resolved);
  }

  let initialized = false;
  const ensureReady = async () => {
    if (!initialized) {
      await db.waitReady;
      initialized = true;
    }
  };

  const client: DbClient = {
    engine: 'pglite',
    async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<QueryResult<T>> {
      await ensureReady();
      const res = await db.query<T>(sql, params);
      return { rows: res.rows, rowCount: res.affectedRows ?? res.rows.length };
    },
    async exec(sql: string): Promise<void> {
      await ensureReady();
      await db.exec(sql);
    },
    async transaction<T>(fn: (tx: DbClient) => Promise<T>): Promise<T> {
      await ensureReady();
      return db.transaction(async (pgTx) => {
        const txClient: DbClient = {
          engine: 'pglite',
          async query<R = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<QueryResult<R>> {
            const res = await pgTx.query<R>(sql, params);
            return { rows: res.rows, rowCount: res.affectedRows ?? res.rows.length };
          },
          async exec(sql: string): Promise<void> {
            await pgTx.exec(sql);
          },
          async transaction<R>(innerFn: (tx: DbClient) => Promise<R>): Promise<R> {
            return innerFn(txClient);
          },
          async close(): Promise<void> {
            // no-op inside transaction
          },
        };
        return fn(txClient);
      });
    },
    async close(): Promise<void> {
      await ensureReady();
      await db.close();
    },
  };

  return client;
}

let sharedDb: DbClient | null = null;

export function createDbClient(databaseUrl = env.databaseUrl): DbClient {
  if (databaseUrl.startsWith('postgres://') || databaseUrl.startsWith('postgresql://')) {
    return createPgPoolClient(databaseUrl);
  }
  return createPgliteClient(databaseUrl);
}

export function getDb(): DbClient {
  if (!sharedDb) {
    sharedDb = createDbClient(env.databaseUrl);
  }
  return sharedDb;
}

export function setDb(client: DbClient): void {
  sharedDb = client;
}
