import { describe, expect, it } from 'vitest';
import { ROLES } from '../../../shared/constants.js';
import { api, createTestUser } from '../setup.js';

describe('Student & Recruiter Profiles Integration', () => {
  it('allows student to upsert and read own profile, and blocks recruiter from student /profile', async () => {
    const { token: studentToken } = await createTestUser({ role: ROLES.STUDENT });
    const { token: recruiterToken } = await createTestUser({ role: ROLES.RECRUITER });

    const putRes = await api()
      .put('/api/v1/students/profile')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        degree: 'B.Tech',
        branch: 'CSE',
        graduationYear: 2027,
        cgpa: 8.6,
        activeBacklogs: 0,
        skills: ['JavaScript', 'Node.js', 'React'],
      });

    expect(putRes.status).toBe(200);
    expect(putRes.body.data.cgpa).toBe(8.6);
    expect(putRes.body.data.skills).toEqual(['javascript', 'node.js', 'react']);

    const getRes = await api()
      .get('/api/v1/students/profile')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.data.branch).toBe('CSE');

    const forbiddenRes = await api()
      .get('/api/v1/students/profile')
      .set('Authorization', `Bearer ${recruiterToken}`);
    expect(forbiddenRes.status).toBe(403);
  });

  it('allows recruiter to upsert own profile without self-verifying', async () => {
    const { token: recruiterToken } = await createTestUser({ role: ROLES.RECRUITER });

    const putRes = await api()
      .put('/api/v1/recruiters/profile')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({
        companyName: 'Acme Tech',
        designation: 'Campus Recruiter',
        verificationStatus: 'verified',
      });

    expect(putRes.status).toBe(200);
    expect(putRes.body.data.companyName).toBe('Acme Tech');
    expect(putRes.body.data.verificationStatus).toBe('pending');
  });

  it('prevents recruiter from viewing student profile unless student applied to their job', async () => {
    const { user: student, token: studentToken } = await createTestUser({ role: ROLES.STUDENT });
    const { token: recruiterToken } = await createTestUser({ role: ROLES.RECRUITER });

    await api()
      .put('/api/v1/students/profile')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        degree: 'B.Tech',
        branch: 'CSE',
        graduationYear: 2027,
        cgpa: 8.5,
        activeBacklogs: 0,
        skills: ['javascript'],
      });

    const denied = await api()
      .get(`/api/v1/students/${student._id}`)
      .set('Authorization', `Bearer ${recruiterToken}`);
    expect(denied.status).toBe(403);
  });
});
