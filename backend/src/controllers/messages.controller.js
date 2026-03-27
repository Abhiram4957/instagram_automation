import { Message } from '../models/Message.js';
import { emitProjectEvent } from '../services/socket.service.js';
import { buildActor } from '../utils/buildActor.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listMessages = asyncHandler(async (req, res) => {
  const query = req.query.projectId ? { project: req.query.projectId } : {};
  const messages = await Message.find(query).sort({ createdAt: 1 }).limit(200);
  res.json({ data: messages });
});

export const createMessage = asyncHandler(async (req, res) => {
  const message = await Message.create({
    project: req.body.projectId,
    sender: buildActor(req.currentUser),
    recipientRole: req.body.recipientRole || 'editor',
    body: req.body.body,
  });

  emitProjectEvent(String(req.body.projectId), 'message:new', message);
  res.status(201).json({ data: message });
});
