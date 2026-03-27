import { Router } from 'express';

import agentProxyRoutes from './agentProxy.routes.js';
import contentRoutes from './content.routes.js';
import logsRoutes from './logs.routes.js';
import messagesRoutes from './messages.routes.js';
import projectsRoutes from './projects.routes.js';
import scheduleRoutes from './schedule.routes.js';

const router = Router();

router.use('/projects', projectsRoutes);
router.use('/content', contentRoutes);
router.use('/schedule', scheduleRoutes);
router.use('/messages', messagesRoutes);
router.use('/logs', logsRoutes);
router.use('/agent-proxy', agentProxyRoutes);

export default router;
