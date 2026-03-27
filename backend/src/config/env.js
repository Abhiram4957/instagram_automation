import dotenv from 'dotenv';

dotenv.config();

const toBoolean = (value, defaultValue = false) => {
  if (value === undefined || value === null || value === '') {
    return defaultValue;
  }

  return ['1', 'true', 'yes', 'on'].includes(String(value).toLowerCase());
};

const toNumber = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const toList = (value, fallback = []) => {
  if (!value) {
    return fallback;
  }

  return String(value)
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
};

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: toNumber(process.env.PORT, 4000),
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/instaflow-ai',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  corsOrigins: toList(process.env.CORS_ORIGINS, ['http://localhost:5173']),
  defaultTimezone: process.env.DEFAULT_TIMEZONE || 'Asia/Kolkata',
  clerkPublishableKey: process.env.CLERK_PUBLISHABLE_KEY || '',
  clerkSecretKey: process.env.CLERK_SECRET_KEY || '',
  allowDevAuth: toBoolean(process.env.ALLOW_DEV_AUTH, true),
  agentBaseUrl: (process.env.AGENT_BASE_URL || '').replace(/\/$/, ''),
  agentTimeoutMs: toNumber(process.env.AGENT_TIMEOUT_MS, 25000),
  enableAgentMock: toBoolean(process.env.ENABLE_AGENT_MOCK, true),
  instagramAccessToken: process.env.INSTAGRAM_ACCESS_TOKEN || '',
  instagramGraphVersion: process.env.INSTAGRAM_GRAPH_VERSION || 'v24.0',
  defaultInstagramBusinessAccountId: process.env.DEFAULT_INSTAGRAM_BUSINESS_ACCOUNT_ID || '',
  instagramMockMode: toBoolean(process.env.INSTAGRAM_MOCK_MODE, true),
  schedulerEnabled: toBoolean(process.env.SCHEDULER_ENABLED, true),
  schedulerCron: process.env.SCHEDULER_CRON || '*/1 * * * *',
  schedulerRetryMinutes: toNumber(process.env.SCHEDULER_RETRY_MINUTES, 15),
  schedulerMaxRetries: toNumber(process.env.SCHEDULER_MAX_RETRIES, 3),
};

env.hasClerk = Boolean(env.clerkPublishableKey && env.clerkSecretKey);
