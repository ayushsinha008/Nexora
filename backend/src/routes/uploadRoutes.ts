import express from 'express';
import multer from 'multer';
import { uploadFile, updateAvatar } from '../controllers/uploadController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

router.post('/file', protect, upload.single('file'), uploadFile);
router.put('/avatar', protect, upload.single('avatar'), updateAvatar);

export default router;
