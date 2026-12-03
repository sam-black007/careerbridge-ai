/**
 * Sync real-world job postings from public no-key job APIs (Remotive & Arbeitnow)
 * into CareerBridge AI's demo MongoDB database for realistic prototype demos.
 * Student applications stay 100% internal to CareerBridge AI.
 *
 * Usage (from backend/): node src/scripts/syncRealJobs.js
 */
import 'dotenv/config';
import { ROLES, JOB_STATUSES, MODERATION_STATUSES } from '../../../shared/constants.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { User } from '../models/User.model.js';
import { RecruiterProfile } from '../models/RecruiterProfile.model.js';
import { Job } from '../models/Job.model.js';
import { hashPassword } from '../utils/password.js';

const DEMO_PASSWORD = process.env.DEMO_SEED_PASSWORD || 'DemoPass123!';

function stripHtml(html = '') {
  return String(html)
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

function slugify(str = '') {
  return String(str)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40) || 'company';
}

function inferWorkMode(text = '', remoteFlag = false) {
  const lower = text.toLowerCase();
  if (remoteFlag || lower.includes('remote')) return 'remote';
  if (lower.includes('hybrid')) return 'hybrid';
  return 'onsite';
}

function inferJobType(title = '', type = '') {
  const lower = `${title} ${type}`.toLowerCase();
  if (lower.includes('intern')) return 'internship';
  if (lower.includes('contract')) return 'contract';
  if (lower.includes('part')) return 'part_time';
  return 'full_time';
}

function extractSkills(tags = [], title = '', desc = '') {
  const known = [
    'python', 'javascript', 'typescript', 'react', 'node.js', 'c++', 'java',
    'docker', 'kubernetes', 'aws', 'sql', 'mongodb', 'pytorch', 'llm',
    'robotics', 'ros2', 'cad', 'solidworks', 'embedded', 'linux', 'figma',
  ];
  const hay = `${title} ${desc} ${(tags || []).join(' ')}`.toLowerCase();
  const found = known.filter((s) => hay.includes(s));
  return found.length > 0 ? found.slice(0, 5) : ['engineering', 'problem solving'];
}

async function fetchRemotiveJobs(limit = 10) {
  const res = await fetch(`https://remotive.com/api/remote-jobs?limit=${limit}`);
  if (!res.ok) throw new Error(`Remotive HTTP ${res.status}`);
  const data = await res.json();
  return (data.jobs || []).map((j) => ({
    companyName: j.company_name,
    industry: j.category || 'Software & Technology',
    website: j.url || '',
    location: j.candidate_required_location || 'Remote',
    title: j.title,
    description: stripHtml(j.description).slice(0, 2400),
    workMode: inferWorkMode(j.candidate_required_location, true),
    jobType: inferJobType(j.title, j.job_type),
    tags: j.tags || [],
  }));
}

async function fetchArbeitnowJobs(limit = 8) {
  const res = await fetch('https://www.arbeitnow.com/api/job-board-api');
  if (!res.ok) throw new Error(`Arbeitnow HTTP ${res.status}`);
  const data = await res.json();
  return (data.data || []).slice(0, limit).map((j) => ({
    companyName: j.company_name,
    industry: (j.tags && j.tags[0]) || 'Engineering & Tech',
    website: j.url || '',
    location: j.location || 'Remote',
    title: j.title,
    description: stripHtml(j.description).slice(0, 2400),
    workMode: inferWorkMode(j.location, Boolean(j.remote)),
    jobType: inferJobType(j.title, (j.job_types || []).join(' ')),
    tags: j.tags || [],
  }));
}

async function run() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required in backend/.env');
  }

  const fetched = [];
  for (const fn of [() => fetchRemotiveJobs(10), () => fetchArbeitnowJobs(8)]) {
    try {
      const list = await fn();
      fetched.push(...list);
    } catch (err) {
      console.warn('Source fetch warning:', err.message);
    }
  }

  if (fetched.length === 0) {
    throw new Error('No real-world jobs could be fetched from public APIs.');
  }

  await connectDB(process.env.MONGODB_URI);
  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const deadline = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  let createdJobs = 0;
  const companiesTouched = new Set();

  for (const item of fetched) {
    if (!item.companyName || !item.title || item.description.length < 20) continue;

    const slug = slugify(item.companyName);
    const email = `import.${slug}@careerbridge.demo`;

    const recruiter = await User.findOneAndUpdate(
      { email },
      {
        $setOnInsert: {
          email,
          passwordHash,
          fullName: `${item.companyName} Talent Team`,
          role: ROLES.RECRUITER,
          isActive: true,
          status: 'active',
          isDeleted: false,
        },
      },
      { upsert: true, new: true }
    );

    await RecruiterProfile.findOneAndUpdate(
      { userId: recruiter._id },
      {
        $setOnInsert: {
          userId: recruiter._id,
          companyName: item.companyName.slice(0, 120),
          industry: String(item.industry).slice(0, 80),
          headquarters: String(item.location).slice(0, 120),
          description: `Imported real-world job listing for ${item.companyName} (demo purposes; applications remain internal to CareerBridge AI).`,
          verificationStatus: 'verified',
          isDeleted: false,
        },
      },
      { upsert: true, new: true }
    );

    companiesTouched.add(item.companyName);

    const existing = await Job.findOne({
      recruiterId: recruiter._id,
      title: item.title.slice(0, 150),
      isDeleted: false,
    });

    if (!existing) {
      const skills = extractSkills(item.tags, item.title, item.description);
      await Job.create({
        recruiterId: recruiter._id,
        companyName: item.companyName.slice(0, 120),
        title: item.title.slice(0, 150),
        description: item.description,
        location: String(item.location || 'Remote').slice(0, 150),
        workMode: item.workMode,
        jobType: item.jobType,
        packageLpa: item.jobType === 'internship' ? 6 : 14,
        openingsCount: 2,
        deadline,
        status: JOB_STATUSES.OPEN,
        moderationStatus: MODERATION_STATUSES.APPROVED,
        eligibility: {
          minCgpa: 6.5,
          allowedBranches: [],
          allowedDegrees: ['B.Tech', 'M.Tech', 'B.E', 'MCA'],
          graduationYears: [2026, 2027],
          maxBacklogs: 1,
          requiredSkills: skills.slice(0, 2),
        },
        preferredSkills: skills,
        isDeleted: false,
      });
      createdJobs += 1;
    }
  }

  console.log(
    JSON.stringify({
      fetchedCount: fetched.length,
      companiesSynced: companiesTouched.size,
      newlyCreatedJobs: createdJobs,
    })
  );

  await disconnectDB();
}

run().catch(async (err) => {
  console.error(err);
  await disconnectDB();
  process.exit(1);
});
