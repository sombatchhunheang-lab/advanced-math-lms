import fs from 'fs';
import path from 'path';
import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { env } from '../config/env.js';
import { getDb } from '../db/client.js';
import { authenticate, requireRoles } from '../middleware/auth.js';
import { logAudit } from '../middleware/security.js';
import { validateBody } from '../middleware/validate.js';
import { generatePdfDocument } from '../services/pdfService.js';
import { generatePptxDeck, LessonSlideData } from '../services/pptxService.js';

const router = Router();

const uploadDir = path.join(env.generatedDir, 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${safeName}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowedExt = new Set(['.pdf', '.pptx', '.png', '.jpg', '.jpeg']);
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowedExt.has(ext)) {
      cb(new Error('Only PDF, PPTX, PNG, and JPG files are allowed'));
      return;
    }
    cb(null, true);
  },
});

const pptxSchema = z.object({
  lessonId: z.string().uuid().optional(),
  gradeLevel: z.number().int().min(4).max(7).default(5),
  titleEn: z.string().min(2).max(255).optional(),
  titleKm: z.string().max(255).optional(),
  deckType: z.enum(['full_lesson', 'formula_deck', 'exercise_slides', 'exam_slides', 'revision', 'chapter_summary']).default('full_lesson'),
  templateName: z.enum(['angkor_blue', 'emerald_chalkboard', 'sunrise_modern']).default('angkor_blue'),
  language: z.enum(['en', 'km', 'bilingual']).default('bilingual'),
  schoolName: z.string().max(200).optional(),
  teacherName: z.string().max(200).optional(),
});

const pdfSchema = z.object({
  resourceType: z.enum(['worksheet_pdf', 'handout_pdf', 'exam_pdf', 'formula_pdf']).default('worksheet_pdf'),
  lessonId: z.string().uuid().optional(),
  examId: z.string().uuid().optional(),
  gradeLevel: z.number().int().min(4).max(7).default(5),
  titleEn: z.string().min(2).max(255).optional(),
  titleKm: z.string().max(255).optional(),
  language: z.enum(['en', 'km', 'bilingual']).default('bilingual'),
  includeAnswerKey: z.boolean().default(true),
  schoolName: z.string().max(200).optional(),
});

