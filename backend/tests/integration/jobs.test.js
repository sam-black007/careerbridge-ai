import { describe, expect, it } from 'vitest';
import { ROLES } from '../../../shared/constants.js';
import { RecruiterProfile } from '../../src/models/RecruiterProfile.model.js';
import { api, createTestUser } from '../setup.js';

describe('Jobs & Eligibility Integration', () => {
  it('enforces recruiter verification on publish, admin moderation, and student eligibleOnly filtering', async () => {
    const { user: recruiter, token: recruiterToken } = await createTestUser({
      role: ROLES.RECRUITER,
    });
    const { token: otherRecruiterToken } = await createTestUser({ role: ROLES.RECRUITER });
    const { token: adminToken } = await createTestUser({ role: ROLES.ADMIN });
    const { token: studentToken } = await createTestUser({ role: ROLES.STUDENT });

    await api()
      .put('/api/v1/recruiters/profile')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({ companyName: 'TechCorp', designation: 'Lead Recruiter' });

    const futureDeadline = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    // Unverified recruiter cannot publish open job
    const unverifiedOpen = await api()
      .post('/api/v1/jobs')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({
        title: 'Backend Engineer',
        description: 'Build scalable Node.js and MongoDB APIs for campus hiring.',
        location: 'Bengaluru',
        workMode: 'hybrid',
        jobType: 'full_time',
        packageLpa: 12,
        deadline: futureDeadline,
        status: 'open',
        eligibility: {
          minCgpa: 7.5,
          allowedBranches: ['CSE'],
          allowedDegrees: ['B.Tech'],
          maxBacklogs: 0,
          graduationYears: [2027],
          requiredSkills: ['node.js'],
        },
        preferredSkills: ['docker'],
      });
    expect(unverifiedOpen.status).toBe(403);

    // Verify recruiter
    await RecruiterProfile.updateOne(
      { userId: recruiter._id },
      { $set: { verificationStatus: 'verified' } }
    );

    const createRes = await api()
      .post('/api/v1/jobs')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({
        title: 'Backend Engineer',
        description: 'Build scalable Node.js and MongoDB APIs for campus hiring.',
        location: 'Bengaluru',
        workMode: 'hybrid',
        jobType: 'full_time',
        packageLpa: 12,
        deadline: futureDeadline,
        status: 'open',
        eligibility: {
          minCgpa: 7.5,
          allowedBranches: ['CSE'],
          allowedDegrees: ['B.Tech'],
          maxBacklogs: 0,
          graduationYears: [2027],
          requiredSkills: ['node.js'],
        },
        preferredSkills: ['docker'],
      });
    expect(createRes.status).toBe(201);
    const jobId = createRes.body.data._id;

    // Other recruiter cannot update
    const forbiddenUpdate = await api()
      .put(`/api/v1/jobs/${jobId}`)
      .set('Authorization', `Bearer ${otherRecruiterToken}`)
      .send({ title: 'Hijacked Job' });
    expect(forbiddenUpdate.status).toBe(403);

    // Admin approves job
    const modRes = await api()
      .patch(`/api/v1/admin/jobs/${jobId}/moderate`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ moderationStatus: 'approved', reason: 'Looks good' });
    expect(modRes.status).toBe(200);
    expect(modRes.body.data.moderationStatus).toBe('approved');

    // Student with lower CGPA should see 0 with eligibleOnly=true, 1 without
    await api()
      .put('/api/v1/students/profile')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        degree: 'B.Tech',
        branch: 'CSE',
        graduationYear: 2027,
        cgpa: 7.0,
        activeBacklogs: 0,
        skills: ['node.js'],
      });

    const allJobs = await api()
      .get('/api/v1/jobs')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(allJobs.status).toBe(200);
    expect(allJobs.body.data).toHaveLength(1);

    const eligibleJobs = await api()
      .get('/api/v1/jobs?eligibleOnly=true')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(eligibleJobs.status).toBe(200);
    expect(eligibleJobs.body.data).toHaveLength(0);
  });
});
