import express from 'express';
import { registerUser, loginUser, getCurrentUser, verifyOTP, updateProfile, forgotPassword, resetPassword } from '../controllers/authController';
import { protect } from '../middleware/authMiddleware';
import { authLimiter, loginLimiter, otpLimiter } from '../middleware/rateLimitMiddleware';

const router = express.Router();

router.post('/register', authLimiter, registerUser);
router.post('/verify-otp', otpLimiter, verifyOTP);
router.post('/login', loginLimiter, loginUser);
router.get('/me', protect, getCurrentUser);
router.put('/profile', protect, updateProfile);
router.post('/forgot-password', otpLimiter, forgotPassword);
router.post('/reset-password', otpLimiter, resetPassword);

export default router;
