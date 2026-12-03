import mongoose from 'mongoose';

const recruiterProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      immutable: true,
    },
    companyName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 150,
    },
    companyWebsite: {
      type: String,
      default: null,
      trim: true,
    },
    industry: {
      type: String,
      default: null,
      trim: true,
      maxlength: 80,
    },
    companySize: {
      type: String,
      enum: ['1-10', '11-50', '51-200', '201-1000', '1000+', null],
      default: null,
    },
    designation: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    phone: {
      type: String,
      default: null,
      trim: true,
      maxlength: 20,
    },
    workEmail: {
      type: String,
      default: null,
      lowercase: true,
      trim: true,
    },
    headquartersLocation: {
      type: String,
      default: null,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      default: null,
      maxlength: 2000,
    },
    verificationStatus: {
      type: String,
      required: true,
      enum: ['pending', 'verified', 'rejected', 'suspended'],
      default: 'pending',
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    rejectionReason: {
      type: String,
      default: null,
      maxlength: 500,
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

recruiterProfileSchema.index({ verificationStatus: 1, isDeleted: 1 });
recruiterProfileSchema.index({ companyName: 1 });

export const RecruiterProfile =
  mongoose.models.RecruiterProfile || mongoose.model('RecruiterProfile', recruiterProfileSchema);
