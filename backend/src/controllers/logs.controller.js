import { ContentItem } from '../models/ContentItem.js';
import { Log } from '../models/Log.js';
import { markCheckpoint } from '../services/logs.service.js';
import { AppError } from '../utils/AppError.js';
import { buildActor } from '../utils/buildActor.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getLogByContentItem = asyncHandler(async (req, res) => {
  const log = await Log.findOne({ contentItem: req.params.contentId });
  res.json({ data: log });
});

export const updateCheckpoint = asyncHandler(async (req, res) => {
  const contentItem = await ContentItem.findById(req.params.contentId);

  if (!contentItem) {
    throw new AppError(404, 'Content item not found.');
  }

  const log = await markCheckpoint({
    projectId: contentItem.project,
    contentItemId: contentItem._id,
    type: req.body.type,
    actor: buildActor(req.currentUser),
    note: req.body.note || '',
    done: req.body.done !== false,
  });

  if (req.body.type === 'approved' && req.body.done !== false) {
    contentItem.status = 'approved';
    await contentItem.save();
  }

  res.json({ data: log });
});
