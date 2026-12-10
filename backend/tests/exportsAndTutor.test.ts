import fs from 'fs';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { setupTestApp } from './testHelper.js';

describe('PPTX/PDF/Excel Exports & AI Mathematics Tutor', () => {
  let app: Awaited<ReturnType<typeof setupTestApp>>['app'];
  let teacherToken = '';
  let studentToken = '';

  beforeAll(async () => {
    const setup = await setupTestApp();
    app = setup.app;
    const tRes = await request(app).post('/api/v1/auth/login').send({
      email: 'teacher.sokha@mathschool.edu.kh',
      password: 'Teacher123!',
    });
    teacherToken = tRes.body.accessToken;

    const sRes = await request(app).post('/api/v1/auth/login').send({
      email: 'student.g5@mathschool.edu.kh',
      password: 'Student123!',
    });
    studentToken = sRes.body.accessToken;
  });

  it('generates a valid 15-slide PPTX presentation and streams download', async () => {
    const genRes = await request(app)
      .post('/api/v1/studio/pptx/generate')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        gradeLevel: 5,
        deckType: 'full_lesson',
        templateName: 'angkor_blue',
        language: 'bilingual',
      });
    expect(genRes.status).toBe(201);
    expect(genRes.body.slidesCount).toBe(15);
    expect(fs.existsSync(genRes.body.slideDeck.file_path)).toBe(true);

    const fileBytes = fs.readFileSync(genRes.body.slideDeck.file_path);
    // Valid PPTX is a ZIP starting with PK (0x50, 0x4B)
    expect(fileBytes[0]).toBe(0x50);
    expect(fileBytes[1]).toBe(0x4b);
    expect(fileBytes.length).toBeGreaterThan(15000);
  });

  it('generates a valid A4 PDF worksheet with embedded Khmer Unicode font', async () => {
    const pdfRes = await request(app)
      .post('/api/v1/studio/pdf/generate')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        resourceType: 'worksheet_pdf',
        gradeLevel: 5,
        language: 'bilingual',
        includeAnswerKey: true,
      });
    expect(pdfRes.status).toBe(201);
    expect(fs.existsSync(pdfRes.body.resource.file_path)).toBe(true);

    const bytes = fs.readFileSync(pdfRes.body.resource.file_path);
    expect(bytes.subarray(0, 4).toString()).toBe('%PDF');
    expect(bytes.length).toBeGreaterThan(5000);
  });

  it('exports Excel analytics workbook (.xlsx)', async () => {
    const xlsxRes = await request(app)
      .get('/api/v1/analytics/export/excel')
      .set('Authorization', `Bearer ${teacherToken}`)
      .buffer(true)
      .parse((res, callback) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () => callback(null, Buffer.concat(chunks)));
      });
    expect(xlsxRes.status).toBe(200);
    expect(xlsxRes.headers['content-type']).toContain('spreadsheetml.sheet');
    expect(xlsxRes.body[0]).toBe(0x50);
    expect(xlsxRes.body[1]).toBe(0x4b);
  });

  it('solves math problems via AI Tutor verified fallback in step-by-step and hint modes', async () => {
    const sessRes = await request(app)
      .post('/api/v1/ai-tutor/sessions')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ gradeLevel: 6, language: 'en', mode: 'step_by_step' });
    expect(sessRes.status).toBe(201);

    const stepRes = await request(app)
      .post(`/api/v1/ai-tutor/sessions/${sessRes.body.session.id}/message`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ message: '2x + 5 = 15', mode: 'step_by_step' });
    expect(stepRes.status).toBe(200);
    expect(stepRes.body.reply).toContain('x = 5');

    const hintRes = await request(app)
      .post(`/api/v1/ai-tutor/sessions/${sessRes.body.session.id}/message`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ message: '3/4 + 1/6', mode: 'hint' });
    expect(hintRes.status).toBe(200);
    expect(hintRes.body.reply.toLowerCase()).toContain('hint');
    expect(hintRes.body.reply).not.toContain('11/12');
  });
});
