import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/client.js';
import { authenticate, optionalAuth, requireRoles } from '../middleware/auth.js';
import { logAudit } from '../middleware/security.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

const reviewSchema = z.object({
  reviewStatus: z.enum(['draft', 'in_review', 'approved_by_teacher']),
  notes: z.string().max(1000).optional(),
});

router.get('/overview', optionalAuth, async (_req, res, next) => {
  try {
    const db = getDb();
    const [grades, curricula, subjects, settings] = await Promise.all([
      db.query('SELECT * FROM grades ORDER BY level ASC'),
      db.query('SELECT * FROM curricula ORDER BY code ASC'),
      db.query('SELECT * FROM subjects ORDER BY code ASC'),
      db.query('SELECT curriculum_disclaimer_en, curriculum_disclaimer_km FROM school_settings LIMIT 1'),
    ]);

    res.json({
      grades: grades.rows,
      curricula: curricula.rows,
      subjects: subjects.rows,
      disclaimer: settings.rows[0] || {
        curriculum_disclaimer_en:
          'Curriculum alignments are school-configured educational mappings reviewed by qualified teachers and do not claim official MoEYS certification.',
        curriculum_disclaimer_km:
          'ការផ្គូផ្គងកម្មវិធីសិក្សាត្រូវបានរៀបចំ និងត្រួតពិនិត្យដោយគ្រូបង្រៀនមានសមត្ថភាព ហើយមិនមែនជាការបញ្ជាក់ផ្លូវការពីក្រសួងអប់រំឡើយ។',
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/chapters', optionalAuth, async (req, res, next) => {
  try {
    const db = getDb();
    const grade = req.query.grade ? Number(req.query.grade) : null;
    const curriculum = (req.query.curriculum as string) || '';
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (grade) {
      params.push(grade);
      conditions.push(`g.level = $${params.length}`);
    }
    if (curriculum && ['cambodian', 'international', 'shared'].includes(curriculum)) {
      params.push(curriculum);
      conditions.push(`cu.code = $${params.length}`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = await db.query(
      `SELECT ch.*, g.level AS grade_level, g.name_en AS grade_name_en, g.name_km AS grade_name_km,
              cu.code AS curriculum_code, cu.name_en AS curriculum_name_en, cu.name_km AS curriculum_name_km,
              s.code AS subject_code, s.name_en AS subject_name_en, s.name_km AS subject_name_km,
              u.full_name AS reviewer_name,
              (SELECT COUNT(*)::int FROM lessons l WHERE l.chapter_id = ch.id) AS lesson_count
       FROM chapters ch
       JOIN grades g ON g.id = ch.grade_id
       JOIN curricula cu ON cu.id = ch.curriculum_id
       JOIN subjects s ON s.id = ch.subject_id
       LEFT JOIN users u ON u.id = ch.reviewed_by
       ${whereClause}
       ORDER BY g.level ASC, ch.topic_number ASC, ch.order_index ASC`,
      params
    );

    res.json({ chapters: rows.rows });
  } catch (err) {
    next(err);
  }
});

// 30-topic progressive matrix across Grades 4-7
router.get('/matrix', optionalAuth, async (_req, res, next) => {
  try {
    const db = getDb();
    const rows = await db.query<{
      id: string;
      topic_number: number;
      grade_level: number;
      curriculum_code: string;
      title_en: string;
      title_km: string;
      difficulty_level: string;
      prerequisites_en: string;
      prerequisites_km: string;
      review_status: string;
      lesson_id: string | null;
      lesson_slug: string | null;
    }>(
      `SELECT ch.id, ch.topic_number, g.level AS grade_level, cu.code AS curriculum_code,
              ch.title_en, ch.title_km, ch.difficulty_level, ch.prerequisites_en, ch.prerequisites_km,
              ch.review_status,
              (SELECT l.id FROM lessons l WHERE l.chapter_id = ch.id ORDER BY l.order_index LIMIT 1) AS lesson_id,
              (SELECT l.slug FROM lessons l WHERE l.chapter_id = ch.id ORDER BY l.order_index LIMIT 1) AS lesson_slug
       FROM chapters ch
       JOIN grades g ON g.id = ch.grade_id
       JOIN curricula cu ON cu.id = ch.curriculum_id
       ORDER BY ch.topic_number ASC, g.level ASC`
    );

    res.json({ entries: rows.rows });
  } catch (err) {
    next(err);
  }
});

router.post('/chapters/:id/review', authenticate, requireRoles('admin', 'teacher'), validateBody(reviewSchema), async (req, res, next) => {
  try {
    const db = getDb();
    const { reviewStatus, notes } = req.body;
    const updated = await db.query(
      `UPDATE chapters
       SET review_status = $1, reviewed_by = $2, reviewed_at = NOW(), updated_at = NOW()
       WHERE id = $3
       RETURNING *`,
      [reviewStatus, req.user!.id, req.params.id]
    );
    if (!updated.rows[0]) {
      res.status(404).json({ error: 'Chapter not found' });
      return;
    }

    await logAudit({
      userId: req.user!.id,
      action: 'CURRICULUM_CHAPTER_REVIEW',
      entityType: 'chapter',
      entityId: String(req.params.id),
      details: { reviewStatus, notes },
      ipAddress: req.ip,
    });

    res.json({ chapter: updated.rows[0] });
  } catch (err) {
    next(err);
  }
});

export default router;
