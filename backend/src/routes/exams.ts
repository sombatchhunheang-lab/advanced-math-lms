import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/client.js';
import { authenticate, requireRoles } from '../middleware/auth.js';
import { logAudit } from '../middleware/security.js';
import { validateBody } from '../middleware/validate.js';
import { ChoiceRow, evaluateAnswer, QuestionRow, sanitizeQuestionForAttempt } from '../services/gradingService.js';

const router = Router();

const createExamSchema = z.object({
  titleEn: z.string().min(2).max(255),
  titleKm: z.string().max(255).optional().default(''),
  descriptionEn: z.string().optional().default(''),
  descriptionKm: z.string().optional().default(''),
  gradeLevel: z.number().int().min(4).max(7),
  chapterId: z.string().uuid().nullable().optional(),
  classId: z.string().uuid().nullable().optional(),
  examType: z.enum(['quiz', 'practice', 'chapter_test', 'midterm', 'final']).default('quiz'),
  timeLimitMinutes: z.number().int().min(1).max(240).default(30),
  passingScorePercent: z.number().int().min(0).max(100).default(60),
  questionIds: z.array(z.string().uuid()).min(1),
});

const generateExamSchema = z.object({
  titleEn: z.string().min(2).max(255),
  titleKm: z.string().max(255).optional().default(''),
  gradeLevel: z.number().int().min(4).max(7),
  examType: z.enum(['quiz', 'practice', 'chapter_test', 'midterm', 'final']).default('quiz'),
  questionCount: z.number().int().min(1).max(30).default(5),
  difficulty: z.enum(['beginner', 'easy', 'medium', 'hard', 'advanced']).optional(),
  timeLimitMinutes: z.number().int().min(1).max(180).default(25),
});

const submitAttemptSchema = z.object({
  answers: z.array(
    z.object({
      questionId: z.string().uuid(),
      answerText: z.string().default(''),
      selectedChoiceId: z.string().uuid().nullable().optional(),
    })
  ),
  timeSpentSeconds: z.number().int().min(0).default(0),
});

const manualGradeSchema = z.object({
  pointsAwarded: z.number().min(0).max(100),
  isCorrect: z.boolean().optional(),
  teacherFeedback: z.string().max(2000).optional().default(''),
});

