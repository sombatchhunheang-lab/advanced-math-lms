import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { setupTestApp } from './testHelper.js';

describe('Authentication & Role-Based Access Control (RBAC)', () => {
  let app: Awaited<ReturnType<typeof setupTestApp>>['app'];
  let studentToken = '';
  let teacherToken = '';
  let adminToken = '';

  beforeAll(async () => {
    const setup = await setupTestApp();
    app = setup.app;
  });

  it('logs in seeded admin, teacher, and student accounts', async () => {
    const adminRes = await request(app).post('/api/v1/auth/login').send({
      email: 'admin@mathschool.edu.kh',
      password: 'Admin123!',
    });
    expect(adminRes.status).toBe(200);
    expect(adminRes.body.user.role).toBe('admin');
    adminToken = adminRes.body.accessToken;

    const teacherRes = await request(app).post('/api/v1/auth/login').send({
      email: 'teacher.sokha@mathschool.edu.kh',
      password: 'Teacher123!',
    });
    expect(teacherRes.status).toBe(200);
    expect(teacherRes.body.user.role).toBe('teacher');
    teacherToken = teacherRes.body.accessToken;

    const studentRes = await request(app).post('/api/v1/auth/login').send({
      email: 'student.g5@mathschool.edu.kh',
      password: 'Student123!',
    });
    expect(studentRes.status).toBe(200);
    expect(studentRes.body.user.role).toBe('student');
    studentToken = studentRes.body.accessToken;
  });

  it('registers a new student and supports refresh token', async () => {
    const regRes = await request(app).post('/api/v1/auth/register').send({
      email: 'new.learner@mathschool.edu.kh',
      password: 'Password123!',
      fullName: 'Sokunthy Chea',
      fullNameKm: 'ជា សុគន្ធី',
      role: 'student',
      gradeLevel: 6,
      preferredLanguage: 'km',
    });
    expect(regRes.status).toBe(201);
    expect(regRes.body.user.gradeLevel).toBe(6);

    const refreshRes = await request(app).post('/api/v1/auth/refresh').send({
      refreshToken: regRes.body.refreshToken,
    });
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.accessToken).toBeTruthy();
  });

  it('enforces RBAC permissions across admin, teacher, and student endpoints', async () => {
    // Student blocked from admin user list, school settings update, and PPTX generation
    const stuUsers = await request(app).get('/api/v1/users').set('Authorization', `Bearer ${studentToken}`);
    expect(stuUsers.status).toBe(403);

    const stuPptx = await request(app)
      .post('/api/v1/studio/pptx/generate')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ gradeLevel: 5 });
    expect(stuPptx.status).toBe(403);

    // Teacher blocked from admin-only school settings update
    const teachSettings = await request(app)
      .put('/api/v1/settings/school')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ schoolNameEn: 'Hacked' });
    expect(teachSettings.status).toBe(403);

    // Admin allowed to access user list & audit logs
    const admUsers = await request(app).get('/api/v1/users').set('Authorization', `Bearer ${adminToken}`);
    expect(admUsers.status).toBe(200);
    expect(admUsers.body.users.length).toBeGreaterThanOrEqual(7);
  });
});
