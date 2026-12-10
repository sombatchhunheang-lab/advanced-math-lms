import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { getDb } from '../db/client.js';
import { authenticate, requireRoles } from '../middleware/auth.js';
import { logAudit } from '../middleware/security.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6).max(128),
  fullName: z.string().min(2).max(200),
  fullNameKm: z.string().max(200).optional().default(''),
  role: z.enum(['admin', 'teacher', 'student']),
  gradeLevel: z.number().int().min(4).max(7).nullable().optional(),
  preferredLanguage: z.enum(['en', 'km']).optional().default('en'),
  isActive: z.boolean().optional().default(true),
});

const updateUserSchema = z.object({
  fullName: z.string().min(2).max(200).optional(),
  fullNameKm: z.string().max(200).optional(),
  role: z.enum(['admin', 'teacher', 'student']).optional(),
  gradeLevel: z.number().int().min(4).max(7).nullable().optional(),
  preferredLanguage: z.enum(['en', 'km']).optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(6).max(128).optional(),
});

// List users (Admin sees all; Teacher can list students for enrollment)
router.get('/', authenticate, requireRoles('admin', 'teacher'), async (req, res, next) => {
  try {
    const db = getDb();
    const roleFilter = (req.query.role as string) || '';
    const search = ((req.query.search as string) || '').trim().toLowerCase();
    const grade = req.query.grade ? Number(req.query.grade) : null;
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 25)));
    const offset = (page - 1) * limit;

    const effectiveRole = req.user!.role === 'teacher' ? 'student' : roleFilter;
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (effectiveRole) {
      params.push(effectiveRole);
      conditions.push(`r.name = $${params.length}`);
    }
    if (grade) {
      params.push(grade);
      conditions.push(`u.grade_level = $${params.length}`);
    }
    if (search) {
      params.push(`%${search}%`);
      conditions.push(`(LOWER(u.email) LIKE $${params.length} OR LOWER(u.full_name) LIKE $${params.length} OR LOWER(u.full_name_km) LIKE $${params.length})`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const countRes = await db.query<{ total: string }>(
      `SELECT COUNT(*)::text AS total FROM users u JOIN roles r ON r.id = u.role_id ${whereClause}`,
      params
    );

    const dataParams = [...params, limit, offset];
    const rowsRes = await db.query<{
      id: string;
      email: string;
      role: string;
      full_name: string;
      full_name_km: string;
      grade_level: number | null;
      preferred_language: string;
      is_active: boolean;
      last_login_at: string | null;
      created_at: string;
    }>(
      `SELECT u.id, u.email, r.name AS role, u.full_name, u.full_name_km,
              u.grade_level, u.preferred_language, u.is_active, u.last_login_at, u.created_at
       FROM users u
       JOIN roles r ON r.id = u.role_id
       ${whereClause}
       ORDER BY u.created_at DESC
       LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
      dataParams
    );

    res.json({
      users: rowsRes.rows.map((u) => ({
        id: u.id,
        email: u.email,
        role: u.role,
        fullName: u.full_name,
        fullNameKm: u.full_name_km,
        gradeLevel: u.grade_level,
        preferredLanguage: u.preferred_language,
        isActive: u.is_active,
        lastLoginAt: u.last_login_at,
        createdAt: u.created_at,
      })),
      pagination: {
        page,
        limit,
        total: Number(countRes.rows[0]?.total || 0),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, requireRoles('admin'), validateBody(createUserSchema), async (req, res, next) => {
  try {
    const db = getDb();
    const { email, password, fullName, fullNameKm, role, gradeLevel, preferredLanguage, isActive } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const exists = await db.query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
    if (exists.rows.length > 0) {
      res.status(409).json({ error: 'Email already exists' });
      return;
    }

    const roleRes = await db.query<{ id: string }>('SELECT id FROM roles WHERE name = $1', [role]);
    const passwordHash = await bcrypt.hash(password, 10);

    const created = await db.query<{
      id: string;
      email: string;
      full_name: string;
      full_name_km: string;
      grade_level: number | null;
      preferred_language: string;
      is_active: boolean;
    }>(
      `INSERT INTO users (role_id, email, password_hash, full_name, full_name_km, grade_level, preferred_language, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, email, full_name, full_name_km, grade_level, preferred_language, is_active`,
      [roleRes.rows[0].id, normalizedEmail, passwordHash, fullName, fullNameKm, gradeLevel ?? null, preferredLanguage, isActive]
    );

    const u = created.rows[0];
    await logAudit({
      userId: req.user!.id,
      action: 'ADMIN_CREATE_USER',
      entityType: 'user',
      entityId: u.id,
      details: { email: u.email, role },
      ipAddress: req.ip,
    });

    res.status(201).json({
      user: {
        id: u.id,
        email: u.email,
        role,
        fullName: u.full_name,
        fullNameKm: u.full_name_km,
        gradeLevel: u.grade_level,
        preferredLanguage: u.preferred_language,
        isActive: u.is_active,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', authenticate, requireRoles('admin'), validateBody(updateUserSchema), async (req, res, next) => {
  try {
    const db = getDb();
    const id = String(req.params.id);
    const { fullName, fullNameKm, role, gradeLevel, preferredLanguage, isActive, password } = req.body;

    let roleId: string | null = null;
    if (role) {
      const r = await db.query<{ id: string }>('SELECT id FROM roles WHERE name = $1', [role]);
      roleId = r.rows[0]?.id ?? null;
    }
    const passwordHash = password ? await bcrypt.hash(password, 10) : null;

    const updated = await db.query<{
      id: string;
      email: string;
      full_name: string;
      full_name_km: string;
      grade_level: number | null;
      preferred_language: string;
      is_active: boolean;
    }>(
      `UPDATE users
       SET role_id = COALESCE($1, role_id),
           full_name = COALESCE($2, full_name),
           full_name_km = COALESCE($3, full_name_km),
           grade_level = CASE WHEN $4::boolean THEN $5 ELSE grade_level END,
           preferred_language = COALESCE($6, preferred_language),
           is_active = COALESCE($7, is_active),
           password_hash = COALESCE($8, password_hash),
           updated_at = NOW()
       WHERE id = $9
       RETURNING id, email, full_name, full_name_km, grade_level, preferred_language, is_active`,
      [
        roleId,
        fullName ?? null,
        fullNameKm ?? null,
        gradeLevel !== undefined,
        gradeLevel ?? null,
        preferredLanguage ?? null,
        isActive ?? null,
        passwordHash,
        id,
      ]
    );

    if (!updated.rows[0]) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    await logAudit({
      userId: req.user!.id,
      action: 'ADMIN_UPDATE_USER',
      entityType: 'user',
      entityId: id,
      details: { role, isActive },
      ipAddress: req.ip,
    });

    res.json({ user: updated.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authenticate, requireRoles('admin'), async (req, res, next) => {
  try {
    const db = getDb();
    const id = String(req.params.id);
    if (id === req.user!.id) {
      res.status(400).json({ error: 'Cannot delete your own active administrator account' });
      return;
    }
    const del = await db.query('DELETE FROM users WHERE id = $1 RETURNING id, email', [id]);
    if (!del.rows[0]) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    await logAudit({
      userId: req.user!.id,
      action: 'ADMIN_DELETE_USER',
      entityType: 'user',
      entityId: id,
      ipAddress: req.ip,
    });
    res.json({ message: 'User deleted successfully' });
  } catch (err) {
    next(err);
  }
});

export default router;
