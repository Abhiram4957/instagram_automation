import mongoose from 'mongoose';

const versionSchema = new mongoose.Schema(
  {
    version: { type: Number, required: true },
    scriptJson: { type: mongoose.Schema.Types.Mixed, required: true },
    note: { type: String, default: '' },
    changedBy: {
      id: { type: String, default: '' },
      name: { type: String, default: '' },
      role: { type: String, default: '' },
    },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const contentItemSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    prompt: { type: String, default: '' },
    scriptJson: { type: mongoose.Schema.Types.Mixed, required: true },
    status: {
      type: String,
      enum: ['draft', 'approved', 'edited', 'scheduled', 'posted'],
      default: 'draft',
    },
    version: { type: Number, default: 1 },
    versions: { type: [versionSchema], default: [] },
    recommendedPostTime: { type: String, default: '' },
    recommendedPostAt: { type: Date, default: null },
    finalMediaUrl: { type: String, default: '' },
    improvementSuggestions: { type: mongoose.Schema.Types.Mixed, default: null },
    schedule: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Schedule',
      default: null,
    },
    lastAgentAction: { type: String, default: 'generate-script' },
    createdBy: {
      id: { type: String, default: '' },
      name: { type: String, default: '' },
      role: { type: String, default: '' },
    },
    updatedBy: {
      id: { type: String, default: '' },
      name: { type: String, default: '' },
      role: { type: String, default: '' },
    },
  },
  { timestamps: true },
);

contentItemSchema.index({ project: 1, updatedAt: -1 });

export const ContentItem = mongoose.model('ContentItem', contentItemSchema);
