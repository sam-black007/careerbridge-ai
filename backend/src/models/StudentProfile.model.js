import mongoose from 'mongoose';

export const DEGREES = ['B.Tech', 'B.E', 'B.Sc', 'M.Tech', 'M.Sc', 'MCA', 'MBA', 'PhD', 'Other'];

const studentProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      immutable: true,
    },
    rollNumber: {
      type: String,
      default: null,
      trim: true,
      uppercase: true,
      maxlength: 40,
    },
    degree: {
      type: String,
      required: true,
      enum: DEGREES,
    },
    branch: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    graduationYear: {
      type: Number,
      required: true,
      min: 2020,
      max: 2035,
    },
    cgpa: {
      type: Number,
      required: true,
      min: 0.0,
      max: 10.0,
    },
    activeBacklogs: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      max: 50,
    },
    skills: {
      type: [String],
      required: true,
      default: [],
    },
    preferredLocations: {
      type: [String],
      default: [],
    },
    workAuthorization: {
      type: String,
      default: null,
      trim: true,
      maxlength: 80,
    },
    phone: {
      type: String,
      default: null,
      trim: true,
      maxlength: 20,
    },
    linkedinUrl: {
      type: String,
      default: null,
      trim: true,
    },
    githubUrl: {
      type: String,
      default: null,
      trim: true,
    },
    portfolioUrl: {
      type: String,
      default: null,
      trim: true,
    },
    placementStatus: {
      type: String,
      required: true,
      enum: ['seeking', 'placed', 'opted_out'],
      default: 'seeking',
    },
    profileCompleteness: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      max: 100,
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

studentProfileSchema.index({ rollNumber: 1 }, { unique: true, sparse: true });
studentProfileSchema.index({ branch: 1, graduationYear: 1, cgpa: -1, activeBacklogs: 1 });
studentProfileSchema.index({ skills: 1 });

studentProfileSchema.pre('save', function computeCompleteness(next) {
  if (Array.isArray(this.skills)) {
    const normalized = this.skills
      .map((s) => String(s).trim().toLowerCase())
      .filter(Boolean);
    this.skills = [...new Set(normalized)].slice(0, 100);
  }

  let score = 0;
  if (this.degree) score += 15;
  if (this.branch) score += 15;
  if (this.graduationYear) score += 15;
  if (typeof this.cgpa === 'number') score += 15;
  if (this.skills?.length > 0) score += 20;
  if (this.workAuthorization) score += 5;
  if (this.linkedinUrl || this.githubUrl || this.portfolioUrl) score += 10;
  if (this.rollNumber) score += 5;
  this.profileCompleteness = Math.min(100, score);

  next();
});

export const StudentProfile =
  mongoose.models.StudentProfile || mongoose.model('StudentProfile', studentProfileSchema);
