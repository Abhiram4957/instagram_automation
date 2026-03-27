import mongoose from 'mongoose';

const checkpointSchema = new mongoose.Schema(
  {
    done: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
    actorId: { type: String, default: '' },
    actorName: { type: String, default: '' },
  },
  { _id: false },
);

const historySchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['script_generated', 'approved', 'edited', 'scheduled', 'posted'],
      required: true,
    },
    note: { type: String, default: '' },
    actor: {
      id: { type: String, default: '' },
      name: { type: String, default: '' },
      role: { type: String, default: '' },
    },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const logSchema = new mongoose.Schema(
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
    checkpoints: {
      script_generated: { type: checkpointSchema, default: () => ({}) },
      approved: { type: checkpointSchema, default: () => ({}) },
      edited: { type: checkpointSchema, default: () => ({}) },
      scheduled: { type: checkpointSchema, default: () => ({}) },
      posted: { type: checkpointSchema, default: () => ({}) },
    },
    history: {
      type: [historySchema],
      default: [],
    },
  },
  { timestamps: true },
);

export const Log = mongoose.model('Log', logSchema);
