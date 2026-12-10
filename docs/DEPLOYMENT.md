# Deployment Guide

## 1. Database (PostgreSQL)
1. Provision a PostgreSQL 15+ database (e.g. RDS, Supabase, Neon, or self-hosted VPS PostgreSQL).
2. Set `DATABASE_URL=postgresql://user:password@host:5432/advanced_math_lms` in backend environment variables.
3. Run migrations and seed initial Grade 4–7 content:
   ```bash
   cd backend
   npm run migrate
   npm run seed
   ```
4. **Backup & Restore**:
   - Standard PostgreSQL: `pg_dump "$DATABASE_URL" > backup.sql` and `psql "$DATABASE_URL" < backup.sql`.
   - Built-in Admin UI: Use `System Settings → Export DB Backup (JSON)` (`GET /api/v1/settings/backup/export`).

## 2. Backend Deployment (VPS / Node.js Host)
1. Configure environment variables (`PORT`, `NODE_ENV=production`, `CORS_ORIGIN`, `DATABASE_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, optional `GEMINI_API_KEY` or `OPENAI_API_KEY`).
2. Build and start:
   ```bash
   cd backend
   npm install --omit=dev
   npm run build
   npm start
   ```
3. Run behind Nginx/Caddy with HTTPS and `pm2` or `systemd`.

## 3. Frontend Deployment (Vercel)
1. Import the `frontend/` directory as a Vercel project (Framework Preset: **Vite**).
2. Set environment variable:
   - `VITE_API_URL=https://api.your-domain.com/api/v1`
3. Build command: `npm run build` | Output directory: `dist`.
4. Add a `vercel.json` rewrite if using SPA client-side routes directly on reload:
   ```json
   {
     "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
   }
   ```
