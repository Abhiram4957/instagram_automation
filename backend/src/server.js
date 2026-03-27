import http from 'http';

import { Server as SocketIOServer } from 'socket.io';

import { createApp } from './app.js';
import { connectDatabase } from './config/database.js';
import { env } from './config/env.js';
import { startScheduler } from './services/scheduler.service.js';
import { configureSocket } from './services/socket.service.js';

const bootstrap = async () => {
  await connectDatabase();

  const app = createApp();
  const server = http.createServer(app);
  const io = new SocketIOServer(server, {
    cors: {
      origin: env.corsOrigins,
      credentials: true,
    },
  });

  configureSocket(io);
  startScheduler();

  server.listen(env.port, () => {
    console.log(`InstaFlow AI backend listening on http://localhost:${env.port}`);
  });
};

bootstrap().catch((error) => {
  console.error('Failed to start backend:', error);
  process.exit(1);
});
