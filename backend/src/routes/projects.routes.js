import { Router } from 'express';

import {
  createProject,
  getProjectById,
  listProjects,
  updateProject,
} from '../controllers/projects.controller.js';
import { requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/', listProjects);
router.post('/', requireRole(['admin', 'project_manager']), createProject);
router.get('/:projectId', getProjectById);
router.patch('/:projectId', requireRole(['admin', 'project_manager']), updateProject);

export default router;
