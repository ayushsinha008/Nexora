import express from 'express';
import { registerUser, loginUser, getCurrentUser, updateProfile } from '../controllers/authController';
import { protect } from '../middleware/authMiddleware';
import { authLimiter, loginLimiter } from '../middleware/rateLimitMiddleware';

const router = express.Router();

router.post('/register', authLimiter, registerUser);
router.post('/login', loginLimiter, loginUser);
router.get('/me', protect, getCurrentUser);
router.put('/profile', protect, updateProfile);

export default router;