async function loadLessonSlideData(lessonId?: string, gradeLevel = 5, customTitleEn?: string, customTitleKm?: string): Promise<{
  lessonData: LessonSlideData;
  gradeId: string | null;
}> {
  const db = getDb();
  let row;
  if (lessonId) {
    const r = await db.query<{ id: string; grade_id: string; grade_level: number; subject_category: string }>(
      `SELECT l.id, l.grade_id, g.level AS grade_level, l.subject_category
       FROM lessons l JOIN grades g ON g.id = l.grade_id WHERE l.id = $1`,
      [lessonId]
    );
    row = r.rows[0];
  } else {
    const r = await db.query<{ id: string; grade_id: string; grade_level: number; subject_category: string }>(
      `SELECT l.id, l.grade_id, g.level AS grade_level, l.subject_category
       FROM lessons l JOIN grades g ON g.id = l.grade_id WHERE g.level = $1 ORDER BY l.order_index LIMIT 1`,
      [gradeLevel]
    );
    row = r.rows[0];
  }

  if (!row) {
    return {
      gradeId: null,
      lessonData: {
        gradeLevel,
        subjectCategory: 'Mathematics',
        titleEn: customTitleEn || `Grade ${gradeLevel} Mathematics Lesson`,
        titleKm: customTitleKm || `មេរៀនគណិតវិទ្យាថ្នាក់ទី${gradeLevel}`,
        objectivesEn: ['Understand core mathematical rules and solve real-world problems.'],
        objectivesKm: ['យល់ដឹងពីក្បួនគណិតវិទ្យាស្នូល និងដោះស្រាយបញ្ហាជាក់ស្តែង។'],
        prereqsEn: ['Basic whole number arithmetic'],
        prereqsKm: ['ប្រមាណវិធីបូក ដក គុណ ចែកលើចំនួនគត់'],
        theoryEn: 'Mathematics connects patterns, numbers, and shapes through logical steps.',
        theoryKm: 'គណិតវិទ្យាភ្ជាប់លំនាំ ចំនួន និងរូបធរណីមាត្រតាមលំដាប់ឡូហ្ស៊ីក។',
        definitionsEn: [{ term: 'Expression', definition: 'A mathematical phrase combining numbers and operations.' }],
        definitionsKm: [{ term: 'កន្សោម', definition: 'ឃ្លាគណិតវិទ្យាដែលផ្សំពីចំនួន និងប្រមាណវិធី។' }],
        formulasEn: [{ formula: 'Area = Length × Width', name: 'Rectangle Area', variables: [{ symbol: 'L', meaning: 'Length' }, { symbol: 'W', meaning: 'Width' }] }],
        formulasKm: [{ formula: 'ក្រឡាផ្ទៃ = បណ្តោយ × ទទឹង', name: 'ក្រឡាផ្ទៃចតុកោណកែង', variables: [{ symbol: 'L', meaning: 'បណ្តោយ' }, { symbol: 'W', meaning: 'ទទឹង' }] }],
        examplesEn: [{ title: 'Sample Problem', problem: 'Find the area of a 6 cm by 4 cm rectangle.', steps: ['A = 6 × 4', 'A = 24 cm²'], answer: '24 cm²' }],
        examplesKm: [{ title: 'ឧទាហរណ៍', problem: 'រកក្រឡាផ្ទៃចតុកោណកែង 6 cm × 4 cm។', steps: ['A = 6 × 4', 'A = 24 cm²'], answer: '24 cm²' }],
        applicationsEn: ['Measuring classroom floors and garden plots.'],
        applicationsKm: ['វាស់ផ្ទៃបន្ទប់រៀន និងដីស្រែចម្ការ។'],
        easyExercisesEn: ['1. Compute 8 × 5', '2. Find perimeter of a 5 cm square'],
        mediumExercisesEn: ['3. A garden is 12 m by 7 m. Find its area.'],
        advancedExercisesEn: ['4. If perimeter is 30 cm and width is 5 cm, find length.'],
        answerKeysEn: ['40', '20 cm', '84 m²', '10 cm'],
        detailedSolutionsEn: ['8 × 5 = 40', '4 × 5 = 20 cm', '12 × 7 = 84 m²', '30/2 - 5 = 10 cm'],
        summaryEn: 'Review definitions, apply formulas accurately, and check units.',
        summaryKm: 'រំលឹកនិយមន័យ អនុវត្តរូបមន្តឱ្យត្រឹមត្រូវ និងផ្ទៀងផ្ទាត់ឯកតា។',
        quizEn: [{ question: 'What is 6 × 7?', options: ['36', '42', '48', '49'], correctAnswer: '42', explanation: '6 groups of 7 equal 42.' }],
      },
    };
  }

  const trans = await db.query<Record<string, unknown>>('SELECT * FROM lesson_translations WHERE lesson_id = $1', [row.id]);
  const en = trans.rows.find((r) => r.language === 'en') || {};
  const km = trans.rows.find((r) => r.language === 'km') || {};

  return {
    gradeId: row.grade_id,
    lessonData: {
      gradeLevel: row.grade_level,
      subjectCategory: row.subject_category,
      titleEn: customTitleEn || String(en.title || 'Mathematics Lesson'),
      titleKm: customTitleKm || String(km.title || 'មេរៀនគណិតវិទ្យា'),
      objectivesEn: (en.learning_objectives as string[]) || [],
      objectivesKm: (km.learning_objectives as string[]) || [],
      prereqsEn: (en.prerequisite_knowledge as string[]) || [],
      prereqsKm: (km.prerequisite_knowledge as string[]) || [],
      theoryEn: String(en.theory_explanation || ''),
      theoryKm: String(km.theory_explanation || ''),
      definitionsEn: (en.important_definitions as Array<{ term: string; definition: string }>) || [],
      definitionsKm: (km.important_definitions as Array<{ term: string; definition: string }>) || [],
      formulasEn: (en.formula_explanations as LessonSlideData['formulasEn']) || [],
      formulasKm: (km.formula_explanations as LessonSlideData['formulasKm']) || [],
      examplesEn: (en.worked_examples as LessonSlideData['examplesEn']) || [],
      examplesKm: (km.worked_examples as LessonSlideData['examplesKm']) || [],
      applicationsEn: (en.real_life_applications as string[]) || [],
      applicationsKm: (km.real_life_applications as string[]) || [],
      easyExercisesEn: (en.easy_exercises as string[]) || [],
      mediumExercisesEn: (en.medium_exercises as string[]) || [],
      advancedExercisesEn: (en.advanced_exercises as string[]) || [],
      answerKeysEn: (en.answer_keys as string[]) || [],
      detailedSolutionsEn: (en.detailed_solutions as string[]) || [],
      summaryEn: String(en.lesson_summary || ''),
      summaryKm: String(km.lesson_summary || ''),
      quizEn: (en.end_quiz as LessonSlideData['quizEn']) || [],
    },
  };
}

