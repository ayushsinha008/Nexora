import express from 'express';
import { createWorkspace, getWorkspaces, getWorkspaceById, addMember, removeMember, deleteWorkspace } from '../controllers/workspaceController';
import { protect } from '../middleware/authMiddleware';
import { requireWorkspaceRole } from '../middleware/rbacMiddleware';
import { Role } from '../models/Workspace';

const router = express.Router();

router.use(protect);

router.route('/').post(createWorkspace).get(getWorkspaces);
router.route('/:id').get(requireWorkspaceRole([Role.OWNER, Role.ADMIN, Role.MEMBER, Role.VIEWER]), getWorkspaceById).delete(requireWorkspaceRole([Role.OWNER]), deleteWorkspace);
router.route('/:id/members').post(requireWorkspaceRole([Role.OWNER, Role.ADMIN]), addMember);
router.route('/:id/members/:userId').delete(requireWorkspaceRole([Role.OWNER, Role.ADMIN]), removeMember);

export default router;
