import mongoose from 'mongoose';

const jobMatchSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true,
    },
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
      immutable: true,
    },
    resumeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resume',
      default: null,
    },
    eligibility: {
      isEligible: {
        type: Boolean,
        required: true,
      },
      ineligibilityReasons: {
        type: [String],
        required: true,
        default: [],
      },
      gateChecks: {
        type: mongoose.Schema.Types.Mixed,
        default: null,
      },
      checkedAt: {
        type: Date,
        required: true,
        default: Date.now,
      },
    },
    ranking: {
      overallScore: {
        type: Number,
        default: null,
        min: 0,
        max: 100,
      },
      breakdown: {
        type: mongoose.Schema.Types.Mixed,
        default: null,
      },
      skillMatchScore: {
        type: Number,
        default: null,
        min: 0,
        max: 100,
      },
      experienceScore: {
        type: Number,
        default: null,
        min: 0,
        max: 100,
      },
      matchedSkills: {
        type: [String],
        default: [],
      },
      missingSkills: {
        type: [String],
        default: [],
      },
      missingRequiredSkills: {
        type: [String],
        default: [],
      },
      explanation: {
        type: String,
        default: null,
        maxlength: 1000,
      },
      scoringStatus: {
        type: String,
        required: true,
        enum: ['pending', 'completed', 'ai_unavailable', 'skipped_ineligible'],
        default: 'pending',
      },
      modelName: {
        type: String,
        default: null,
      },
      computedAt: {
        type: Date,
        default: null,
      },
    },
    isStale: {
      type: Boolean,
      required: true,
      default: false,
    },
  },
  { timestamps: true }
);

jobMatchSchema.index({ jobId: 1, studentId: 1 }, { unique: true });
jobMatchSchema.index({ jobId: 1, 'eligibility.isEligible': 1, 'ranking.overallScore': -1 });
jobMatchSchema.index({ studentId: 1, 'eligibility.isEligible': 1, 'ranking.overallScore': -1 });

export const JobMatch = mongoose.models.JobMatch || mongoose.model('JobMatch', jobMatchSchema);
