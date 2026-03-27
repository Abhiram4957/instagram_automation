import { Router } from 'express';

import {
  createContentItem,
  getContentItemById,
  listContentItems,
  suggestContentImprovements,
  updateContentItem,
} from '../controllers/content.controller.js';
import { requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/', listContentItems);
router.post('/', requireRole(['admin', 'project_manager']), createContentItem);
router.get('/:contentId', getContentItemById);
router.patch('/:contentId', requireRole(['admin', 'project_manager', 'editor']), updateContentItem);
router.post(
  '/:contentId/improvements',
  requireRole(['admin', 'project_manager', 'editor']),
  suggestContentImprovements,
);

export default router;
