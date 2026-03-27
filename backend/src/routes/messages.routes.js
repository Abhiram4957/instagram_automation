import { Router } from 'express';

import {
  createMessage,
  listMessages,
} from '../controllers/messages.controller.js';
import { requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/', listMessages);
router.post('/', requireRole(['admin', 'project_manager', 'editor']), createMessage);

export default router;
