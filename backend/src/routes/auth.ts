import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { getDb } from '../db/client.js';
import {
  authenticate,
  signAccessToken,
  signRefreshToken,
  UserRole,
  verifyRefreshToken,
} from '../middleware/auth.js';
import { authRateLimiter, logAudit } from '../middleware/security.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

const registerSchema = z.object({
  email: z.string().email().max(255),
  password: z.string().min(6).max(128),
  fullName: z.string().min(2).max(200),
  fullNameKm: z.string().max(200).optional().default(''),
  role: z.enum(['student', 'teacher']).optional().default('student'),
  gradeLevel: z.number().int().min(4).max(7).nullable().optional(),
  preferredLanguage: z.enum(['en', 'km']).optional().default('en'),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(10),
});

const profileSchema = z.object({
  fullName: z.string().min(2).max(200).optional(),
  fullNameKm: z.string().max(200).optional(),
  gradeLevel: z.number().int().min(4).max(7).nullable().optional(),
  preferredLanguage: z.enum(['en', 'km']).optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(6).max(128),
});

router.post('/register', authRateLimiter, validateBody(registerSchema), async (req, res, next) => {
  try {
    const db = getDb();
    const { email, password, fullName, fullNameKm, role, gradeLevel, preferredLanguage } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const existing = await db.query<{ id: string }>('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
    if (existing.rows.length > 0) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const roleRes = await db.query<{ id: string }>('SELECT id FROM roles WHERE name = $1', [role]);
    if (!roleRes.rows[0]) {
      res.status(500).json({ error: 'Role configuration missing' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const effectiveGrade = role === 'student' ? gradeLevel ?? 4 : gradeLevel ?? null;

    const inserted = await db.query<{
      id: string;
      email: string;
      full_name: string;
      full_name_km: string;
      grade_level: number | null;
      preferred_language: 'en' | 'km';
    }>(
      `INSERT INTO users (role_id, email, password_hash, full_name, full_name_km, grade_level, preferred_language)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, email, full_name, full_name_km, grade_level, preferred_language`,
      [roleRes.rows[0].id, normalizedEmail, passwordHash, fullName.trim(), fullNameKm.trim(), effectiveGrade, preferredLanguage]
    );

    const user = inserted.rows[0];
    const accessToken = signAccessToken({ id: user.id, email: user.email, role });
    const refreshToken = signRefreshToken({ id: user.id, email: user.email, role });

    await logAudit({
      userId: user.id,
      action: 'USER_REGISTER',
      entityType: 'user',
      entityId: user.id,
      details: { role, gradeLevel: effectiveGrade },
      ipAddress: req.ip,
    });

    res.status(201).json({
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        role,
        fullName: user.full_name,
        fullNameKm: user.full_name_km,
        gradeLevel: user.grade_level,
        preferredLanguage: user.preferred_language,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', authRateLimiter, validateBody(loginSchema), async (req, res, next) => {
  try {
    const db = getDb();
    const { email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const userRes = await db.query<{
      id: string;
      email: string;
      password_hash: string;
      role_name: UserRole;
      full_name: string;
      full_name_km: string;
      grade_level: number | null;
      preferred_language: 'en' | 'km';
      is_active: boolean;
    }>(
      `SELECT u.id, u.email, u.password_hash, r.name AS role_name, u.full_name, u.full_name_km,
              u.grade_level, u.preferred_language, u.is_active
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE u.email = $1`,
      [normalizedEmail]
    );

    const user = userRes.rows[0];
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    if (!user.is_active) {
      res.status(403).json({ error: 'Account has been deactivated. Contact administrator.' });
      return;
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    await db.query('UPDATE users SET last_login_at = NOW(), updated_at = NOW() WHERE id = $1', [user.id]);

    const accessToken = signAccessToken({ id: user.id, email: user.email, role: user.role_name });
    const refreshToken = signRefreshToken({ id: user.id, email: user.email, role: user.role_name });

    await logAudit({
      userId: user.id,
      action: 'USER_LOGIN',
      entityType: 'user',
      entityId: user.id,
      ipAddress: req.ip,
    });

    res.json({
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        role: user.role_name,
        fullName: user.full_name,
        fullNameKm: user.full_name_km,
        gradeLevel: user.grade_level,
        preferredLanguage: user.preferred_language,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/refresh', validateBody(refreshSchema), async (req, res) => {
  try {
    const decoded = verifyRefreshToken(req.body.refreshToken);
    const db = getDb();
    const userRes = await db.query<{ id: string; email: string; role_name: UserRole; is_active: boolean }>(
      `SELECT u.id, u.email, r.name AS role_name, u.is_active
       FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = $1`,
      [decoded.sub]
    );
    const user = userRes.rows[0];
    if (!user || !user.is_active) {
      res.status(401).json({ error: 'Account not found or inactive' });
      return;
    }

    const accessToken = signAccessToken({ id: user.id, email: user.email, role: user.role_name });
    const refreshToken = signRefreshToken({ id: user.id, email: user.email, role: user.role_name });
    res.json({ accessToken, refreshToken });
  } catch {
    res.status(401).json({ error: 'Invalid or expired refresh token' });
  }
});

router.get('/me', authenticate, async (req, res) => {
  res.json({ user: req.user });
});

router.put('/profile', authenticate, validateBody(profileSchema), async (req, res, next) => {
  try {
    const db = getDb();
    const current = req.user!;
    const { fullName, fullNameKm, gradeLevel, preferredLanguage } = req.body;

    const updated = await db.query<{
      id: string;
      email: string;
      full_name: string;
      full_name_km: string;
      grade_level: number | null;
      preferred_language: 'en' | 'km';
    }>(
      `UPDATE users
       SET full_name = COALESCE($1, full_name),
           full_name_km = COALESCE($2, full_name_km),
           grade_level = COALESCE($3, grade_level),
           preferred_language = COALESCE($4, preferred_language),
           updated_at = NOW()
       WHERE id = $5
       RETURNING id, email, full_name, full_name_km, grade_level, preferred_language`,
      [fullName ?? null, fullNameKm ?? null, gradeLevel === undefined ? null : gradeLevel, preferredLanguage ?? null, current.id]
    );

    const row = updated.rows[0];
    res.json({
      user: {
        id: row.id,
        email: row.email,
        role: current.role,
        fullName: row.full_name,
        fullNameKm: row.full_name_km,
        gradeLevel: row.grade_level,
        preferredLanguage: row.preferred_language,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.put('/change-password', authenticate, validateBody(changePasswordSchema), async (req, res, next) => {
  try {
    const db = getDb();
    const { currentPassword, newPassword } = req.body;
    const row = await db.query<{ password_hash: string }>('SELECT password_hash FROM users WHERE id = $1', [req.user!.id]);
    const valid = await bcrypt.compare(currentPassword, row.rows[0].password_hash);
    if (!valid) {
      res.status(400).json({ error: 'Current password is incorrect' });
      return;
    }
    const newHash = await bcrypt.hash(newPassword, 10);
    await db.query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [newHash, req.user!.id]);
    await logAudit({ userId: req.user!.id, action: 'PASSWORD_CHANGE', entityType: 'user', entityId: req.user!.id, ipAddress: req.ip });
    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', authenticate, async (req, res) => {
  await logAudit({ userId: req.user!.id, action: 'USER_LOGOUT', entityType: 'user', entityId: req.user!.id, ipAddress: req.ip });
  res.json({ message: 'Logged out successfully' });
});

export default router;
