import { Router } from 'express';
import { getDb } from '../db/client.js';
import { authenticate, requireRoles } from '../middleware/auth.js';
import { generateAnalyticsWorkbook } from '../services/excelExportService.js';
import { generatePdfDocument } from '../services/pdfService.js';

const router = Router();

async function gatherSchoolAnalytics() {
  const db = getDb();
  const [usersByRole, lessonsCount, formulasCount, questionsCount, examsCount, gradeComparison, weakTopics, recentExams, teacherActivity] =
    await Promise.all([
      db.query<{ role: string; count: number }>(
        `SELECT r.name AS role, COUNT(u.id)::int AS count
         FROM roles r LEFT JOIN users u ON u.role_id = r.id GROUP BY r.name`
      ),
      db.query<{ count: number }>('SELECT COUNT(*)::int AS count FROM lessons'),
      db.query<{ count: number }>('SELECT COUNT(*)::int AS count FROM formulas'),
      db.query<{ count: number }>('SELECT COUNT(*)::int AS count FROM questions'),
      db.query<{ count: number }>('SELECT COUNT(*)::int AS count FROM exams'),
      db.query<{ grade_level: number; students: number; completed_lessons: number; avg_score: number }>(
        `SELECT g.level AS grade_level,
                (SELECT COUNT(*)::int FROM users u JOIN roles r ON r.id = u.role_id WHERE r.name = 'student' AND u.grade_level = g.level) AS students,
                (SELECT COUNT(*)::int FROM lesson_progress lp JOIN lessons l ON l.id = lp.lesson_id WHERE l.grade_id = g.id AND lp.status = 'completed') AS completed_lessons,
                COALESCE((SELECT ROUND(AVG(ea.percentage)::numeric, 1)::float FROM exam_attempts ea JOIN exams e ON e.id = ea.exam_id WHERE e.grade_id = g.id AND ea.status != 'in_progress'), 0) AS avg_score
         FROM grades g ORDER BY g.level ASC`
      ),
      db.query<{ topic: string; grade_level: number; accuracy_percent: number; attempts: number }>(
        `SELECT q.topic, g.level AS grade_level,
                ROUND((SUM(CASE WHEN sa.is_correct = TRUE THEN 1 ELSE 0 END)::float / NULLIF(COUNT(*), 0)) * 100)::int AS accuracy_percent,
                COUNT(*)::int AS attempts
         FROM student_answers sa
         JOIN questions q ON q.id = sa.question_id
         JOIN grades g ON g.id = q.grade_id
         WHERE sa.is_correct IS NOT NULL
         GROUP BY q.topic, g.level
         HAVING ROUND((SUM(CASE WHEN sa.is_correct = TRUE THEN 1 ELSE 0 END)::float / NULLIF(COUNT(*), 0)) * 100) < 75
         ORDER BY accuracy_percent ASC
         LIMIT 10`
      ),
      db.query<{ student_name: string; exam_title: string; grade_level: number; percentage: number; status: string }>(
        `SELECT u.full_name AS student_name, e.title_en AS exam_title, g.level AS grade_level, ea.percentage, ea.status
         FROM exam_attempts ea
         JOIN users u ON u.id = ea.student_id
         JOIN exams e ON e.id = ea.exam_id
         JOIN grades g ON g.id = e.grade_id
         WHERE ea.status != 'in_progress'
         ORDER BY ea.submitted_at DESC NULLS LAST
         LIMIT 20`
      ),
      db.query<{ teacher_name: string; classes_count: number; slides_count: number; resources_count: number }>(
        `SELECT u.full_name AS teacher_name,
                (SELECT COUNT(*)::int FROM classes c WHERE c.teacher_id = u.id) AS classes_count,
                (SELECT COUNT(*)::int FROM teaching_slides ts WHERE ts.teacher_id = u.id) AS slides_count,
                (SELECT COUNT(*)::int FROM learning_resources lr WHERE lr.created_by = u.id) AS resources_count
         FROM users u JOIN roles r ON r.id = u.role_id WHERE r.name IN ('teacher', 'admin')`
      ),
    ]);

  const roleMap: Record<string, number> = {};
  for (const r of usersByRole.rows) roleMap[r.role] = r.count;

  return {
    kpis: {
      totalUsers: Object.values(roleMap).reduce((s, v) => s + v, 0),
      students: roleMap.student || 0,
      teachers: roleMap.teacher || 0,
      admins: roleMap.admin || 0,
      lessons: lessonsCount.rows[0]?.count || 0,
      formulas: formulasCount.rows[0]?.count || 0,
      questions: questionsCount.rows[0]?.count || 0,
      exams: examsCount.rows[0]?.count || 0,
    },
    gradeComparison: gradeComparison.rows.map((g) => ({
      grade: `Grade ${g.grade_level}`,
      gradeLevel: g.grade_level,
      students: g.students,
      completedLessons: g.completed_lessons,
      averageExamScore: g.avg_score,
    })),
    weakTopics: weakTopics.rows.map((w) => ({
      topic: w.topic,
      gradeLevel: w.grade_level,
      accuracyPercent: w.accuracy_percent,
      attempts: w.attempts,
    })),
    recentExams: recentExams.rows.map((e) => ({
      studentName: e.student_name,
      examTitle: e.exam_title,
      gradeLevel: e.grade_level,
      percentage: e.percentage,
      status: e.status,
    })),
    teacherActivity: teacherActivity.rows,
  };
}

