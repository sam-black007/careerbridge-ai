import { describe, expect, it } from 'vitest';
import { ROLES } from '../../../shared/constants.js';
import { AuditLog } from '../../src/models/AuditLog.model.js';
import { Job } from '../../src/models/Job.model.js';
import { createNotification } from '../../src/services/notification.service.js';
import { api, buildValidPdfBuffer, createTestUser } from '../setup.js';

describe('Admin, Notifications & AI Graceful Degradation Integration', () => {
  it('supports admin overview, user status toggle with AuditLog, job moderation, and analytics', async () => {
    const { token: adminToken } = await createTestUser({ role: ROLES.ADMIN });
    const { user: student } = await createTestUser({ role: ROLES.STUDENT });
    const { user: recruiter } = await createTestUser({ role: ROLES.RECRUITER });

    const job = await Job.create({
      recruiterId: recruiter._id,
      companyName: 'DataCorp',
      title: 'Data Analyst',
      description: 'Analyze placement trends and build dashboards for stakeholders.',
      location: 'Pune',
      workMode: 'onsite',
      jobType: 'full_time',
      deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      status: 'open',
      moderationStatus: 'pending_review',
    });

    const overviewRes = await api()
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(overviewRes.status).toBe(200);
    expect(overviewRes.body.data.totalStudents).toBe(1);
    expect(overviewRes.body.data.totalRecruiters).toBe(1);

    const suspendRes = await api()
      .patch(`/api/v1/admin/users/${student._id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false, reason: 'Policy violation' });
    expect(suspendRes.status).toBe(200);
    expect(suspendRes.body.data.isActive).toBe(false);

    const modRes = await api()
      .patch(`/api/v1/admin/jobs/${job._id}/moderate`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ moderationStatus: 'approved', reason: 'Verified' });
    expect(modRes.status).toBe(200);

    const logs = await AuditLog.find({}).lean();
    expect(logs.length).toBeGreaterThanOrEqual(2);

    const analyticsRes = await api()
      .get('/api/v1/admin/analytics/placements')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.data).toHaveProperty('placementRate');
  });

  it('lists notifications and marks single/all as read with ownership checks', async () => {
    const { user: student, token: studentToken } = await createTestUser({ role: ROLES.STUDENT });
    const { token: otherToken } = await createTestUser({ role: ROLES.STUDENT });

    const n1 = await createNotification({
      recipientId: student._id,
      type: 'system_alert',
      title: 'Welcome',
      message: 'Welcome to CareerBridge AI!',
    });
    await createNotification({
      recipientId: student._id,
      type: 'system_alert',
      title: 'Profile Tip',
      message: 'Upload your resume to get matched.',
    });

    const listRes = await api()
      .get('/api/v1/notifications?unreadOnly=true')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(2);

    const forbiddenRead = await api()
      .patch(`/api/v1/notifications/${n1._id}/read`)
      .set('Authorization', `Bearer ${otherToken}`);
    expect(forbiddenRead.status).toBe(403);

    const readOne = await api()
      .patch(`/api/v1/notifications/${n1._id}/read`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(readOne.status).toBe(200);
    expect(readOne.body.data.isRead).toBe(true);

    const readAll = await api()
      .patch('/api/v1/notifications/read-all')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(readAll.status).toBe(200);
    expect(readAll.body.data.modifiedCount).toBe(1);
  });

  it('degrades gracefully when AI module is unavailable (503 on analyze, deterministic eligibility on match)', async () => {
    const { user: recruiter } = await createTestUser({ role: ROLES.RECRUITER });
    const { token: studentToken } = await createTestUser({ role: ROLES.STUDENT });

    await api()
      .put('/api/v1/students/profile')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        degree: 'B.Tech',
        branch: 'CSE',
        graduationYear: 2027,
        cgpa: 6.5,
        activeBacklogs: 0,
        skills: ['javascript'],
      });

    const uploadRes = await api()
      .post('/api/v1/students/resume')
      .set('Authorization', `Bearer ${studentToken}`)
      .attach('file', buildValidPdfBuffer(), {
        filename: 'resume.pdf',
        contentType: 'application/pdf',
      });
    const resumeId = uploadRes.body.data.resume._id;

    const analyzeRes = await api()
      .post(`/api/v1/ai/resumes/${resumeId}/analyze`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(analyzeRes.status).toBe(503);
    expect(analyzeRes.body.error.code).toBe('AI_UNAVAILABLE');

    const job = await Job.create({
      recruiterId: recruiter._id,
      companyName: 'FinTech',
      title: 'Software Engineer',
      description: 'Develop financial backend systems with Node.js.',
      location: 'Mumbai',
      workMode: 'onsite',
      jobType: 'full_time',
      deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      status: 'open',
      moderationStatus: 'approved',
      eligibility: {
        minCgpa: 7.5,
        allowedBranches: ['CSE'],
        allowedDegrees: ['B.Tech'],
        graduationYears: [2027],
        requiredSkills: ['javascript'],
      },
    });

    const matchRes = await api()
      .post(`/api/v1/ai/jobs/${job._id}/match`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({});
    expect(matchRes.status).toBe(200);
    expect(matchRes.body.data.eligibility.isEligible).toBe(false);
    expect(matchRes.body.data.ranking.scoringStatus).toBe('skipped_ineligible');
  });
});
