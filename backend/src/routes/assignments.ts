import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/client.js';
import { authenticate, requireRoles } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

const createAssignmentSchema = z.object({
  classId: z.string().uuid(),
  titleEn: z.string().min(2).max(255),
  titleKm: z.string().max(255).optional().default(''),
  descriptionEn: z.string().optional().default(''),
  descriptionKm: z.string().optional().default(''),
  lessonId: z.string().uuid().nullable().optional(),
  examId: z.string().uuid().nullable().optional(),
  dueDate: z.string().nullable().optional(),
  maxScore: z.number().int().min(1).max(1000).optional().default(100),
});

const submitAssignmentSchema = z.object({
  submissionText: z.string().min(1).max(5000),
});

const gradeSubmissionSchema = z.object({
  score: z.number().min(0).max(1000),
  teacherFeedback: z.string().max(2000).optional().default(''),
});

router.get('/', authenticate, async (req, res, next) => {
  try {
    const db = getDb();
    const user = req.user!;
    if (user.role === 'student') {
      const rows = await db.query(
        `SELECT a.*, c.name AS class_name, lt.title AS lesson_title_en, lkm.title AS lesson_title_km,
                ex.title_en AS exam_title_en, sub.status AS submission_status, sub.score AS my_score,
                sub.teacher_feedback, sub.submitted_at
         FROM assignments a
         JOIN classes c ON c.id = a.class_id
         JOIN class_students cs ON cs.class_id = c.id AND cs.student_id = $1
         LEFT JOIN lesson_translations lt ON lt.lesson_id = a.lesson_id AND lt.language = 'en'
         LEFT JOIN lesson_translations lkm ON lkm.lesson_id = a.lesson_id AND lkm.language = 'km'
         LEFT JOIN exams ex ON ex.id = a.exam_id
         LEFT JOIN assignment_submissions sub ON sub.assignment_id = a.id AND sub.student_id = $1
         ORDER BY a.created_at DESC`,
        [user.id]
      );
      res.json({ assignments: rows.rows });
      return;
    }

    const params: unknown[] = [];
    let where = '';
    if (user.role === 'teacher') {
      params.push(user.id);
      where = 'WHERE a.teacher_id = $1';
    }
    const rows = await db.query(
      `SELECT a.*, c.name AS class_name, lt.title AS lesson_title_en, ex.title_en AS exam_title_en,
              (SELECT COUNT(*)::int FROM assignment_submissions s WHERE s.assignment_id = a.id AND s.status != 'pending') AS submission_count
       FROM assignments a
       JOIN classes c ON c.id = a.class_id
       LEFT JOIN lesson_translations lt ON lt.lesson_id = a.lesson_id AND lt.language = 'en'
       LEFT JOIN exams ex ON ex.id = a.exam_id
       ${where}
       ORDER BY a.created_at DESC`,
      params
    );
    res.json({ assignments: rows.rows });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, requireRoles('admin', 'teacher'), validateBody(createAssignmentSchema), async (req, res, next) => {
  try {
    const db = getDb();
    const { classId, titleEn, titleKm, descriptionEn, descriptionKm, lessonId, examId, dueDate, maxScore } = req.body;
    const created = await db.query<{ id: string }>(
      `INSERT INTO assignments (class_id, teacher_id, title_en, title_km, description_en, description_km, lesson_id, exam_id, due_date, max_score)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [classId, req.user!.id, titleEn, titleKm, descriptionEn, descriptionKm, lessonId ?? null, examId ?? null, dueDate ?? null, maxScore]
    );

    const students = await db.query<{ student_id: string }>('SELECT student_id FROM class_students WHERE class_id = $1', [classId]);
    for (const s of students.rows) {
      await db.query(
        `INSERT INTO notifications (user_id, title_en, title_km, body_en, body_km, type, link)
         VALUES ($1, $2, $3, $4, $5, 'assignment', '/student')`,
        [s.student_id, `New Assignment: ${titleEn}`, `កិច្ចការថ្មី៖ ${titleKm || titleEn}`, descriptionEn || 'Please complete your new mathematics assignment.', descriptionKm || 'សូមបំពេញកិច្ចការគណិតវិទ្យាថ្មីរបស់អ្នក។']
      );
    }

    res.status(201).json({ assignment: created.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/submit', authenticate, requireRoles('student'), validateBody(submitAssignmentSchema), async (req, res, next) => {
  try {
    const db = getDb();
    const row = await db.query(
      `INSERT INTO assignment_submissions (assignment_id, student_id, status, submission_text, submitted_at)
       VALUES ($1, $2, 'submitted', $3, NOW())
       ON CONFLICT (assignment_id, student_id)
       DO UPDATE SET status = 'submitted', submission_text = EXCLUDED.submission_text, submitted_at = NOW(), updated_at = NOW()
       RETURNING *`,
      [req.params.id, req.user!.id, req.body.submissionText]
    );
    res.json({ submission: row.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/submissions', authenticate, requireRoles('admin', 'teacher'), async (req, res, next) => {
  try {
    const db = getDb();
    const rows = await db.query(
      `SELECT sub.*, u.full_name, u.full_name_km, u.email
       FROM assignment_submissions sub
       JOIN users u ON u.id = sub.student_id
       WHERE sub.assignment_id = $1
       ORDER BY sub.submitted_at DESC NULLS LAST`,
      [req.params.id]
    );
    res.json({ submissions: rows.rows });
  } catch (err) {
    next(err);
  }
});

router.post('/submissions/:submissionId/grade', authenticate, requireRoles('admin', 'teacher'), validateBody(gradeSubmissionSchema), async (req, res, next) => {
  try {
    const db = getDb();
    const updated = await db.query(
      `UPDATE assignment_submissions
       SET status = 'graded', score = $1, teacher_feedback = $2, graded_at = NOW(), updated_at = NOW()
       WHERE id = $3
       RETURNING *`,
      [req.body.score, req.body.teacherFeedback, req.params.submissionId]
    );
    if (!updated.rows[0]) {
      res.status(404).json({ error: 'Submission not found' });
      return;
    }
    res.json({ submission: updated.rows[0] });
  } catch (err) {
    next(err);
  }
});

export default router;
