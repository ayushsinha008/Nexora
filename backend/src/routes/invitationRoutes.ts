import express from 'express';
import { 
  createInvitation, 
  getMyInvitations, 
  acceptInvitation, 
  declineInvitation, 
  cancelInvitation 
} from '../controllers/invitationController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

router.use(protect);

router.get('/', getMyInvitations);
router.post('/workspaces/:workspaceId', createInvitation);
router.patch('/:invitationId/accept', acceptInvitation);
router.patch('/:invitationId/decline', declineInvitation);
router.delete('/:invitationId', cancelInvitation);

export default router;
