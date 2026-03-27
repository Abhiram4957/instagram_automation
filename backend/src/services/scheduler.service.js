import cron from 'node-cron';

import { env } from '../config/env.js';
import { Schedule } from '../models/Schedule.js';
import { publishInstagramReel } from './instagram.service.js';
import { markCheckpoint } from './logs.service.js';
import { emitProjectEvent } from './socket.service.js';

let schedulerTask = null;

const scheduleRetryAt = () => new Date(Date.now() + env.schedulerRetryMinutes * 60 * 1000);

export const processDueSchedules = async () => {
  const now = new Date();
  const dueSchedules = await Schedule.find({
    status: { $in: ['queued', 'retry_scheduled'] },
    scheduledFor: { $lte: now },
    $or: [{ nextRetryAt: null }, { nextRetryAt: { $lte: now } }],
  })
    .populate('project')
    .populate('contentItem');

  for (const schedule of dueSchedules) {
    await handleSchedule(schedule);
  }
};

const handleSchedule = async (schedule) => {
  const contentItem = schedule.contentItem;
  const project = schedule.project;

  if (!contentItem || !project) {
    return;
  }

  schedule.status = 'posting';
  schedule.attempts += 1;
  await schedule.save();

  try {
    if (!contentItem.finalMediaUrl) {
      throw new Error('A final media URL is required before auto-posting.');
    }

    const caption =
      contentItem.scriptJson?.post_optimization?.caption ||
      contentItem.scriptJson?.caption ||
      contentItem.scriptJson?.script?.cta ||
      contentItem.title;

    const result = await publishInstagramReel({
      project,
      mediaUrl: contentItem.finalMediaUrl,
      caption,
    });

    schedule.status = 'posted';
    schedule.postedAt = new Date();
    schedule.lastError = '';
    schedule.nextRetryAt = null;
    schedule.instagramMediaId = result.mediaId;
    schedule.creationId = result.creationId;
    await schedule.save();

    contentItem.status = 'posted';
    await contentItem.save();

    await markCheckpoint({
      projectId: project._id,
      contentItemId: contentItem._id,
      type: 'posted',
      actor: { id: 'scheduler', name: 'Automation', role: 'system' },
      note: result.mock ? 'Marked as posted in Instagram mock mode.' : 'Instagram Graph API publish succeeded.',
    });

    emitProjectEvent(String(project._id), 'schedule:updated', schedule);
  } catch (error) {
    const shouldRetry = schedule.attempts < (schedule.maxRetries || env.schedulerMaxRetries);
    schedule.status = shouldRetry ? 'retry_scheduled' : 'failed';
    schedule.lastError = error.message;
    schedule.nextRetryAt = shouldRetry ? scheduleRetryAt() : null;
    await schedule.save();

    emitProjectEvent(String(project._id), 'schedule:updated', schedule);
  }
};

export const startScheduler = () => {
  if (!env.schedulerEnabled || schedulerTask) {
    return schedulerTask;
  }

  schedulerTask = cron.schedule(env.schedulerCron, async () => {
    try {
      await processDueSchedules();
    } catch (error) {
      console.error('Scheduler run failed:', error);
    }
  });

  return schedulerTask;
};
