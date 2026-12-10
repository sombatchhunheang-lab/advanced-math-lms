import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/client.js';
import { authenticate, requireRoles } from '../middleware/auth.js';
import { logAudit } from '../middleware/security.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

const createClassSchema = z.object({
  gradeLevel: z.number().int().min(4).max(7),
  name: z.string().min(2).max(150),
  nameKm: z.string().max(150).optional().default(''),
  academicYear: z.string().max(32).optional().default('2026-2027'),
  section: z.string().max(32).optional().default('A'),
  teacherId: z.string().uuid().optional(),
});

const enrollSchema = z.object({
  studentId: z.string().uuid(),
});

router.get('/', authenticate, async (req, res, next) => {
  try {
    const db = getDb();
    const user = req.user!;
    let sql = `
      SELECT c.id, c.name, c.name_km, c.academic_year, c.section, c.is_active,
             g.level AS grade_level, g.name_en AS grade_name_en, g.name_km AS grade_name_km,
             u.id AS teacher_id, u.full_name AS teacher_name, u.full_name_km AS teacher_name_km,
             (SELECT COUNT(*)::int FROM class_students cs WHERE cs.class_id = c.id) AS student_count
      FROM classes c
      JOIN grades g ON g.id = c.grade_id
      JOIN users u ON u.id = c.teacher_id
    `;
    const params: unknown[] = [];

    if (user.role === 'teacher') {
      params.push(user.id);
      sql += ` WHERE c.teacher_id = $1`;
    } else if (user.role === 'student') {
      params.push(user.id);
      sql += ` JOIN class_students cs_me ON cs_me.class_id = c.id WHERE cs_me.student_id = $1`;
    }

    sql += ` ORDER BY g.level ASC, c.name ASC`;
    const rows = await db.query(sql, params);
    res.json({ classes: rows.rows });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, requireRoles('admin', 'teacher'), validateBody(createClassSchema), async (req, res, next) => {
  try {
    const db = getDb();
    const { gradeLevel, name, nameKm, academicYear, section, teacherId } = req.body;
    const gradeRes = await db.query<{ id: string }>('SELECT id FROM grades WHERE level = $1', [gradeLevel]);
    if (!gradeRes.rows[0]) {
      res.status(400).json({ error: 'Invalid grade level' });
      return;
    }

    const effectiveTeacher = req.user!.role === 'admin' && teacherId ? teacherId : req.user!.id;
    const created = await db.query(
      `INSERT INTO classes (teacher_id, grade_id, name, name_km, academic_year, section)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [effectiveTeacher, gradeRes.rows[0].id, name, nameKm, academicYear, section]
    );

    await logAudit({
      userId: req.user!.id,
      action: 'CREATE_CLASS',
      entityType: 'class',
      entityId: String(created.rows[0].id),
      details: { name, gradeLevel },
      ipAddress: req.ip,
    });

    res.status(201).json({ classItem: created.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/students', authenticate, requireRoles('admin', 'teacher'), async (req, res, next) => {
  try {
    const db = getDb();
    const rows = await db.query(
      `SELECT u.id, u.email, u.full_name, u.full_name_km, u.grade_level, u.preferred_language, cs.enrolled_at
       FROM class_students cs
       JOIN users u ON u.id = cs.student_id
       WHERE cs.class_id = $1
       ORDER BY u.full_name ASC`,
      [req.params.id]
    );
    res.json({ students: rows.rows });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/students', authenticate, requireRoles('admin', 'teacher'), validateBody(enrollSchema), async (req, res, next) => {
  try {
    const db = getDb();
    const classId = req.params.id;
    const { studentId } = req.body;

    await db.query(
      `INSERT INTO class_students (class_id, student_id) VALUES ($1, $2) ON CONFLICT (class_id, student_id) DO NOTHING`,
      [classId, studentId]
    );

    await db.query(
      `INSERT INTO notifications (user_id, title_en, title_km, body_en, body_km, type, link)
       VALUES ($1, 'Enrolled in Class', 'បានចុះឈ្មោះចូលថ្នាក់រៀន', 'You have been added to a mathematics class.', 'អ្នកត្រូវបានបញ្ចូលទៅក្នុងថ្នាក់គណិតវិទ្យា។', 'info', '/student')`,
      [studentId]
    );

    res.status(201).json({ message: 'Student enrolled successfully' });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id/students/:studentId', authenticate, requireRoles('admin', 'teacher'), async (req, res, next) => {
  try {
    const db = getDb();
    await db.query('DELETE FROM class_students WHERE class_id = $1 AND student_id = $2', [
      req.params.id,
      req.params.studentId,
    ]);
    res.json({ message: 'Student removed from class' });
  } catch (err) {
    next(err);
  }
});

export default router;
