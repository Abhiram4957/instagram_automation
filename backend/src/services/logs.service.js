import { Log } from '../models/Log.js';

const CHECKPOINT_TYPES = ['script_generated', 'approved', 'edited', 'scheduled', 'posted'];

export const ensureLogDocument = async ({ projectId, contentItemId }) =>
  Log.findOneAndUpdate(
    { contentItem: contentItemId },
    {
      $setOnInsert: {
        project: projectId,
        contentItem: contentItemId,
      },
    },
    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    },
  );

export const markCheckpoint = async ({
  projectId,
  contentItemId,
  type,
  actor,
  note = '',
  done = true,
}) => {
  if (!CHECKPOINT_TYPES.includes(type)) {
    throw new Error(`Unsupported checkpoint type: ${type}`);
  }

  const timestamp = done ? new Date() : null;
  const update = {
    $setOnInsert: {
      project: projectId,
      contentItem: contentItemId,
    },
    $set: {
      [`checkpoints.${type}.done`]: done,
      [`checkpoints.${type}.completedAt`]: timestamp,
      [`checkpoints.${type}.actorId`]: done ? actor?.id || '' : '',
      [`checkpoints.${type}.actorName`]: done ? actor?.name || '' : '',
    },
    $push: {
      history: {
        type,
        note,
        actor: actor || {},
      },
    },
  };

  return Log.findOneAndUpdate({ contentItem: contentItemId }, update, {
    upsert: true,
    new: true,
    setDefaultsOnInsert: true,
  });
};
