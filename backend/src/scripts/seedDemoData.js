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
  {
    email: 'careers@greyorange.demo',
    fullName: 'Vikramaditya Rao',
    companyName: 'GreyOrange',
    industry: 'Robotics & Warehouse Automation',
    website: 'https://www.greyorange.com',
    headquarters: 'Gurugram, India',
    description: 'AI-driven autonomous mobile robots (AMRs) and fulfillment orchestration software.',
    jobs: [
      {
        title: 'Robotics Software Engineer (ROS2 / C++)',
        description: 'Build autonomous navigation, SLAM, and multi-robot fleet path-planning nodes in C++ and ROS2.',
        location: 'Gurugram',
        workMode: 'onsite',
        jobType: 'full_time',
        packageLpa: 18,
        openingsCount: 3,
        eligibility: { minCgpa: 7.0, allowedBranches: ['CSE', 'ECE', 'MECH', 'EEE'], allowedDegrees: ['B.Tech', 'M.Tech'], graduationYears: [2026, 2027], maxBacklogs: 0, requiredSkills: ['c++', 'ros2'] },
        preferredSkills: ['python', 'linux', 'slam'],
      },
      {
        title: 'Mechatronics & Robotics Intern',
        description: 'Support sensor calibration, actuator testing, and ROS2 simulation benchmarks.',
        location: 'Gurugram',
        workMode: 'onsite',
        jobType: 'internship',
        packageLpa: 6.5,
        openingsCount: 4,
        eligibility: { minCgpa: 6.5, allowedBranches: ['MECH', 'ECE', 'EEE', 'CSE'], allowedDegrees: ['B.Tech'], graduationYears: [2027], maxBacklogs: 0, requiredSkills: ['c++'] },
        preferredSkills: ['python', 'gazebo'],
      },
    ],
  },
  {
    email: 'talent@ideaforge.demo',
    fullName: 'Anirudh Deshmukh',
    companyName: 'ideaForge Technology',
    industry: 'UAV & Aerospace Robotics',
    website: 'https://www.ideaforgetech.com',
    headquarters: 'Navi Mumbai, India',
    description: 'Enterprise and defense UAVs, autopilot flight stacks (PX4/ArduPilot), and aerial autonomy.',
    jobs: [
      {
        title: 'UAV Flight Control & Autopilot Engineer',
        description: 'Develop PX4/ArduPilot flight control laws, EKF sensor fusion, and MAVLink telemetry pipelines.',
        location: 'Navi Mumbai',
        workMode: 'onsite',
        jobType: 'full_time',
        packageLpa: 15,
        openingsCount: 2,
        eligibility: { minCgpa: 7.0, allowedBranches: ['AERO', 'ECE', 'EEE', 'MECH', 'CSE'], allowedDegrees: ['B.Tech', 'M.Tech'], graduationYears: [2026, 2027], maxBacklogs: 0, requiredSkills: ['c++', 'embedded'] },
        preferredSkills: ['px4', 'ardupilot', 'matlab'],
      },
      {
        title: 'Drone Perception & Autonomy Intern',
        description: 'Work on onboard computer vision obstacle avoidance and SITL flight simulation.',
        location: 'Navi Mumbai',
        workMode: 'hybrid',
        jobType: 'internship',
        packageLpa: 6,
        openingsCount: 3,
        eligibility: { minCgpa: 6.5, allowedBranches: ['CSE', 'AI/ML', 'ECE', 'AERO'], allowedDegrees: ['B.Tech'], graduationYears: [2027], maxBacklogs: 0, requiredSkills: ['python'] },
        preferredSkills: ['opencv', 'ros2'],
      },
    ],
  },
  {
    email: 'hiring@addverb.demo',
    fullName: 'Siddharth Joshi',
    companyName: 'Addverb Technologies',
    industry: 'Robotics Simulation & Industrial Automation',
    website: 'https://addverb.com',
    headquarters: 'Noida, India',
    description: 'Industrial robotics, digital-twin simulation (Isaac Sim / Gazebo / MuJoCo), and ASRS systems.',
    jobs: [
      {
        title: 'Robotics Simulation Engineer (Gazebo / MuJoCo)',
        description: 'Build physics-accurate URDF/MJCF digital twins, sim-to-real validation, and kinematics pipelines.',
        location: 'Noida',
        workMode: 'onsite',
        jobType: 'full_time',
        packageLpa: 14.5,
        openingsCount: 2,
        eligibility: { minCgpa: 6.8, allowedBranches: ['MECH', 'CSE', 'ECE', 'AI/ML'], allowedDegrees: ['B.Tech', 'M.Tech'], graduationYears: [2026, 2027], maxBacklogs: 0, requiredSkills: ['python', 'c++'] },
        preferredSkills: ['mujoco', 'gazebo', 'isaac sim'],
      },
      {
        title: 'Mechanical CAD & Robot Kinematics Intern',
        description: 'Design robotic end-effectors and assembly fixtures in SolidWorks/Fusion 360 with FEA validation.',
        location: 'Noida',
        workMode: 'onsite',
        jobType: 'internship',
        packageLpa: 5.5,
        openingsCount: 3,
        eligibility: { minCgpa: 6.5, allowedBranches: ['MECH', 'AERO'], allowedDegrees: ['B.Tech'], graduationYears: [2027], maxBacklogs: 1, requiredSkills: ['solidworks'] },
        preferredSkills: ['cad', 'ansys'],
      },
    ],
  },
  {
    email: 'university@autodesk.demo',
    fullName: 'Meenakshi Sundaram',
    companyName: 'Autodesk',
    industry: 'CAD Software & Design Engineering',
    website: 'https://www.autodesk.com',
    headquarters: 'Bengaluru, India',
    description: 'Industry-standard 3D CAD, CAM, CAE, and generative design software (Fusion 360, AutoCAD, Inventor).',
    jobs: [
      {
        title: 'CAD Geometry & Simulation Software Engineer',
        description: 'Develop parametric 3D modeling kernels, B-Rep geometry algorithms, and cloud CAD APIs.',
        location: 'Bengaluru',
        workMode: 'hybrid',
        jobType: 'full_time',
        packageLpa: 22,
        openingsCount: 2,
        eligibility: { minCgpa: 7.5, allowedBranches: ['CSE', 'MECH', 'IT'], allowedDegrees: ['B.Tech', 'M.Tech'], graduationYears: [2026, 2027], maxBacklogs: 0, requiredSkills: ['c++'] },
        preferredSkills: ['cad', 'webgl', 'python'],
      },
      {
        title: 'Mechanical Design & Fusion 360 Intern',
        description: 'Create parametric assemblies, generative design benchmarks, and STEP/STL validation workflows.',
        location: 'Pune',
        workMode: 'hybrid',
        jobType: 'internship',
        packageLpa: 7.5,
        openingsCount: 4,
        eligibility: { minCgpa: 7.0, allowedBranches: ['MECH', 'AERO', 'CIVIL'], allowedDegrees: ['B.Tech'], graduationYears: [2027], maxBacklogs: 0, requiredSkills: ['fusion 360'] },
        preferredSkills: ['cad', 'solidworks', 'fea'],
      },
    ],
  },
  {
    email: 'campus@tatatech.demo',
    fullName: 'Rajeshwari Kulkarni',
    companyName: 'Tata Technologies',
    industry: 'Automotive & Mechanical Engineering Design',
    website: 'https://www.tatatechnologies.com',
    headquarters: 'Pune, India',
    description: 'EV powertrain mechanical design, BIW tooling, CATIA/SolidWorks CAD, and ANSYS structural CAE.',
    jobs: [
      {
        title: 'Mechanical Design Engineer (CATIA / SolidWorks)',
        description: 'Design EV battery enclosures, sheet-metal brackets, and GD&T manufacturing drawings.',
        location: 'Pune',
        workMode: 'onsite',
        jobType: 'full_time',
        packageLpa: 9.5,
        openingsCount: 5,
        eligibility: { minCgpa: 6.5, allowedBranches: ['MECH', 'AERO'], allowedDegrees: ['B.Tech', 'B.E', 'M.Tech'], graduationYears: [2026, 2027], maxBacklogs: 0, requiredSkills: ['solidworks'] },
        preferredSkills: ['catia', 'ansys', 'gdt'],
      },
      {
        title: 'CAE & Structural Simulation Trainee',
        description: 'Run meshing, modal, and thermal-structural FEA studies for automotive subsystems.',
        location: 'Pune',
        workMode: 'onsite',
        jobType: 'full_time',
        packageLpa: 8.5,
        openingsCount: 3,
        eligibility: { minCgpa: 6.5, allowedBranches: ['MECH', 'AERO', 'CIVIL'], allowedDegrees: ['B.Tech', 'B.E'], graduationYears: [2026, 2027], maxBacklogs: 0, requiredSkills: ['ansys'] },
        preferredSkills: ['cad', 'matlab'],
      },
    ],
  },
  {
    email: 'ai-hiring@sarvamai.demo',
    fullName: 'Divya Krishnan',
    companyName: 'Sarvam AI',
    industry: 'Artificial Intelligence & Sovereign LLMs',
    website: 'https://www.sarvam.ai',
    headquarters: 'Bengaluru, India',
    description: 'Multilingual Indian foundation models, voice AI agents, and enterprise LLM inference.',
    jobs: [
      {
        title: 'Applied AI/ML Engineer (LLMs & Agents)',
        description: 'Train, fine-tune, and evaluate multilingual LLM and speech-to-speech agent pipelines.',
        location: 'Bengaluru',
        workMode: 'hybrid',
        jobType: 'full_time',
        packageLpa: 24,
        openingsCount: 2,
        eligibility: { minCgpa: 7.5, allowedBranches: ['CSE', 'AI/ML', 'IT'], allowedDegrees: ['B.Tech', 'M.Tech'], graduationYears: [2026, 2027], maxBacklogs: 0, requiredSkills: ['python', 'pytorch'] },
        preferredSkills: ['llm', 'transformers', 'fastapi'],
      },
      {
        title: 'ML Systems & Inference Intern',
        description: 'Optimize vLLM/TensorRT serving latency and build automated evaluation harnesses.',
        location: 'Bengaluru',
        workMode: 'onsite',
        jobType: 'internship',
        packageLpa: 8,
        openingsCount: 3,
        eligibility: { minCgpa: 7.0, allowedBranches: ['CSE', 'AI/ML', 'ECE'], allowedDegrees: ['B.Tech'], graduationYears: [2027], maxBacklogs: 0, requiredSkills: ['python'] },
        preferredSkills: ['cuda', 'docker'],
      },
    ],
  },
  {
    email: 'india-university@qualcomm.demo',
    fullName: 'Suresh Babu',
    companyName: 'Qualcomm India',
    industry: 'Semiconductors & Edge AI',
    website: 'https://www.qualcomm.com',
    headquarters: 'Hyderabad, India',
    description: 'On-device Edge AI inference, Snapdragon SoC firmware, and wireless 5G/robotics compute.',
    jobs: [
      {
        title: 'Edge AI & Embedded ML Engineer',
        description: 'Quantize and deploy vision/LLM neural networks onto Snapdragon NPU and embedded Linux targets.',
        location: 'Hyderabad',
        workMode: 'hybrid',
        jobType: 'full_time',
        packageLpa: 21,
        openingsCount: 3,
        eligibility: { minCgpa: 7.5, allowedBranches: ['ECE', 'CSE', 'AI/ML', 'EEE'], allowedDegrees: ['B.Tech', 'M.Tech'], graduationYears: [2026, 2027], maxBacklogs: 0, requiredSkills: ['c++', 'python'] },
        preferredSkills: ['onnx', 'embedded', 'linux'],
      },
    ],
  },
  {
    email: 'editorial@penguin.demo',
    fullName: 'Kavita Sen',
    companyName: 'Penguin Random House India',
    industry: 'Arts, Publishing & Editorial Media',
    website: 'https://www.penguin.co.in',
    headquarters: 'Gurugram, India',
    description: 'Trade book publishing, editorial curation, digital storytelling, and cultural communications.',
    jobs: [
      {
        title: 'Editorial & Content Associate',
        description: 'Review manuscripts, edit long-form copy, coordinate author campaigns, and manage editorial calendars.',
        location: 'Gurugram',
        workMode: 'hybrid',
        jobType: 'full_time',
        packageLpa: 7.5,
        openingsCount: 3,
        eligibility: { minCgpa: 6.0, allowedBranches: ['ARTS', 'DESIGN', 'MANAGEMENT'], allowedDegrees: ['B.Sc', 'M.Sc', 'MBA', 'Other'], graduationYears: [2026, 2027], maxBacklogs: 1, requiredSkills: ['writing', 'editing'] },
        preferredSkills: ['communication', 'research', 'seo'],
      },
      {
        title: 'Digital Media & Arts Intern',
        description: 'Create visual book launch assets, social narratives, and multimedia author spotlights.',
        location: 'Remote',
        workMode: 'remote',
        jobType: 'internship',
        packageLpa: 4.5,
        openingsCount: 4,
        eligibility: { minCgpa: 6.0, allowedBranches: ['ARTS', 'DESIGN'], allowedDegrees: ['B.Sc', 'Other'], graduationYears: [2027], maxBacklogs: 1, requiredSkills: ['content'] },
        preferredSkills: ['figma', 'storytelling'],
      },
    ],
  },
  {
    email: 'campus@deloitte.demo',
    fullName: 'Raghavendra Kulkarni',
    companyName: 'Deloitte India',
    industry: 'Management Consulting & Finance',
    website: 'https://www2.deloitte.com/in',
    headquarters: 'Mumbai, India',
    description: 'Financial advisory, enterprise strategy, risk management, and business transformation.',
    jobs: [
      {
        title: 'Financial & Risk Advisory Analyst',
        description: 'Build financial models, perform valuation analysis, and support enterprise risk assessments.',
        location: 'Mumbai',
        workMode: 'hybrid',
        jobType: 'full_time',
        packageLpa: 11,
        openingsCount: 5,
        eligibility: { minCgpa: 7.0, allowedBranches: ['COMMERCE', 'MANAGEMENT', 'CSE', 'IT'], allowedDegrees: ['MBA', 'B.Sc', 'B.Tech', 'Other'], graduationYears: [2026, 2027], maxBacklogs: 0, requiredSkills: ['excel', 'finance'] },
        preferredSkills: ['sql', 'financial modeling', 'power bi'],
      },
      {
        title: 'Strategy & Operations Consulting Trainee',
        description: 'Conduct market sizing, stakeholder interviews, and executive deck synthesis.',
        location: 'Hyderabad',
        workMode: 'onsite',
        jobType: 'full_time',
        packageLpa: 12,
        openingsCount: 3,
        eligibility: { minCgpa: 7.0, allowedBranches: ['MANAGEMENT', 'COMMERCE', 'ARTS'], allowedDegrees: ['MBA', 'Other'], graduationYears: [2026, 2027], maxBacklogs: 0, requiredSkills: ['strategy'] },
        preferredSkills: ['communication', 'analytics'],
      },
    ],
  },
  {
    email: 'talent@biocon.demo',
    fullName: 'Dr. Nandini Rao',
    companyName: 'Biocon Biologics',
    industry: 'Biotechnology & Life Sciences',
    website: 'https://www.bioconbiologics.com',
    headquarters: 'Bengaluru, India',
    description: 'Biosimilars R&D, bioprocess engineering, clinical data analytics, and regulatory affairs.',
    jobs: [
      {
        title: 'Bioinformatics & Clinical Data Associate',
        description: 'Analyze genomic/proteomic assay datasets and maintain compliant clinical trial documentation.',
        location: 'Bengaluru',
        workMode: 'onsite',
        jobType: 'full_time',
        packageLpa: 9.0,
        openingsCount: 3,
        eligibility: { minCgpa: 7.0, allowedBranches: ['BIOTECH', 'CSE', 'AI/ML'], allowedDegrees: ['B.Tech', 'M.Tech', 'B.Sc', 'M.Sc'], graduationYears: [2026, 2027], maxBacklogs: 0, requiredSkills: ['python', 'biology'] },
        preferredSkills: ['r', 'bioinformatics', 'statistics'],
      },
      {
        title: 'Bioprocess & Quality Assurance Intern',
        description: 'Assist upstream/downstream bioprocess QA validation and GMP batch record reviews.',
        location: 'Bengaluru',
        workMode: 'onsite',
        jobType: 'internship',
        packageLpa: 5.0,
        openingsCount: 4,
        eligibility: { minCgpa: 6.5, allowedBranches: ['BIOTECH'], allowedDegrees: ['B.Tech', 'B.Sc', 'M.Sc'], graduationYears: [2027], maxBacklogs: 0, requiredSkills: ['biotech'] },
        preferredSkills: ['gmp', 'qa'],
      },
    ],
  },
  {
    email: 'growth@zomato.demo',
    fullName: 'Ishaan Malhotra',
    companyName: 'Zomato (Eternal)',
    industry: 'Consumer Tech, Marketing & Operations',
    website: 'https://www.zomato.com',
    headquarters: 'Gurugram, India',
    description: 'Hyperlocal food & quick-commerce logistics, brand marketing, and city operations.',
    jobs: [
      {
        title: 'Business Operations & Growth Analyst',
        description: 'Optimize city fleet SLA metrics, merchant onboarding funnels, and regional unit economics.',
        location: 'Gurugram',
        workMode: 'onsite',
        jobType: 'full_time',
        packageLpa: 13,
        openingsCount: 4,
        eligibility: { minCgpa: 6.5, allowedBranches: ['MANAGEMENT', 'COMMERCE', 'CSE', 'MECH'], allowedDegrees: ['MBA', 'B.Tech', 'Other'], graduationYears: [2026, 2027], maxBacklogs: 0, requiredSkills: ['analytics', 'sql'] },
        preferredSkills: ['excel', 'operations'],
      },
      {
        title: 'Brand & Social Media Marketing Intern',
        description: 'Plan viral campus campaigns, creator partnerships, and performance copywriting.',
        location: 'Gurugram',
        workMode: 'hybrid',
        jobType: 'internship',
        packageLpa: 5.5,
        openingsCount: 3,
        eligibility: { minCgpa: 6.0, allowedBranches: ['ARTS', 'MANAGEMENT', 'DESIGN'], allowedDegrees: ['MBA', 'B.Sc', 'Other'], graduationYears: [2027], maxBacklogs: 1, requiredSkills: ['marketing'] },
        preferredSkills: ['copywriting', 'social media'],
      },
    ],
  },
  {
    email: 'legal@trilegal.demo',
    fullName: 'Adv. Siddharth Menon',
    companyName: 'Trilegal',
    industry: 'Corporate Law, IP & Regulatory Policy',
    website: 'https://trilegal.com',
    headquarters: 'Mumbai, India',
    description: 'Technology law, AI/data-privacy compliance, M&A due diligence, and IP advisory.',
    jobs: [
      {
        title: 'Legal Tech & Regulatory Compliance Analyst',
        description: 'Review SaaS/AI data-privacy policies (DPDP/GDPR), vendor contracts, and IP filings.',
        location: 'Mumbai',
        workMode: 'hybrid',
        jobType: 'full_time',
        packageLpa: 11.5,
        openingsCount: 2,
        eligibility: { minCgpa: 7.0, allowedBranches: ['LAW', 'MANAGEMENT', 'ARTS'], allowedDegrees: ['Other', 'MBA'], graduationYears: [2026, 2027], maxBacklogs: 0, requiredSkills: ['legal research', 'compliance'] },
        preferredSkills: ['contract drafting', 'privacy'],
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

  // Ensure 2 complete demo student profiles exist (CSE Full-Stack/AI & MECH Robotics/CAD)
  const demoStudentsSpec = [
    {
      email: 'student.demo@careerbridge.test',
      fullName: 'Ananya Sharma',
      profile: {
        rollNumber: 'CB2027-001',
        degree: 'B.Tech',
        branch: 'CSE',
        graduationYear: 2027,
        cgpa: 8.6,
        activeBacklogs: 0,
        skills: ['javascript', 'react', 'node.js', 'mongodb', 'python', 'css', 'pytorch'],
        preferredLocations: ['Bengaluru', 'Pune', 'Remote'],
        workAuthorization: 'citizen',
        phone: '+91-9876501001',
        linkedinUrl: 'https://linkedin.com/in/ananya-sharma-demo',
        githubUrl: 'https://github.com/ananya-sharma-demo',
        portfolioUrl: 'https://ananya-dev.example.com',
        placementStatus: 'seeking',
        profileCompleteness: 100,
        isDeleted: false,
      },
    },
    {
      email: 'student2.demo@careerbridge.test',
      fullName: 'Arjun Patel',
      profile: {
        rollNumber: 'CB2027-042',
        degree: 'B.Tech',
        branch: 'MECH',
        graduationYear: 2027,
        cgpa: 8.2,
        activeBacklogs: 0,
        skills: ['c++', 'python', 'solidworks', 'fusion 360', 'ansys', 'ros2', 'cad', 'embedded'],
        preferredLocations: ['Pune', 'Gurugram', 'Noida', 'Bengaluru'],
        workAuthorization: 'citizen',
        phone: '+91-9876501002',
        linkedinUrl: 'https://linkedin.com/in/arjun-patel-robotics',
        githubUrl: 'https://github.com/arjun-patel-robotics',
        portfolioUrl: 'https://arjun-cad-robotics.example.com',
        placementStatus: 'seeking',
        profileCompleteness: 100,
        isDeleted: false,
      },
    },
  ];

  const demoStudents = [];
  for (const spec of demoStudentsSpec) {
    const userDoc = await User.findOneAndUpdate(
      { email: spec.email },
      {
        $setOnInsert: {
          email: spec.email,
          passwordHash,
          fullName: spec.fullName,
          role: ROLES.STUDENT,
          isActive: true,
          status: 'active',
          isDeleted: false,
        },
      },
      { upsert: true, new: true }
    );
    await StudentProfile.findOneAndUpdate(
      { userId: userDoc._id },
      { $set: { userId: userDoc._id, ...spec.profile } },
      { upsert: true, new: true }
    );
    demoStudents.push(userDoc);
  }
  const demoStudent = demoStudents[0];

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
