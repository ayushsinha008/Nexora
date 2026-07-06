import express from 'express';
import { getEvents, createEvent, deleteEvent } from '../controllers/eventController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

router.use(protect);

router.get('/workspace/:workspaceId', getEvents);
router.post('/', createEvent);
router.delete('/:id', deleteEvent);

export default router;
