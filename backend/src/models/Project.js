import mongoose from 'mongoose';

const memberSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    name: { type: String, default: '' },
    email: { type: String, default: '' },
    role: {
      type: String,
      enum: ['admin', 'project_manager', 'editor', 'client'],
      default: 'editor',
    },
  },
  { _id: false },
);

const projectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    instagramHandle: { type: String, default: '' },
    instagramBusinessAccountId: { type: String, default: '' },
    timezone: { type: String, default: 'Asia/Kolkata' },
    ownerId: { type: String, required: true },
    ownerName: { type: String, default: '' },
    status: {
      type: String,
      enum: ['active', 'archived'],
      default: 'active',
    },
    members: {
      type: [memberSchema],
      default: [],
    },
    settings: {
      autoPostEnabled: { type: Boolean, default: true },
      contentPillar: { type: String, default: '' },
      brandVoice: { type: String, default: '' },
    },
  },
  { timestamps: true },
);

projectSchema.index({ ownerId: 1, updatedAt: -1 });

export const Project = mongoose.model('Project', projectSchema);
