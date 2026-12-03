import mongoose from 'mongoose';
import { APPLICATION_STATUSES } from '../../../shared/constants.js';

const statusHistoryEntrySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      required: true,
      enum: Object.values(APPLICATION_STATUSES),
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    changedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    note: {
      type: String,
      default: null,
      maxlength: 1000,
    },
  },
  { _id: false }
);

const applicationSchema = new mongoose.Schema(
  {
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
      immutable: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true,
    },
    recruiterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true,
    },
    resumeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resume',
      required: true,
    },
    resumeVersion: {
      type: Number,
      required: true,
      min: 1,
    },
    coverNote: {
      type: String,
      default: null,
      trim: true,
      maxlength: 2000,
    },
    status: {
      type: String,
      required: true,
      enum: Object.values(APPLICATION_STATUSES),
      default: APPLICATION_STATUSES.APPLIED,
    },
    eligibilitySnapshot: {
      isEligible: { type: Boolean, required: true },
      checkedAt: { type: Date, required: true },
    },
    matchScoreSnapshot: {
      type: Number,
      default: null,
      min: 0,
      max: 100,
    },
    statusHistory: {
      type: [statusHistoryEntrySchema],
      required: true,
      default: [],
    },
    recruiterNotes: {
      type: String,
      default: null,
      maxlength: 2000,
    },
    interviewDetails: {
      scheduledAt: { type: Date, default: null },
      mode: { type: String, enum: ['online', 'onsite', 'phone', null], default: null },
      meetingLink: { type: String, default: null },
      notes: { type: String, default: null },
    },
    appliedAt: {
      type: Date,
      required: true,
      default: Date.now,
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

applicationSchema.index({ jobId: 1, studentId: 1 }, { unique: true });
applicationSchema.index({ jobId: 1, status: 1, appliedAt: -1 });
applicationSchema.index({ studentId: 1, status: 1, appliedAt: -1 });
applicationSchema.index({ recruiterId: 1, status: 1, createdAt: -1 });

export const Application =
  mongoose.models.Application || mongoose.model('Application', applicationSchema);
