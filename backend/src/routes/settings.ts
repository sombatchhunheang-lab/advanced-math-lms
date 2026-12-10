import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/client.js';
import { authenticate, optionalAuth, requireRoles } from '../middleware/auth.js';
import { logAudit } from '../middleware/security.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

const settingsSchema = z.object({
  schoolNameEn: z.string().min(2).max(255).optional(),
  schoolNameKm: z.string().max(255).optional(),
  academicYear: z.string().max(32).optional(),
  defaultCurriculum: z.enum(['cambodian', 'international', 'shared']).optional(),
  defaultLanguage: z.enum(['en', 'km']).optional(),
  khmerFont: z.string().max(80).optional(),
  aiTutorEnabled: z.boolean().optional(),
  aiProvider: z.string().max(64).optional(),
  curriculumDisclaimerEn: z.string().optional(),
  curriculumDisclaimerKm: z.string().optional(),
});

router.get('/school', optionalAuth, async (_req, res, next) => {
  try {
    const db = getDb();
    const rows = await db.query('SELECT * FROM school_settings LIMIT 1');
    res.json({ settings: rows.rows[0] || null });
  } catch (err) {
    next(err);
  }
});

router.put('/school', authenticate, requireRoles('admin'), validateBody(settingsSchema), async (req, res, next) => {
  try {
    const db = getDb();
    const b = req.body;
    const existing = await db.query<{ id: string }>('SELECT id FROM school_settings LIMIT 1');
    let updated;
    if (existing.rows[0]) {
      updated = await db.query(
        `UPDATE school_settings
         SET school_name_en = COALESCE($1, school_name_en),
             school_name_km = COALESCE($2, school_name_km),
             academic_year = COALESCE($3, academic_year),
             default_curriculum = COALESCE($4, default_curriculum),
             default_language = COALESCE($5, default_language),
             khmer_font = COALESCE($6, khmer_font),
             ai_tutor_enabled = COALESCE($7, ai_tutor_enabled),
             ai_provider = COALESCE($8, ai_provider),
             curriculum_disclaimer_en = COALESCE($9, curriculum_disclaimer_en),
             curriculum_disclaimer_km = COALESCE($10, curriculum_disclaimer_km),
             updated_by = $11,
             updated_at = NOW()
         WHERE id = $12
         RETURNING *`,
        [
          b.schoolNameEn ?? null,
          b.schoolNameKm ?? null,
          b.academicYear ?? null,
          b.defaultCurriculum ?? null,
          b.defaultLanguage ?? null,
          b.khmerFont ?? null,
          b.aiTutorEnabled ?? null,
          b.aiProvider ?? null,
          b.curriculumDisclaimerEn ?? null,
          b.curriculumDisclaimerKm ?? null,
          req.user!.id,
          existing.rows[0].id,
        ]
      );
    } else {
      updated = await db.query(
        `INSERT INTO school_settings (school_name_en, school_name_km, updated_by) VALUES ($1, $2, $3) RETURNING *`,
        [b.schoolNameEn || 'Cambodia STEM Mathematics Academy', b.schoolNameKm || 'សាលាគណិតវិទ្យាកម្រិតខ្ពស់កម្ពុជា', req.user!.id]
      );
    }

    await logAudit({
      userId: req.user!.id,
      action: 'UPDATE_SCHOOL_SETTINGS',
      entityType: 'school_settings',
      entityId: String(updated.rows[0].id),
      ipAddress: req.ip,
    });

    res.json({ settings: updated.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.get('/audit-logs', authenticate, requireRoles('admin'), async (req, res, next) => {
  try {
    const db = getDb();
    const limit = Math.min(200, Math.max(1, Number(req.query.limit || 50)));
    const action = (req.query.action as string) || '';
    const params: unknown[] = [];
    let where = '';
    if (action) {
      params.push(`%${action}%`);
      where = 'WHERE LOWER(a.action) LIKE LOWER($1)';
    }
    params.push(limit);

    const rows = await db.query(
      `SELECT a.*, u.email AS user_email, u.full_name AS user_name
       FROM audit_logs a
       LEFT JOIN users u ON u.id = a.user_id
       ${where}
       ORDER BY a.created_at DESC
       LIMIT $${params.length}`,
      params
    );
    res.json({ logs: rows.rows });
  } catch (err) {
    next(err);
  }
});

router.get('/notifications', authenticate, async (req, res, next) => {
  try {
    const db = getDb();
    const rows = await db.query(
      'SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 30',
      [req.user!.id]
    );
    res.json({ notifications: rows.rows });
  } catch (err) {
    next(err);
  }
});

router.post('/notifications/:id/read', authenticate, async (req, res, next) => {
  try {
    const db = getDb();
    await db.query('UPDATE notifications SET is_read = TRUE, updated_at = NOW() WHERE id = $1 AND user_id = $2', [
      req.params.id,
      req.user!.id,
    ]);
    res.json({ message: 'Notification marked as read' });
  } catch (err) {
    next(err);
  }
});

router.get('/backup/export', authenticate, requireRoles('admin'), async (req, res, next) => {
  try {
    const db = getDb();
    const tables = [
      'roles',
      'grades',
      'curricula',
      'subjects',
      'chapters',
      'lessons',
      'lesson_translations',
      'formulas',
      'formula_examples',
      'questions',
      'question_choices',
      'exams',
      'exam_questions',
      'school_settings',
    ];
    const snapshot: Record<string, unknown[]> = {};
    for (const t of tables) {
      const r = await db.query(`SELECT * FROM ${t}`);
      snapshot[t] = r.rows;
    }

    await logAudit({
      userId: req.user!.id,
      action: 'EXPORT_DATABASE_BACKUP',
      entityType: 'database',
      ipAddress: req.ip,
    });

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="advanced-math-lms-backup.json"');
    res.send(JSON.stringify({ exportedAt: new Date().toISOString(), engine: db.engine, tables: snapshot }, null, 2));
  } catch (err) {
    next(err);
  }
});

export default router;
