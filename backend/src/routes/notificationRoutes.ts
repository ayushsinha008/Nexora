import express from 'express';
import { getNotifications, getUnreadCount, markAsRead, markAllAsRead } from '../controllers/notificationController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

router.use(protect);
router.route('/').get(getNotifications);
router.route('/unread-count').get(getUnreadCount);
router.route('/:id/read').patch(markAsRead);
router.route('/read-all').patch(markAllAsRead);

export default router;
