import express from 'express';
import { createTask, getTasks, getTaskById, updateTask, deleteTask } from '../controllers/taskController';
import { protect } from '../middleware/authMiddleware';
import { requireWorkspaceRole, requireEntityRole } from '../middleware/rbacMiddleware';
import { Role } from '../models/Workspace';
import Task from '../models/Task';

const router = express.Router();

router.route('/').post(protect, requireWorkspaceRole([Role.OWNER, Role.ADMIN, Role.MEMBER]), createTask);
router.route('/workspace/:workspaceId').get(protect, requireWorkspaceRole([Role.OWNER, Role.ADMIN, Role.MEMBER, Role.VIEWER]), getTasks);
router.route('/:id').get(protect, requireEntityRole(Task, [Role.OWNER, Role.ADMIN, Role.MEMBER, Role.VIEWER]), getTaskById).put(protect, requireEntityRole(Task, [Role.OWNER, Role.ADMIN, Role.MEMBER]), updateTask).delete(protect, requireEntityRole(Task, [Role.OWNER, Role.ADMIN, Role.MEMBER]), deleteTask);

export default router;
