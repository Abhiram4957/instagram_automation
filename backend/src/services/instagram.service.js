import axios from 'axios';

import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const parseGraphResponse = (response) => {
  if (response.status >= 400) {
    throw new AppError(502, 'Instagram Graph API request failed.', response.data);
  }

  return response.data;
};

const resolveBusinessAccountId = (project) =>
  project.instagramBusinessAccountId || env.defaultInstagramBusinessAccountId;

export const publishInstagramReel = async ({ project, mediaUrl, caption }) => {
  const businessAccountId = resolveBusinessAccountId(project);

  if (env.instagramMockMode || !env.instagramAccessToken || !businessAccountId) {
    return {
      mock: true,
      creationId: `mock_creation_${Date.now()}`,
      mediaId: `mock_media_${Date.now()}`,
    };
  }

  const baseUrl = `https://graph.facebook.com/${env.instagramGraphVersion}`;
  const createContainerResponse = await axios.post(
    `${baseUrl}/${businessAccountId}/media`,
    new URLSearchParams({
      media_type: 'REELS',
      video_url: mediaUrl,
      caption,
      share_to_feed: 'true',
      access_token: env.instagramAccessToken,
    }),
    {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      timeout: 120000,
      validateStatus: () => true,
    },
  );

  const containerPayload = parseGraphResponse(createContainerResponse);
  const creationId = containerPayload.id;

  if (!creationId) {
    throw new AppError(
      502,
      'Instagram media container creation did not return an id.',
      containerPayload,
    );
  }

  let isContainerReady = false;

  for (let attempt = 0; attempt < 30; attempt += 1) {
    const statusResponse = await axios.get(`${baseUrl}/${creationId}`, {
      params: {
        fields: 'status,status_code',
        access_token: env.instagramAccessToken,
      },
      timeout: 60000,
      validateStatus: () => true,
    });

    const statusPayload = parseGraphResponse(statusResponse);
    const statusCode = String(statusPayload.status_code || statusPayload.status || '').toUpperCase();

    if (statusCode === 'FINISHED') {
      isContainerReady = true;
      break;
    }

    if (['ERROR', 'EXPIRED'].includes(statusCode)) {
      throw new AppError(
        502,
        `Instagram media container failed with status ${statusCode}.`,
        statusPayload,
      );
    }

    await sleep(10000);
  }

  if (!isContainerReady) {
    throw new AppError(504, 'Instagram media container was not ready in time.');
  }

  const publishResponse = await axios.post(
    `${baseUrl}/${businessAccountId}/media_publish`,
    new URLSearchParams({
      creation_id: creationId,
      access_token: env.instagramAccessToken,
    }),
    {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      timeout: 120000,
      validateStatus: () => true,
    },
  );

  const publishPayload = parseGraphResponse(publishResponse);

  if (!publishPayload.id) {
    throw new AppError(502, 'Instagram publish response did not return a media id.', publishPayload);
  }

  return {
    creationId,
    mediaId: publishPayload.id,
  };
};
