import express from 'express';
import { getHomeDashboard } from '../controllers/dashboardController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

router.use(protect);

router.get('/home', getHomeDashboard);

export default router;
