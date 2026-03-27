import mongoose from 'mongoose';

const scheduleSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    contentItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ContentItem',
      required: true,
      unique: true,
    },
    scheduledFor: { type: Date, required: true },
    recommendedAt: { type: Date, default: null },
    recommendedLabel: { type: String, default: '' },
    timezone: { type: String, default: 'Asia/Kolkata' },
    manualOverride: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['queued', 'posting', 'posted', 'failed', 'retry_scheduled', 'cancelled'],
      default: 'queued',
    },
    attempts: { type: Number, default: 0 },
    maxRetries: { type: Number, default: 3 },
    lastError: { type: String, default: '' },
    postedAt: { type: Date, default: null },
    nextRetryAt: { type: Date, default: null },
    instagramMediaId: { type: String, default: '' },
    creationId: { type: String, default: '' },
    createdBy: {
      id: { type: String, default: '' },
      name: { type: String, default: '' },
      role: { type: String, default: '' },
    },
  },
  { timestamps: true },
);

scheduleSchema.index({ project: 1, scheduledFor: 1 });
scheduleSchema.index({ status: 1, scheduledFor: 1, nextRetryAt: 1 });

export const Schedule = mongoose.model('Schedule', scheduleSchema);
