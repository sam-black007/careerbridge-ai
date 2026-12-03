/**
 * Idempotent Demo Seed Script for CareerBridge AI (Multi-Domain Companies & Multiple Roles)
 * Usage (from backend/): node src/scripts/seedDemoData.js
 */
import 'dotenv/config';
import { ROLES, JOB_STATUSES, MODERATION_STATUSES, APPLICATION_STATUSES } from '../../../shared/constants.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { User } from '../models/User.model.js';
import { StudentProfile } from '../models/StudentProfile.model.js';
import { RecruiterProfile } from '../models/RecruiterProfile.model.js';
import { Job } from '../models/Job.model.js';
import { Application } from '../models/Application.model.js';
import { hashPassword } from '../utils/password.js';

const DEMO_PASSWORD = process.env.DEMO_SEED_PASSWORD || 'DemoPass123!';

const COMPANIES = [
  {
    email: 'talent@stripeflow.demo',
    fullName: 'Aarav Mehta',
    companyName: 'StripeFlow FinTech',
    industry: 'FinTech & Payments',
    website: 'https://stripeflow.example.com',
    headquarters: 'Bengaluru, India',
    description: 'High-throughput payment rails, ledger APIs, and real-time fraud scoring.',
    jobs: [
      {
        title: 'Backend Engineer — Payment Rails',
        description: 'Design idempotent Node.js/MongoDB payment settlement APIs with strict observability and fault tolerance.',
        location: 'Bengaluru',
        workMode: 'hybrid',
        jobType: 'full_time',
        packageLpa: 18,
        openingsCount: 3,
        eligibility: { minCgpa: 7.0, allowedBranches: ['CSE', 'IT', 'ECE'], allowedDegrees: ['B.Tech', 'M.Tech'], graduationYears: [2026, 2027], maxBacklogs: 0, requiredSkills: ['node.js', 'mongodb'] },
        preferredSkills: ['express', 'redis', 'typescript'],
      },
      {
        title: 'Frontend Engineer — Merchant Console',
        description: 'Build accessible React 18 & Tailwind merchant analytics dashboards with real-time settlement telemetry.',
        location: 'Bengaluru',
        workMode: 'remote',
        jobType: 'full_time',
        packageLpa: 15,
        openingsCount: 2,
        eligibility: { minCgpa: 6.5, allowedBranches: ['CSE', 'IT'], allowedDegrees: ['B.Tech', 'MCA'], graduationYears: [2026, 2027], maxBacklogs: 0, requiredSkills: ['react', 'javascript'] },
        preferredSkills: ['tailwind', 'vite'],
      },
      {
        title: 'FinTech Risk & Data Intern',
        description: 'Assist risk modeling teams with transaction anomaly pipelines and SQL/Python reporting.',
        location: 'Mumbai',
        workMode: 'onsite',
        jobType: 'internship',
        packageLpa: 6.5,
        openingsCount: 4,
        eligibility: { minCgpa: 6.5, allowedBranches: [], allowedDegrees: ['B.Tech', 'B.Sc'], graduationYears: [2027], maxBacklogs: 1, requiredSkills: ['python'] },
        preferredSkills: ['sql', 'pandas'],
      },
    ],
  },
  {
    email: 'hiring@novacloud.demo',
    fullName: 'Priya Nair',
    companyName: 'NovaCloud Systems',
    industry: 'Cloud & DevOps',
    website: 'https://novacloud.example.com',
    headquarters: 'Hyderabad, India',
    description: 'Multi-region Kubernetes control planes and automated CI/CD observability.',
    jobs: [
      {
        title: 'Cloud Infrastructure Engineer',
        description: 'Automate containerized microservices, Terraform IaC modules, and zero-downtime deployment pipelines.',
        location: 'Hyderabad',
        workMode: 'hybrid',
        jobType: 'full_time',
        packageLpa: 16,
        openingsCount: 2,
        eligibility: { minCgpa: 7.0, allowedBranches: ['CSE', 'IT', 'ECE'], allowedDegrees: ['B.Tech', 'M.Tech'], graduationYears: [2026, 2027], maxBacklogs: 0, requiredSkills: ['docker', 'linux'] },
        preferredSkills: ['kubernetes', 'aws'],
      },
      {
        title: 'Site Reliability Intern',
        description: 'Monitor production SLAs, build Prometheus dashboards, and automate incident runbooks.',
        location: 'Remote',
        workMode: 'remote',
        jobType: 'internship',
        packageLpa: 6,
        openingsCount: 3,
        eligibility: { minCgpa: 6.0, allowedBranches: [], allowedDegrees: ['B.Tech', 'B.Sc'], graduationYears: [2027], maxBacklogs: 1, requiredSkills: ['linux'] },
        preferredSkills: ['git', 'node.js'],
      },
    ],
  },
  {
    email: 'careers@synapseai.demo',
    fullName: 'Rohan Kulkarni',
    companyName: 'SynapseAI Labs',
    industry: 'Artificial Intelligence & ML',
    website: 'https://synapseai.example.com',
    headquarters: 'Pune, India',
    description: 'Applied LLM evaluation, retrieval-augmented generation, and multimodal enterprise agents.',
    jobs: [
      {
        title: 'Applied AI Engineer (LLM Systems)',
        description: 'Build schema-validated Gemini/LLM orchestration services, prompt evals, and RAG pipelines.',
        location: 'Pune',
        workMode: 'hybrid',
        jobType: 'full_time',
        packageLpa: 20,
        openingsCount: 2,
        eligibility: { minCgpa: 7.5, allowedBranches: ['CSE', 'AI/ML', 'IT'], allowedDegrees: ['B.Tech', 'M.Tech'], graduationYears: [2026, 2027], maxBacklogs: 0, requiredSkills: ['python', 'javascript'] },
        preferredSkills: ['gemini', 'node.js', 'mongodb'],
      },
      {
        title: 'ML Evaluation & Data Intern',
        description: 'Curate structured evaluation datasets and benchmark hallucination/latency across model releases.',
        location: 'Pune',
        workMode: 'remote',
        jobType: 'internship',
        packageLpa: 7,
        openingsCount: 5,
        eligibility: { minCgpa: 6.5, allowedBranches: ['CSE', 'AI/ML', 'IT', 'ECE'], allowedDegrees: ['B.Tech'], graduationYears: [2027], maxBacklogs: 0, requiredSkills: ['python'] },
        preferredSkills: ['machine learning', 'sql'],
      },
    ],
  },
  {
    email: 'sec@aegisshield.demo',
    fullName: 'Neha Verma',
    companyName: 'AegisShield Cyber',
    industry: 'Cybersecurity',
    website: 'https://aegisshield.example.com',
    headquarters: 'Chennai, India',
    description: 'Application security auditing, API threat detection, and zero-trust identity engineering.',
    jobs: [
      {
        title: 'Application Security Engineer',
        description: 'Perform OWASP API security reviews, JWT/RBAC hardening, and automated SAST/DAST triage.',
        location: 'Chennai',
        workMode: 'onsite',
        jobType: 'full_time',
        packageLpa: 14,
        openingsCount: 2,
        eligibility: { minCgpa: 7.0, allowedBranches: ['CSE', 'IT', 'ECE'], allowedDegrees: ['B.Tech', 'M.Tech'], graduationYears: [2026, 2027], maxBacklogs: 0, requiredSkills: ['javascript', 'node.js'] },
        preferredSkills: ['security', 'linux'],
      },
      {
        title: 'SOC Analyst Trainee',
        description: 'Triage SIEM alerts, investigate suspicious authentication patterns, and document incident timelines.',
        location: 'Chennai',
        workMode: 'hybrid',
        jobType: 'full_time',
        packageLpa: 10,
        openingsCount: 4,
        eligibility: { minCgpa: 6.0, allowedBranches: [], allowedDegrees: ['B.Tech', 'B.Sc', 'MCA'], graduationYears: [2026, 2027], maxBacklogs: 1, requiredSkills: ['networking'] },
        preferredSkills: ['linux', 'python'],
      },
    ],
  },
  {
    email: 'jobs@voltedge.demo',
    fullName: 'Karthik Subramanian',
    companyName: 'VoltEdge Robotics',
    industry: 'Embedded & Robotics',
    website: 'https://voltedge.example.com',
    headquarters: 'Coimbatore, India',
    description: 'Autonomous warehouse robotics, STM32/ESP32 motor controllers, and edge telemetry.',
    jobs: [
      {
        title: 'Embedded Firmware Engineer',
        description: 'Develop real-time C/C++ firmware for motor control, CAN/UART buses, and sensor fusion.',
        location: 'Coimbatore',
        workMode: 'onsite',
        jobType: 'full_time',
        packageLpa: 12,
        openingsCount: 3,
        eligibility: { minCgpa: 6.5, allowedBranches: ['ECE', 'EEE', 'MECH', 'CSE'], allowedDegrees: ['B.Tech', 'M.Tech'], graduationYears: [2026, 2027], maxBacklogs: 0, requiredSkills: ['c++'] },
        preferredSkills: ['embedded', 'rtos'],
      },
      {
        title: 'IoT Telemetry Full-Stack Intern',
        description: 'Connect edge robot telemetry streams to React/WebSocket fleet monitoring dashboards.',
        location: 'Coimbatore',
        workMode: 'hybrid',
        jobType: 'internship',
        packageLpa: 5.5,
        openingsCount: 2,
        eligibility: { minCgpa: 6.0, allowedBranches: ['CSE', 'ECE', 'EEE', 'IT'], allowedDegrees: ['B.Tech'], graduationYears: [2027], maxBacklogs: 1, requiredSkills: ['javascript'] },
        preferredSkills: ['react', 'node.js'],
      },
    ],
  },
  {
    email: 'design@pixelcraft.demo',
    fullName: 'Sanya Kapoor',
    companyName: 'PixelCraft Studio',
    industry: 'Product & Design Systems',
    website: 'https://pixelcraft.example.com',
    headquarters: 'Gurugram, India',
    description: 'Enterprise SaaS design systems, WCAG AA accessibility, and interactive data visualizations.',
    jobs: [
      {
        title: 'UI/UX Product Engineer',
        description: 'Craft accessible React + Tailwind component libraries, micro-animations, and SVG data charts.',
        location: 'Gurugram',
        workMode: 'remote',
        jobType: 'full_time',
        packageLpa: 13.5,
        openingsCount: 2,
        eligibility: { minCgpa: 6.0, allowedBranches: [], allowedDegrees: ['B.Tech', 'MCA', 'B.Sc'], graduationYears: [2026, 2027], maxBacklogs: 1, requiredSkills: ['react', 'css'] },
        preferredSkills: ['tailwind', 'accessibility'],
      },
      {
        title: 'Design Systems Intern',
        description: 'Audit UI contrast, keyboard navigation, and responsive layouts across multi-device breakpoints.',
        location: 'Remote',
        workMode: 'remote',
        jobType: 'internship',
        packageLpa: 5,
        openingsCount: 3,
        eligibility: { minCgpa: 6.0, allowedBranches: [], allowedDegrees: ['B.Tech', 'B.Sc'], graduationYears: [2027], maxBacklogs: 1, requiredSkills: ['html', 'css'] },
        preferredSkills: ['react', 'figma'],
      },
    ],
  },
];

