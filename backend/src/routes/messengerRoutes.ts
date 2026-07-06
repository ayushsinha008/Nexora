import express from 'express';
import { getConversations, createConversation, getMessages, sendMessage } from '../controllers/messengerController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

router.use(protect);

router.get('/workspace/:workspaceId', getConversations);
router.post('/conversations', createConversation);
router.get('/conversations/:conversationId/messages', getMessages);
router.post('/messages', sendMessage);

export default router;
