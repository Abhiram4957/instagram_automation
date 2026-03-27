import { ContentItem } from '../models/ContentItem.js';
import { Project } from '../models/Project.js';
import { Schedule } from '../models/Schedule.js';
import { runAgentAction } from '../services/agent.service.js';
import { markCheckpoint } from '../services/logs.service.js';
import { emitProjectEvent } from '../services/socket.service.js';
import { AppError } from '../utils/AppError.js';
import { buildActor } from '../utils/buildActor.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const getMonthRange = (month) => {
  if (!month) {
    return null;
  }

  const start = new Date(`${month}-01T00:00:00.000Z`);
  if (Number.isNaN(start.getTime())) {
    return null;
  }

  const end = new Date(start);
  end.setUTCMonth(end.getUTCMonth() + 1);
  return { start, end };
};

export const listSchedules = asyncHandler(async (req, res) => {
  const monthRange = getMonthRange(req.query.month);
  const query = {};

  if (req.query.projectId) {
    query.project = req.query.projectId;
  }

  if (monthRange) {
    query.scheduledFor = {
      $gte: monthRange.start,
      $lt: monthRange.end,
    };
  }

  const schedules = await Schedule.find(query)
    .populate('project')
    .populate('contentItem')
    .sort({ scheduledFor: 1 });

  res.json({ data: schedules });
});

export const createSchedule = asyncHandler(async (req, res) => {
  const contentItem = await ContentItem.findById(req.body.contentItemId).populate('project');

  if (!contentItem) {
    throw new AppError(404, 'Content item not found.');
  }

  const project = await Project.findById(req.body.projectId || contentItem.project._id);

  if (!project) {
    throw new AppError(404, 'Project not found.');
  }

  let recommendedAt = req.body.recommendedAt ? new Date(req.body.recommendedAt) : null;
  let recommendedLabel = req.body.recommendedLabel || '';

  if (req.body.optimizeWithAI) {
    const optimization = await runAgentAction('schedule-optimize', {
      project,
      contentItem,
    });

    recommendedAt = optimization.data.recommendedAt
      ? new Date(optimization.data.recommendedAt)
      : recommendedAt;
    recommendedLabel = optimization.data.recommendedLabel || recommendedLabel;
  }

  const scheduledFor = req.body.scheduledFor
    ? new Date(req.body.scheduledFor)
    : recommendedAt;

  if (!scheduledFor || Number.isNaN(scheduledFor.getTime())) {
    throw new AppError(400, 'A valid scheduled date is required.');
  }

  const actor = buildActor(req.currentUser);
  const existing = await Schedule.findOne({ contentItem: contentItem._id });

  const schedule = existing || new Schedule({ contentItem: contentItem._id, project: project._id });
  schedule.scheduledFor = scheduledFor;
  schedule.recommendedAt = recommendedAt;
  schedule.recommendedLabel = recommendedLabel;
  schedule.timezone = req.body.timezone || project.timezone || 'Asia/Kolkata';
  schedule.manualOverride =
    req.body.manualOverride ??
    Boolean(recommendedAt && scheduledFor.toISOString() !== recommendedAt.toISOString());
  schedule.status = req.body.status || 'queued';
  schedule.maxRetries = req.body.maxRetries || schedule.maxRetries || 3;
  schedule.createdBy = schedule.createdBy?.id ? schedule.createdBy : actor;
  schedule.lastError = '';
  await schedule.save();

  contentItem.status = 'scheduled';
  contentItem.schedule = schedule._id;
  contentItem.recommendedPostTime = recommendedLabel;
  contentItem.recommendedPostAt = recommendedAt;
  await contentItem.save();

  await markCheckpoint({
    projectId: project._id,
    contentItemId: contentItem._id,
    type: 'scheduled',
    actor,
    note: schedule.manualOverride
      ? 'Scheduled with manual override.'
      : 'Scheduled using recommended time.',
  });

  const populated = await schedule.populate('contentItem').populate('project');
  emitProjectEvent(String(project._id), 'schedule:updated', populated);

  res.status(existing ? 200 : 201).json({ data: populated });
});

export const updateSchedule = asyncHandler(async (req, res) => {
  const schedule = await Schedule.findById(req.params.scheduleId).populate('contentItem').populate('project');

  if (!schedule) {
    throw new AppError(404, 'Schedule not found.');
  }

  if (req.body.scheduledFor) {
    schedule.scheduledFor = new Date(req.body.scheduledFor);
  }

  if (req.body.recommendedAt !== undefined) {
    schedule.recommendedAt = req.body.recommendedAt ? new Date(req.body.recommendedAt) : null;
  }

  if (req.body.recommendedLabel !== undefined) {
    schedule.recommendedLabel = req.body.recommendedLabel;
  }

  if (req.body.manualOverride !== undefined) {
    schedule.manualOverride = req.body.manualOverride;
  }

  if (req.body.status) {
    schedule.status = req.body.status;
  }

  await schedule.save();

  if (schedule.contentItem) {
    schedule.contentItem.status = schedule.status === 'posted' ? 'posted' : 'scheduled';
    schedule.contentItem.schedule = schedule._id;
    await schedule.contentItem.save();
  }

  emitProjectEvent(String(schedule.project._id), 'schedule:updated', schedule);
  res.json({ data: schedule });
});
