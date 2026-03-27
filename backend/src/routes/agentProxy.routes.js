import { Router } from 'express';

import {
  getAgentHealth,
  proxyAgentAction,
} from '../controllers/agentProxy.controller.js';
import { requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/health', getAgentHealth);
router.post('/:action', requireRole(['admin', 'project_manager', 'editor']), proxyAgentAction);

export default router;
