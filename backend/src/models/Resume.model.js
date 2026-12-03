import mongoose from 'mongoose';

const resumeSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true,
    },
    version: {
      type: Number,
      required: true,
      default: 1,
      min: 1,
    },
    title: {
      type: String,
      default: 'Resume',
      trim: true,
      maxlength: 100,
    },
    fileName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 255,
    },
    mimeType: {
      type: String,
      required: true,
      enum: ['application/pdf'],
    },
    fileSizeBytes: {
      type: Number,
      required: true,
      min: 1,
      max: 5242880,
    },
    storageKey: {
      type: String,
      required: true,
    },
    checksumSha256: {
      type: String,
      required: true,
      length: 64,
    },
    extractedText: {
      type: String,
      default: null,
      maxlength: 100000,
    },
    parseStatus: {
      type: String,
      required: true,
      enum: ['pending', 'extracted', 'failed'],
      default: 'pending',
    },
    parseError: {
      type: String,
      default: null,
      maxlength: 500,
    },
    isActive: {
      type: Boolean,
      required: true,
      default: true,
    },
    isPrimary: {
      type: Boolean,
      required: true,
      default: false,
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

resumeSchema.index({ studentId: 1, version: 1 }, { unique: true });
resumeSchema.index(
  { studentId: 1, isPrimary: 1 },
  {
    unique: true,
    partialFilterExpression: { isPrimary: true, isDeleted: false },
  }
);
resumeSchema.index({ studentId: 1, isActive: 1, isDeleted: 1, version: -1 });

export const Resume = mongoose.models.Resume || mongoose.model('Resume', resumeSchema);
