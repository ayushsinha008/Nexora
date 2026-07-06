import express from 'express';
import { uploadAttachment, getAttachments, deleteAttachment, upload } from '../controllers/attachmentController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

router.use(protect);

router.post('/upload', upload.single('file'), uploadAttachment);
router.get('/task/:taskId', getAttachments);
router.delete('/:id', deleteAttachment);

export default router;
