import { Router } from 'express';

import {
  getLogByContentItem,
  updateCheckpoint,
} from '../controllers/logs.controller.js';
import { requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/:contentId', getLogByContentItem);
router.patch('/:contentId', requireRole(['admin', 'project_manager', 'editor']), updateCheckpoint);

export default router;