router.get('/', authenticate, async (req, res, next) => {
  try {
    const db = getDb();
    const grade = req.query.grade ? Number(req.query.grade) : null;
    const params: unknown[] = [];
    let where = '';
    if (grade) {
      params.push(grade);
      where = 'WHERE g.level = $1';
    }
    const rows = await db.query(
      `SELECT e.*, g.level AS grade_level, g.name_en AS grade_name_en, g.name_km AS grade_name_km,
              (SELECT COUNT(*)::int FROM exam_questions eq WHERE eq.exam_id = e.id) AS question_count,
              (SELECT COALESCE(SUM(eq.points), 0)::int FROM exam_questions eq WHERE eq.exam_id = e.id) AS total_points
       FROM exams e
       JOIN grades g ON g.id = e.grade_id
       ${where}
       ORDER BY g.level ASC, e.created_at DESC`,
      params
    );
    res.json({ exams: rows.rows });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, requireRoles('admin', 'teacher'), validateBody(createExamSchema), async (req, res, next) => {
  try {
    const db = getDb();
    const b = req.body;
    const gRes = await db.query<{ id: string }>('SELECT id FROM grades WHERE level = $1', [b.gradeLevel]);
    if (!gRes.rows[0]) {
      res.status(400).json({ error: 'Invalid grade level' });
      return;
    }

    const exam = await db.transaction(async (tx) => {
      const exIns = await tx.query<{ id: string }>(
        `INSERT INTO exams (title_en, title_km, description_en, description_km, grade_id, chapter_id, class_id, exam_type, time_limit_minutes, passing_score_percent, created_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
         RETURNING *`,
        [
          b.titleEn,
          b.titleKm,
          b.descriptionEn,
          b.descriptionKm,
          gRes.rows[0].id,
          b.chapterId ?? null,
          b.classId ?? null,
          b.examType,
          b.timeLimitMinutes,
          b.passingScorePercent,
          req.user!.id,
        ]
      );
      const examId = exIns.rows[0].id;
      for (let i = 0; i < b.questionIds.length; i++) {
        const qPts = await tx.query<{ points: number }>('SELECT points FROM questions WHERE id = $1', [b.questionIds[i]]);
        const pts = qPts.rows[0]?.points ?? 10;
        await tx.query(
          `INSERT INTO exam_questions (exam_id, question_id, order_index, points) VALUES ($1, $2, $3, $4)`,
          [examId, b.questionIds[i], i + 1, pts]
        );
      }
      return exIns.rows[0];
    });

    res.status(201).json({ exam });
  } catch (err) {
    next(err);
  }
});

router.post('/generate', authenticate, requireRoles('admin', 'teacher'), validateBody(generateExamSchema), async (req, res, next) => {
  try {
    const db = getDb();
    const b = req.body;
    const gRes = await db.query<{ id: string }>('SELECT id FROM grades WHERE level = $1', [b.gradeLevel]);
    if (!gRes.rows[0]) {
      res.status(400).json({ error: 'Invalid grade level' });
      return;
    }

    const params: unknown[] = [gRes.rows[0].id];
    let diffClause = '';
    if (b.difficulty) {
      params.push(b.difficulty);
      diffClause = `AND difficulty = $${params.length}`;
    }
    params.push(b.questionCount);

    const qRows = await db.query<{ id: string; points: number }>(
      `SELECT id, points FROM questions WHERE grade_id = $1 ${diffClause} ORDER BY RANDOM() LIMIT $${params.length}`,
      params
    );
    if (qRows.rows.length === 0) {
      res.status(400).json({ error: 'No matching questions found for this grade/difficulty' });
      return;
    }

    const exam = await db.transaction(async (tx) => {
      const exIns = await tx.query<{ id: string }>(
        `INSERT INTO exams (title_en, title_km, grade_id, exam_type, time_limit_minutes, created_by)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
        [b.titleEn, b.titleKm || b.titleEn, gRes.rows[0].id, b.examType, b.timeLimitMinutes, req.user!.id]
      );
      for (let i = 0; i < qRows.rows.length; i++) {
        await tx.query(
          `INSERT INTO exam_questions (exam_id, question_id, order_index, points) VALUES ($1, $2, $3, $4)`,
          [exIns.rows[0].id, qRows.rows[i].id, i + 1, qRows.rows[i].points]
        );
      }
      return exIns.rows[0];
    });

    res.status(201).json({ exam, questionCount: qRows.rows.length });
  } catch (err) {
    next(err);
  }
});

// Start a timed exam attempt — strictly strips correct answers before submission
router.post('/:id/start', authenticate, async (req, res, next) => {
  try {
    const db = getDb();
    const examId = String(req.params.id);
    const exRes = await db.query<{
      id: string;
      title_en: string;
      title_km: string;
      time_limit_minutes: number;
      passing_score_percent: number;
      exam_type: string;
      grade_level: number;
    }>(
      `SELECT e.*, g.level AS grade_level FROM exams e JOIN grades g ON g.id = e.grade_id WHERE e.id = $1`,
      [examId]
    );
    const exam = exRes.rows[0];
    if (!exam) {
      res.status(404).json({ error: 'Exam not found' });
      return;
    }

    const qRes = await db.query<QuestionRow & { eq_points: number; grade_level: number }>(
      `SELECT q.*, eq.points AS eq_points, g.level AS grade_level
       FROM exam_questions eq
       JOIN questions q ON q.id = eq.question_id
       JOIN grades g ON g.id = q.grade_id
       WHERE eq.exam_id = $1
       ORDER BY eq.order_index ASC`,
      [examId]
    );

    const maxScore = qRes.rows.reduce((sum, q) => sum + (q.eq_points || q.points), 0);
    const attemptRes = await db.query<{ id: string; started_at: string }>(
      `INSERT INTO exam_attempts (exam_id, student_id, status, max_score)
       VALUES ($1, $2, 'in_progress', $3)
       RETURNING id, started_at`,
      [examId, req.user!.id, maxScore]
    );

    const qIds = qRes.rows.map((q) => q.id);
    const cMap = new Map<string, ChoiceRow[]>();
    if (qIds.length > 0) {
      const cRes = await db.query<ChoiceRow>(
        'SELECT * FROM question_choices WHERE question_id = ANY($1::uuid[]) ORDER BY order_index ASC',
        [qIds]
      );
      for (const c of cRes.rows) {
        if (!cMap.has(c.question_id)) cMap.set(c.question_id, []);
        cMap.get(c.question_id)!.push(c);
      }
    }

    res.status(201).json({
      attemptId: attemptRes.rows[0].id,
      startedAt: attemptRes.rows[0].started_at,
      exam: {
        id: exam.id,
        titleEn: exam.title_en,
        titleKm: exam.title_km,
        timeLimitMinutes: exam.time_limit_minutes,
        passingScorePercent: exam.passing_score_percent,
        examType: exam.exam_type,
        gradeLevel: exam.grade_level,
        maxScore,
      },
      questions: qRes.rows.map((q) => ({
        ...sanitizeQuestionForAttempt(q, cMap.get(q.id) || []),
        points: q.eq_points || q.points,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/attempts/my', authenticate, async (req, res, next) => {
  try {
    const db = getDb();
    const rows = await db.query(
      `SELECT ea.*, e.title_en, e.title_km, e.exam_type, e.passing_score_percent, g.level AS grade_level
       FROM exam_attempts ea
       JOIN exams e ON e.id = ea.exam_id
       JOIN grades g ON g.id = e.grade_id
       WHERE ea.student_id = $1
       ORDER BY ea.created_at DESC`,
      [req.user!.id]
    );
    res.json({ attempts: rows.rows });
  } catch (err) {
    next(err);
  }
});

// Teacher/Admin pending manual grading queue
router.get('/grading-queue', authenticate, requireRoles('admin', 'teacher'), async (_req, res, next) => {
  try {
    const db = getDb();
    const rows = await db.query(
      `SELECT sa.id AS answer_id, sa.attempt_id, sa.question_id, sa.answer_text, sa.max_points,
              sa.created_at, u.full_name AS student_name, u.full_name_km AS student_name_km,
              e.title_en AS exam_title_en, q.prompt_en, q.prompt_km, q.question_type, q.solution_en, q.solution_km
       FROM student_answers sa
       JOIN exam_attempts ea ON ea.id = sa.attempt_id
       JOIN users u ON u.id = ea.student_id
       JOIN exams e ON e.id = ea.exam_id
       JOIN questions q ON q.id = sa.question_id
       WHERE sa.needs_manual_grading = TRUE
       ORDER BY sa.created_at ASC`
    );
    res.json({ queue: rows.rows });
  } catch (err) {
    next(err);
  }
});

// Submit an exam attempt -> auto-grades objective answers and reveals solutions ONLY after submit
router.post('/attempts/:attemptId/submit', authenticate, validateBody(submitAttemptSchema), async (req, res, next) => {
  try {
    const db = getDb();
    const attemptId = String(req.params.attemptId);
    const attRes = await db.query<{
      id: string;
      exam_id: string;
      student_id: string;
      status: string;
      max_score: number;
    }>('SELECT * FROM exam_attempts WHERE id = $1', [attemptId]);

    const attempt = attRes.rows[0];
    if (!attempt) {
      res.status(404).json({ error: 'Exam attempt not found' });
      return;
    }
    if (attempt.student_id !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }
    if (attempt.status !== 'in_progress') {
      res.status(400).json({ error: 'This attempt has already been submitted' });
      return;
    }

    const qRes = await db.query<QuestionRow & { eq_points: number }>(
      `SELECT q.*, eq.points AS eq_points
       FROM exam_questions eq
       JOIN questions q ON q.id = eq.question_id
       WHERE eq.exam_id = $1`,
      [attempt.exam_id]
    );

    const qIds = qRes.rows.map((q) => q.id);
    const cMap = new Map<string, ChoiceRow[]>();
    if (qIds.length > 0) {
      const cRes = await db.query<ChoiceRow>('SELECT * FROM question_choices WHERE question_id = ANY($1::uuid[])', [qIds]);
      for (const c of cRes.rows) {
        if (!cMap.has(c.question_id)) cMap.set(c.question_id, []);
        cMap.get(c.question_id)!.push(c);
      }
    }

    const ansMap = new Map<string, { answerText: string; selectedChoiceId?: string | null }>();
    for (const a of req.body.answers) {
      ansMap.set(a.questionId, { answerText: a.answerText, selectedChoiceId: a.selectedChoiceId });
    }

    let autoScore = 0;
    let hasPendingManual = false;
    const maxScore = qRes.rows.reduce((s, q) => s + (q.eq_points || q.points), 0);

    const breakdown = await db.transaction(async (tx) => {
      const items = [];
      for (const q of qRes.rows) {
        const sub = ansMap.get(q.id) || { answerText: '', selectedChoiceId: null };
        const choices = cMap.get(q.id) || [];
        const qMax = q.eq_points || q.points;
        const ev = evaluateAnswer(q, choices, sub.answerText, sub.selectedChoiceId, qMax);
        autoScore += ev.pointsAwarded;
        if (ev.needsManualGrading) hasPendingManual = true;

        await tx.query(
          `INSERT INTO student_answers (attempt_id, question_id, answer_text, selected_choice_id, is_correct, points_awarded, max_points, needs_manual_grading)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           ON CONFLICT (attempt_id, question_id)
           DO UPDATE SET answer_text = EXCLUDED.answer_text, selected_choice_id = EXCLUDED.selected_choice_id,
                         is_correct = EXCLUDED.is_correct, points_awarded = EXCLUDED.points_awarded,
                         needs_manual_grading = EXCLUDED.needs_manual_grading, updated_at = NOW()`,
          [
            attemptId,
            q.id,
            sub.answerText,
            sub.selectedChoiceId ?? null,
            ev.isCorrect,
            ev.pointsAwarded,
            qMax,
            ev.needsManualGrading,
          ]
        );

        items.push({
          questionId: q.id,
          promptEn: q.prompt_en,
          promptKm: q.prompt_km,
          questionType: q.question_type,
          studentAnswer: sub.answerText,
          isCorrect: ev.isCorrect,
          pointsAwarded: ev.pointsAwarded,
          maxPoints: qMax,
          needsManualGrading: ev.needsManualGrading,
          correctAnswer: q.correct_answer || choices.find((c) => c.is_correct)?.label || '',
          solutionEn: q.solution_en,
          solutionKm: q.solution_km,
        });
      }

      const finalStatus = hasPendingManual ? 'submitted' : 'graded';
      const pct = maxScore > 0 ? Math.round((autoScore / maxScore) * 10000) / 100 : 0;

      await tx.query(
        `UPDATE exam_attempts
         SET submitted_at = NOW(), status = $1, auto_score = $2, total_score = $2, max_score = $3,
             percentage = $4, time_spent_seconds = $5, updated_at = NOW()
         WHERE id = $6`,
        [finalStatus, autoScore, maxScore, pct, req.body.timeSpentSeconds, attemptId]
      );

      return { items, finalStatus, pct };
    });

    res.json({
      attemptId,
      status: breakdown.finalStatus,
      autoScore,
      totalScore: autoScore,
      maxScore,
      percentage: breakdown.pct,
      hasPendingManual,
      breakdown: breakdown.items,
    });
  } catch (err) {
    next(err);
  }
});

// Get full attempt review (NEVER allowed before submission for students)
router.get('/attempts/:attemptId', authenticate, async (req, res, next) => {
  try {
    const db = getDb();
    const attRes = await db.query<{
      id: string;
      student_id: string;
      status: string;
      exam_id: string;
      total_score: number;
      max_score: number;
      percentage: number;
      submitted_at: string | null;
    }>('SELECT * FROM exam_attempts WHERE id = $1', [String(req.params.attemptId)]);

    const attempt = attRes.rows[0];
    if (!attempt) {
      res.status(404).json({ error: 'Attempt not found' });
      return;
    }
    if (attempt.student_id !== req.user!.id && req.user!.role === 'student') {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }
    if (attempt.status === 'in_progress' && req.user!.role === 'student') {
      res.status(403).json({ error: 'Answers and solutions cannot be viewed before submitting the attempt' });
      return;
    }

    const answers = await db.query(
      `SELECT sa.*, q.prompt_en, q.prompt_km, q.question_type, q.topic, q.correct_answer, q.solution_en, q.solution_km
       FROM student_answers sa
       JOIN questions q ON q.id = sa.question_id
       WHERE sa.attempt_id = $1`,
      [attempt.id]
    );

    res.json({ attempt, answers: answers.rows });
  } catch (err) {
    next(err);
  }
});

// Teacher manually grades a written/proof answer
router.post('/answers/:answerId/grade', authenticate, requireRoles('admin', 'teacher'), validateBody(manualGradeSchema), async (req, res, next) => {
  try {
    const db = getDb();
    const answerId = String(req.params.answerId);
    const { pointsAwarded, isCorrect, teacherFeedback } = req.body;

    const result = await db.transaction(async (tx) => {
      const ansRes = await tx.query<{ id: string; attempt_id: string; max_points: number }>(
        'SELECT id, attempt_id, max_points FROM student_answers WHERE id = $1',
        [answerId]
      );
      const ans = ansRes.rows[0];
      if (!ans) return null;

      const boundedPoints = Math.min(ans.max_points, Math.max(0, pointsAwarded));
      const computedCorrect = isCorrect !== undefined ? isCorrect : boundedPoints >= ans.max_points * 0.5;

      await tx.query(
        `UPDATE student_answers
         SET points_awarded = $1, is_correct = $2, teacher_feedback = $3,
             needs_manual_grading = FALSE, graded_by = $4, graded_at = NOW(), updated_at = NOW()
         WHERE id = $5`,
        [boundedPoints, computedCorrect, teacherFeedback, req.user!.id, answerId]
      );

      const allAns = await tx.query<{ points_awarded: number; max_points: number; needs_manual_grading: boolean }>(
        'SELECT points_awarded, max_points, needs_manual_grading FROM student_answers WHERE attempt_id = $1',
        [ans.attempt_id]
      );

      const totalScore = allAns.rows.reduce((s, r) => s + Number(r.points_awarded), 0);
      const maxScore = allAns.rows.reduce((s, r) => s + Number(r.max_points), 0);
      const stillPending = allAns.rows.some((r) => r.needs_manual_grading);
      const pct = maxScore > 0 ? Math.round((totalScore / maxScore) * 10000) / 100 : 0;

      const attUpd = await tx.query<{ student_id: string; auto_score: number }>(
        `UPDATE exam_attempts
         SET manual_score = GREATEST(0, $1 - auto_score),
             total_score = $1,
             max_score = $2,
             percentage = $3,
             status = $4,
             updated_at = NOW()
         WHERE id = $5
         RETURNING student_id, auto_score`,
        [totalScore, maxScore, pct, stillPending ? 'submitted' : 'graded', ans.attempt_id]
      );

      if (attUpd.rows[0]) {
        await tx.query(
          `INSERT INTO notifications (user_id, title_en, title_km, body_en, body_km, type, link)
           VALUES ($1, 'Written Answer Graded', 'ចម្លើយសរសេរត្រូវបានដាក់ពិន្ទុ', $2, $3, 'grade', '/exams')`,
          [
            attUpd.rows[0].student_id,
            `Your teacher graded your written answer (${boundedPoints}/${ans.max_points} pts). New score: ${pct}%.`,
            `គ្រូបានដាក់ពិន្ទុចម្លើយសរសេររបស់អ្នក (${boundedPoints}/${ans.max_points} ពិន្ទុ)។ ពិន្ទុថ្មី៖ ${pct}%។`,
          ]
        );
      }

      return { attemptId: ans.attempt_id, totalScore, maxScore, percentage: pct, status: stillPending ? 'submitted' : 'graded' };
    });

    if (!result) {
      res.status(404).json({ error: 'Student answer not found' });
      return;
    }

    await logAudit({
      userId: req.user!.id,
      action: 'MANUAL_GRADE_ANSWER',
      entityType: 'student_answer',
      entityId: answerId,
      details: { pointsAwarded, teacherFeedback },
      ipAddress: req.ip,
    });

    res.json({ graded: result });
  } catch (err) {
    next(err);
  }
});

export default router;
