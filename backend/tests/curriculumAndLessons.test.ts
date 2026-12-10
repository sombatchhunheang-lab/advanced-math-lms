import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { setupTestApp } from './testHelper.js';

describe('Curriculum Matrix, Bilingual 20-Section Lessons & Review Workflow', () => {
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

  it('serves all 30 curriculum topics progressively across Grades 4-7 with disclaimer', async () => {
    const ov = await request(app).get('/api/v1/curriculum/overview');
    expect(ov.status).toBe(200);
    expect(ov.body.grades).toHaveLength(4);
    expect(ov.body.curricula.map((c: { code: string }) => c.code).sort()).toEqual([
      'cambodian',
      'international',
      'shared',
    ]);
    expect(ov.body.disclaimer.curriculum_disclaimer_en).toContain('do not claim official');

    const mat = await request(app).get('/api/v1/curriculum/matrix');
    expect(mat.status).toBe(200);
    expect(mat.body.entries).toHaveLength(120); // 30 topics * 4 grades
  });

  it('serves complete 20-section bilingual lesson and records progress + quiz score', async () => {
    const listRes = await request(app).get('/api/v1/lessons?grade=5');
    expect(listRes.status).toBe(200);
    expect(listRes.body.lessons.length).toBe(30);

    const slug = listRes.body.lessons[0].slug;
    const detailRes = await request(app).get(`/api/v1/lessons/${slug}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.translations.en.learning_objectives.length).toBeGreaterThan(0);
    expect(detailRes.body.translations.km.title).toMatch(/[\u1780-\u17FF]/);
    expect(detailRes.body.translations.en.end_quiz.length).toBeGreaterThan(0);

    const lessonId = detailRes.body.lesson.id;
    const quizRes = await request(app)
      .post(`/api/v1/lessons/${lessonId}/quiz-submit`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        answers: {
          q1: detailRes.body.translations.en.end_quiz[0].correctAnswer,
          q2: detailRes.body.translations.en.end_quiz[1].correctAnswer,
          q3: detailRes.body.translations.en.end_quiz[2].correctAnswer,
        },
        timeSpentSeconds: 120,
      });
    expect(quizRes.status).toBe(200);
    expect(quizRes.body.scorePercent).toBe(100);
  });

  it('allows qualified teacher to submit chapter curriculum review', async () => {
    const mat = await request(app).get('/api/v1/curriculum/matrix');
    const chapterId = mat.body.entries[0].id;
    const rev = await request(app)
      .post(`/api/v1/curriculum/chapters/${chapterId}/review`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ reviewStatus: 'approved_by_teacher', notes: 'Verified for Grade 4.' });
    expect(rev.status).toBe(200);
    expect(rev.body.chapter.review_status).toBe('approved_by_teacher');
  });
});