async function run() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required in backend/.env');
  }

  await connectDB(process.env.MONGODB_URI);
  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const deadline = new Date(Date.now() + 45 * 24 * 60 * 60 * 1000);

  // Ensure a demo admin exists
  await User.findOneAndUpdate(
    { email: 'admin.demo@careerbridge.test' },
    {
      $setOnInsert: {
        email: 'admin.demo@careerbridge.test',
        passwordHash,
        fullName: 'Dr. Meera Iyer (Placement Head)',
        role: ROLES.ADMIN,
        isActive: true,
        status: 'active',
        isDeleted: false,
      },
    },
    { upsert: true, new: true }
  );

  // Ensure a demo student exists
  const demoStudent = await User.findOneAndUpdate(
    { email: 'student.demo@careerbridge.test' },
    {
      $setOnInsert: {
        email: 'student.demo@careerbridge.test',
        passwordHash,
        fullName: 'Ananya Sharma',
        role: ROLES.STUDENT,
        isActive: true,
        status: 'active',
        isDeleted: false,
      },
    },
    { upsert: true, new: true }
  );

  await StudentProfile.findOneAndUpdate(
    { userId: demoStudent._id },
    {
      $setOnInsert: {
        userId: demoStudent._id,
        rollNumber: 'CB2027-001',
        degree: 'B.Tech',
        branch: 'CSE',
        graduationYear: 2027,
        cgpa: 8.6,
        activeBacklogs: 0,
        skills: ['javascript', 'react', 'node.js', 'mongodb', 'python', 'css'],
        workAuthorization: 'citizen',
        isDeleted: false,
      },
    },
    { upsert: true, new: true }
  );

  let createdJobs = 0;
  const seededJobs = [];

  for (const company of COMPANIES) {
    const recruiter = await User.findOneAndUpdate(
      { email: company.email },
      {
        $setOnInsert: {
          email: company.email,
          passwordHash,
          fullName: company.fullName,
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
          companyName: company.companyName,
          industry: company.industry,
          website: company.website,
          headquarters: company.headquarters,
          description: company.description,
          verificationStatus: 'verified',
          isDeleted: false,
        },
      },
      { upsert: true, new: true }
    );

    for (const j of company.jobs) {
      const existing = await Job.findOne({ recruiterId: recruiter._id, title: j.title, isDeleted: false });
      if (!existing) {
        const doc = await Job.create({
          recruiterId: recruiter._id,
          companyName: company.companyName,
          title: j.title,
          description: j.description,
          location: j.location,
          workMode: j.workMode,
          jobType: j.jobType,
          packageLpa: j.packageLpa,
          openingsCount: j.openingsCount,
          deadline,
          status: JOB_STATUSES.OPEN,
          moderationStatus: MODERATION_STATUSES.APPROVED,
          eligibility: j.eligibility,
          preferredSkills: j.preferredSkills,
          isDeleted: false,
        });
        createdJobs += 1;
        seededJobs.push(doc);
      } else {
        seededJobs.push(existing);
      }
    }
  }

  // Seed sample applications for demoStudent so Recruiter & Admin analytics charts have data
  const sampleStatuses = [
    APPLICATION_STATUSES.APPLIED,
    APPLICATION_STATUSES.SHORTLISTED,
    APPLICATION_STATUSES.INTERVIEW,
    APPLICATION_STATUSES.OFFERED,
  ];
  for (let i = 0; i < Math.min(4, seededJobs.length); i++) {
    const job = seededJobs[i];
    await Application.findOneAndUpdate(
      { jobId: job._id, studentId: demoStudent._id },
      {
        $setOnInsert: {
          jobId: job._id,
          studentId: demoStudent._id,
          recruiterId: job.recruiterId,
          status: sampleStatuses[i],
          eligibilitySnapshot: { isEligible: true, reasons: [], evaluatedAt: new Date() },
          matchScoreSnapshot: 78 + i * 5,
          timeline: [{ status: sampleStatuses[i], changedBy: demoStudent._id, changedAt: new Date() }],
        },
      },
      { upsert: true, new: true }
    );
  }

  console.log(
    JSON.stringify({
      companiesSeeded: COMPANIES.length,
      totalJobsEnsured: seededJobs.length,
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
