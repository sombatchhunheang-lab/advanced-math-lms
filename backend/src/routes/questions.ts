import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/client.js';
import { authenticate, optionalAuth, requireRoles } from '../middleware/auth.js';
import { logAudit } from '../middleware/security.js';
import { validateBody } from '../middleware/validate.js';
import { ChoiceRow, evaluateAnswer, QuestionRow, sanitizeQuestionForAttempt } from '../services/gradingService.js';

const router = Router();

const createQuestionSchema = z.object({
  gradeLevel: z.number().int().min(4).max(7),
  chapterId: z.string().uuid().nullable().optional(),
  lessonId: z.string().uuid().nullable().optional(),
  topic: z.string().min(2).max(120),
  questionType: z.enum([
    'multiple_choice',
    'true_false',
    'fill_blank',
    'numerical',
    'short_answer',
    'proof_explanation',
    'word_problem',
  ]),
  difficulty: z.enum(['beginner', 'easy', 'medium', 'hard', 'advanced']),
  promptEn: z.string().min(3),
  promptKm: z.string().min(1),
  correctAnswer: z.string().default(''),
  numericTolerance: z.number().min(0).optional().default(0.01),
  acceptedAnswers: z.array(z.string()).optional().default([]),
  hintEn: z.string().optional().default(''),
  hintKm: z.string().optional().default(''),
  solutionEn: z.string().optional().default(''),
  solutionKm: z.string().optional().default(''),
  points: z.number().int().min(1).max(100).optional().default(10),
  isAutoGradable: z.boolean().optional().default(true),
  choices: z
    .array(
      z.object({
        label: z.string(),
        textEn: z.string(),
        textKm: z.string(),
        isCorrect: z.boolean(),
      })
    )
    .optional()
    .default([]),
});

const checkAnswerSchema = z.object({
  answerText: z.string().default(''),
  selectedChoiceId: z.string().uuid().nullable().optional(),
});

// List questions (NEVER expose correct answers or solutions to students before submission)
router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const db = getDb();
    const grade = req.query.grade ? Number(req.query.grade) : null;
    const topic = ((req.query.topic as string) || '').trim().toLowerCase();
    const type = ((req.query.type as string) || '').trim();
    const difficulty = ((req.query.difficulty as string) || '').trim();
    const search = ((req.query.search as string) || '').trim().toLowerCase();
    const random = req.query.random === 'true';
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 40)));

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (grade) {
      params.push(grade);
      conditions.push(`g.level = $${params.length}`);
    }
    if (topic) {
      params.push(`%${topic}%`);
      conditions.push(`LOWER(q.topic) LIKE $${params.length}`);
    }
    if (type) {
      params.push(type);
      conditions.push(`q.question_type = $${params.length}`);
    }
    if (difficulty) {
      params.push(difficulty);
      conditions.push(`q.difficulty = $${params.length}`);
    }
    if (search) {
      params.push(`%${search}%`);
      conditions.push(`(LOWER(q.prompt_en) LIKE $${params.length} OR LOWER(q.prompt_km) LIKE $${params.length} OR LOWER(q.topic) LIKE $${params.length})`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const orderClause = random ? 'ORDER BY RANDOM()' : 'ORDER BY g.level ASC, q.created_at DESC';
    params.push(limit);

    const qRes = await db.query<QuestionRow & { grade_level: number }>(
      `SELECT q.*, g.level AS grade_level
       FROM questions q
       JOIN grades g ON g.id = q.grade_id
       ${whereClause}
       ${orderClause}
       LIMIT $${params.length}`,
      params
    );

    const ids = qRes.rows.map((q) => q.id);
    const choicesMap = new Map<string, ChoiceRow[]>();
    if (ids.length > 0) {
      const cRes = await db.query<ChoiceRow>(
        'SELECT * FROM question_choices WHERE question_id = ANY($1::uuid[]) ORDER BY order_index ASC',
        [ids]
      );
      for (const c of cRes.rows) {
        if (!choicesMap.has(c.question_id)) choicesMap.set(c.question_id, []);
        choicesMap.get(c.question_id)!.push(c);
      }
    }

    const canViewAnswers = req.user && (req.user.role === 'admin' || req.user.role === 'teacher') && req.query.includeAnswers === 'true';

    const questions = qRes.rows.map((q) => {
      const ch = choicesMap.get(q.id) || [];
      if (canViewAnswers) {
        return {
          ...sanitizeQuestionForAttempt(q, ch),
          correctAnswer: q.correct_answer,
          solutionEn: q.solution_en,
          solutionKm: q.solution_km,
          choices: ch.map((c) => ({
            id: c.id,
            label: c.label,
            textEn: c.text_en,
            textKm: c.text_km,
            isCorrect: c.is_correct,
          })),
        };
      }
      return sanitizeQuestionForAttempt(q, ch);
    });

    res.json({ questions });
  } catch (err) {
    next(err);
  }
});

