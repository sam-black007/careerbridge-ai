import { describe, expect, it } from 'vitest';
import { ROLES } from '../../../shared/constants.js';
import { api, createTestUser } from '../setup.js';

describe('Auth & RBAC Integration', () => {
  it('registers a student, prevents duplicate email (409), and blocks admin self-registration', async () => {
    const res = await api().post('/api/v1/auth/register').send({
      email: 'alice@student.edu',
      password: 'Password123!',
      fullName: 'Alice Student',
      role: 'student',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.role).toBe('student');

    const dup = await api().post('/api/v1/auth/register').send({
      email: 'alice@student.edu',
      password: 'Password123!',
      fullName: 'Alice Duplicate',
      role: 'student',
    });
    expect(dup.status).toBe(409);
    expect(dup.body.success).toBe(false);
    expect(dup.body.error.code).toBe('CONFLICT');
    expect(dup.body.error.requestId).toBeTruthy();

    const adminReg = await api().post('/api/v1/auth/register').send({
      email: 'evil@admin.edu',
      password: 'Password123!',
      fullName: 'Evil Admin',
      role: 'admin',
    });
    expect(adminReg.status).toBe(400);
    expect(adminReg.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('logs in, fetches /me, and revokes prior JWT on logout and password update', async () => {
    await createTestUser({
      email: 'bob@student.edu',
      password: 'Password123!',
      fullName: 'Bob Student',
      role: ROLES.STUDENT,
    });

    const loginRes = await api().post('/api/v1/auth/login').send({
      email: 'bob@student.edu',
      password: 'Password123!',
    });
    expect(loginRes.status).toBe(200);
    const token1 = loginRes.body.data.token;

    const meRes = await api()
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token1}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.email).toBe('bob@student.edu');

    const logoutRes = await api()
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${token1}`);
    expect(logoutRes.status).toBe(200);

    const revokedMe = await api()
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token1}`);
    expect(revokedMe.status).toBe(401);
    expect(revokedMe.body.error.code).toBe('UNAUTHORIZED');

    const login2 = await api().post('/api/v1/auth/login').send({
      email: 'bob@student.edu',
      password: 'Password123!',
    });
    const token2 = login2.body.data.token;

    const pwdRes = await api()
      .patch('/api/v1/auth/password')
      .set('Authorization', `Bearer ${token2}`)
      .send({
        currentPassword: 'Password123!',
        newPassword: 'NewPassword456!',
      });
    expect(pwdRes.status).toBe(200);

    const revokedAfterPwd = await api()
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token2}`);
    expect(revokedAfterPwd.status).toBe(401);
  });

  it('rejects suspended/inactive users and enforces role-based access control', async () => {
    const { token: inactiveToken } = await createTestUser({
      role: ROLES.STUDENT,
      isActive: false,
    });
    const inactiveRes = await api()
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${inactiveToken}`);
    expect(inactiveRes.status).toBe(401);

    const { token: studentToken } = await createTestUser({ role: ROLES.STUDENT });
    const forbiddenAdmin = await api()
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(forbiddenAdmin.status).toBe(403);
    expect(forbiddenAdmin.body.error.code).toBe('FORBIDDEN');
  });

  it('enforces current password on /password and applies rate limiter headers without breaking normal calls', async () => {
    await createTestUser({
      email: 'charlie@student.edu',
      password: 'Password123!',
      fullName: 'Charlie Student',
      role: ROLES.STUDENT,
    });

    const loginRes = await api()
      .post('/api/v1/auth/login')
      .set('X-Forwarded-For', '203.0.113.10')
      .send({
        email: 'charlie@student.edu',
        password: 'Password123!',
      });
    expect(loginRes.status).toBe(200);
    expect(loginRes.headers['ratelimit-limit']).toBeDefined();
    const token = loginRes.body.data.token;

    const wrongPwdRes = await api()
      .patch('/api/v1/auth/password')
      .set('Authorization', `Bearer ${token}`)
      .send({
        currentPassword: 'WrongPassword123!',
        newPassword: 'NewPassword456!',
      });
    expect(wrongPwdRes.status).toBe(401);
    expect(wrongPwdRes.body.error.code).toBe('UNAUTHORIZED');
    expect(wrongPwdRes.headers['ratelimit-limit']).toBeDefined();

    const okPwdRes = await api()
      .patch('/api/v1/auth/password')
      .set('Authorization', `Bearer ${token}`)
      .send({
        currentPassword: 'Password123!',
        newPassword: 'NewPassword456!',
      });
    expect(okPwdRes.status).toBe(200);
    expect(okPwdRes.body.success).toBe(true);
  });
});
