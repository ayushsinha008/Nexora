import express from 'express';
import { addComment, getComments } from '../controllers/commentController';
import { protect } from '../middleware/authMiddleware';
import { requireEntityRole } from '../middleware/rbacMiddleware';
import { Role } from '../models/Workspace';
import Task from '../models/Task';

const router = express.Router();

router.use(protect);

router.route('/').post(requireEntityRole(Task, [Role.OWNER, Role.ADMIN, Role.MEMBER], 'taskId'), addComment);
router.route('/task/:taskId').get(requireEntityRole(Task, [Role.OWNER, Role.ADMIN, Role.MEMBER, Role.VIEWER], 'taskId'), getComments);

export default router;
