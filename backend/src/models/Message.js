import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    sender: {
      id: { type: String, required: true },
      name: { type: String, default: '' },
      role: { type: String, default: 'project_manager' },
    },
    recipientRole: {
      type: String,
      enum: ['admin', 'project_manager', 'editor', 'client'],
      default: 'editor',
    },
    body: { type: String, required: true, trim: true },
    channel: { type: String, default: 'project-room' },
  },
  { timestamps: true },
);

messageSchema.index({ project: 1, createdAt: 1 });

export const Message = mongoose.model('Message', messageSchema);