// Check a single practice question — returns answer & solution ONLY after student submits
router.post('/:id/check', optionalAuth, validateBody(checkAnswerSchema), async (req, res, next) => {
  try {
    const db = getDb();
    const qRes = await db.query<QuestionRow>('SELECT * FROM questions WHERE id = $1', [String(req.params.id)]);
    const q = qRes.rows[0];
    if (!q) {
      res.status(404).json({ error: 'Question not found' });
      return;
    }

    const cRes = await db.query<ChoiceRow>('SELECT * FROM question_choices WHERE question_id = $1 ORDER BY order_index ASC', [q.id]);
    const evaluation = evaluateAnswer(q, cRes.rows, req.body.answerText, req.body.selectedChoiceId);

    res.json({
      questionId: q.id,
      isCorrect: evaluation.isCorrect,
      pointsAwarded: evaluation.pointsAwarded,
      needsManualGrading: evaluation.needsManualGrading,
      correctAnswer: q.correct_answer || cRes.rows.find((c) => c.is_correct)?.label || '',
      solutionEn: q.solution_en,
      solutionKm: q.solution_km,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, requireRoles('admin', 'teacher'), validateBody(createQuestionSchema), async (req, res, next) => {
  try {
    const db = getDb();
    const b = req.body;
    const gRes = await db.query<{ id: string }>('SELECT id FROM grades WHERE level = $1', [b.gradeLevel]);
    if (!gRes.rows[0]) {
      res.status(400).json({ error: 'Invalid grade level' });
      return;
    }

    const questionId = await db.transaction(async (tx) => {
      const qIns = await tx.query<{ id: string }>(
        `INSERT INTO questions (
          grade_id, chapter_id, lesson_id, topic, question_type, difficulty,
          prompt_en, prompt_km, correct_answer, numeric_tolerance, accepted_answers,
          hint_en, hint_km, solution_en, solution_km, points, is_auto_gradable, created_by
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12,$13,$14,$15,$16,$17,$18)
        RETURNING id`,
        [
          gRes.rows[0].id,
          b.chapterId ?? null,
          b.lessonId ?? null,
          b.topic,
          b.questionType,
          b.difficulty,
          b.promptEn,
          b.promptKm,
          b.correctAnswer,
          b.numericTolerance,
          JSON.stringify(b.acceptedAnswers),
          b.hintEn,
          b.hintKm,
          b.solutionEn,
          b.solutionKm,
          b.points,
          b.questionType === 'short_answer' || b.questionType === 'proof_explanation' ? false : b.isAutoGradable,
          req.user!.id,
        ]
      );
      const qid = qIns.rows[0].id;
      for (let i = 0; i < b.choices.length; i++) {
        const c = b.choices[i];
        await tx.query(
          `INSERT INTO question_choices (question_id, label, text_en, text_km, is_correct, order_index)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [qid, c.label, c.textEn, c.textKm, c.isCorrect, i]
        );
      }
      return qid;
    });

    await logAudit({
      userId: req.user!.id,
      action: 'CREATE_QUESTION',
      entityType: 'question',
      entityId: questionId,
      ipAddress: req.ip,
    });

    res.status(201).json({ questionId });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authenticate, requireRoles('admin', 'teacher'), async (req, res, next) => {
  try {
    const db = getDb();
    const del = await db.query('DELETE FROM questions WHERE id = $1 RETURNING id', [String(req.params.id)]);
    if (!del.rows[0]) {
      res.status(404).json({ error: 'Question not found' });
      return;
    }
    res.json({ message: 'Question deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
