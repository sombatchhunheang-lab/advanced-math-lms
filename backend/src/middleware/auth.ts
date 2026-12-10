import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { getDb } from '../db/client.js';

export type UserRole = 'admin' | 'teacher' | 'student';

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  fullName: string;
  fullNameKm: string;
  gradeLevel: number | null;
  preferredLanguage: 'en' | 'km';
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  type: 'access' | 'refresh';
}

export function signAccessToken(user: { id: string; email: string; role: UserRole }): string {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role, type: 'access' },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'] }
  );
}

export function signRefreshToken(user: { id: string; email: string; role: UserRole }): string {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role, type: 'refresh' },
    env.jwtRefreshSecret,
    { expiresIn: env.jwtRefreshExpiresIn as jwt.SignOptions['expiresIn'] }
  );
}

export function verifyRefreshToken(token: string): JwtPayload {
  const decoded = jwt.verify(token, env.jwtRefreshSecret) as JwtPayload;
  if (decoded.type !== 'refresh') {
    throw new Error('Invalid refresh token type');
  }
  return decoded;
}

async function loadUserFromToken(token: string): Promise<AuthUser | null> {
  const decoded = jwt.verify(token, env.jwtSecret) as JwtPayload;
  if (decoded.type !== 'access') return null;

  const db = getDb();
  const res = await db.query<{
    id: string;
    email: string;
    role_name: UserRole;
    full_name: string;
    full_name_km: string;
    grade_level: number | null;
    preferred_language: 'en' | 'km';
    is_active: boolean;
  }>(
    `SELECT u.id, u.email, r.name AS role_name, u.full_name, u.full_name_km,
            u.grade_level, u.preferred_language, u.is_active
     FROM users u
     JOIN roles r ON r.id = u.role_id
     WHERE u.id = $1`,
    [decoded.sub]
  );

  const row = res.rows[0];
  if (!row || !row.is_active) return null;

  return {
    id: row.id,
    email: row.email,
    role: row.role_name,
    fullName: row.full_name,
    fullNameKm: row.full_name_km,
    gradeLevel: row.grade_level,
    preferredLanguage: row.preferred_language,
  };
}

export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!token) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const user = await loadUserFromToken(token);
    if (!user) {
      res.status(401).json({ error: 'Invalid or deactivated account token' });
      return;
    }

    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token' });
  }
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (token) {
      const user = await loadUserFromToken(token);
      if (user) req.user = user;
    }
  } catch {
    // ignore invalid optional token
  }
  next();
}

export function requireRoles(...allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        error: 'Forbidden: insufficient role permissions',
        requiredRoles: allowedRoles,
        currentRole: req.user.role,
      });
      return;
    }
    next();
  };
}
