import express from 'express';
import { createSubtask, getSubtasks, updateSubtask, deleteSubtask } from '../controllers/subtaskController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

router.use(protect);

router.post('/', createSubtask);
router.get('/task/:taskId', getSubtasks);
router.route('/:id').put(updateSubtask).delete(deleteSubtask);

export default router;
