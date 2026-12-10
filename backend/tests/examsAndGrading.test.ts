import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { setupTestApp } from './testHelper.js';

describe('Question Bank Anti-Cheat, Timed Exams, Auto & Manual Grading', () => {
  let app: Awaited<ReturnType<typeof setupTestApp>>['app'];
  let studentToken = '';
  let teacherToken = '';

  beforeAll(async () => {
    const setup = await setupTestApp();
    app = setup.app;
    const sRes = await request(app).post('/api/v1/auth/login').send({
      email: 'student.g6@mathschool.edu.kh',
      password: 'Student123!',
    });
    studentToken = sRes.body.accessToken;

    const tRes = await request(app).post('/api/v1/auth/login').send({
      email: 'teacher.sokha@mathschool.edu.kh',
      password: 'Teacher123!',
    });
    teacherToken = tRes.body.accessToken;
  });

  it('never leaks correct answers or solutions in question bank or unsubmitted exam attempts', async () => {
    const qRes = await request(app).get('/api/v1/questions?grade=6');
    expect(qRes.status).toBe(200);
    for (const q of qRes.body.questions) {
      expect(q.correctAnswer).toBeUndefined();
      expect(q.solutionEn).toBeUndefined();
      for (const c of q.choices || []) {
        expect(c.isCorrect).toBeUndefined();
      }
    }

    const exRes = await request(app).get('/api/v1/exams?grade=6').set('Authorization', `Bearer ${studentToken}`);
    expect(exRes.status).toBe(200);
    const fullExam = exRes.body.exams.find((e: { question_count: number }) => e.question_count > 4) || exRes.body.exams[0];
    const examId = fullExam.id;

    const startRes = await request(app)
      .post(`/api/v1/exams/${examId}/start`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(startRes.status).toBe(201);
    const attemptId = startRes.body.attemptId;

    // Attempting to view review before submission must return 403
    const earlyReview = await request(app)
      .get(`/api/v1/exams/attempts/${attemptId}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(earlyReview.status).toBe(403);

    // Submit attempt -> auto-grades objective and flags manual questions
    const answers = startRes.body.questions.map((q: { id: string; questionType: string; choices: Array<{ id: string; label: string }> }) => ({
      questionId: q.id,
      answerText: q.questionType === 'short_answer' ? '4(2x+3)=8x+12 by distributing 4.' : '5',
      selectedChoiceId: q.choices?.[2]?.id ?? null,
    }));

    const submitRes = await request(app)
      .post(`/api/v1/exams/attempts/${attemptId}/submit`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ answers, timeSpentSeconds: 300 });
    expect(submitRes.status).toBe(200);
    expect(submitRes.body.hasPendingManual).toBe(true);
    expect(submitRes.body.breakdown.length).toBeGreaterThan(0);
  });

  it('allows teacher to manually grade pending written answers and updates attempt total', async () => {
    const qRes = await request(app)
      .get('/api/v1/exams/grading-queue')
      .set('Authorization', `Bearer ${teacherToken}`);
    expect(qRes.status).toBe(200);
    expect(qRes.body.queue.length).toBeGreaterThan(0);

    const first = qRes.body.queue[0];
    const gradeRes = await request(app)
      .post(`/api/v1/exams/answers/${first.answer_id}/grade`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ pointsAwarded: first.max_points, teacherFeedback: 'Clear explanation!' });
    expect(gradeRes.status).toBe(200);
    expect(gradeRes.body.graded.percentage).toBeGreaterThan(0);
  });
});
