import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { apiRateLimiter, errorHandler } from './middleware/security.js';
import aiTutorRoutes from './routes/aiTutor.js';
import analyticsRoutes from './routes/analytics.js';
import assignmentRoutes from './routes/assignments.js';
import authRoutes from './routes/auth.js';
import classRoutes from './routes/classes.js';
import curriculumRoutes from './routes/curriculum.js';
import examRoutes from './routes/exams.js';
import formulaRoutes from './routes/formulas.js';
import lessonRoutes from './routes/lessons.js';
import questionRoutes from './routes/questions.js';
import settingsRoutes from './routes/settings.js';
import studioRoutes from './routes/studio.js';
import userRoutes from './routes/users.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = env.corsOrigin.split(',').map((s) => s.trim());
  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (
          !origin ||
          allowedOrigins.includes(origin) ||
          (Boolean(process.env.VERCEL) && origin.endsWith('.vercel.app'))
        ) {
          callback(null, true);
        } else {
          callback(new Error('Not allowed by CORS'));
        }
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true }));
  if (env.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }

  app.use('/api/v1', apiRateLimiter);

  app.get('/api/v1/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'Advanced Mathematics Teaching System (Grade 4-7)',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/v1/docs', (_req, res) => {
    res.json({
      title: 'Advanced Mathematics Teaching System API (Grade 4-7)',
      version: '1.0.0',
      baseUrl: '/api/v1',
      endpoints: [
        'POST /auth/register, /auth/login, /auth/refresh, GET /auth/me, PUT /auth/profile',
        'GET/POST/PUT/DELETE /users (Admin RBAC)',
        'GET/POST /classes, GET/POST/DELETE /classes/:id/students',
        'GET /curriculum/overview, /curriculum/chapters, /curriculum/matrix, POST /curriculum/chapters/:id/review',
        'GET/POST /lessons, GET /lessons/:idOrSlug, POST /lessons/:id/progress, POST /lessons/:id/quiz-submit',
        'GET/POST/PUT/DELETE /formulas, POST /formulas/calculate',
        'GET/POST/DELETE /questions, POST /questions/:id/check',
        'GET/POST /exams, POST /exams/generate, POST /exams/:id/start, POST /exams/attempts/:attemptId/submit, GET /exams/grading-queue, POST /exams/answers/:answerId/grade',
        'GET/POST /assignments, POST /assignments/:id/submit, POST /assignments/submissions/:submissionId/grade',
        'GET/POST /studio/slides, POST /studio/pptx/generate, GET /studio/slides/:id/download',
        'GET/POST /studio/resources, POST /studio/pdf/generate, POST /studio/resources/upload, GET /studio/resources/:id/download',
        'GET/POST /ai-tutor/sessions, POST /ai-tutor/sessions/:id/message',
        'GET /analytics/admin, /analytics/teacher, /analytics/student, /analytics/export/pdf, /analytics/export/excel',
        'GET/PUT /settings/school, GET /settings/audit-logs, GET /settings/notifications, GET /settings/backup/export',
      ],
    });
  });

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/users', userRoutes);
  app.use('/api/v1/classes', classRoutes);
  app.use('/api/v1/curriculum', curriculumRoutes);
  app.use('/api/v1/lessons', lessonRoutes);
  app.use('/api/v1/formulas', formulaRoutes);
  app.use('/api/v1/questions', questionRoutes);
  app.use('/api/v1/exams', examRoutes);
  app.use('/api/v1/assignments', assignmentRoutes);
  app.use('/api/v1/studio', studioRoutes);
  app.use('/api/v1/ai-tutor', aiTutorRoutes);
  app.use('/api/v1/analytics', analyticsRoutes);
  app.use('/api/v1/settings', settingsRoutes);

  app.use(errorHandler);
  return app;
}
