import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { getDb } from '../db/client.js';
import { authenticate } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { askAiTutor } from '../services/aiTutorService.js';

const router = Router();

const createSessionSchema = z.object({
  gradeLevel: z.number().int().min(4).max(7).default(5),
  language: z.enum(['en', 'km']).default('en'),
  topic: z.string().max(120).default('General Mathematics'),
  mode: z.enum(['hint', 'step_by_step', 'explain', 'practice']).default('step_by_step'),
});

const messageSchema = z.object({
  message: z.string().min(1).max(2000),
  gradeLevel: z.number().int().min(4).max(7).optional(),
  language: z.enum(['en', 'km']).optional(),
  mode: z.enum(['hint', 'step_by_step', 'explain', 'practice']).optional(),
});

router.get('/status', authenticate, (_req, res) => {
  res.json({
    externalProviderConfigured: Boolean(env.geminiApiKey || env.openaiApiKey),
    activeProvider: env.geminiApiKey ? 'gemini' : env.openaiApiKey ? 'openai' : 'verified_math_engine_fallback',
  });
});

router.get('/sessions', authenticate, async (req, res, next) => {
  try {
    const db = getDb();
    const rows = await db.query('SELECT * FROM ai_tutor_sessions WHERE user_id = $1 ORDER BY updated_at DESC', [req.user!.id]);
    res.json({ sessions: rows.rows });
  } catch (err) {
    next(err);
  }
});

router.post('/sessions', authenticate, validateBody(createSessionSchema), async (req, res, next) => {
  try {
    const db = getDb();
    const { gradeLevel, language, topic, mode } = req.body;
    const created = await db.query(
      `INSERT INTO ai_tutor_sessions (user_id, grade_level, language, topic, mode, messages)
       VALUES ($1, $2, $3, $4, $5, '[]'::jsonb)
       RETURNING *`,
      [req.user!.id, gradeLevel, language, topic, mode]
    );
    res.status(201).json({ session: created.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.post('/sessions/:id/message', authenticate, validateBody(messageSchema), async (req, res, next) => {
  try {
    const db = getDb();
    const sessionId = String(req.params.id);
    const sRes = await db.query<{
      id: string;
      user_id: string;
      grade_level: number;
      language: 'en' | 'km';
      mode: 'hint' | 'step_by_step' | 'explain' | 'practice';
      topic: string;
      messages: Array<{ role: 'user' | 'assistant'; content: string; timestamp: string; provider?: string }>;
    }>('SELECT * FROM ai_tutor_sessions WHERE id = $1', [sessionId]);

    const session = sRes.rows[0];
    if (!session || session.user_id !== req.user!.id) {
      res.status(404).json({ error: 'Tutor session not found' });
      return;
    }

    const gradeLevel = req.body.gradeLevel ?? session.grade_level;
    const language = req.body.language ?? session.language;
    const mode = req.body.mode ?? session.mode;

    const result = await askAiTutor({
      message: req.body.message,
      gradeLevel,
      language,
      mode,
      topic: session.topic,
    });

    const now = new Date().toISOString();
    const updatedMessages = [
      ...(session.messages || []),
      { role: 'user' as const, content: req.body.message, timestamp: now },
      { role: 'assistant' as const, content: result.reply, timestamp: now, provider: result.providerUsed },
    ];

    const saved = await db.query(
      `UPDATE ai_tutor_sessions
       SET grade_level = $1, language = $2, mode = $3, messages = $4::jsonb, provider_used = $5, updated_at = NOW()
       WHERE id = $6
       RETURNING *`,
      [gradeLevel, language, mode, JSON.stringify(updatedMessages), result.providerUsed, sessionId]
    );

    res.json({
      session: saved.rows[0],
      reply: result.reply,
      providerUsed: result.providerUsed,
      verifiedCalculation: result.verifiedCalculation ?? null,
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/sessions/:id', authenticate, async (req, res, next) => {
  try {
    const db = getDb();
    await db.query('DELETE FROM ai_tutor_sessions WHERE id = $1 AND user_id = $2', [String(req.params.id), req.user!.id]);
    res.json({ message: 'Session deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
