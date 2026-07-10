import express from 'express';
import { uploadFile, updateAvatar } from '../controllers/uploadController';
import { protect } from '../middleware/authMiddleware';
import { uploadMiddleware } from '../utils/multerConfig';

const router = express.Router();

router.post('/file', protect, uploadMiddleware.single('file'), uploadFile);
router.put('/avatar', protect, uploadMiddleware.single('avatar'), updateAvatar);

export default router;
