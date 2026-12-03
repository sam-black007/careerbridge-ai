import { describe, expect, it } from 'vitest';
import { ROLES } from '../../../shared/constants.js';
import { Job } from '../../src/models/Job.model.js';
import { RecruiterProfile } from '../../src/models/RecruiterProfile.model.js';
import { api, buildValidPdfBuffer, createTestUser } from '../setup.js';

describe('Applications Duplicate & Transition Matrix Integration', () => {
  async function setupEligibleScenario() {
    const { user: recruiter, token: recruiterToken } = await createTestUser({
      role: ROLES.RECRUITER,
    });
    const { user: student, token: studentToken } = await createTestUser({ role: ROLES.STUDENT });

    await RecruiterProfile.create({
      userId: recruiter._id,
      companyName: 'CloudScale',
      designation: 'HR Lead',
      verificationStatus: 'verified',
    });

    const job = await Job.create({
      recruiterId: recruiter._id,
      companyName: 'CloudScale',
      title: 'Full Stack Intern',
      description: 'Work on React and Express microservices in a fast-paced team.',
      location: 'Remote',
      workMode: 'remote',
      jobType: 'internship',
      deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      status: 'open',
      moderationStatus: 'approved',
      eligibility: {
        minCgpa: 7.0,
        allowedBranches: ['CSE'],
        allowedDegrees: ['B.Tech'],
        maxBacklogs: 1,
        graduationYears: [2027],
        requiredSkills: ['react'],
      },
    });

    await api()
      .put('/api/v1/students/profile')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        degree: 'B.Tech',
        branch: 'CSE',
        graduationYear: 2027,
        cgpa: 8.4,
        activeBacklogs: 0,
        skills: ['react', 'node.js'],
      });

    const uploadRes = await api()
      .post('/api/v1/students/resume')
      .set('Authorization', `Bearer ${studentToken}`)
      .attach('file', buildValidPdfBuffer(), {
        filename: 'resume.pdf',
        contentType: 'application/pdf',
      });

    return {
      recruiter,
      recruiterToken,
      student,
      studentToken,
      job,
      resumeId: uploadRes.body.data.resume._id,
    };
  }

  it('creates application, rejects duplicate (409), and enforces status transition matrix', async () => {
    const { recruiterToken, studentToken, job, resumeId } = await setupEligibleScenario();

    const applyRes = await api()
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ jobId: String(job._id), resumeId, coverNote: 'Excited to apply!' });
    expect(applyRes.status).toBe(201);
    expect(applyRes.body.data.status).toBe('applied');
    const appId = applyRes.body.data._id;

    // Duplicate application -> 409 CONFLICT
    const dupRes = await api()
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ jobId: String(job._id), resumeId });
    expect(dupRes.status).toBe(409);
    expect(dupRes.body.error.code).toBe('CONFLICT');

    // Invalid jump: applied -> offered -> 409 CONFLICT
    const invalidJump = await api()
      .patch(`/api/v1/applications/${appId}/status`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({ status: 'offered' });
    expect(invalidJump.status).toBe(409);

    // Valid transitions: applied -> shortlisted -> interview -> offered
    const shortlistRes = await api()
      .patch(`/api/v1/applications/${appId}/status`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({ status: 'shortlisted', note: 'Strong React projects' });
    expect(shortlistRes.status).toBe(200);
    expect(shortlistRes.body.data.status).toBe('shortlisted');

    const interviewRes = await api()
      .patch(`/api/v1/applications/${appId}/status`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({ status: 'interview' });
    expect(interviewRes.status).toBe(200);

    const offerRes = await api()
      .patch(`/api/v1/applications/${appId}/status`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({ status: 'offered' });
    expect(offerRes.status).toBe(200);

    // Terminal state: offered -> rejected -> 409 CONFLICT
    const terminalRes = await api()
      .patch(`/api/v1/applications/${appId}/status`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({ status: 'rejected' });
    expect(terminalRes.status).toBe(409);

    const progressRes = await api()
      .get(`/api/v1/applications/${appId}/progress`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(progressRes.status).toBe(200);
    expect(progressRes.body.data.statusHistory).toHaveLength(4);
  });

  it('allows student to withdraw an active application and rejects second withdraw', async () => {
    const { studentToken, job, resumeId } = await setupEligibleScenario();

    const applyRes = await api()
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ jobId: String(job._id), resumeId });
    const appId = applyRes.body.data._id;

    const withdrawRes = await api()
      .patch(`/api/v1/applications/${appId}/withdraw`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ note: 'Accepted another offer' });
    expect(withdrawRes.status).toBe(200);
    expect(withdrawRes.body.data.status).toBe('withdrawn');

    const secondWithdraw = await api()
      .patch(`/api/v1/applications/${appId}/withdraw`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({});
    expect(secondWithdraw.status).toBe(409);
  });
});
