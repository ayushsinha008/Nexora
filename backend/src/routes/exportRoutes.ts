import express from 'express';
import { exportTasks, exportDocument } from '../controllers/exportController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

router.route('/workspace/:workspaceId/tasks').get(protect, exportTasks);
router.route('/document/:documentId').get(protect, exportDocument);

export default router;
