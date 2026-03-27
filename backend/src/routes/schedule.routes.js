import { Router } from 'express';

import {
  createSchedule,
  listSchedules,
  updateSchedule,
} from '../controllers/schedule.controller.js';
import { requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/', listSchedules);
router.post('/', requireRole(['admin', 'project_manager']), createSchedule);
router.patch('/:scheduleId', requireRole(['admin', 'project_manager']), updateSchedule);

export default router;
