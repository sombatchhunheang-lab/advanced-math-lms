import dotenv from 'dotenv';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const oneUp = path.resolve(__dirname, '..');
const twoUp = path.resolve(__dirname, '..', '..');
const backendRoot = fs.existsSync(path.join(oneUp, 'package.json')) ? oneUp : twoUp;
const isVercel = Boolean(process.env.VERCEL);

dotenv.config({ path: path.join(backendRoot, '.env') });

const primaryAssetsDir = path.join(backendRoot, 'assets');
const fallbackAssetsDir = path.join(process.cwd(), 'backend', 'assets');
const assetsDir = fs.existsSync(primaryAssetsDir) ? primaryAssetsDir : fallbackAssetsDir;

export const env = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  databaseUrl:
    process.env.DATABASE_URL ||
    (isVercel ? `pglite://${path.join(os.tmpdir(), 'advanced-math-lms-pgdata')}` : 'pglite://./data/pgdata'),
  jwtSecret: process.env.JWT_SECRET || 'dev-advanced-math-lms-jwt-secret-key-2026',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'dev-advanced-math-lms-refresh-secret-key-2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '4h',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  aiModel: process.env.AI_MODEL || 'gemini-2.5-flash',
  backendRoot,
  assetsDir,
  generatedDir: isVercel ? path.join(os.tmpdir(), 'advanced-math-lms-generated') : path.join(backendRoot, 'generated'),
};
