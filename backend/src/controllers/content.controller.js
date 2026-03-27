import { ContentItem } from '../models/ContentItem.js';
import { Project } from '../models/Project.js';
import { runAgentAction } from '../services/agent.service.js';
import { ensureLogDocument, markCheckpoint } from '../services/logs.service.js';
import { AppError } from '../utils/AppError.js';
import { buildActor } from '../utils/buildActor.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const STATUS_TO_CHECKPOINT = {
  approved: 'approved',
  edited: 'edited',
  scheduled: 'scheduled',
  posted: 'posted',
};

export const listContentItems = asyncHandler(async (req, res) => {
  const query = req.query.projectId ? { project: req.query.projectId } : {};

  const items = await ContentItem.find(query)
    .populate('schedule')
    .sort({ updatedAt: -1 });

  res.json({ data: items });
});

export const getContentItemById = asyncHandler(async (req, res) => {
  const item = await ContentItem.findById(req.params.contentId).populate('project').populate('schedule');
  res.json({ data: item });
});

export const createContentItem = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.body.projectId);

  if (!project) {
    throw new AppError(404, 'Project not found.');
  }

  const actor = buildActor(req.currentUser);

  const item = await ContentItem.create({
    project: project._id,
    title: req.body.title || 'Untitled Script',
    prompt: req.body.prompt || '',
    scriptJson: req.body.scriptJson,
    status: req.body.status || 'draft',
    recommendedPostTime: req.body.recommendedPostTime || '',
    recommendedPostAt: req.body.recommendedPostAt || null,
    createdBy: actor,
    updatedBy: actor,
    lastAgentAction: req.body.lastAgentAction || 'generate-script',
  });

  await ensureLogDocument({ projectId: project._id, contentItemId: item._id });
  await markCheckpoint({
    projectId: project._id,
    contentItemId: item._id,
    type: 'script_generated',
    actor,
    note: 'Initial AI draft saved.',
  });

  if (STATUS_TO_CHECKPOINT[item.status]) {
    await markCheckpoint({
      projectId: project._id,
      contentItemId: item._id,
      type: STATUS_TO_CHECKPOINT[item.status],
      actor,
      note: `Content marked as ${item.status}.`,
    });
  }

  const populated = await item.populate('schedule');
  res.status(201).json({ data: populated });
});

export const updateContentItem = asyncHandler(async (req, res) => {
  const item = await ContentItem.findById(req.params.contentId);

  if (!item) {
    throw new AppError(404, 'Content item not found.');
  }

  const actor = buildActor(req.currentUser);
  const isSavingNewVersion = Boolean(req.body.scriptJson) && req.body.createVersion !== false;

  if (isSavingNewVersion) {
    item.versions.push({
      version: item.version,
      scriptJson: item.scriptJson,
      note: req.body.versionNote || 'Saved from dashboard',
      changedBy: actor,
    });
    item.version += 1;
  }

  if (req.body.scriptJson) {
    item.scriptJson = req.body.scriptJson;
  }

  if (req.body.title !== undefined) {
    item.title = req.body.title;
  }

  if (req.body.status) {
    item.status = req.body.status;

    if (STATUS_TO_CHECKPOINT[req.body.status]) {
      await markCheckpoint({
        projectId: item.project,
        contentItemId: item._id,
        type: STATUS_TO_CHECKPOINT[req.body.status],
        actor,
        note: `Content marked as ${req.body.status}.`,
      });
    }
  }

  if (req.body.recommendedPostTime !== undefined) {
    item.recommendedPostTime = req.body.recommendedPostTime;
  }

  if (req.body.recommendedPostAt !== undefined) {
    item.recommendedPostAt = req.body.recommendedPostAt;
  }

  if (req.body.finalMediaUrl !== undefined) {
    item.finalMediaUrl = req.body.finalMediaUrl;
  }

  if (req.body.improvementSuggestions !== undefined) {
    item.improvementSuggestions = req.body.improvementSuggestions;
  }

  item.updatedBy = actor;
  await item.save();

  const populated = await item.populate('schedule');
  res.json({ data: populated });
});

export const suggestContentImprovements = asyncHandler(async (req, res) => {
  const item = await ContentItem.findById(req.params.contentId).populate('project');

  if (!item) {
    throw new AppError(404, 'Content item not found.');
  }

  const actor = buildActor(req.currentUser);
  const result = await runAgentAction('suggest-improvements', {
    project: item.project,
    contentItem: item,
    mediaUrl: req.body.mediaUrl,
  });

  item.finalMediaUrl = req.body.mediaUrl || item.finalMediaUrl;
  item.improvementSuggestions = result.data;
  item.status = 'edited';
  item.updatedBy = actor;
  await item.save();

  await markCheckpoint({
    projectId: item.project._id,
    contentItemId: item._id,
    type: 'edited',
    actor,
    note: 'AI improvement suggestions were generated.',
  });

  const populated = await item.populate('schedule');
  res.json({ data: populated, agent: result });
});