router.get('/admin', authenticate, requireRoles('admin', 'teacher'), async (_req, res, next) => {
  try {
    const data = await gatherSchoolAnalytics();
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get('/teacher', authenticate, requireRoles('admin', 'teacher'), async (req, res, next) => {
  try {
    const db = getDb();
    const school = await gatherSchoolAnalytics();
    const [pendingGrading, classSummaries] = await Promise.all([
      db.query<{ count: number }>('SELECT COUNT(*)::int AS count FROM student_answers WHERE needs_manual_grading = TRUE'),
      db.query(
        `SELECT c.id, c.name, c.name_km, g.level AS grade_level,
                (SELECT COUNT(*)::int FROM class_students cs WHERE cs.class_id = c.id) AS student_count,
                (SELECT COUNT(*)::int FROM assignments a WHERE a.class_id = c.id) AS assignment_count
         FROM classes c JOIN grades g ON g.id = c.grade_id
         ${req.user!.role === 'teacher' ? 'WHERE c.teacher_id = $1' : ''}
         ORDER BY g.level ASC`,
        req.user!.role === 'teacher' ? [req.user!.id] : []
      ),
    ]);

    res.json({
      ...school,
      pendingManualGrading: pendingGrading.rows[0]?.count || 0,
      classes: classSummaries.rows,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/student', authenticate, async (req, res, next) => {
  try {
    const db = getDb();
    const studentId = req.user!.id;
    const gradeLevel = req.user!.gradeLevel || 4;

    const [progressRows, examRows, topicRows, totalLessonsForGrade] = await Promise.all([
      db.query<{
        lesson_id: string;
        status: string;
        progress_percent: number;
        time_spent_seconds: number;
        quiz_score: number | null;
        title_en: string;
        title_km: string;
        subject_category: string;
        grade_level: number;
      }>(
        `SELECT lp.*, ten.title AS title_en, tkm.title AS title_km, l.subject_category, g.level AS grade_level
         FROM lesson_progress lp
         JOIN lessons l ON l.id = lp.lesson_id
         JOIN grades g ON g.id = l.grade_id
         LEFT JOIN lesson_translations ten ON ten.lesson_id = l.id AND ten.language = 'en'
         LEFT JOIN lesson_translations tkm ON tkm.lesson_id = l.id AND tkm.language = 'km'
         WHERE lp.student_id = $1
         ORDER BY lp.last_accessed_at DESC`,
        [studentId]
      ),
      db.query<{ id: string; title_en: string; title_km: string; percentage: number; status: string; submitted_at: string }>(
        `SELECT ea.id, e.title_en, e.title_km, ea.percentage, ea.status, ea.submitted_at
         FROM exam_attempts ea JOIN exams e ON e.id = ea.exam_id
         WHERE ea.student_id = $1 AND ea.status != 'in_progress'
         ORDER BY ea.submitted_at DESC`,
        [studentId]
      ),
      db.query<{ topic: string; accuracy_percent: number; attempts: number }>(
        `SELECT q.topic,
                ROUND((SUM(CASE WHEN sa.is_correct = TRUE THEN 1 ELSE 0 END)::float / NULLIF(COUNT(*), 0)) * 100)::int AS accuracy_percent,
                COUNT(*)::int AS attempts
         FROM student_answers sa
         JOIN exam_attempts ea ON ea.id = sa.attempt_id
         JOIN questions q ON q.id = sa.question_id
         WHERE ea.student_id = $1 AND sa.is_correct IS NOT NULL
         GROUP BY q.topic
         ORDER BY accuracy_percent ASC`,
        [studentId]
      ),
      db.query<{ count: number }>(
        `SELECT COUNT(*)::int AS count FROM lessons l JOIN grades g ON g.id = l.grade_id WHERE g.level = $1`,
        [gradeLevel]
      ),
    ]);

    const completedCount = progressRows.rows.filter((p) => p.status === 'completed').length;
    const totalSeconds = progressRows.rows.reduce((s, p) => s + (p.time_spent_seconds || 0), 0);
    const avgScore = examRows.rows.length
      ? Math.round((examRows.rows.reduce((s, e) => s + Number(e.percentage), 0) / examRows.rows.length) * 10) / 10
      : 0;

    res.json({
      summary: {
        gradeLevel,
        completedLessons: completedCount,
        totalGradeLessons: totalLessonsForGrade.rows[0]?.count || 0,
        averageExamScore: avgScore,
        examsTaken: examRows.rows.length,
        totalLearningMinutes: Math.round(totalSeconds / 60),
      },
      lessonProgress: progressRows.rows,
      recentExams: examRows.rows,
      topicMastery: topicRows.rows,
      weakTopics: topicRows.rows.filter((t) => t.accuracy_percent < 75),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/export/pdf', authenticate, requireRoles('admin', 'teacher'), async (req, res, next) => {
  try {
    const data = await gatherSchoolAnalytics();
    const pdf = await generatePdfDocument({
      resourceType: 'report_pdf',
      titleEn: 'School Mathematics Performance Analytics Report',
      titleKm: 'របាយការណ៍វិភាគលទ្ធផលសិក្សាគណិតវិទ្យា',
      schoolName: 'Cambodia STEM Mathematics Academy',
      teacherName: req.user!.fullName,
      language: 'bilingual',
      sections: [
        {
          heading: '1. Platform Summary KPIs',
          items: [
            `Students: ${data.kpis.students} | Teachers: ${data.kpis.teachers} | Admins: ${data.kpis.admins}`,
            `Lessons: ${data.kpis.lessons} | Formulas: ${data.kpis.formulas} | Questions: ${data.kpis.questions} | Exams: ${data.kpis.exams}`,
          ],
        },
        {
          heading: '2. Grade-Level Comparison (Grades 4–7)',
          items: data.gradeComparison.map(
            (g) => `${g.grade}: ${g.students} students | ${g.completedLessons} completed lessons | Avg Exam Score: ${g.averageExamScore}%`
          ),
        },
        {
          heading: '3. Weak Topic Detection (< 75% Accuracy)',
          items: data.weakTopics.length
            ? data.weakTopics.map((w) => `Grade ${w.gradeLevel} — ${w.topic}: ${w.accuracyPercent}% (${w.attempts} attempts)`)
            : ['No weak topics below 75% detected yet.'],
        },
        {
          heading: '4. Recent Examination Results',
          items: data.recentExams.slice(0, 12).map((e) => `${e.studentName} | ${e.examTitle} (G${e.gradeLevel}): ${e.percentage}% [${e.status}]`),
        },
      ],
    });
    res.download(pdf.filePath, 'analytics-report.pdf');
  } catch (err) {
    next(err);
  }
});

router.get('/export/excel', authenticate, requireRoles('admin', 'teacher'), async (req, res, next) => {
  try {
    const data = await gatherSchoolAnalytics();
    const buffer = await generateAnalyticsWorkbook({
      schoolName: 'Cambodia STEM Mathematics Academy',
      generatedBy: req.user!.fullName,
      summary: [
        { metric: 'Total Students', value: data.kpis.students },
        { metric: 'Total Teachers', value: data.kpis.teachers },
        { metric: 'Total Lessons (Grades 4-7)', value: data.kpis.lessons },
        { metric: 'Total Formulas', value: data.kpis.formulas },
        { metric: 'Total Questions', value: data.kpis.questions },
        { metric: 'Total Exams', value: data.kpis.exams },
      ],
      gradeComparison: data.gradeComparison,
      weakTopics: data.weakTopics,
      examResults: data.recentExams,
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="analytics-report.xlsx"');
    res.send(buffer);
  } catch (err) {
    next(err);
  }
});

export default router;
