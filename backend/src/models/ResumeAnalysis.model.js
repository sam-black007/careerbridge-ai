import mongoose from 'mongoose';

const resumeAnalysisSchema = new mongoose.Schema(
  {
    resumeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resume',
      required: true,
      unique: true,
      immutable: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true,
    },
    status: {
      type: String,
      required: true,
      enum: ['pending', 'completed', 'schema_failed', 'ai_unavailable'],
      default: 'pending',
    },
    extractedData: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    qualityScore: {
      type: Number,
      default: null,
      min: 0,
      max: 100,
    },
    strengths: {
      type: [String],
      default: [],
    },
    improvementSuggestions: {
      type: [String],
      default: [],
    },
    modelName: {
      type: String,
      default: null,
    },
    promptVersion: {
      type: String,
      default: null,
    },
    errorMessage: {
      type: String,
      default: null,
    },
    analyzedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

resumeAnalysisSchema.index({ studentId: 1, createdAt: -1 });

export const ResumeAnalysis =
  mongoose.models.ResumeAnalysis || mongoose.model('ResumeAnalysis', resumeAnalysisSchema);
