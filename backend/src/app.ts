import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { notFound, errorHandler } from './middleware/errorMiddleware';

import authRoutes from './routes/authRoutes';
import workspaceRoutes from './routes/workspaceRoutes';
import documentRoutes from './routes/documentRoutes';
import taskRoutes from './routes/taskRoutes';
import commentRoutes from './routes/commentRoutes';
import activityRoutes from './routes/activityRoutes';
import exportRoutes from './routes/exportRoutes';
import notificationRoutes from './routes/notificationRoutes';
import searchRoutes from './routes/searchRoutes';
import subtaskRoutes from './routes/subtaskRoutes';
import attachmentRoutes from './routes/attachmentRoutes';
import messengerRoutes from './routes/messengerRoutes';
import eventRoutes from './routes/eventRoutes';
import invitationRoutes from './routes/invitationRoutes';
import { apiLimiter } from './middleware/rateLimitMiddleware';

dotenv.config();

const app = express();

app.set('trust proxy', 1);

const defaultOrigins = ['http://localhost:3000'];
const clientUrl = process.env.CLIENT_URL;
const allowedOrigins = clientUrl ? [...defaultOrigins, clientUrl] : defaultOrigins;

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    if (origin.endsWith('.vercel.app')) return callback(null, true);
    callback(new Error(`CORS blocked for origin: ${origin}`));
  },
  credentials: true,
}));
app.use(helmet({
  contentSecurityPolicy: process.env.NODE_ENV === 'production' ? undefined : false,
  crossOriginEmbedderPolicy: false,
}));
app.use(express.json({ limit: '10mb' }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'Nexora API' });
});

app.use('/api', apiLimiter);

app.use('/api/auth', authRoutes);
app.use('/api/workspaces', workspaceRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/activity', activityRoutes);
app.use('/api/export', exportRoutes);
app.use('/api/notifications', notificationRoutes);
import dashboardRoutes from './routes/dashboardRoutes';

app.use('/api/dashboard', dashboardRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/subtasks', subtaskRoutes);
app.use('/api/attachments', attachmentRoutes);
app.use('/api/messenger', messengerRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/invitations', invitationRoutes);
import uploadRoutes from './routes/uploadRoutes';
app.use('/api/upload', uploadRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
