/**
 * Deterministic Local E2E Server (Non-Production)
 * Starts an in-memory MongoDB instance, seeds Student/Recruiter/Admin test accounts,
 * and launches the Express API on PORT=5000 without requiring live Atlas or Gemini keys.
 *
 * Usage (from backend/): node src/scripts/e2eDevServer.js
 */
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { ROLES, JOB_STATUSES, APPLICATION_STATUSES, MODERATION_STATUSES } from '../../../shared/constants.js';

process.env.NODE_ENV = process.env.NODE_ENV || 'development';
process.env.MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/careerbridge_e2e';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'local_e2e_test_jwt_secret_minimum_32_characters_long';

const { app } = await import('../app.js');
import { User } from '../models/User.model.js';
import { StudentProfile } from '../models/StudentProfile.model.js';
import { RecruiterProfile } from '../models/RecruiterProfile.model.js';
import { Job } from '../models/Job.model.js';
import { Resume } from '../models/Resume.model.js';
import { Application } from '../models/Application.model.js';
import { Notification } from '../models/Notification.model.js';
import { hashPassword } from '../utils/password.js';

const PORT = Number(process.env.PORT || 5000);
const DEMO_PASSWORD = process.env.E2E_DEMO_PASSWORD || 'TestPass123!';

async function seed() {
  const passwordHash = await hashPassword(DEMO_PASSWORD);

  const [student, recruiter, admin] = await User.create([
    { email: 'student@careerbridge.test', passwordHash, fullName: 'Ananya Sharma', role: ROLES.STUDENT, isActive: true, status: 'active' },
    { email: 'recruiter@careerbridge.test', passwordHash, fullName: 'Vikram Rao', role: ROLES.RECRUITER, isActive: true, status: 'active' },
    { email: 'admin@careerbridge.test', passwordHash, fullName: 'Dr. Meera Iyer', role: ROLES.ADMIN, isActive: true, status: 'active' },
  ]);

  await StudentProfile.create({
    userId: student._id,
    rollNumber: 'CS2023-042',
    degree: 'B.Tech',
    branch: 'CSE',
    graduationYear: 2027,
    cgpa: 8.6,
    activeBacklogs: 0,
    skills: ['javascript', 'react', 'node.js', 'mongodb', 'express'],
    workAuthorization: 'citizen',
  });

  await RecruiterProfile.create({
    userId: recruiter._id,
    companyName: 'Acme Cloud Systems',
    companyWebsite: 'https://acmecloud.example.com',
    industry: 'Cloud Infrastructure',
    designation: 'Engineering Recruiter',
    verificationStatus: 'verified',
  });

  const [openJob, pendingJob] = await Job.create([
    {
      recruiterId: recruiter._id,
      companyName: 'Acme Cloud Systems',
      title: 'Software Engineer — Full Stack',
      description: 'Build scalable React and Node.js cloud placement intelligence services.',
      jobType: 'full_time',
      workMode: 'hybrid',
      location: 'Bengaluru',
      packageLpa: 14.5,
      openingsCount: 3,
      deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      eligibility: {
        minCgpa: 7.5,
        allowedBranches: ['CSE', 'IT'],
        allowedDegrees: ['B.Tech'],
        maxBacklogs: 0,
        graduationYears: [2027],
        requiredSkills: ['react', 'node.js'],
        workAuthorizationRequired: [],
      },
      preferredSkills: ['mongodb', 'express'],
      status: JOB_STATUSES.OPEN,
      moderationStatus: MODERATION_STATUSES.APPROVED,
      applicationCount: 1,
    },
    {
      recruiterId: recruiter._id,
      companyName: 'Acme Cloud Systems',
      title: 'Platform Intern',
      description: 'Summer internship working on distributed APIs and observability.',
      jobType: 'internship',
      workMode: 'remote',
      location: 'Remote',
      packageLpa: 6.0,
      openingsCount: 2,
      deadline: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
      eligibility: {
        minCgpa: 7.0,
        allowedBranches: [],
        allowedDegrees: ['B.Tech'],
        maxBacklogs: 1,
        graduationYears: [2027],
        requiredSkills: ['javascript'],
        workAuthorizationRequired: [],
      },
      preferredSkills: ['git'],
      status: JOB_STATUSES.DRAFT,
      moderationStatus: MODERATION_STATUSES.PENDING_REVIEW,
    },
  ]);

  const resume = await Resume.create({
    studentId: student._id,
    version: 1,
    title: 'Software Engineer Resume v1',
    fileName: 'ananya_sharma_resume.pdf',
    mimeType: 'application/pdf',
    fileSizeBytes: 102400,
    storageKey: 'e2e/ananya_sharma_resume.pdf',
    checksumSha256: 'a'.repeat(64),
    extractedText:
      'Ananya Sharma - B.Tech CSE 2027 - CGPA 8.6. Skills: JavaScript, React, Node.js, Express, MongoDB, Git. Projects: Campus Placement Portal.',
    parseStatus: 'extracted',
    isPrimary: true,
    isActive: true,
  });

  await Application.create({
    jobId: openJob._id,
    studentId: student._id,
    recruiterId: recruiter._id,
    resumeId: resume._id,
    resumeVersion: resume.version,
    status: APPLICATION_STATUSES.SHORTLISTED,
    eligibilitySnapshot: { isEligible: true, checkedAt: new Date() },
    matchScoreSnapshot: 88,
    statusHistory: [
      { status: APPLICATION_STATUSES.APPLIED, changedBy: student._id, changedAt: new Date(Date.now() - 86400000), note: 'Submitted' },
      { status: APPLICATION_STATUSES.SHORTLISTED, changedBy: recruiter._id, changedAt: new Date(), note: 'Strong MERN stack alignment' },
    ],
  });

  await Notification.create({
    recipientId: student._id,
    type: 'application_status_changed',
    title: 'Application Shortlisted',
    message: 'Your application for Software Engineer — Full Stack was shortlisted.',
    isRead: false,
  });

  return { student: student.email, recruiter: recruiter.email, admin: admin.email, openJob: openJob.title, pendingJob: pendingJob.title };
}

async function main() {
  const mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  const summary = await seed();

  const server = app.listen(PORT, () => {
    console.log(`[E2E] CareerBridge API listening on http://localhost:${PORT}/api/v1`);
    console.log('[E2E] Seeded accounts (non-production):', summary);
  });

  const shutdown = async () => {
    server.close();
    await mongoose.disconnect();
    await mongod.stop();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('[E2E] Failed to start:', err);
  process.exit(1);
});
