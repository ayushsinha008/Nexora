import express from 'express';
import { getWorkspaceActivity } from '../controllers/activityController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

router.route('/workspace/:workspaceId').get(protect, getWorkspaceActivity);

export default router;