router.get('/slides', authenticate, async (_req, res, next) => {
  try {
    const db = getDb();
    const rows = await db.query(
      `SELECT ts.*, u.full_name AS teacher_name, g.level AS grade_level
       FROM teaching_slides ts
       JOIN users u ON u.id = ts.teacher_id
       LEFT JOIN grades g ON g.id = ts.grade_id
       ORDER BY ts.created_at DESC`
    );
    res.json({ slides: rows.rows });
  } catch (err) {
    next(err);
  }
});

router.post('/pptx/generate', authenticate, requireRoles('admin', 'teacher'), validateBody(pptxSchema), async (req, res, next) => {
  try {
    const db = getDb();
    const b = req.body;
    const settingsRes = await db.query<{ school_name_en: string }>('SELECT school_name_en FROM school_settings LIMIT 1');
    const schoolName = b.schoolName || settingsRes.rows[0]?.school_name_en || 'Cambodia STEM Mathematics Academy';
    const teacherName = b.teacherName || req.user!.fullName;

    const { lessonData, gradeId } = await loadLessonSlideData(b.lessonId, b.gradeLevel, b.titleEn, b.titleKm);

    const generated = await generatePptxDeck({
      deckType: b.deckType,
      templateName: b.templateName,
      language: b.language,
      schoolName,
      teacherName,
      lesson: lessonData,
    });

    const saved = await db.query(
      `INSERT INTO teaching_slides (teacher_id, lesson_id, grade_id, title_en, title_km, deck_type, template_name, language, school_branding, slides_payload, file_path)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::jsonb,$11)
       RETURNING *`,
      [
        req.user!.id,
        b.lessonId ?? null,
        gradeId,
        lessonData.titleEn,
        lessonData.titleKm,
        b.deckType,
        b.templateName,
        b.language,
        JSON.stringify({ schoolName, teacherName }),
        JSON.stringify(generated.slidesOutline),
        generated.filePath,
      ]
    );

    await logAudit({
      userId: req.user!.id,
      action: 'GENERATE_PPTX',
      entityType: 'teaching_slide',
      entityId: String(saved.rows[0].id),
      details: { deckType: b.deckType, slidesCount: generated.slidesOutline.length },
      ipAddress: req.ip,
    });

    res.status(201).json({
      slideDeck: saved.rows[0],
      slidesCount: generated.slidesOutline.length,
      downloadUrl: `/api/v1/studio/slides/${saved.rows[0].id}/download`,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/slides/:id/download', authenticate, async (req, res, next) => {
  try {
    const db = getDb();
    const row = await db.query<{ file_path: string; title_en: string }>('SELECT file_path, title_en FROM teaching_slides WHERE id = $1', [
      String(req.params.id),
    ]);
    const deck = row.rows[0];
    if (!deck || !fs.existsSync(deck.file_path)) {
      res.status(404).json({ error: 'Presentation file not found' });
      return;
    }
    const safeTitle = deck.title_en.replace(/[^a-zA-Z0-9_-]+/g, '_') || 'presentation';
    res.download(deck.file_path, `${safeTitle}.pptx`);
  } catch (err) {
    next(err);
  }
});

router.delete('/slides/:id', authenticate, requireRoles('admin', 'teacher'), async (req, res, next) => {
  try {
    const db = getDb();
    const del = await db.query<{ file_path: string }>('DELETE FROM teaching_slides WHERE id = $1 RETURNING file_path', [
      String(req.params.id),
    ]);
    if (del.rows[0]?.file_path && fs.existsSync(del.rows[0].file_path)) {
      fs.unlinkSync(del.rows[0].file_path);
    }
    res.json({ message: 'Slide deck deleted' });
  } catch (err) {
    next(err);
  }
});

router.get('/resources', authenticate, async (req, res, next) => {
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
      `SELECT lr.*, u.full_name AS creator_name, g.level AS grade_level
       FROM learning_resources lr
       JOIN users u ON u.id = lr.created_by
       LEFT JOIN grades g ON g.id = lr.grade_id
       ${where}
       ORDER BY lr.created_at DESC`,
      params
    );
    res.json({ resources: rows.rows });
  } catch (err) {
    next(err);
  }
});

router.post('/pdf/generate', authenticate, requireRoles('admin', 'teacher'), validateBody(pdfSchema), async (req, res, next) => {
  try {
    const db = getDb();
    const b = req.body;
    const settingsRes = await db.query<{ school_name_en: string }>('SELECT school_name_en FROM school_settings LIMIT 1');
    const schoolName = b.schoolName || settingsRes.rows[0]?.school_name_en || 'Cambodia STEM Mathematics Academy';

    const { lessonData, gradeId } = await loadLessonSlideData(b.lessonId, b.gradeLevel, b.titleEn, b.titleKm);

    const sections: Array<{ heading: string; items: string[] }> = [];
    let answerKeyItems: string[] = [];

    if (b.resourceType === 'formula_pdf') {
      const fRes = await db.query<{ name_en: string; name_km: string; expression_plain: string; explanation_en: string }>(
        'SELECT name_en, name_km, expression_plain, explanation_en FROM formulas ORDER BY category ASC'
      );
      sections.push({
        heading: 'Formula Reference Sheet / តារាងរូបមន្តគណិតវិទ្យា',
        items: fRes.rows.map((f, i) => `${i + 1}. ${f.name_en} (${f.name_km}): ${f.expression_plain} — ${f.explanation_en}`),
      });
    } else if (b.resourceType === 'exam_pdf' && b.examId) {
      const exRes = await db.query<{ title_en: string; title_km: string; time_limit_minutes: number }>(
        'SELECT title_en, title_km, time_limit_minutes FROM exams WHERE id = $1',
        [b.examId]
      );
      const qRes = await db.query<{ prompt_en: string; prompt_km: string; correct_answer: string; solution_en: string; points: number }>(
        `SELECT q.prompt_en, q.prompt_km, q.correct_answer, q.solution_en, eq.points
         FROM exam_questions eq JOIN questions q ON q.id = eq.question_id WHERE eq.exam_id = $1 ORDER BY eq.order_index`,
        [b.examId]
      );
      sections.push({
        heading: `${exRes.rows[0]?.title_en || 'Examination'} (${exRes.rows[0]?.time_limit_minutes || 30} min)`,
        items: qRes.rows.map((q, i) => `${i + 1}. (${q.points} pts) ${q.prompt_en}\n    ${q.prompt_km}`),
      });
      answerKeyItems = qRes.rows.map((q, i) => `${i + 1}. Answer: ${q.correct_answer} — ${q.solution_en}`);
    } else if (b.resourceType === 'handout_pdf') {
      sections.push(
        { heading: '1. Learning Objectives / គោលបំណងសិក្សា', items: [...lessonData.objectivesEn, ...lessonData.objectivesKm] },
        { heading: '2. Theory & Formulas / ទ្រឹស្តី និងរូបមន្ត', items: [lessonData.theoryEn, lessonData.theoryKm, ...lessonData.formulasEn.map((f) => `${f.name || 'Formula'}: ${f.formula}`)] },
        { heading: '3. Worked Examples / ឧទាហរណ៍គំរូ', items: lessonData.examplesEn.map((e) => `${e.title}: ${e.problem}\nSteps: ${e.steps.join(' -> ')}\nAnswer: ${e.answer}`) },
        { heading: '4. Lesson Summary / សង្ខេបមេរៀន', items: [lessonData.summaryEn, lessonData.summaryKm] }
      );
    } else {
      // worksheet_pdf
      sections.push(
        { heading: 'Key Formula Reminder / រូបមន្តសំខាន់', items: lessonData.formulasEn.map((f) => `${f.name || 'Formula'}: ${f.formula}`) },
        { heading: 'Part A: Easy Exercises / លំហាត់កម្រិតងាយ', items: lessonData.easyExercisesEn.map((e, i) => `${i + 1}. ${e}`) },
        { heading: 'Part B: Medium Exercises / លំហាត់កម្រិតមធ្យម', items: lessonData.mediumExercisesEn.map((e, i) => `${i + 1}. ${e}`) },
        { heading: 'Part C: Advanced Challenge / លំហាត់កម្រិតខ្ពស់', items: lessonData.advancedExercisesEn.map((e, i) => `${i + 1}. ${e}`) }
      );
      answerKeyItems = lessonData.detailedSolutionsEn.map((s, i) => `Q${i + 1}: ${lessonData.answerKeysEn[i] || ''} — ${s}`);
    }

    const pdf = await generatePdfDocument({
      resourceType: b.resourceType,
      titleEn: b.titleEn || `${lessonData.titleEn} (${b.resourceType.replace('_pdf', '').toUpperCase()})`,
      titleKm: b.titleKm || lessonData.titleKm,
      schoolName,
      teacherName: req.user!.fullName,
      gradeLevel: b.gradeLevel,
      language: b.language,
      includeAnswerKey: b.includeAnswerKey,
      sections,
      answerKeyItems,
    });

    const saved = await db.query(
      `INSERT INTO learning_resources (created_by, grade_id, lesson_id, title_en, title_km, resource_type, language, file_path, mime_type, file_size_bytes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'application/pdf',$9)
       RETURNING *`,
      [
        req.user!.id,
        gradeId,
        b.lessonId ?? null,
        b.titleEn || lessonData.titleEn,
        b.titleKm || lessonData.titleKm,
        b.resourceType,
        b.language,
        pdf.filePath,
        pdf.fileSizeBytes,
      ]
    );

    await logAudit({
      userId: req.user!.id,
      action: 'GENERATE_PDF',
      entityType: 'learning_resource',
      entityId: String(saved.rows[0].id),
      details: { resourceType: b.resourceType, sizeBytes: pdf.fileSizeBytes },
      ipAddress: req.ip,
    });

    res.status(201).json({
      resource: saved.rows[0],
      downloadUrl: `/api/v1/studio/resources/${saved.rows[0].id}/download`,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/resources/upload', authenticate, requireRoles('admin', 'teacher'), upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'No file uploaded' });
      return;
    }
    const db = getDb();
    const gradeLevel = req.body.gradeLevel ? Number(req.body.gradeLevel) : null;
    let gradeId: string | null = null;
    if (gradeLevel) {
      const g = await db.query<{ id: string }>('SELECT id FROM grades WHERE level = $1', [gradeLevel]);
      gradeId = g.rows[0]?.id ?? null;
    }

    const saved = await db.query(
      `INSERT INTO learning_resources (created_by, grade_id, title_en, title_km, resource_type, language, file_path, mime_type, file_size_bytes)
       VALUES ($1,$2,$3,$4,'uploaded_file',$5,$6,$7,$8)
       RETURNING *`,
      [
        req.user!.id,
        gradeId,
        req.body.titleEn || req.file.originalname,
        req.body.titleKm || req.file.originalname,
        req.body.language || 'bilingual',
        req.file.path,
        req.file.mimetype,
        req.file.size,
      ]
    );

    res.status(201).json({ resource: saved.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.get('/resources/:id/download', authenticate, async (req, res, next) => {
  try {
    const db = getDb();
    const row = await db.query<{ file_path: string; title_en: string; mime_type: string }>(
      'SELECT file_path, title_en, mime_type FROM learning_resources WHERE id = $1',
      [String(req.params.id)]
    );
    const resource = row.rows[0];
    if (!resource || !fs.existsSync(resource.file_path)) {
      res.status(404).json({ error: 'Resource file not found' });
      return;
    }
    const ext = path.extname(resource.file_path) || '.pdf';
    const safeTitle = resource.title_en.replace(/[^a-zA-Z0-9_-]+/g, '_') || 'resource';
    res.download(resource.file_path, `${safeTitle}${ext}`);
  } catch (err) {
    next(err);
  }
});

router.delete('/resources/:id', authenticate, requireRoles('admin', 'teacher'), async (req, res, next) => {
  try {
    const db = getDb();
    const del = await db.query<{ file_path: string }>('DELETE FROM learning_resources WHERE id = $1 RETURNING file_path', [
      String(req.params.id),
    ]);
    if (del.rows[0]?.file_path && fs.existsSync(del.rows[0].file_path)) {
      fs.unlinkSync(del.rows[0].file_path);
    }
    res.json({ message: 'Resource deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
