import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/client.js';
import { authenticate, optionalAuth, requireRoles } from '../middleware/auth.js';
import { logAudit } from '../middleware/security.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

const progressSchema = z.object({
  status: z.enum(['not_started', 'in_progress', 'completed']),
  progressPercent: z.number().int().min(0).max(100),
  timeSpentSeconds: z.number().int().min(0).max(86400).optional().default(0),
});

const quizSubmitSchema = z.object({
  answers: z.record(z.string(), z.union([z.string(), z.number()])),
  timeSpentSeconds: z.number().int().min(0).optional().default(60),
});

const lessonCreateSchema = z.object({
  chapterId: z.string().uuid(),
  gradeLevel: z.number().int().min(4).max(7),
  curriculumCode: z.enum(['cambodian', 'international', 'shared']).default('shared'),
  slug: z.string().min(3).max(150),
  subjectCategory: z.string().min(2).max(120),
  difficultyLevel: z.enum(['beginner', 'easy', 'medium', 'hard', 'advanced']).default('easy'),
  estimatedMinutes: z.number().int().min(5).max(180).default(40),
  diagramType: z.string().default('number_line'),
  en: z.record(z.string(), z.unknown()),
  km: z.record(z.string(), z.unknown()),
});

router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const db = getDb();
    const grade = req.query.grade ? Number(req.query.grade) : null;
    const curriculum = (req.query.curriculum as string) || '';
    const chapterId = (req.query.chapterId as string) || '';
    const search = ((req.query.search as string) || '').trim().toLowerCase();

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
    if (chapterId) {
      params.push(chapterId);
      conditions.push(`l.chapter_id = $${params.length}`);
    }
    if (search) {
      params.push(`%${search}%`);
      conditions.push(`(LOWER(ten.title) LIKE $${params.length} OR LOWER(tkm.title) LIKE $${params.length} OR LOWER(l.subject_category) LIKE $${params.length})`);
    }
    if (!req.user || req.user.role === 'student') {
      conditions.push(`l.is_published = TRUE`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = await db.query(
      `SELECT l.id, l.slug, l.chapter_id, l.order_index, l.subject_category, l.difficulty_level,
              l.estimated_minutes, l.diagram_type, l.is_published, l.review_status,
              g.level AS grade_level, cu.code AS curriculum_code,
              ch.topic_number, ch.title_en AS chapter_title_en, ch.title_km AS chapter_title_km,
              ten.title AS title_en, tkm.title AS title_km,
              ten.lesson_summary AS summary_en, tkm.lesson_summary AS summary_km
       FROM lessons l
       JOIN grades g ON g.id = l.grade_id
       JOIN curricula cu ON cu.id = l.curriculum_id
       JOIN chapters ch ON ch.id = l.chapter_id
       LEFT JOIN lesson_translations ten ON ten.lesson_id = l.id AND ten.language = 'en'
       LEFT JOIN lesson_translations tkm ON tkm.lesson_id = l.id AND tkm.language = 'km'
       ${whereClause}
       ORDER BY g.level ASC, ch.topic_number ASC, l.order_index ASC`,
      params
    );

    let progressMap: Record<string, { status: string; progress_percent: number; quiz_score: number | null }> = {};
    if (req.user) {
      const prog = await db.query<{ lesson_id: string; status: string; progress_percent: number; quiz_score: number | null }>(
        'SELECT lesson_id, status, progress_percent, quiz_score FROM lesson_progress WHERE student_id = $1',
        [req.user.id]
      );
      for (const p of prog.rows) {
        progressMap[p.lesson_id] = p;
      }
    }

    res.json({
      lessons: rows.rows.map((l) => ({
        ...l,
        progress: progressMap[String(l.id)] || null,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:idOrSlug', optionalAuth, async (req, res, next) => {
  try {
    const db = getDb();
    const key = String(req.params.idOrSlug);
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(key);
    const lessonRes = await db.query(
      `SELECT l.*, g.level AS grade_level, g.name_en AS grade_name_en, g.name_km AS grade_name_km,
              cu.code AS curriculum_code, cu.name_en AS curriculum_name_en, cu.name_km AS curriculum_name_km,
              ch.topic_number, ch.title_en AS chapter_title_en, ch.title_km AS chapter_title_km
       FROM lessons l
       JOIN grades g ON g.id = l.grade_id
       JOIN curricula cu ON cu.id = l.curriculum_id
       JOIN chapters ch ON ch.id = l.chapter_id
       WHERE ${isUuid ? 'l.id = $1' : 'l.slug = $1'}`,
      [key]
    );

    const lesson = lessonRes.rows[0];
    if (!lesson) {
      res.status(404).json({ error: 'Lesson not found' });
      return;
    }

    const trans = await db.query<{ language: 'en' | 'km' } & Record<string, unknown>>(
      'SELECT * FROM lesson_translations WHERE lesson_id = $1',
      [lesson.id]
    );

    const en = trans.rows.find((r) => r.language === 'en') || null;
    const km = trans.rows.find((r) => r.language === 'km') || null;

    let progress = null;
    if (req.user) {
      const p = await db.query('SELECT * FROM lesson_progress WHERE student_id = $1 AND lesson_id = $2', [
        req.user.id,
        lesson.id,
      ]);
      progress = p.rows[0] || null;
    }

    res.json({ lesson, translations: { en, km }, progress });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, requireRoles('admin', 'teacher'), validateBody(lessonCreateSchema), async (req, res, next) => {
  try {
    const db = getDb();
    const body = req.body;
    const gradeRes = await db.query<{ id: string }>('SELECT id FROM grades WHERE level = $1', [body.gradeLevel]);
    const currRes = await db.query<{ id: string }>('SELECT id FROM curricula WHERE code = $1', [body.curriculumCode]);
    if (!gradeRes.rows[0] || !currRes.rows[0]) {
      res.status(400).json({ error: 'Invalid grade or curriculum' });
      return;
    }

    const created = await db.transaction(async (tx) => {
      const lRes = await tx.query<{ id: string }>(
        `INSERT INTO lessons (chapter_id, grade_id, curriculum_id, slug, subject_category, difficulty_level, estimated_minutes, diagram_type, created_by, review_status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'approved_by_teacher')
         RETURNING id`,
        [
          body.chapterId,
          gradeRes.rows[0].id,
          currRes.rows[0].id,
          body.slug,
          body.subjectCategory,
          body.difficultyLevel,
          body.estimatedMinutes,
          body.diagramType,
          req.user!.id,
        ]
      );
      const lessonId = lRes.rows[0].id;

      for (const [lang, t] of [
        ['en', body.en],
        ['km', body.km],
      ] as const) {
        await tx.query(
          `INSERT INTO lesson_translations (
             lesson_id, language, title, learning_objectives, prerequisite_knowledge,
             theory_explanation, important_definitions, formula_explanations, worked_examples,
             real_life_applications, easy_exercises, medium_exercises, advanced_exercises,
             answer_keys, detailed_solutions, common_mistakes, lesson_summary, end_quiz
           ) VALUES ($1,$2,$3,$4::jsonb,$5::jsonb,$6,$7::jsonb,$8::jsonb,$9::jsonb,$10::jsonb,$11::jsonb,$12::jsonb,$13::jsonb,$14::jsonb,$15::jsonb,$16::jsonb,$17,$18::jsonb)`,
          [
            lessonId,
            lang,
            String(t.title || body.slug),
            JSON.stringify(t.learningObjectives || []),
            JSON.stringify(t.prerequisiteKnowledge || []),
            String(t.theoryExplanation || ''),
            JSON.stringify(t.importantDefinitions || []),
            JSON.stringify(t.formulaExplanations || []),
            JSON.stringify(t.workedExamples || []),
            JSON.stringify(t.realLifeApplications || []),
            JSON.stringify(t.easyExercises || []),
            JSON.stringify(t.mediumExercises || []),
            JSON.stringify(t.advancedExercises || []),
            JSON.stringify(t.answerKeys || []),
            JSON.stringify(t.detailedSolutions || []),
            JSON.stringify(t.commonMistakes || []),
            String(t.lessonSummary || ''),
            JSON.stringify(t.endQuiz || []),
          ]
        );
      }
      return lessonId;
    });

    await logAudit({
      userId: req.user!.id,
      action: 'CREATE_LESSON',
      entityType: 'lesson',
      entityId: created,
      details: { slug: body.slug },
      ipAddress: req.ip,
    });

    res.status(201).json({ lessonId: created });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/review', authenticate, requireRoles('admin', 'teacher'), async (req, res, next) => {
  try {
    const db = getDb();
    const status = req.body.reviewStatus || 'approved_by_teacher';
    const updated = await db.query(
      `UPDATE lessons SET review_status = $1, reviewed_by = $2, reviewed_at = NOW(), updated_at = NOW() WHERE id = $3 RETURNING *`,
      [status, req.user!.id, req.params.id]
    );
    if (!updated.rows[0]) {
      res.status(404).json({ error: 'Lesson not found' });
      return;
    }
    res.json({ lesson: updated.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/progress', authenticate, validateBody(progressSchema), async (req, res, next) => {
  try {
    const db = getDb();
    const { status, progressPercent, timeSpentSeconds } = req.body;
    const completedAt = status === 'completed' ? new Date().toISOString() : null;

    const upserted = await db.query(
      `INSERT INTO lesson_progress (student_id, lesson_id, status, progress_percent, time_spent_seconds, last_accessed_at, completed_at)
       VALUES ($1, $2, $3, $4, $5, NOW(), $6)
       ON CONFLICT (student_id, lesson_id)
       DO UPDATE SET
         status = CASE WHEN lesson_progress.status = 'completed' THEN 'completed' ELSE EXCLUDED.status END,
         progress_percent = GREATEST(lesson_progress.progress_percent, EXCLUDED.progress_percent),
         time_spent_seconds = lesson_progress.time_spent_seconds + EXCLUDED.time_spent_seconds,
         last_accessed_at = NOW(),
         completed_at = COALESCE(lesson_progress.completed_at, EXCLUDED.completed_at),
         updated_at = NOW()
       RETURNING *`,
      [req.user!.id, req.params.id, status, progressPercent, timeSpentSeconds, completedAt]
    );

    res.json({ progress: upserted.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/quiz-submit', authenticate, validateBody(quizSubmitSchema), async (req, res, next) => {
  try {
    const db = getDb();
    const transRes = await db.query<{ end_quiz: Array<{ id?: string; question: string; options: string[]; correctAnswer: string; explanation?: string }> }>(
      `SELECT end_quiz FROM lesson_translations WHERE lesson_id = $1 AND language = 'en'`,
      [req.params.id]
    );
    const quiz = transRes.rows[0]?.end_quiz || [];
    if (quiz.length === 0) {
      res.status(400).json({ error: 'No end-of-lesson quiz found for this lesson' });
      return;
    }

    const { answers, timeSpentSeconds } = req.body;
    let correctCount = 0;
    const results = quiz.map((q, idx) => {
      const key = q.id || String(idx);
      const userAns = String(answers[key] ?? answers[String(idx)] ?? '').trim();
      const isCorrect = userAns.toLowerCase() === String(q.correctAnswer).trim().toLowerCase();
      if (isCorrect) correctCount++;
      return {
        index: idx,
        userAnswer: userAns,
        correctAnswer: q.correctAnswer,
        isCorrect,
        explanation: q.explanation || '',
      };
    });

    const scorePercent = Math.round((correctCount / quiz.length) * 100);
    await db.query(
      `INSERT INTO lesson_progress (student_id, lesson_id, status, progress_percent, time_spent_seconds, quiz_score, last_accessed_at, completed_at)
       VALUES ($1, $2, 'completed', 100, $3, $4, NOW(), NOW())
       ON CONFLICT (student_id, lesson_id)
       DO UPDATE SET
         status = 'completed',
         progress_percent = 100,
         time_spent_seconds = lesson_progress.time_spent_seconds + EXCLUDED.time_spent_seconds,
         quiz_score = GREATEST(COALESCE(lesson_progress.quiz_score, 0), EXCLUDED.quiz_score),
         last_accessed_at = NOW(),
         completed_at = COALESCE(lesson_progress.completed_at, NOW()),
         updated_at = NOW()`,
      [req.user!.id, req.params.id, timeSpentSeconds, scorePercent]
    );

    res.json({
      scorePercent,
      correctCount,
      totalQuestions: quiz.length,
      results,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
