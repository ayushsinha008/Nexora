import express from 'express';
import { createWorkspace, getWorkspaces, getWorkspaceById, addMember, removeMember, deleteWorkspace, regenerateInviteCode, updateMemberRole } from '../controllers/workspaceController';
import { requestToJoin, getWorkspaceRequests, acceptRequest, rejectRequest } from '../controllers/joinRequestController';
import { getWorkspaceDashboard } from '../controllers/dashboardController';
import { protect } from '../middleware/authMiddleware';
import { requireWorkspaceRole } from '../middleware/rbacMiddleware';
import { Role } from '../models/Workspace';

const router = express.Router();

router.use(protect);

router.route('/').post(createWorkspace).get(getWorkspaces);
router.route('/:id').get(requireWorkspaceRole([Role.OWNER, Role.ADMIN, Role.MEMBER, Role.VIEWER]), getWorkspaceById).delete(requireWorkspaceRole([Role.OWNER]), deleteWorkspace);
router.route('/:id/members').post(requireWorkspaceRole([Role.OWNER, Role.ADMIN]), addMember);
router.route('/:id/members/:userId').delete(requireWorkspaceRole([Role.OWNER, Role.ADMIN]), removeMember).patch(requireWorkspaceRole([Role.OWNER, Role.ADMIN]), updateMemberRole);
router.get('/:id/dashboard', requireWorkspaceRole([Role.OWNER, Role.ADMIN, Role.MEMBER, Role.VIEWER]), getWorkspaceDashboard);

// Invite Codes & Join Requests
router.post('/:id/invite-code', requireWorkspaceRole([Role.OWNER, Role.ADMIN]), regenerateInviteCode);
router.post('/join', requestToJoin); // Uses inviteCode in body
router.get('/:id/join-requests', requireWorkspaceRole([Role.OWNER, Role.ADMIN]), getWorkspaceRequests);
router.post('/join-requests/:requestId/accept', acceptRequest);
router.post('/join-requests/:requestId/reject', rejectRequest);

export default router;
