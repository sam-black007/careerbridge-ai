import mongoose from 'mongoose';
import { JOB_STATUSES, MODERATION_STATUSES } from '../../../shared/constants.js';
import { DEGREES } from './StudentProfile.model.js';

const eligibilitySchema = new mongoose.Schema(
  {
    minCgpa: {
      type: Number,
      required: true,
      default: 0,
      min: 0.0,
      max: 10.0,
    },
    allowedBranches: {
      type: [String],
      required: true,
      default: [],
    },
    allowedDegrees: {
      type: [String],
      required: true,
      enum: DEGREES,
      default: [],
    },
    maxBacklogs: {
      type: Number,
      default: null,
      min: 0,
    },
    graduationYears: {
      type: [Number],
      required: true,
      default: [],
    },
    requiredSkills: {
      type: [String],
      required: true,
      default: [],
    },
    workAuthorizationRequired: {
      type: [String],
      default: [],
    },
  },
  { _id: false }
);

const jobSchema = new mongoose.Schema(
  {
    recruiterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true,
    },
    companyName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 150,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 150,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 20,
      maxlength: 10000,
    },
    jobType: {
      type: String,
      required: true,
      enum: ['full_time', 'internship', 'part_time', 'contract'],
    },
    workMode: {
      type: String,
      required: true,
      enum: ['onsite', 'remote', 'hybrid'],
    },
    location: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },
    packageLpa: {
      type: Number,
      default: null,
      min: 0,
    },
    openingsCount: {
      type: Number,
      required: true,
      default: 1,
      min: 1,
    },
    deadline: {
      type: Date,
      required: true,
    },
    eligibility: {
      type: eligibilitySchema,
      required: true,
      default: () => ({}),
    },
    preferredSkills: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      required: true,
      enum: Object.values(JOB_STATUSES),
      default: JOB_STATUSES.DRAFT,
    },
    moderationStatus: {
      type: String,
      required: true,
      enum: Object.values(MODERATION_STATUSES),
      default: MODERATION_STATUSES.PENDING_REVIEW,
    },
    moderatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    moderatedAt: {
      type: Date,
      default: null,
    },
    moderationNotes: {
      type: String,
      default: null,
      maxlength: 1000,
    },
    applicationCount: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    isDeleted: {
      type: Boolean,
      required: true,
      default: false,
      index: true,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

jobSchema.index({ status: 1, moderationStatus: 1, deadline: 1, isDeleted: 1 });
jobSchema.index({ recruiterId: 1, status: 1, isDeleted: 1, createdAt: -1 });
jobSchema.index({ 'eligibility.requiredSkills': 1, status: 1 });
jobSchema.index({ 'eligibility.graduationYears': 1, 'eligibility.minCgpa': 1 });
jobSchema.index({ 'eligibility.allowedBranches': 1, 'eligibility.minCgpa': 1 });
jobSchema.index({ title: 'text', companyName: 'text', description: 'text' });

jobSchema.pre('save', function normalizeSkills(next) {
  if (this.eligibility && Array.isArray(this.eligibility.requiredSkills)) {
    this.eligibility.requiredSkills = [
      ...new Set(this.eligibility.requiredSkills.map((s) => String(s).trim().toLowerCase()).filter(Boolean)),
    ];
  }
  if (Array.isArray(this.preferredSkills)) {
    this.preferredSkills = [
      ...new Set(this.preferredSkills.map((s) => String(s).trim().toLowerCase()).filter(Boolean)),
    ];
  }
  next();
});

export const Job = mongoose.models.Job || mongoose.model('Job', jobSchema);
