import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/client.js';
import { authenticate, optionalAuth, requireRoles } from '../middleware/auth.js';
import { logAudit } from '../middleware/security.js';
import { validateBody } from '../middleware/validate.js';
import { calculateFormula } from '../services/mathEngine.js';

const router = Router();

const formulaSchema = z.object({
  code: z.string().min(2).max(80),
  category: z.string().min(2).max(80),
  nameEn: z.string().min(2).max(200),
  nameKm: z.string().min(1).max(200),
  expressionLatex: z.string().min(1),
  expressionPlain: z.string().min(1),
  variables: z.array(z.object({ symbol: z.string(), nameEn: z.string(), nameKm: z.string(), meaningEn: z.string(), meaningKm: z.string() })).default([]),
  explanationEn: z.string().min(1),
  explanationKm: z.string().min(1),
  conditionsEn: z.string().optional().default(''),
  conditionsKm: z.string().optional().default(''),
  applicableGrades: z.array(z.number().int().min(4).max(7)).default([4, 5, 6, 7]),
  relatedTopics: z.array(z.string()).default([]),
  calculatorKey: z.string().optional().default(''),
});

const calculateSchema = z.object({
  calculatorKey: z.string().min(1),
  inputs: z.record(z.string(), z.unknown()),
});

router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const db = getDb();
    const category = ((req.query.category as string) || '').trim();
    const grade = req.query.grade ? Number(req.query.grade) : null;
    const search = ((req.query.search as string) || '').trim().toLowerCase();

    const rows = await db.query<{
      id: string;
      code: string;
      category: string;
      name_en: string;
      name_km: string;
      expression_latex: string;
      expression_plain: string;
      variables: unknown[];
      explanation_en: string;
      explanation_km: string;
      conditions_en: string;
      conditions_km: string;
      applicable_grades: number[];
      related_topics: string[];
      calculator_key: string;
    }>('SELECT * FROM formulas ORDER BY category ASC, name_en ASC');

    const filtered = rows.rows.filter((f) => {
      if (category && f.category.toLowerCase() !== category.toLowerCase()) return false;
      if (grade && Array.isArray(f.applicable_grades) && !f.applicable_grades.includes(grade)) return false;
      if (search) {
        const hay = `${f.name_en} ${f.name_km} ${f.category} ${f.expression_plain} ${f.explanation_en}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    const examplesRes = await db.query('SELECT * FROM formula_examples ORDER BY grade_level ASC');
    const examplesByFormula = new Map<string, unknown[]>();
    for (const ex of examplesRes.rows) {
      const fid = String(ex.formula_id);
      if (!examplesByFormula.has(fid)) examplesByFormula.set(fid, []);
      examplesByFormula.get(fid)!.push(ex);
    }

    res.json({
      formulas: filtered.map((f) => ({
        ...f,
        examples: examplesByFormula.get(f.id) || [],
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const db = getDb();
    const f = await db.query('SELECT * FROM formulas WHERE id = $1', [String(req.params.id)]);
    if (!f.rows[0]) {
      res.status(404).json({ error: 'Formula not found' });
      return;
    }
    const examples = await db.query('SELECT * FROM formula_examples WHERE formula_id = $1 ORDER BY grade_level ASC', [
      String(req.params.id),
    ]);
    res.json({ formula: f.rows[0], examples: examples.rows });
  } catch (err) {
    next(err);
  }
});

router.post('/calculate', optionalAuth, validateBody(calculateSchema), async (req, res) => {
  try {
    const output = calculateFormula(req.body.calculatorKey, req.body.inputs);
    res.json({ calculation: output });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Calculation error' });
  }
});

router.post('/', authenticate, requireRoles('admin', 'teacher'), validateBody(formulaSchema), async (req, res, next) => {
  try {
    const db = getDb();
    const b = req.body;
    const created = await db.query(
      `INSERT INTO formulas (code, category, name_en, name_km, expression_latex, expression_plain, variables, explanation_en, explanation_km, conditions_en, conditions_km, applicable_grades, related_topics, calculator_key)
       VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9,$10,$11,$12::jsonb,$13::jsonb,$14)
       RETURNING *`,
      [
        b.code,
        b.category,
        b.nameEn,
        b.nameKm,
        b.expressionLatex,
        b.expressionPlain,
        JSON.stringify(b.variables),
        b.explanationEn,
        b.explanationKm,
        b.conditionsEn,
        b.conditionsKm,
        JSON.stringify(b.applicableGrades),
        JSON.stringify(b.relatedTopics),
        b.calculatorKey,
      ]
    );
    await logAudit({
      userId: req.user!.id,
      action: 'CREATE_FORMULA',
      entityType: 'formula',
      entityId: String(created.rows[0].id),
      ipAddress: req.ip,
    });
    res.status(201).json({ formula: created.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', authenticate, requireRoles('admin', 'teacher'), async (req, res, next) => {
  try {
    const db = getDb();
    const b = req.body;
    const updated = await db.query(
      `UPDATE formulas
       SET name_en = COALESCE($1, name_en),
           name_km = COALESCE($2, name_km),
           expression_latex = COALESCE($3, expression_latex),
           expression_plain = COALESCE($4, expression_plain),
           explanation_en = COALESCE($5, explanation_en),
           explanation_km = COALESCE($6, explanation_km),
           conditions_en = COALESCE($7, conditions_en),
           conditions_km = COALESCE($8, conditions_km),
           updated_at = NOW()
       WHERE id = $9
       RETURNING *`,
      [
        b.nameEn ?? null,
        b.nameKm ?? null,
        b.expressionLatex ?? null,
        b.expressionPlain ?? null,
        b.explanationEn ?? null,
        b.explanationKm ?? null,
        b.conditionsEn ?? null,
        b.conditionsKm ?? null,
        String(req.params.id),
      ]
    );
    if (!updated.rows[0]) {
      res.status(404).json({ error: 'Formula not found' });
      return;
    }
    res.json({ formula: updated.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authenticate, requireRoles('admin'), async (req, res, next) => {
  try {
    const db = getDb();
    const del = await db.query('DELETE FROM formulas WHERE id = $1 RETURNING id', [String(req.params.id)]);
    if (!del.rows[0]) {
      res.status(404).json({ error: 'Formula not found' });
      return;
    }
    res.json({ message: 'Formula deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
